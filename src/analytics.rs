use crate::{
    forecast::{self, Simulation},
    model::*,
    validate::Edition,
};
use serde_json::{Value, json};
use std::collections::BTreeMap;

fn velocity(count: usize, start: i32, end: i32) -> Value {
    let years = end - start + 1 - i32::from(start < 0 && end > 0);
    json!({"milestones":count,"years":years,"per_100_years":(years>0).then(||100.0*count as f64/years as f64)})
}

impl<'a> Edition<'a> {
    pub fn domains(&self) -> Vec<&'a Domain> {
        let mut domains: Vec<_> = self.input.files.iter().map(|(_, f)| &f.domain).collect();
        domains.sort_by_key(|d| DOMAINS.iter().position(|&id| id == d.id));
        domains
    }
    pub fn ids(&self, indices: &[usize]) -> Vec<&'a str> {
        indices.iter().map(|&i| self.graph.id(i)).collect()
    }
    pub fn path(&self, path: &[usize]) -> Value {
        let edges: Vec<_> = path
            .windows(2)
            .map(|w| self.graph.edges[&(w[0], w[1])])
            .collect();
        json!({"ids":self.ids(path),"edges":edges})
    }
    pub fn metric(&self, i: usize) -> Value {
        let a = &self.analysis;
        let m = &a.metrics[i];
        json!({
            "depth":m.depth,"critical_parent":m.critical_parent.map(|p|self.graph.id(p)),
            "remaining_depth":m.remaining_depth,"remaining_parent":m.remaining_parent.map(|p|self.graph.id(p)),
            "ancestors":a.ancestors.all[i].count(),"hard_ancestors":a.ancestors.hard[i].count(),
            "descendants":a.descendants.all[i].count(),"hard_descendants":a.descendants.hard[i].count(),
            "leverage":m.leverage,"immediate":m.immediate.len(),"unresolved":m.unresolved.len()
        })
    }

    fn rollup(&self, indices: &[usize]) -> Value {
        let g = &self.graph;
        let mut status = BTreeMap::from([
            (Status::Achieved, 0),
            (Status::Demonstrated, 0),
            (Status::ActiveRd, 0),
            (Status::Forecast, 0),
        ]);
        let mut layers = BTreeMap::from(Layer::ALL.map(|layer| (layer, 0)));
        let mut trls = Vec::new();
        let mut ready = 0;
        for &i in indices {
            let n = g.nodes[i];
            *layers.entry(n.layer).or_default() += 1;
            *status.entry(n.status).or_default() += 1;
            if n.open() {
                trls.push(n.trl);
                if self.analysis.metrics[i].unresolved.is_empty() {
                    ready += 1;
                }
            }
        }
        trls.sort_unstable();
        let open = trls.len();
        let median = (open > 0).then(|| f64::from(trls[(open - 1) / 2] + trls[open / 2]) / 2.);
        json!({"nodes":indices.len(),"by_status":status,"by_layer":layers,"observed":indices.len()-open,"frontier":open,
               "ready":ready,"readiness":(open>0).then(||ready as f64/open as f64),"median_frontier_trl":median})
    }

    fn by_era(&self, indices: &[usize]) -> Value {
        let mut result = json!({});
        for e in &self.eras {
            let group: Vec<_> = indices
                .iter()
                .copied()
                .filter(|&i| self.graph.nodes[i].era == e.id)
                .collect();
            let mut stats = self.rollup(&group);
            if e.end <= self.eras[8].end {
                stats["velocity"] = velocity(group.len(), e.start, e.end);
            }
            result[e.id] = stats;
        }
        result
    }

    pub fn domain_stats(&self) -> Value {
        let g = &self.graph;
        let mut result = json!({});
        for dom in self.domains() {
            let group: Vec<_> = g
                .order
                .iter()
                .copied()
                .filter(|&i| g.nodes[i].domain == dom.id)
                .collect();
            let mut stats = self.rollup(&group);
            stats["by_era"] = self.by_era(&group);
            result[&dom.id] = stats;
        }
        result
    }
    pub fn matrix(&self) -> Value {
        let mut result = json!({});
        for from in DOMAINS {
            for to in DOMAINS {
                result[from][to] = json!(0);
            }
        }
        for &(i, j) in self.graph.edges.keys() {
            let (from, to) = (&self.graph.nodes[i].domain, &self.graph.nodes[j].domain);
            if from != to {
                let count = &mut result[from][to];
                *count = json!(count.as_u64().unwrap() + 1);
            }
        }
        result
    }

    pub fn stats(&self, simulation: &Simulation) -> Value {
        let g = &self.graph;
        let mut columns: BTreeMap<String, Vec<Value>> = BTreeMap::new();
        let mut roots = vec![];
        for &i in &g.order {
            if g.parents[i].is_empty() {
                roots.push(g.id(i));
            }
            if let Value::Object(fields) = self.metric(i) {
                for (key, value) in fields {
                    columns.entry(key).or_default().push(value);
                }
            }
        }
        let mut totals = self.rollup(&g.order);
        totals["edges"] = json!(g.edges.len());
        totals["domains"] = json!(self.input.files.len());
        totals["roots"] = json!(roots.len());
        totals["max_depth"] = json!(
            self.analysis
                .metrics
                .iter()
                .map(|m| m.depth)
                .max()
                .unwrap_or(0)
        );
        let mut types = BTreeMap::from([
            (Relation::Requires, 0),
            (Relation::Enables, 0),
            (Relation::DerivesFrom, 0),
            (Relation::Bottlenecks, 0),
        ]);
        for e in g.edges.values() {
            *types.entry(e.kind).or_default() += 1;
        }
        let forecasts: BTreeMap<_, _> = simulation
            .rows
            .iter()
            .map(|(id, r)| (id, &r.estimate))
            .collect();
        json!({"forecast_model":simulation.model,"forecasts":forecasts,"totals":totals,"roots":roots,"warnings":self.warnings,"edges_by_type":types,
            "by_domain":self.domain_stats(),"by_era":self.by_era(&g.order),
            "cross_domain_edges":self.matrix(),"metrics":columns})
    }

    pub fn frontier(
        &self,
        domain: Option<&str>,
        layer: Option<Layer>,
        feedback: Option<FeedbackLoop>,
        ai: Option<AiAcceleration>,
    ) -> Value {
        let g = &self.graph;
        let mut open: Vec<_> = g
            .order
            .iter()
            .copied()
            .filter(|&i| {
                let n = g.nodes[i];
                n.open()
                    && domain.is_none_or(|id| id == n.domain)
                    && layer.is_none_or(|l| l == n.layer)
            })
            .collect();
        open.sort_by_key(|&i| (g.nodes[i].year, i));
        Value::Array(
            open.into_iter()
                .filter_map(|i| {
                    let m = &self.analysis.metrics[i];
                    let f = forecast::factors(g.nodes[i], !m.unresolved.is_empty());
                    if feedback.is_some_and(|v| v != f.feedback_loop)
                        || ai.is_some_and(|v| v != f.ai_acceleration)
                    {
                        return None;
                    }
                    let mut item = json!(g.nodes[i]);
                    item["feedback_loop"] = json!(f.feedback_loop);
                    item["ai_acceleration"] = json!(f.ai_acceleration);
                    item["factor_source"] = json!(if g.nodes[i].forecast.is_some() {
                        "editorial"
                    } else {
                        "default"
                    });
                    item["ready"] = json!(m.unresolved.is_empty());
                    item["unresolved"] = json!(self.ids(&m.unresolved));
                    item["leverage"] = json!(m.leverage);
                    item["immediate"] = json!(self.ids(&m.immediate));
                    item["critical_path"] = json!(self.ids(&self.analysis.chain(i, false)));
                    item["remaining_path"] = json!(self.ids(&self.analysis.chain(i, true)));
                    Some(item)
                })
                .collect(),
        )
    }

    pub fn bottlenecks(&self, top: Option<usize>, simulation: &Simulation) -> Value {
        let g = &self.graph;
        let a = &self.analysis;
        let mut ranked: Vec<_> = g
            .order
            .iter()
            .copied()
            .filter(|&i| a.metrics[i].leverage > 0)
            .collect();
        let saved = |i| simulation.rows[g.id(i)].estimate.years_saved;
        ranked.sort_by(|&i, &j| {
            a.metrics[j]
                .leverage
                .cmp(&a.metrics[i].leverage)
                .then_with(|| saved(j).total_cmp(&saved(i)))
                .then_with(|| {
                    a.metrics[j]
                        .immediate
                        .len()
                        .cmp(&a.metrics[i].immediate.len())
                })
                .then(i.cmp(&j))
        });
        if let Some(n) = top {
            ranked.truncate(n);
        }
        Value::Array(ranked.into_iter().map(|i|{
            let m=&a.metrics[i];
            let affected:Vec<_>=g.order.iter().copied().filter(|&j|g.nodes[j].open()&&a.descendants.hard[i].has(j)).map(|j|{
                let remaining:Vec<_>=a.metrics[j].unresolved.iter().filter(|&&p|p!=i).map(|&p|g.id(p)).collect();
                json!({"id":g.id(j),"remaining":remaining})
            }).collect();
            json!({"id":g.id(i),"name":g.nodes[i].name,"domain":g.nodes[i].domain,"leverage":m.leverage,
                "years_saved":saved(i),"immediate":m.immediate.len(),"immediate_ids":self.ids(&m.immediate),"affected":affected})
        }).collect())
    }
}
