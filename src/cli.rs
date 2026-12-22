use crate::{
    forecast::TRIALS,
    load::*,
    model::{AiAcceleration, DOMAINS, FeedbackLoop, Layer},
    validate::*,
};
use serde_json::{Value, json};
use std::{collections::BTreeSet, fmt::Write, path::Path};

const HELP: &str = "Usage (all commands accept --json)
  tot check [--partial]
  tot build [--pretty] [--stdout]
  tot stats
  tot query <text> [--layer <L0..L5>]
  tot node <id>
  tot prereqs <id> [--hard]
  tot unlocks <id> [--hard]
  tot path <from> <to> [--hard]
  tot frontier [--domain <id>] [--layer <L0..L5>] [--feedback-loop <val>] [--ai-accel <val>]
  tot simulate [--trials <N>] [--domain <id>]
  tot forecast <id> [--trials <N>]
  tot bottlenecks [--top <N>]";

#[derive(Default)]
struct Args<'a> {
    cmd: &'a str,
    words: Vec<&'a str>,
    partial: bool,
    pretty: bool,
    stdout: bool,
    hard: bool,
    domain: Option<&'a str>,
    layer: Option<Layer>,
    top: Option<usize>,
    trials: Option<usize>,
    feedback: Option<FeedbackLoop>,
    ai: Option<AiAcceleration>,
}
fn parse(args: &[String]) -> Option<Args<'_>> {
    let mut a = Args::default();
    let mut seen = BTreeSet::new();
    let mut it = args.iter().map(String::as_str);
    while let Some(s) = it.next() {
        if s.starts_with('-') && !seen.insert(s) {
            return None;
        }
        match s {
            "--json" => (),
            "--partial" if a.cmd == "check" => a.partial = true,
            "--pretty" if a.cmd == "build" => a.pretty = true,
            "--stdout" if a.cmd == "build" => a.stdout = true,
            "--hard" if matches!(a.cmd, "prereqs" | "unlocks" | "path") => a.hard = true,
            "--trials" if matches!(a.cmd, "simulate" | "forecast") => {
                a.trials = Some(it.next()?.parse::<u32>().ok().filter(|&n| n > 0)? as usize);
            }
            "--feedback-loop" if a.cmd == "frontier" => {
                a.feedback = Some(serde_json::from_value(json!(it.next()?)).ok()?);
            }
            "--ai-accel" if a.cmd == "frontier" => {
                a.ai = Some(serde_json::from_value(json!(it.next()?)).ok()?);
            }
            "--domain" if matches!(a.cmd, "frontier" | "simulate") => {
                let v = it.next()?;
                if v.is_empty() || v.starts_with('-') {
                    return None;
                }
                a.domain = Some(v);
            }
            "--layer" if matches!(a.cmd, "frontier" | "query") => {
                a.layer = Some(serde_json::from_value(json!(it.next()?)).ok()?);
            }
            "--top" if a.cmd == "bottlenecks" => {
                a.top = Some(it.next()?.parse::<usize>().ok().filter(|&n| n > 0)?);
            }
            _ if s.starts_with('-') || s.trim().is_empty() => return None,
            _ if a.cmd.is_empty() => a.cmd = s,
            _ => a.words.push(s),
        }
    }
    let n = match a.cmd {
        "check" | "build" | "stats" | "frontier" | "bottlenecks" | "simulate" => 0,
        "query" | "node" | "prereqs" | "unlocks" | "forecast" => 1,
        "path" => 2,
        _ => return None,
    };
    (a.words.len() == n).then_some(a)
}

impl Edition<'_> {
    fn answer(&self, a: &Args) -> Result<Value, String> {
        let g = &self.graph;
        let lookup = |id: &str| {
            g.index
                .get(id)
                .copied()
                .ok_or_else(|| format!("unknown node {id}"))
        };
        if let Some(id) = a.domain
            && !DOMAINS.contains(&id)
        {
            return Err(format!("unknown domain {id}"));
        }
        let trials = a.trials.unwrap_or(TRIALS);
        let data = match a.cmd {
            "stats" => self.stats(&self.simulate(trials)),
            "frontier" => self.frontier(a.domain, a.layer, a.feedback, a.ai),
            "simulate" => self.simulate(trials).report(a.domain),
            "forecast" => {
                let id = a.words[0];
                if !g.nodes[lookup(id)?].open() {
                    return Err(format!("{id} is not an open milestone"));
                }
                let simulation = self.simulate(trials);
                let mut row = json!(simulation.rows[id]);
                row["forecast_model"] = simulation.model;
                row
            }
            "bottlenecks" => self.bottlenecks(a.top, &self.simulate(trials)),
            "query" => {
                let q = a.words[0].to_lowercase();
                let mut results = vec![];
                for (i, n) in g.nodes.iter().enumerate() {
                    if a.layer.is_some_and(|layer| layer != n.layer) {
                        continue;
                    }
                    let name = n.name.to_lowercase();
                    let Some(rank) = [
                        n.id == q,
                        name.starts_with(&q),
                        name.contains(&q),
                        n.summary.to_lowercase().contains(&q),
                        n.novelty.to_lowercase().contains(&q),
                        n.id.contains(&q),
                    ]
                    .iter()
                    .position(|&b| b) else {
                        continue;
                    };
                    results.push((rank, i));
                }
                results.sort_unstable();
                Value::Array(results.iter().map(|&(_,i)|{
                    let n=g.nodes[i];
                    json!({"id":n.id,"name":n.name,"domain":n.domain,"layer":n.layer,"year":n.year,"status":n.status,"summary":n.summary})
                }).collect())
            }
            "path" => {
                let from = lookup(a.words[0])?;
                let to = lookup(a.words[1])?;
                let path = g.shortest(from, to, a.hard).ok_or_else(|| {
                    format!("no directed path from {} to {}", g.id(from), g.id(to))
                })?;
                self.path(&path)
            }
            "node" | "prereqs" | "unlocks" => {
                let i = lookup(a.words[0])?;
                let m = &self.analysis.metrics[i];
                let incident = |up: bool| {
                    let neighbors = if up { &g.parents[i] } else { &g.children[i] };
                    neighbors
                        .iter()
                        .map(|&j| g.edges[&if up { (j, i) } else { (i, j) }])
                        .filter(|e| !a.hard || e.hard())
                        .collect::<Vec<_>>()
                };
                if a.cmd == "node" {
                    json!({"node":g.nodes[i],"metrics":self.metric(i),"incoming":incident(true),"outgoing":incident(false),
                        "critical_path":self.path(&self.analysis.chain(i,false)),"unresolved":self.ids(&m.unresolved),
                        "immediate_ids":self.ids(&m.immediate)})
                } else {
                    let up = a.cmd == "prereqs";
                    let closure = if up {
                        &self.analysis.ancestors
                    } else {
                        &self.analysis.descendants
                    };
                    let reach = if a.hard {
                        &closure.hard[i]
                    } else {
                        &closure.all[i]
                    };
                    let nodes:Vec<_>=g.order.iter().copied().filter(|&j| reach.has(j))
                        .map(|j|json!({"id":g.id(j),"name":g.nodes[j].name,"hard":closure.hard[i].has(j)})).collect();
                    json!({"id":g.id(i),"direct":incident(up),"nodes":nodes,"leverage":m.leverage,
                        "immediate_ids":self.ids(&m.immediate),"unresolved":self.ids(&m.unresolved)})
                }
            }
            _ => unreachable!(),
        };
        Ok(self.report(data))
    }
}

fn list(v: &Value, sep: &str) -> String {
    v.as_array()
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
        .collect::<Vec<_>>()
        .join(sep)
}

fn edges(out: &mut String, items: &Value) {
    for e in items.as_array().into_iter().flatten() {
        writeln!(
            out,
            "  {} --{}--> {}  ({})  {}",
            e["from"].as_str().unwrap(),
            e["type"].as_str().unwrap(),
            e["to"].as_str().unwrap(),
            e["confidence"].as_str().unwrap(),
            e["note"].as_str().unwrap()
        )
        .unwrap();
        sources(out, &e["sources"]);
    }
}
fn sources(out: &mut String, items: &Value) {
    for s in items.as_array().into_iter().flatten() {
        writeln!(
            out,
            "    {}  {}",
            s["title"].as_str().unwrap(),
            s["url"].as_str().unwrap()
        )
        .unwrap();
    }
}

fn forecast_text(out: &mut String, r: &Value) {
    let f = &r["factors"];
    let d = &r["duration"];
    let factor = |key: &str| f[key].as_str().unwrap();
    let percent = |key: &str| 100.0 * r[key].as_f64().unwrap();
    writeln!(
        out,
        "{}  {}  TRL {}  {} trials",
        r["id"].as_str().unwrap(),
        r["name"].as_str().unwrap(),
        r["trl"],
        r["forecast_model"]["trials"]
    )
    .unwrap();
    writeln!(
        out,
        "Model P50 {} [{}, {}]  Editorial P50 {} {}  Difference {:+} years",
        r["model_p50"],
        r["model_p10"],
        r["model_p90"],
        r["editorial_p50"],
        r["year_range"],
        r["delta_p50"].as_i64().unwrap()
    )
    .unwrap();
    writeln!(
        out,
        "By 2035 {:.2}%   By 2050 {:.2}%   {} downstream   {:.2} frontier-years saved",
        percent("p_by_2035"),
        percent("p_by_2050"),
        r["leverage"],
        r["years_saved"].as_f64().unwrap()
    )
    .unwrap();
    writeln!(
        out,
        "Targets  {}\n\n{} factors  {}",
        list(&r["targets"], " · "),
        r["factor_source"].as_str().unwrap(),
        factor("rationale")
    )
    .unwrap();
    writeln!(out, "A  Prerequisites  {}", factor("prereq_readiness")).unwrap();
    for (id, p) in r["binding_probabilities"].as_object().unwrap() {
        writeln!(
            out,
            "   {id} binds in {:.2}% of trials",
            p.as_f64().unwrap() * 100.
        )
        .unwrap();
    }
    writeln!(
        out,
        "B  Feedback  {}  {}  Floor {:.2} years",
        factor("feedback_loop"),
        factor("cycle_time"),
        d["floor_years"].as_f64().unwrap()
    )
    .unwrap();
    writeln!(
        out,
        "C  Capital  {}  ×{}",
        factor("capital"),
        d["capital_multiplier"]
    )
    .unwrap();
    writeln!(
        out,
        "D  AI  {}  {:.2}× speed-up at {}× cognitive speed",
        factor("ai_acceleration"),
        r["amdahl_multiplier"].as_f64().unwrap(),
        r["forecast_model"]["ai_speedup_param"]
    )
    .unwrap();
    if let Some(note) = f["rediscovery"].as_str() {
        writeln!(out, "E  Rediscovery  {note}").unwrap();
    }
    writeln!(
        out,
        "F  Development  {}  ×{}",
        factor("development_signal"),
        d["signal_multiplier"]
    )
    .unwrap();
    let g = &f["scifi_lineage"];
    if g.is_object() {
        writeln!(
            out,
            "G  Fictional provenance  {}, {} ({})  {}",
            g["work"].as_str().unwrap(),
            g["author"].as_str().unwrap(),
            g["year"],
            g["note"].as_str().unwrap()
        )
        .unwrap();
    }
    writeln!(
        out,
        "Baseline {} years   Adjusted standalone median {:.2} years   Log sigma {:.3}",
        d["baseline_years"],
        d["own_median_years"].as_f64().unwrap(),
        d["sigma"].as_f64().unwrap()
    )
    .unwrap();
}

fn human(cmd: &str, report: &Value) -> String {
    let data = &report["data"];
    let mut out = String::new();
    match cmd {
        "simulate" => {
            writeln!(
                out,
                "{} open goals, {} with default factors, {} trials, seed {}",
                data["open"],
                data["defaulted"],
                data["forecast_model"]["trials"],
                data["forecast_model"]["seed_prefix"].as_str().unwrap()
            )
            .unwrap();
            writeln!(out, "\nExpected frontier-years saved if solved today").unwrap();
            for row in data["bottlenecks"].as_array().unwrap().iter().take(10) {
                writeln!(
                    out,
                    "{:8.2} years  {:>3} downstream  {}",
                    row["years_saved"].as_f64().unwrap(),
                    row["leverage"],
                    row["id"].as_str().unwrap()
                )
                .unwrap();
            }
            writeln!(
                out,
                "\nLargest median differences   Model and editorial P50 [P10, P90]"
            )
            .unwrap();
            for id in data["divergences"].as_array().unwrap() {
                let id = id.as_str().unwrap();
                let r = &data["forecasts"][id];
                writeln!(
                    out,
                    "{:+5} yr  {} [{}, {}]  {} {}  {id}",
                    r["delta_p50"].as_i64().unwrap(),
                    r["model_p50"],
                    r["model_p10"],
                    r["model_p90"],
                    r["editorial_p50"],
                    r["year_range"]
                )
                .unwrap();
            }
        }
        "forecast" => forecast_text(&mut out, data),
        "stats" => {
            let t = &data["totals"];
            writeln!(
                out,
                "{} milestones, {} edges, {} roots, maximum depth {}, {} open",
                t["nodes"], t["edges"], t["roots"], t["max_depth"], t["frontier"]
            )
            .unwrap();
            writeln!(out, "Roots  {}", list(&data["roots"], ", ")).unwrap();
            for key in ["by_status", "by_layer"] {
                for (label, count) in t[key].as_object().unwrap() {
                    write!(out, "{label} {count}   ").unwrap();
                }
                out.push('\n');
            }
            for key in ["by_domain", "by_era"] {
                for (id, v) in data[key].as_object().unwrap() {
                    writeln!(
                        out,
                        "{id:<26} {:>4} observed  {:>4} open  {:>4} ready",
                        v["observed"], v["frontier"], v["ready"]
                    )
                    .unwrap();
                }
            }
        }
        "build" => {
            writeln!(
                out,
                "tot {}   {}   {}",
                report["version"].as_str().unwrap(),
                report["as_of"].as_str().unwrap(),
                report["hash"].as_str().unwrap()
            )
            .unwrap();
            for (path, size) in data["bytes"].as_object().unwrap() {
                writeln!(out, "{size:>9} bytes  {path}").unwrap();
            }
        }
        "query" | "frontier" | "bottlenecks" => {
            for row in data.as_array().unwrap() {
                let id = row["id"].as_str().unwrap();
                let name = row["name"].as_str().unwrap();
                match cmd {
                    "bottlenecks" => writeln!(
                        out,
                        "{} downstream  {} immediate  {:.2} years saved  {id}  {name}",
                        row["leverage"],
                        row["immediate"],
                        row["years_saved"].as_f64().unwrap()
                    ),
                    "frontier" => writeln!(
                        out,
                        "{} {}  {}  {id}  {name}  TRL {}\n  Unresolved {}\n  Tests {}",
                        row["year"],
                        row["year_range"],
                        row["layer"].as_str().unwrap(),
                        row["trl"],
                        row["unresolved"],
                        row["targets"]
                    ),
                    _ => writeln!(
                        out,
                        "{}  {}  {id}  {name}",
                        row["year"],
                        row["layer"].as_str().unwrap()
                    ),
                }
                .unwrap();
            }
            if out.is_empty() {
                return "No matches".into();
            }
        }
        "path" => {
            writeln!(out, "{}", list(&data["ids"], " → ")).unwrap();
            edges(&mut out, &data["edges"]);
        }
        "prereqs" | "unlocks" => {
            writeln!(
                out,
                "{}  {} {}",
                data["id"].as_str().unwrap(),
                data["nodes"].as_array().unwrap().len(),
                cmd
            )
            .unwrap();
            edges(&mut out, &data["direct"]);
            if cmd == "unlocks" {
                writeln!(
                    out,
                    "Leverage {}   Immediate unlocks [{}]",
                    data["leverage"],
                    list(&data["immediate_ids"], ", ")
                )
                .unwrap();
            }
            for n in data["nodes"].as_array().unwrap() {
                let path = if n["hard"] == true { "hard" } else { "soft" };
                writeln!(
                    out,
                    "  {path}  {}  {}",
                    n["id"].as_str().unwrap(),
                    n["name"].as_str().unwrap()
                )
                .unwrap();
            }
        }
        "node" => {
            let n = &data["node"];
            let field = |k: &str| n[k].as_str().unwrap_or_default();
            writeln!(
                out,
                "{}  {}  {}
{}  {}  {}  {}  Tier {}  {}  TRL {}",
                field("id"),
                field("name"),
                field("date_label"),
                field("domain"),
                field("kind"),
                field("layer"),
                field("era"),
                n["tier"],
                field("status"),
                n["trl"]
            )
            .unwrap();
            writeln!(
                out,
                "{}
{}",
                field("summary"),
                field("novelty")
            )
            .unwrap();
            if !n["year_range"].is_null() {
                writeln!(out, "Year {}  Range {}", n["year"], n["year_range"]).unwrap();
            }
            for key in ["targets", "bottlenecks"] {
                if n[key].is_array() {
                    writeln!(out, "{key}  {}", list(&n[key], " · ")).unwrap();
                }
            }
            sources(&mut out, &n["sources"]);
            let m = &data["metrics"];
            writeln!(
                out,
                "Depth {}   Ancestors {} ({} hard)   Descendants {} ({} hard)",
                m["depth"],
                m["ancestors"],
                m["hard_ancestors"],
                m["descendants"],
                m["hard_descendants"]
            )
            .unwrap();
            writeln!(
                out,
                "Leverage {}   Immediate unlocks [{}]   Unresolved [{}]",
                m["leverage"],
                list(&data["immediate_ids"], ", "),
                list(&data["unresolved"], ", ")
            )
            .unwrap();
            writeln!(
                out,
                "Critical path  {}",
                list(&data["critical_path"]["ids"], " → ")
            )
            .unwrap();
            edges(&mut out, &data["incoming"]);
            edges(&mut out, &data["outgoing"]);
        }
        _ => unreachable!(),
    }
    out.trim_end().into()
}

pub fn run(base: &Path, args: &[String]) -> (u8, String) {
    let json = args.iter().any(|s| s == "--json");
    let error = |code, msg: String| {
        (
            code,
            if json {
                json!({"error":msg,"exit":code}).to_string()
            } else {
                msg
            },
        )
    };
    if args.iter().any(|s| matches!(s.as_str(), "-h" | "--help")) {
        return (
            0,
            if json {
                json!({"usage":HELP}).to_string()
            } else {
                HELP.into()
            },
        );
    }
    let Some(a) = parse(args) else {
        return error(2, HELP.into());
    };
    let mut d = Diagnostics::default();
    let input = match Input::load(base, &mut d) {
        Ok(v) => v,
        Err(e) => return error(1, e.to_string()),
    };
    // Live checks use UTC. Exported warning totals use the latest source review
    // as their reference so the same inputs always produce the same bytes.
    let today = today();
    let review = if a.cmd == "check" {
        &today
    } else {
        input
            .dates()
            .map(|(_, s)| s)
            .filter(|s| date(s).is_some())
            .max()
            .unwrap_or(&today)
    };
    let edition = validate(&input, a.partial, review, &mut d);
    d.0.sort();
    if a.cmd == "check" || edition.is_none() {
        let nodes: usize = input.files.iter().map(|(_, f)| f.nodes.len()).sum();
        let edges: usize = input.files.iter().map(|(_, f)| f.edges.len()).sum();
        let (domains, errors, warnings) = (input.files.len(), d.count('E'), d.count('W'));
        let output = if json {
            json!({"ok":errors==0,"partial":a.partial,"domains":domains,"nodes":nodes,"edges":edges,"errors":errors,"warnings":warnings,"diagnostics":d.0}).to_string()
        } else {
            let mut msg = String::new();
            for x in d.0 {
                writeln!(msg, "{} [{}] {}", x.location, x.code, x.message).unwrap();
            }
            format!(
                "{msg}{domains}/10 domains, {nodes} nodes, {edges} edges, {errors} errors, {warnings} warnings"
            )
        };
        return (u8::from(errors > 0), output);
    }
    let ed = edition.unwrap();
    let report = if a.stdout {
        ed.tree(&ed.simulate(TRIALS))
    } else if a.cmd == "build" {
        match ed.build(base, a.pretty) {
            Ok(v) => v,
            Err(e) => return error(1, e.to_string()),
        }
    } else {
        match ed.answer(&a) {
            Ok(v) => v,
            Err(msg) => return error(3, msg),
        }
    };
    let output = if !json && !a.stdout {
        human(a.cmd, &report)
    } else if a.pretty {
        serde_json::to_string_pretty(&report).unwrap()
    } else {
        report.to_string()
    };
    (0, output)
}
