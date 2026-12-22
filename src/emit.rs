use crate::{
    forecast::{Simulation, TRIALS},
    model::Quote,
    validate::Edition,
};
use serde_json::{Value, json};
use std::{fs, io, path::Path};

const VERSION: &str = env!("CARGO_PKG_VERSION");
const SCHEMA: &str = "schema/tree.schema.json";

impl Edition<'_> {
    pub fn report(&self, data: Value) -> Value {
        json!({"api_version":"v1","version":VERSION,"hash":self.input.hash,"as_of":self.as_of,"data":data})
    }
    pub fn tree(&self, simulation: &Simulation) -> Value {
        let g = &self.graph;
        let nodes: Vec<_> = g.order.iter().map(|&i| g.nodes[i]).collect();
        let mut edges = Vec::new();
        let mut position = vec![0; nodes.len()];
        for (k, &i) in g.order.iter().enumerate() {
            position[i] = k;
        }
        for &i in &g.order {
            let mut out = g.children[i].clone();
            out.sort_by_key(|&j| position[j]);
            edges.extend(out.iter().map(|&j| g.edges[&(i, j)]));
        }
        let quotes: Vec<&Quote> = self
            .input
            .files
            .iter()
            .flat_map(|(_, f)| f.quotes.as_deref().unwrap_or_default())
            .chain(self.input.quotes.iter().flat_map(|q| &q.quotes))
            .collect();
        json!({"format":"treeof/tree@2","version":VERSION,"hash":self.input.hash,"as_of":self.as_of,
            "eras":self.eras,"domains":self.domains(),"nodes":nodes,"edges":edges,"quotes":quotes,"stats":self.stats(simulation)})
    }
    fn guide(&self, stats: &Value) -> String {
        let t = &stats["totals"];
        format!(
            r#"# Tree of Tech

Edition {VERSION} reviewed through {}. {} milestones, {} directed dependencies,
{} domains and {} open goals. Snapshot {}.

- [Full graph](https://treeof.tech/tree.json) contains treeof/tree@2 nodes in topological order, edges, domains, eras, quotes and stats.
- [JSON Schema](https://treeof.tech/schema/tree.schema.json) defines fields and enums.
- [Statistics](https://treeof.tech/api/v1/stats.json) includes roots, depths and counts by status and layer.
- [Frontier](https://treeof.tech/api/v1/frontier.json) lists measurable targets and unresolved inputs.
- [Bottlenecks](https://treeof.tech/api/v1/bottlenecks.json) ranks by leverage, then years saved, immediate unlocks and ID.
- [Forecasts](https://treeof.tech/api/v1/forecasts.json) compares editorial windows with correlated hard-DAG simulations and ranks bottlenecks by expected frontier-years saved.
- [Domains](https://treeof.tech/api/v1/domains.json) includes readiness, historical rates and dependencies.

Read each report's data field. Match version and hash across downloads. Use node IDs for joins.
Node layer describes how much of a working whole the milestone represents. L0 covers
principles, L1 materials, L2 parts and processes, L3 machines, L4 systems and L5
self-directing, self-supplying or worldwide capabilities. See stats.totals.by_layer for counts.
Each stats.metrics column follows nodes array order. Parent values are IDs or null.
An edge points from prerequisite to dependent. Only requires and bottlenecks are hard.
For forecasts, hard links describe the route assumed in the edge note. Other routes
may reach the same target. Sources on projected links give background on the mechanism.
Leverage counts distinct downstream open goals on hard paths. Immediate counts goals
with just this one unresolved hard input. Velocity measures catalog coverage per century.

Negative years are BCE. There is no year zero. For active-rd and forecast, year is P50,
year_range gives P10 and P90, and 2300 as P90 allows later or never. TRL measures current
readiness. Cite the node ID, edition, review date and original sources. Forecast dates
are judgments. Inspect the evidence before using a claim.

stats.forecasts maps open IDs to model estimates. Simulated years round up and cap at 2300.
The model uses scenario assumptions. Check factor_source for defaults. Science-fiction
lineage records provenance only. The Amdahl multiplier is a speed-up. Binding probability
counts trials in which a hard prerequisite was last to finish. Years saved sums time
gained across distinct downstream goals if one goal were solved today, averaged over trials.

## Download and explore

    curl -fsS https://treeof.tech/tree.json -o tree.json
    curl -fsS https://treeof.tech/api/v1/frontier.json | jq '.data[] | select(.ready) | .id'
    jq '.nodes[] | select(.id == "{}")' tree.json

With tot installed, run these from the source repository.

    tot node {} --json
    tot unlocks {} --hard --json
    tot frontier --domain computation-ai --layer L5 --json
    tot query solar --layer L2 --json
    tot bottlenecks --top 10 --json
    tot simulate --trials 4000 --json
    tot forecast fusion-grid-power --json
"#,
            self.as_of,
            t["nodes"],
            t["edges"],
            t["domains"],
            t["frontier"],
            self.input.hash,
            self.graph.id(self.graph.order[0]),
            self.graph.id(self.graph.order[0]),
            self.graph.id(self.graph.order[0])
        )
    }

    pub fn build(&self, base: &Path, pretty: bool) -> io::Result<Value> {
        let simulation = self.simulate(TRIALS);
        let tree = self.tree(&simulation);
        let stats = &tree["stats"];
        let encode = |v: &Value| {
            if pretty {
                serde_json::to_vec_pretty(v)
            } else {
                serde_json::to_vec(v)
            }
        };
        let domains = json!({"domains":tree["domains"],"by_domain":stats["by_domain"],"cross_domain_edges":stats["cross_domain_edges"]});
        let mut files = vec![
            (SCHEMA, fs::read(base.join(SCHEMA))?),
            ("llms.txt", self.guide(stats).into_bytes()),
            ("api/v1/stats.json", encode(&self.report(stats.clone()))?),
            (
                "api/v1/frontier.json",
                encode(&self.report(self.frontier(None, None, None, None)))?,
            ),
            (
                "api/v1/bottlenecks.json",
                encode(&self.report(self.bottlenecks(None, &simulation)))?,
            ),
            (
                "api/v1/forecasts.json",
                encode(&self.report(simulation.report(None)))?,
            ),
            ("api/v1/domains.json", encode(&self.report(domains))?),
        ];
        // Publish the graph last. Stage all bytes before replacing generated
        // files, leaving unrelated site assets untouched.
        files.push(("tree.json", encode(&tree)?));
        let stage = base.join(format!("target/tot-stage-{}", std::process::id()));
        fs::create_dir_all(base.join("target"))?;
        fs::create_dir(&stage)?;
        let site = base.join("site");
        let result = (|| {
            let mut manifest = json!({});
            for (name, bytes) in &files {
                let dest = site.join(name);
                fs::create_dir_all(dest.parent().unwrap())?;
                if dest.is_dir() {
                    return Err(io::Error::other(format!(
                        "{} is a directory",
                        dest.display()
                    )));
                }
                let tmp = stage.join(name);
                fs::create_dir_all(tmp.parent().unwrap())?;
                fs::write(tmp, bytes)?;
                manifest[format!("site/{name}")] = json!(bytes.len());
            }
            for (name, _) in files {
                fs::rename(stage.join(name), site.join(name))?;
            }
            Ok(self.report(json!({"bytes":manifest})))
        })();
        fs::remove_dir_all(stage)?;
        result
    }
}
