use super::{cli, load::*, model::*, validate::*};
use serde_json::{Value, json};
use std::{
    fs,
    path::PathBuf,
    sync::atomic::{AtomicUsize, Ordering},
};

const DATE: &str = "2026-12-22";
fn source() -> Value {
    json!({"title":"Lab report","url":"https://example.org/research","kind":"paper"})
}
fn node(id: &str, domain: &str, year: i32) -> Value {
    let mut n = json!({"id":id,"name":format!("Capability {id}"),"domain":domain,"kind":"process","layer":"L2","tier":1,
        "status":"achieved","trl":9,"year":year,"date_label":year.to_string(),"era":eras(2026).iter().find(|e|e.start<=year&&year<=e.end).unwrap().id,
        "summary":"A milestone","novelty":"An improvement","sources":[source()]});
    if year > 2026 {
        n["status"] = json!("forecast");
        n["trl"] = json!(2);
        n["year_range"] = json!([year - 1, year + 2]);
        n["bottlenecks"] = json!(["Yield"]);
        n["targets"] = json!(["Yield over 50%"]);
    }
    n
}
fn edge(from: &str, to: &str) -> Value {
    json!({"from":from,"to":to,"type":"requires","note":"Needs the previous process","confidence":"projected"})
}
fn domain(id: &str) -> Value {
    json!({"format":"treeof/domain@2","$schema":"../../schema/tree.schema.json","as_of":DATE,
        "domain":{"id":id,"label":id,"description":"Research area"},"nodes":[node(id,id,-10000)],"roots":[id],"edges":[]})
}
fn diamond() -> Value {
    let mut f = domain(DOMAINS[0]);
    f["roots"] = json!(["root"]);
    f["nodes"] = json!([
        node("root", DOMAINS[0], -10000),
        node("bb", DOMAINS[0], 2030),
        node("cc", DOMAINS[0], 2032),
        node("dd", DOMAINS[0], 2032),
        node("aa", DOMAINS[0], 2036)
    ]);
    f["edges"] = json!([
        edge("root", "bb"),
        edge("bb", "cc"),
        edge("bb", "dd"),
        edge("cc", "aa"),
        edge("dd", "aa")
    ]);
    f
}
fn input(f: Value) -> Input {
    Input {
        files: vec![(
            format!("data/domains/{}.json", DOMAINS[0]),
            serde_json::from_value(f).unwrap(),
        )],
        hash: format!("sha256:{}", "01".repeat(32)),
        ..Input::default()
    }
}
fn diagnostics(input: &Input) -> Vec<Diagnostic> {
    let mut d = Diagnostics::default();
    validate(input, true, DATE, &mut d);
    d.0
}
fn check_code(f: Value, code: &str) {
    let d = diagnostics(&input(f));
    assert!(
        d.iter().any(|x| x.code == code),
        "missing {code} in {}",
        json!(d)
    );
}

#[test]
fn domain_size_warning_has_inclusive_bounds() {
    for count in [129, 130, 220, 221] {
        let mut f = domain(DOMAINS[0]);
        for i in 1..count {
            let id = format!("item-{i}");
            f["nodes"]
                .as_array_mut()
                .unwrap()
                .push(node(&id, DOMAINS[0], -10000));
            f["roots"].as_array_mut().unwrap().push(json!(id));
        }
        let warnings = diagnostics(&input(f));
        assert_eq!(
            warnings.iter().any(|d| d.code == "W08"),
            count == 129 || count == 221,
            "{count} nodes"
        );
    }
}

#[test]
fn diamond_counts_distinct_paths_and_immediate_unlocks() {
    for soft in [false, true] {
        let mut f = diamond();
        if soft {
            f["edges"][2]["type"] = json!("enables");
            f["edges"].as_array_mut().unwrap().push(edge("root", "dd"));
        }
        let inp = input(f);
        let e = validate(&inp, true, DATE, &mut Diagnostics::default()).unwrap();
        let g = &e.graph;
        let b = e.metric(g.index["bb"]);
        assert_eq!(b["leverage"], if soft { 2 } else { 3 });
        assert_eq!(b["immediate"], if soft { 1 } else { 2 });
        assert_eq!(e.metric(g.index["cc"])["immediate"], 0);
        assert_eq!(e.metric(g.index["aa"])["depth"], 3);
        assert_eq!(e.metric(g.index["aa"])["critical_parent"], "cc");
        assert_eq!(e.metric(g.index["aa"])["unresolved"], 2);
        assert_eq!(e.bottlenecks(Some(1), &e.simulate(100))[0]["id"], "bb");
        assert_eq!(
            e.ids(&g.shortest(g.index["bb"], g.index["aa"], false).unwrap()),
            ["bb", "cc", "aa"]
        );
        assert_eq!(
            g.shortest(g.index["bb"], g.index["dd"], true).is_none(),
            soft
        );
    }
}

#[test]
fn cycle_reports_only_closed_loop_even_with_smaller_tail() {
    let mut f = diamond();
    for (from, to) in [("cc", "dd"), ("dd", "cc")] {
        let mut e = edge(from, to);
        e["type"] = json!("derives-from");
        f["edges"].as_array_mut().unwrap().push(e);
    }
    let d = diagnostics(&input(f));
    let cycle = d.iter().find(|x| x.code == "E07").unwrap();
    assert_eq!(cycle.message, "cycle cc -> dd -> cc");
    assert!(cycle.location.contains("#/nodes/"));
}

#[test]
fn inversion_and_each_quantile_are_independently_diagnosed() {
    for (path, value, label) in [
        ("/nodes/2/year_range/0", 2028, "P10"),
        ("/nodes/1/year", 2033, "P50"),
        ("/nodes/1/year_range/1", 2035, "P90"),
    ] {
        let mut f = diamond();
        f["nodes"][1]["year_range"] = json!([2029, 2034]);
        *f.pointer_mut(path).unwrap() = json!(value);
        let d = diagnostics(&input(f));
        assert!(!d.iter().any(|x| x.code == "E09"));
        assert!(
            d.iter()
                .any(|x| x.code == "E14" && x.message.contains(label))
        );
        assert_eq!(d.iter().any(|x| x.code == "E06"), label == "P50");
    }
}

#[test]
fn strict_deserialization_and_calendar() {
    for (pointer, value) in [
        ("/nodes/1/targets", Value::Null),
        ("/nodes/0/layer", json!("L6")),
        ("/nodes/0/layer", json!(2)),
        ("/nodes/0/kind", json!("invalid")),
        ("/edges/0/type", json!("depends")),
        ("/nodes/1/year_range", json!([2030])),
        ("/$schema", Value::Null),
    ] {
        let mut f = diamond();
        *f.pointer_mut(pointer).unwrap() = value;
        assert!(serde_json::from_value::<DomainFile>(f).is_err());
    }
    let mut f = diamond();
    f["nodes"][0].as_object_mut().unwrap().remove("layer");
    assert!(serde_json::from_value::<DomainFile>(f).is_err());
    let mut f = diamond();
    f["nodes"][0]["extra"] = json!(true);
    assert!(serde_json::from_value::<DomainFile>(f).is_err());
    assert!(
        serde_json::from_str::<Domain>(r#"{"id":"ab","id":"cd","label":"ok","description":"ok"}"#)
            .is_err()
    );
    for invalid in [
        "2025-02-29",
        "1900-02-29",
        "2024-04-31",
        "2000-00-00",
        "2026-1-01",
        "年年年x",
    ] {
        assert_eq!(date(invalid), None);
    }
    assert_eq!(date("2000-02-29"), Some(2000));
}

#[test]
fn local_invariants_have_actionable_codes() {
    for (pointer, value, code) in [
        ("/nodes/1/targets/0", json!("High yield"), "E01"),
        ("/nodes/1/targets/0", json!("5 grams"), "E01"),
        ("/nodes/1/name", json!("é".repeat(61)), "E01"),
        ("/nodes/1/summary", json!(" trailing "), "E01"),
        (
            "/nodes/0/sources/0/url",
            json!("https://user@example.com"),
            "E01",
        ),
        ("/nodes/0/sources/0/url", json!("http://example.com"), "E01"),
        ("/nodes/0/sources/0/url", json!("https:///"), "E01"),
        ("/nodes/1/trl", json!(4), "E01"),
        ("/nodes/2/id", json!("bb"), "E02"),
        ("/nodes/1/domain", json!(DOMAINS[1]), "E02"),
        ("/roots/0", json!("no-such-root"), "E03"),
        ("/edges/0/from", json!("bb"), "E04"),
        ("/edges/1", edge("bb", "dd"), "E04"),
        ("/nodes/0/era", json!("classical"), "E08"),
        ("/nodes/1/year_range", json!([2031, 2035]), "E09"),
        ("/nodes/1/year_range/0", json!(2026), "E10"),
        ("/roots", json!([]), "E11"),
        ("/edges/0/confidence", json!("documented"), "E12"),
        ("/edges/0/type", json!("enables"), "E13"),
        ("/edges/0/to", json!("root"), "E12"),
        ("/edges/2/to", json!("root"), "E15"),
    ] {
        let mut f = diamond();
        *f.pointer_mut(pointer).unwrap() = value;
        check_code(f, code);
    }
    let mut f = diamond();
    f["nodes"][0]["tier"] = json!(0);
    f["nodes"][0]["sources"][0]["kind"] = json!("encyclopedia");
    check_code(f, "E16");
}

#[test]
fn cross_domain_ownership_partial_references_and_readiness() {
    let mut f = diamond();
    f["edges"][0]["from"] = json!(DOMAINS[1]);
    let mut inp = input(f);
    let d = diagnostics(&inp);
    assert!(d.iter().any(|x| x.code == "I03"));
    assert!(!d.iter().any(|x| x.code.starts_with('E')));
    let mut strict = Diagnostics::default();
    assert!(validate(&inp, false, DATE, &mut strict).is_none());
    assert!(strict.0.iter().any(|x| x.code == "E03"));
    inp.files.push((
        format!("data/domains/{}.json", DOMAINS[1]),
        serde_json::from_value(domain(DOMAINS[1])).unwrap(),
    ));
    let ed = validate(&inp, true, DATE, &mut Diagnostics::default()).unwrap();
    let stats = ed.stats(&ed.simulate(100));
    assert_eq!(stats["cross_domain_edges"][DOMAINS[1]][DOMAINS[0]], 1);
    assert_eq!(stats["by_domain"][DOMAINS[0]]["readiness"], 0.25);
    assert!(stats["by_domain"][DOMAINS[1]]["readiness"].is_null());
    assert_eq!(stats["by_era"]["classical"]["velocity"]["years"], 999);
    let e = inp.files[0].1.edges.remove(0);
    inp.files[1].1.edges.push(e);
    assert!(diagnostics(&inp).iter().any(|x| x.code == "E05"));
}

#[test]
fn all_warnings_nonfatal() {
    let mut f = diamond();
    f["nodes"][0]["layer"] = json!("L3");
    f["as_of"] = json!("2025-12-21");
    f["nodes"][0]["sources"][0]["kind"] = json!("encyclopedia");
    f["nodes"][4]["year_range"] = json!([2033, 2037]);
    f["nodes"].as_array_mut().unwrap().extend([
        node("end", DOMAINS[0], 2040),
        node("unused", DOMAINS[0], -15000),
    ]);
    f["roots"].as_array_mut().unwrap().push(json!("unused"));
    f["edges"]
        .as_array_mut()
        .unwrap()
        .extend([edge("bb", "aa"), edge("aa", "end")]);
    for i in [3, 4, 5] {
        f["edges"][i]["type"] = json!("bottlenecks");
    }
    let d = diagnostics(&input(f));
    assert!(!d.iter().any(|x| x.code.starts_with('E')), "{}", json!(d));
    for i in 1..=9 {
        assert!(
            d.iter().any(|x| x.code == format!("W0{i}")),
            "missing W0{i}"
        );
    }
}

#[test]
fn closures_match_bfs_across_multiple_words() {
    let mut f = domain(DOMAINS[0]);
    for i in 0..130 {
        let id = format!("n{i:03}");
        f["nodes"]
            .as_array_mut()
            .unwrap()
            .push(node(&id, DOMAINS[0], 2040));
        let parent = if i == 0 {
            DOMAINS[0].to_string()
        } else {
            format!("n{:03}", i - 1)
        };
        f["edges"].as_array_mut().unwrap().push(edge(&parent, &id));
        if i >= 9 {
            let mut e = edge(&format!("n{:03}", i - 9), &id);
            e["type"] = json!("enables");
            f["edges"].as_array_mut().unwrap().push(e);
        }
    }
    let inp = input(f);
    let ed = validate(&inp, true, DATE, &mut Diagnostics::default()).unwrap();
    let g = &ed.graph;
    for i in [0, 1, 60, 64, 126, 130] {
        for j in 0..g.nodes.len() {
            for hard in [true, false] {
                let reachable = i != j && g.shortest(i, j, hard).is_some();
                let a = &ed.analysis;
                let (up, down) = if hard {
                    (&a.ancestors.hard, &a.descendants.hard)
                } else {
                    (&a.ancestors.all, &a.descendants.all)
                };
                assert_eq!(up[j].has(i), reachable);
                assert_eq!(down[i].has(j), reachable);
            }
        }
    }
}

struct Fixture(PathBuf);
impl Drop for Fixture {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}
impl Fixture {
    fn new(reverse: bool) -> Self {
        static ID: AtomicUsize = AtomicUsize::new(0);
        let path = std::env::temp_dir().join(format!(
            "tot-{}-{}",
            std::process::id(),
            ID.fetch_add(1, Ordering::Relaxed)
        ));
        fs::create_dir(&path).unwrap();
        let dir = path.join("data/domains");
        fs::create_dir_all(&dir).unwrap();
        let mut ids = DOMAINS;
        if reverse {
            ids.reverse();
        }
        for id in ids {
            let f = if id == DOMAINS[0] {
                diamond()
            } else {
                domain(id)
            };
            fs::write(dir.join(format!("{id}.json")), f.to_string()).unwrap();
        }
        fs::create_dir(path.join("schema")).unwrap();
        fs::write(
            path.join("schema/tree.schema.json"),
            include_bytes!("../schema/tree.schema.json"),
        )
        .unwrap();
        fs::write(path.join(QUOTES),json!({"format":"treeof/quotes@2","as_of":"2025-03-15","quotes":[
            {"id":"lab-quote","text":"Useful words.","author":"A researcher","source":source(),"side":"left"}
        ]}).to_string()).unwrap();
        Self(path)
    }
    fn run(&self, args: &str, status: u8) -> Value {
        let args = format!("{args} --json")
            .split_whitespace()
            .map(str::to_owned)
            .collect::<Vec<_>>();
        let (code, s) = cli::run(&self.0, &args);
        assert_eq!(code, status, "{args:?} {s}");
        let v: Value = serde_json::from_str(&s).unwrap();
        assert!(v.is_object());
        v
    }
}

#[test]
fn layer_counts_and_filters() {
    let fx = Fixture::new(false);
    assert_eq!(
        fx.run("stats", 0)["data"]["totals"]["by_layer"],
        json!({"L0":0,"L1":0,"L2":14,"L3":0,"L4":0,"L5":0})
    );
    assert_eq!(fx.run("query BB --layer L2", 0)["data"][0]["layer"], "L2");
    assert_eq!(fx.run("query --layer L3 BB", 0)["data"], json!([]));
    assert_eq!(
        fx.run("frontier --domain materials-chemistry --layer L2", 0)["data"][0]["layer"],
        "L2"
    );
    assert_eq!(fx.run("frontier --layer L1", 0)["data"], json!([]));
}

#[test]
fn cli_json_and_exit_codes() {
    let fx = Fixture::new(false);
    assert_eq!(fx.run("check", 0)["errors"], 0);
    assert_eq!(fx.run("stats", 0)["data"]["totals"]["nodes"], 14);
    assert_eq!(fx.run("query BB", 0)["data"][0]["id"], "bb");
    assert_eq!(fx.run("query absent", 0)["data"], json!([]));
    assert_eq!(
        fx.run("node aa", 0)["data"]["critical_path"]["ids"],
        json!(["root", "bb", "cc", "aa"])
    );
    assert_eq!(
        fx.run("prereqs aa --hard", 0)["data"]["nodes"]
            .as_array()
            .unwrap()
            .len(),
        4
    );
    assert_eq!(
        fx.run("unlocks bb", 0)["data"]["immediate_ids"],
        json!(["cc", "dd"])
    );
    assert_eq!(fx.run("path root root", 0)["data"]["ids"], json!(["root"]));
    assert_eq!(
        fx.run("path root aa --hard", 0)["data"]["edges"][1]["type"],
        "requires"
    );
    assert_eq!(
        fx.run("frontier --domain materials-chemistry", 0)["data"][0]["year"],
        2030
    );
    assert_eq!(fx.run("bottlenecks --top 1", 0)["data"][0]["leverage"], 3);
    for bad in [
        "query",
        "frontier --layer",
        "frontier --layer L6",
        "query aa --layer 1",
        "query aa --layer L2 --layer L3",
        "stats --layer L1",
        "bottlenecks --top 0",
        "stats --hard",
        "check --stdout",
        "path aa",
        "build --partial",
    ] {
        fx.run(bad, 2);
    }
    for missing in ["path aa bb", "node xyz", "frontier --domain bogus"] {
        fx.run(missing, 3);
    }
    fs::remove_file(fx.0.join(QUOTES)).unwrap();
    assert_eq!(fx.run("build --stdout", 0)["quotes"], json!([]));
    fs::write(fx.0.join("data/domains/energy-climate.json"), "{}").unwrap();
    fx.run("build", 1);
    assert!(!fx.0.join("site").exists());
}

#[test]
fn hash_order_build_manifest_and_report_parity() {
    let fx = Fixture::new(false);
    let other = Fixture::new(true);
    let tree = fx.run("build --stdout --pretty", 0);
    assert!(!fx.0.join("site").exists());
    assert_eq!(tree, other.run("build --stdout", 0));
    assert_eq!(tree["as_of"], "2025-03-15");
    assert_eq!(tree["eras"][9]["start"], 2026);
    assert_eq!(tree["hash"].as_str().unwrap().len(), 71);
    let manifest = fx.run("build", 0);
    let path = fx.0.join("site/tree.json");
    let bytes = fs::read(&path).unwrap();
    assert_eq!(manifest["data"]["bytes"]["site/tree.json"], bytes.len());
    assert_eq!(tree, serde_json::from_slice::<Value>(&bytes).unwrap());
    assert!(!bytes.contains(&b'\n'));
    for cmd in ["stats", "bottlenecks", "frontier"] {
        let file = fs::read(fx.0.join(format!("site/api/v1/{cmd}.json"))).unwrap();
        assert_eq!(
            fx.run(cmd, 0),
            serde_json::from_slice::<Value>(&file).unwrap()
        );
    }
    fx.run("build", 0);
    assert_eq!(fs::read(&path).unwrap(), bytes);
    let q = fx.0.join(QUOTES);
    fs::write(&q, format!("{} ", fs::read_to_string(&q).unwrap())).unwrap();
    assert_ne!(tree["hash"], fx.run("build --stdout", 0)["hash"]);
}

#[test]
fn json_records_and_unit_enums_have_one_wire_shape() {
    let mut f = diamond();
    f["domain"] = json!([DOMAINS[0], "Label", "Description"]);
    assert!(decode::<DomainFile>(&serde_json::to_vec(&f).unwrap()).is_err());
    let mut f = diamond();
    f["nodes"][1]["kind"] = json!({"system":null});
    assert!(decode::<DomainFile>(&serde_json::to_vec(&f).unwrap()).is_err());
    let mut f = diamond();
    f.as_object_mut().unwrap().remove("$schema");
    f["quotes"] = json!([]);
    assert!(decode::<DomainFile>(&serde_json::to_vec(&f).unwrap()).is_ok());
}

#[test]
fn status_boundaries_and_missing_fields() {
    for (status, first, last, index) in [
        ("achieved", 9, 9, 0),
        ("demonstrated", 4, 8, 0),
        ("active-rd", 3, 7, 1),
        ("forecast", 1, 3, 1),
    ] {
        for trl in 0..=10 {
            let mut f = diamond();
            f["nodes"][index]["status"] = json!(status);
            f["nodes"][index]["trl"] = json!(trl);
            assert_eq!(
                diagnostics(&input(f)).iter().any(|x| x.code == "E01"),
                !(first..=last).contains(&trl)
            );
        }
    }
    for field in ["targets", "bottlenecks", "year_range"] {
        let mut f = diamond();
        f["nodes"][1].as_object_mut().unwrap().remove(field);
        check_code(f, "E01");
    }
    for field in ["targets", "bottlenecks"] {
        let mut f = diamond();
        f["nodes"][0][field] = f["nodes"][1][field].clone();
        check_code(f, "E01");
    }
}

#[test]
fn staging_error_keeps_previous_graph_and_unrelated_assets() {
    let fx = Fixture::new(false);
    let site = fx.0.join("site");
    fs::create_dir_all(site.join("api/v1/domains.json")).unwrap();
    for name in ["tree.json", "index.html", "llms.txt"] {
        fs::write(site.join(name), "previous").unwrap();
    }
    fx.run("build", 1);
    for name in ["tree.json", "index.html", "llms.txt"] {
        assert_eq!(fs::read_to_string(site.join(name)).unwrap(), "previous");
    }
    assert!(!site.join("api/v1/stats.json").exists());
    assert_eq!(fs::read_dir(fx.0.join("target")).unwrap().count(), 0);
}

#[test]
fn domain_readiness_uses_external_open_parents() {
    let mut f = domain(DOMAINS[1]);
    let mut late = node("late", DOMAINS[1], 2040);
    late["status"] = json!("active-rd");
    late["trl"] = json!(5);
    f["nodes"]
        .as_array_mut()
        .unwrap()
        .extend([node("early", DOMAINS[1], 2032), late]);
    f["edges"] = json!([edge(DOMAINS[1], "early"), edge("bb", "late")]);
    let mut inp = input(diamond());
    inp.files.push((
        format!("data/domains/{}.json", DOMAINS[1]),
        serde_json::from_value(f).unwrap(),
    ));
    let e = validate(&inp, true, DATE, &mut Diagnostics::default()).unwrap();
    let stats = e.domain_stats();
    assert_eq!(stats[DOMAINS[1]]["readiness"], 0.5);
    assert_eq!(stats[DOMAINS[1]]["median_frontier_trl"], 3.5);
    assert_eq!(
        e.frontier(Some(DOMAINS[1]), None, None, None)[1]["unresolved"],
        json!(["bb"])
    );
    assert_eq!(
        e.bottlenecks(Some(1), &e.simulate(100))[0]["immediate_ids"],
        json!(["cc", "dd", "late"])
    );
}

fn authored_factors() -> Value {
    json!({
        "prereq_readiness":"partial", "feedback_loop":"megaproject-regulatory",
        "cycle_time":"2-4 years; 5-year follow-up", "capital":"well-funded",
        "ai_acceleration":"low", "development_signal":"active-pilots",
        "rediscovery":"An earlier prototype supplied field data.",
        "scifi_lineage":{"work":"A story","author":"A writer","year":1955,"note":"Described the idea."},
        "rationale":"Recordings must last five years."
    })
}

#[test]
fn forecast_wire_format_and_status_rules() {
    let mut f = diamond();
    f["nodes"][0]["rediscovery"] = json!("Revived in a later application.");
    f["nodes"][1]["forecast"] = authored_factors();
    let decoded = decode::<DomainFile>(&serde_json::to_vec(&f).unwrap()).unwrap();
    assert_eq!(json!(decoded), f);
    assert!(
        !diagnostics(&input(f.clone()))
            .iter()
            .any(|d| d.code == "E01")
    );
    for (path, value) in [
        ("/nodes/0/rediscovery", Value::Null),
        ("/nodes/1/forecast", Value::Null),
        ("/nodes/1/forecast/scifi_lineage", Value::Null),
        ("/nodes/1/forecast/rediscovery", Value::Null),
        ("/nodes/1/forecast/feedback_loop", json!("hardware")),
        ("/nodes/1/forecast/prereq_readiness", json!("missing_core")),
    ] {
        let mut bad = f.clone();
        *bad.pointer_mut(path).unwrap() = value;
        assert!(
            decode::<DomainFile>(&serde_json::to_vec(&bad).unwrap()).is_err(),
            "{path}"
        );
    }
    for path in ["/nodes/1/forecast", "/nodes/1/forecast/scifi_lineage"] {
        let mut bad = f.clone();
        bad.pointer_mut(path).unwrap()["extra"] = json!(true);
        assert!(serde_json::from_value::<DomainFile>(bad).is_err());
    }
    f["nodes"][0]["forecast"] = authored_factors();
    check_code(f.clone(), "E01");
    f["nodes"][0]["status"] = json!("demonstrated");
    f["nodes"][0]["trl"] = json!(8);
    for (status, trl) in [("active-rd", 5), ("forecast", 2)] {
        let mut case = f.clone();
        case["nodes"][1]["status"] = json!(status);
        case["nodes"][1]["trl"] = json!(trl);
        assert!(
            !diagnostics(&input(case.clone()))
                .iter()
                .any(|d| d.code == "E01")
        );
        case["nodes"][1]["rediscovery"] = json!("Misplaced note");
        check_code(case, "E01");
    }
}

#[test]
fn forecast_text_and_lineage_bounds() {
    let mut f = diamond();
    f["nodes"][1]["forecast"] = authored_factors();
    f["nodes"][0]["rediscovery"] = json!("Prior art");
    for (path, limit) in [
        ("/nodes/0/rediscovery", 200),
        ("/nodes/1/forecast/rediscovery", 200),
        ("/nodes/1/forecast/cycle_time", 40),
        ("/nodes/1/forecast/rationale", 260),
        ("/nodes/1/forecast/scifi_lineage/work", 160),
        ("/nodes/1/forecast/scifi_lineage/author", 80),
        ("/nodes/1/forecast/scifi_lineage/note", 160),
    ] {
        let mut case = f.clone();
        *case.pointer_mut(path).unwrap() = json!("é".repeat(limit));
        assert!(
            !diagnostics(&input(case.clone()))
                .iter()
                .any(|d| d.code == "E01")
        );
        for bad in [
            json!(""),
            json!(" leading"),
            json!("trailing "),
            json!("é".repeat(limit + 1)),
        ] {
            *case.pointer_mut(path).unwrap() = bad;
            check_code(case.clone(), "E01");
        }
    }
    for y in [-4_000_001, 0, 2301] {
        f["nodes"][1]["forecast"]["scifi_lineage"]["year"] = json!(y);
        check_code(f.clone(), "E01");
    }
}

fn simulation(f: Value) -> Value {
    let inp = input(f);
    let ed = validate(&inp, true, DATE, &mut Diagnostics::default()).unwrap();
    ed.simulate(crate::forecast::TRIALS).report(None)
}

#[test]
fn merge_delays_child_and_counterfactual_reuses_draws() {
    let mut f = diamond();
    let both = simulation(f.clone());
    let rows = &both["forecasts"];
    assert_eq!(rows["bb"]["leverage"], 3);
    assert!(rows["bb"]["years_saved"].as_f64().unwrap() > 0.);
    assert_eq!(rows["aa"]["years_saved"], 0.);
    assert_eq!(rows["cc"]["binding_prereq"], "bb");
    assert_eq!(rows["cc"]["binding_prob"], 1.);
    let p = rows["aa"]["binding_prob"].as_f64().unwrap();
    assert!((0.5..0.56).contains(&p));
    assert_eq!(
        rows["aa"]["binding_probabilities"]
            .as_object()
            .unwrap()
            .len(),
        2
    );
    f["edges"][4]["type"] = json!("enables");
    let one = simulation(f.clone());
    let child = &one["forecasts"]["aa"];
    assert!(rows["aa"]["model_p50"].as_i64() > child["model_p50"].as_i64());
    assert_eq!(child["binding_prereq"], "cc");
    assert_eq!(child["binding_prob"], 1.);
    assert_eq!(one["forecasts"]["dd"]["years_saved"], 0.);
    // An absolute floor that binds in every draw removes all benefit.
    f["nodes"][4]["targets"] = json!(["Observe for 300 years"]);
    let blocked = simulation(f);
    assert_eq!(blocked["forecasts"]["aa"]["model_p10"], 2300);
    assert_eq!(blocked["forecasts"]["cc"]["years_saved"], 0.);
}

#[test]
fn amdahl_compresses_work_but_cannot_shorten_observation() {
    let mut f = diamond();
    f["nodes"][1]["forecast"] = authored_factors();
    let mut last_median = 2300;
    let mut last_speedup = 1.;
    for ai in ["low", "moderate", "high", "transformative"] {
        f["nodes"][1]["forecast"]["ai_acceleration"] = json!(ai);
        let report = simulation(f.clone());
        let row = &report["forecasts"]["bb"];
        let median = row["model_p50"].as_i64().unwrap();
        let speedup = row["amdahl_multiplier"].as_f64().unwrap();
        assert!(last_median > median && speedup > last_speedup);
        assert_eq!(row["duration"]["floor_years"], 5.);
        last_median = median;
        last_speedup = speedup;
    }
    let n = &mut f["nodes"][1];
    n["status"] = json!("active-rd");
    n["trl"] = json!(7);
    n["forecast"]["capital"] = json!("megacap");
    n["forecast"]["feedback_loop"] = json!("digital-instant");
    assert_eq!(simulation(f.clone())["forecasts"]["bb"]["model_p50"], 2031);
    f["nodes"][1]["targets"] = json!([
        "Mortality at 10 years",
        "Efficiency over 25 years by accelerated tests",
        "Ship within 20 years"
    ]);
    let r = simulation(f.clone());
    assert_eq!(r["forecasts"]["bb"]["model_p10"], 2036);
    assert_eq!(r["forecasts"]["bb"]["p_by_2035"], 0.);
    f["nodes"][1]["forecast"]["cycle_time"] = json!("5-15 years");
    f["nodes"][1]["targets"] = json!([
        "Each question open ≥ 25 years",
        "Storage expected to last ≥ 1,000 years"
    ]);
    assert_eq!(
        simulation(f)["forecasts"]["bb"]["duration"]["floor_years"],
        0.
    );
}

#[test]
fn discharge_test_needs_both_cycle_count_and_rated_duration() {
    let mut f = diamond();
    let n = &mut f["nodes"][1];
    n["forecast"] = authored_factors();
    n["forecast"]["cycle_time"] = json!("12-24 months; 1,000-cycle test");
    n["targets"] = json!(["≥ 40% round-trip efficiency after ≥ 1,000 cycles"]);
    assert_eq!(
        simulation(f.clone())["forecasts"]["bb"]["duration"]["floor_years"],
        0.
    );
    f["nodes"][1]["targets"]
        .as_array_mut()
        .unwrap()
        .push(json!("Systems of ≥ 100 hours’ duration"));
    let r = simulation(f.clone());
    let row = &r["forecasts"]["bb"];
    assert_eq!(row["duration"]["floor_years"], 100_000. / 8760.);
    assert!(row["model_p10"].as_i64().unwrap() >= 2038);
    f["nodes"][1]["forecast"]["cycle_time"] = json!("12-24 months");
    assert_eq!(
        simulation(f)["forecasts"]["bb"]["duration"]["floor_years"],
        0.
    );
}

#[test]
fn service_observation_follows_placement_and_preserves_spread() {
    let mut f = diamond();
    let n = &mut f["nodes"][1];
    n["status"] = json!("active-rd");
    n["trl"] = json!(6);
    n["forecast"] = authored_factors();
    n["forecast"]["feedback_loop"] = json!("hardware-fab");
    n["forecast"]["capital"] = json!("underfunded");
    n["forecast"]["ai_acceleration"] = json!("moderate");
    n["forecast"]["cycle_time"] = json!("3-12 months; 10 years in service");
    n["forecast"]["rationale"] = json!("Concrete placed in 2027 qualifies no earlier than 2037.");
    n["targets"] = json!(["Cracks sealed after ≥ 10 years in service"]);
    let r = simulation(f.clone());
    let row = &r["forecasts"]["bb"];
    assert_eq!(row["duration"]["floor_years"], 11.);
    let year = |q: &str| row[q].as_i64().unwrap();
    assert!(year("model_p10") >= 2037);
    assert!(year("model_p10") < year("model_p50"));
    assert!(year("model_p50") < year("model_p90"));
    f["nodes"][1]["forecast"]["rationale"] = json!("Existing cohort placed in 2024.");
    assert_eq!(
        simulation(f)["forecasts"]["bb"]["duration"]["floor_years"],
        8.
    );
}

#[test]
fn science_data_collection_cannot_precede_launch() {
    let mut f = diamond();
    let n = &mut f["nodes"][1];
    n["status"] = json!("active-rd");
    n["trl"] = json!(5);
    n["forecast"] = authored_factors();
    n["forecast"]["cycle_time"] = json!("5-15 years");
    n["forecast"]["rationale"] = json!("The planned launch around 2037 precedes data collection.");
    n["targets"] = json!(["≥ 12 months of millihertz-band science data from ≥ 3 spacecraft"]);
    let r = simulation(f.clone());
    let row = &r["forecasts"]["bb"];
    assert_eq!(row["duration"]["floor_years"], 12.);
    assert_eq!(row["model_p10"], 2038);
    assert_eq!(row["p_by_2035"], 0.);
    f["nodes"][1]["forecast"]["rationale"] = json!("Costs use constant 2037 dollars.");
    assert_eq!(
        simulation(f)["forecasts"]["bb"]["duration"]["floor_years"],
        1.
    );
}

#[test]
fn forecast_cli_artifacts_and_repeatability() {
    let fx = Fixture::new(false);
    let path = fx.0.join(format!("data/domains/{}.json", DOMAINS[0]));
    let mut f = diamond();
    f["nodes"][1]["forecast"] = authored_factors();
    fs::write(path, f.to_string()).unwrap();
    let report = fx.run("simulate", 0);
    let data = &report["data"];
    assert_eq!(data["open"], 4);
    assert_eq!(data["defaulted"], 3);
    assert_eq!(data["forecast_model"]["trials"], 4000);
    assert_eq!(
        fx.run("simulate --domain energy-climate", 0)["data"]["open"],
        0
    );
    let row = &fx.run("forecast bb --trials 12", 0)["data"];
    assert_eq!(row["forecast_model"]["trials"], 12);
    assert_eq!(row["factors"], authored_factors());
    let filtered = fx.run(
        "frontier --feedback-loop megaproject-regulatory --ai-accel low",
        0,
    );
    assert_eq!(filtered["data"].as_array().unwrap().len(), 1);
    assert_eq!(filtered["data"][0]["id"], "bb");
    for bad in [
        "forecast bb --trials 0",
        "simulate --trials -1",
        "simulate --trials abc",
        "frontier --feedback-loop fast",
        "frontier --ai-accel fast",
    ] {
        fx.run(bad, 2);
    }
    for missing in ["forecast root", "forecast xyz", "simulate --domain unknown"] {
        fx.run(missing, 3);
    }
    let artifact = fx.0.join("site/api/v1/forecasts.json");
    fx.run("build", 0);
    let first = fs::read(&artifact).unwrap();
    assert_eq!(serde_json::from_slice::<Value>(&first).unwrap(), report);
    fx.run("build", 0);
    assert_eq!(first, fs::read(&artifact).unwrap());
    let tree = fx.run("build --stdout", 0);
    assert_eq!(tree["stats"]["forecast_model"], data["forecast_model"]);
    for (id, estimate) in tree["stats"]["forecasts"].as_object().unwrap() {
        let fields = estimate.as_object().unwrap();
        assert_eq!(fields.len(), 10);
        for (key, v) in fields {
            assert_eq!(v, &data["forecasts"][id][key]);
        }
    }
}

#[test]
fn solving_a_shared_parent_counts_each_descendant_once() {
    // A fixed 10-year wait on bb delays both branches and the join equally.
    // The common draws must cancel even with a single trial.
    let mut f = diamond();
    for n in &mut f["nodes"].as_array_mut().unwrap()[1..] {
        n["status"] = json!("active-rd");
        n["trl"] = json!(7);
        n["forecast"] = authored_factors();
        n["forecast"]["feedback_loop"] = json!("digital-instant");
        n["forecast"]["cycle_time"] = json!("seconds");
        n["forecast"]["ai_acceleration"] = json!("transformative");
    }
    f["nodes"][1]["targets"] = json!(["Measure 100 samples after ten years in service"]);
    let inp = input(f);
    let ed = validate(&inp, true, DATE, &mut Diagnostics::default()).unwrap();
    let sim = ed.simulate(1);
    assert!((sim.rows["bb"].estimate.years_saved - 30.).abs() < 1e-9);
}

#[test]
fn rediscovery_tightens_spread_and_lineage_only_describes_provenance() {
    let mut f = diamond();
    f["nodes"][1]["forecast"] = authored_factors();
    let both = simulation(f.clone());
    f["nodes"][1]["forecast"]
        .as_object_mut()
        .unwrap()
        .remove("scifi_lineage");
    let no_lineage = simulation(f.clone());
    let mut expected = both.clone();
    expected["forecasts"]["bb"]["factors"]
        .as_object_mut()
        .unwrap()
        .remove("scifi_lineage");
    assert_eq!(expected, no_lineage);
    f["nodes"][1]["forecast"]
        .as_object_mut()
        .unwrap()
        .remove("rediscovery");
    let neither = simulation(f);
    let duration = &neither["forecasts"]["bb"]["duration"];
    let prior = &both["forecasts"]["bb"]["duration"];
    assert_eq!(duration["own_median_years"], prior["own_median_years"]);
    assert_eq!(
        duration["sigma"].as_f64().unwrap() * 0.92,
        prior["sigma"].as_f64().unwrap()
    );
}
