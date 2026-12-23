use crate::{graph::*, load::*, model::*};
use std::{
    collections::{BTreeMap, BTreeSet},
    time::{SystemTime, UNIX_EPOCH},
};
use url::Url;

fn days(year: i32, month: i32) -> i32 {
    match month {
        2 if year % 4 == 0 && (year % 100 != 0 || year % 400 == 0) => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        1..=12 => 31,
        _ => 0,
    }
}

pub fn date(s: &str) -> Option<i32> {
    if s.len() != 10
        || !s.bytes().enumerate().all(|(i, b)| {
            if i == 4 || i == 7 {
                b == b'-'
            } else {
                b.is_ascii_digit()
            }
        })
    {
        return None;
    }
    let year = s[..4].parse().ok()?;
    let month = s[5..7].parse().ok()?;
    let day = s[8..].parse().ok()?;
    (year > 0 && (1..=days(year, month)).contains(&day)).then_some(year)
}

pub fn today() -> String {
    let mut left = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
        / 86400;
    let (mut y, mut m) = (1970, 1);
    while left >= days(y, m) as u64 {
        left -= days(y, m) as u64;
        m += 1;
        if m > 12 {
            y += 1;
            m = 1;
        }
    }
    format!("{y:04}-{m:02}-{:02}", left + 1)
}

fn year(y: i32) -> bool {
    (-4_000_000..=2300).contains(&y) && y != 0
}
fn slug(s: &str) -> bool {
    (2..=48).contains(&s.len())
        && s.split('-').all(|part| {
            !part.is_empty()
                && part
                    .bytes()
                    .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit())
        })
}
fn text(s: &str, max: usize) -> bool {
    !s.is_empty()
        && s.trim() == s
        && s.chars().count() <= max
        && !s.contains(['\n', '\r', '\u{2028}', '\u{2029}'])
}
fn distinct<T: PartialEq>(v: &[T]) -> bool {
    (1..=5).contains(&v.len()) && v.iter().enumerate().all(|(i, x)| !v[..i].contains(x))
}
fn https(s: &str) -> bool {
    s.strip_prefix("https://").is_some_and(|tail| {
        let host = tail.split(['/', '?', '#']).next().unwrap_or_default();
        !host.is_empty() && !host.contains('@')
    }) && !s.contains(|c: char| c.is_whitespace() || c.is_control() || c == '\\')
        && Url::parse(s)
            .is_ok_and(|u| u.has_host() && u.username().is_empty() && u.password().is_none())
}

impl Diagnostics {
    fn shape(&mut self, at: &str, valid: bool, why: &str) {
        if !valid {
            self.add(at, "E01", why);
        }
    }
    fn source(&mut self, at: &str, s: &Source) {
        self.shape(
            at,
            text(&s.title, 140),
            "expected trimmed source title of 1–140 characters",
        );
        self.shape(
            at,
            https(&s.url),
            "expected absolute HTTPS source URL without credentials or whitespace",
        );
    }
    fn sources(&mut self, at: &str, sources: &[Source]) {
        self.shape(at, distinct(sources), "expected 1–5 distinct sources");
        for (i, s) in sources.iter().enumerate() {
            self.source(&format!("{at}/sources/{i}"), s);
        }
    }
    fn quotes(&mut self, path: &str, quotes: &[Quote]) {
        for (i, q) in quotes.iter().enumerate() {
            let at = format!("{path}#/quotes/{i}");
            self.shape(&at, slug(&q.id), "invalid quote id");
            self.shape(
                &at,
                text(&q.text, 360) && text(&q.author, 80),
                "expected trimmed quote (1–360) and author (1–80)",
            );
            self.shape(&at, q.year.is_none_or(year), "invalid quote year");
            self.source(&format!("{at}/source"), &q.source);
        }
    }
    fn forecast(&mut self, at: &str, n: &Node) {
        if let Some(note) = &n.rediscovery {
            self.shape(at, !n.open(), "open nodes must use forecast.rediscovery");
            self.shape(
                at,
                text(note, 200),
                "expected trimmed rediscovery of 1–200 characters",
            );
        }
        let Some(f) = &n.forecast else { return };
        self.shape(
            at,
            n.status != Status::Achieved,
            "achieved node cannot have forecast",
        );
        let at = &format!("{at}/forecast");
        self.shape(
            at,
            text(&f.cycle_time, 40),
            "expected trimmed cycle_time of 1–40 characters",
        );
        self.shape(
            at,
            text(&f.rationale, 260),
            "expected trimmed rationale of 1–260 characters",
        );
        if let Some(note) = &f.rediscovery {
            self.shape(
                at,
                text(note, 200),
                "expected trimmed rediscovery of 1–200 characters",
            );
        }
        if let Some(g) = &f.scifi_lineage {
            let at = &format!("{at}/scifi_lineage");
            self.shape(
                at,
                text(&g.work, 160),
                "expected trimmed work of 1–160 characters",
            );
            self.shape(
                at,
                text(&g.author, 80),
                "expected trimmed author of 1–80 characters",
            );
            self.shape(at, year(g.year), "invalid lineage year");
            self.shape(
                at,
                text(&g.note, 160),
                "expected trimmed note of 1–160 characters",
            );
        }
    }
    fn node(&mut self, at: &str, n: &Node, now: i32, eras: &[Era]) {
        self.shape(
            at,
            slug(&n.id) && n.subdomain.as_deref().is_none_or(slug),
            "invalid id or subdomain slug",
        );
        // Layer is authored. Exceptions to the usual kind are valid (docs/levels.md).
        let usual = match n.kind {
            Kind::Theory => n.layer == Layer::L0,
            Kind::Material => n.layer == Layer::L1,
            Kind::Technique | Kind::Process | Kind::Protocol => n.layer == Layer::L2,
            Kind::Standard => matches!(n.layer, Layer::L0 | Layer::L2),
            Kind::Device => matches!(n.layer, Layer::L2 | Layer::L3),
            Kind::System => matches!(n.layer, Layer::L3 | Layer::L4 | Layer::L5),
        };
        if !usual {
            self.add(
                at,
                "W09",
                format!("{} has atypical layer {:?} for its kind", n.id, n.layer),
            );
        }
        self.shape(at, n.tier <= 2, "tier must be 0, 1 or 2");
        for (key, value, max) in [
            ("name", &n.name, 60),
            ("summary", &n.summary, 280),
            ("novelty", &n.novelty, 200),
            ("date_label", &n.date_label, 48),
        ] {
            if !text(value, max) {
                self.add(
                    at,
                    "E01",
                    format!("expected trimmed {key} of 1–{max} characters"),
                );
            }
        }
        self.forecast(at, n);
        self.sources(at, &n.sources);
        if n.sources.iter().all(|s| s.kind == SourceKind::Encyclopedia) {
            self.add(
                at,
                if n.tier == 0 { "E16" } else { "W02" },
                "no non-encyclopedia source",
            );
        }
        let valid = match n.status {
            Status::Achieved => n.trl == 9 && n.targets.is_none() && n.bottlenecks.is_none(),
            Status::Demonstrated => (4..=8).contains(&n.trl),
            Status::ActiveRd => (3..=7).contains(&n.trl),
            Status::Forecast => (1..=3).contains(&n.trl),
        };
        self.shape(
            at,
            valid,
            "status conflicts with TRL or achieved node has open tasks",
        );
        if let Some(v) = &n.bottlenecks {
            self.shape(
                at,
                distinct(v) && v.iter().all(|s| text(s, 140)),
                "expected 1–5 distinct trimmed bottlenecks of 1–140 characters",
            );
        }
        if let Some(v) = &n.targets {
            let valid = distinct(v)
                && v.iter().all(|s| {
                    text(s, 180) && s.chars().count() >= 8 && s.bytes().any(|b| b.is_ascii_digit())
                });
            self.shape(at,valid,"expected 1–5 distinct trimmed targets of 8–180 characters, each containing a digit");
        }
        self.shape(at, year(n.year), "invalid year");
        self.shape(
            at,
            eras.iter().any(|e| e.id == n.era)
                && n.open() == matches!(n.era.as_str(), "near-frontier" | "deep-frontier"),
            "invalid era for status",
        );
        if !eras
            .iter()
            .any(|e| e.id == n.era && (e.start..=e.end).contains(&n.year))
        {
            self.add(
                at,
                "E08",
                format!("era {} does not contain {}", n.era, n.year),
            );
        }
        if n.open() {
            self.shape(
                at,
                n.year_range.is_some() && n.targets.is_some() && n.bottlenecks.is_some(),
                "open milestone requires year_range, targets and bottlenecks",
            );
        } else if n.year > now {
            self.add(at, "E10", format!("past milestone dated after {now}"));
        }
        if let Some([lo, hi]) = n.year_range {
            self.shape(at, year(lo) && year(hi), "invalid year_range endpoints");
            if !(lo..=hi).contains(&n.year) {
                self.add(at, "E09", "year outside year_range");
            }
            if n.open() {
                if lo <= now {
                    self.add(at, "E10", format!("P10 must follow {now}"));
                }
                if i64::from(hi) + i64::from(lo) < 2 * i64::from(n.year) {
                    self.add(at, "W06", "P90 − P50 shorter than P50 − P10");
                }
            }
        }
    }

    fn edge(&mut self, at: &str, e: &Edge, a: Option<&Node>, b: Option<&Node>, domain: &str) {
        self.shape(at, slug(&e.from) && slug(&e.to), "invalid endpoint slug");
        self.shape(
            at,
            text(&e.note, 180),
            "expected trimmed note of 1–180 characters",
        );
        if let Some(s) = &e.sources {
            self.sources(at, s);
        }
        if e.confidence == Confidence::Documented && e.sources.as_ref().is_none_or(Vec::is_empty) {
            self.add(at, "E12", "documented edge requires sources");
        }
        let Some(b) = b else { return };
        if b.domain != domain {
            self.add(at, "E05", format!("edge belongs in {}.json", b.domain));
        }
        if b.open() != (e.confidence == Confidence::Projected) {
            self.add(
                at,
                "E12",
                "projected confidence required exactly for future targets",
            );
        }
        let Some(a) = a else { return };
        if a.year > b.year {
            self.add(
                at,
                "E06",
                format!("{} ({}) follows {} ({})", a.id, a.year, b.id, b.year),
            );
        }
        if a.open() && !b.open() {
            self.add(at, "E15", "future prerequisite of past milestone");
        }
        if a.open() && b.open() && e.hard() {
            for (label, x, y) in [
                (
                    "P10",
                    a.year_range.map(|r| r[0]),
                    b.year_range.map(|r| r[0]),
                ),
                ("P50", Some(a.year), Some(b.year)),
                (
                    "P90",
                    a.year_range.map(|r| r[1]),
                    b.year_range.map(|r| r[1]),
                ),
            ] {
                if let (Some(x), Some(y)) = (x, y)
                    && x > y
                {
                    self.add(
                        at,
                        "E14",
                        format!("{label} decreases from {} ({x}) to {} ({y})", a.id, b.id),
                    );
                }
            }
        }
    }
}

pub struct Edition<'a> {
    pub input: &'a Input,
    pub as_of: &'a str,
    pub eras: [Era; 11],
    pub graph: Graph<'a>,
    pub analysis: Analysis,
    pub warnings: usize,
}

pub fn validate<'a>(
    input: &'a Input,
    partial: bool,
    review: &'a str,
    d: &mut Diagnostics,
) -> Option<Edition<'a>> {
    let mut as_of = None;
    for (path, s) in input.dates() {
        let at = format!("{path}#/as_of");
        if let Some(y) = date(s) {
            as_of = Some(as_of.map_or(s, |prior: &str| prior.min(s)));
            if format!("{:04}{}", y + 1, &s[4..]).as_str() < review {
                d.add(&at, "W07", "review date over 12 months old");
            }
        } else {
            d.add(&at, "E01", "invalid ISO calendar date");
        }
    }
    let as_of = as_of.unwrap_or(review);
    let now = date(as_of).unwrap();
    let eras = eras(now);
    if eras
        .iter()
        .any(|e| e.start > e.end || !year(e.start) || !year(e.end))
    {
        d.add(
            "data",
            "E08",
            format!("earliest review year {now} cannot define eleven nonempty eras"),
        );
    }
    let missing = if partial { "I01" } else { "E01" };
    let mut domains = BTreeSet::new();
    let mut records = BTreeMap::new();
    let mut roots = BTreeSet::new();
    if let Some(q) = &input.quotes {
        d.shape(
            QUOTES,
            q.format == "treeof/quotes@2",
            "expected treeof/quotes@2",
        );
        d.quotes(QUOTES, &q.quotes);
    }
    for (path, f) in &input.files {
        let dom = &f.domain;
        d.shape(
            path,
            f.format == "treeof/domain@2",
            "expected treeof/domain@2",
        );
        d.shape(
            path,
            DOMAINS.contains(&dom.id.as_str()) && domains.insert(dom.id.as_str()),
            "unknown or duplicate domain",
        );
        if path != &format!("data/domains/{}.json", dom.id) {
            d.add(path, "E02", "filename must match domain.id");
        }
        d.shape(
            path,
            text(&dom.label, 40) && text(&dom.description, 200),
            "expected trimmed domain label (1–40) and description (1–200)",
        );
        d.shape(path, !f.nodes.is_empty(), "domain has no nodes");
        if !(180..=350).contains(&f.nodes.len()) {
            d.add(
                path,
                "W08",
                format!("{} nodes outside 180–350", f.nodes.len()),
            );
        }
        if let Some(quotes) = &f.quotes {
            d.quotes(path, quotes);
        }
        let mut local = BTreeSet::new();
        for (i, n) in f.nodes.iter().enumerate() {
            let at = format!("{path}#/nodes/{i}");
            local.insert(&n.id);
            if n.domain != dom.id {
                d.add(&at, "E02", format!("{} belongs to {}", n.id, n.domain));
            }
            d.node(&at, n, now, &eras);
            if let Some((_, prior)) = records.insert(&n.id, (n, at.clone())) {
                d.add(&at, "E02", format!("duplicate {} also at {prior}", n.id));
            }
        }
        for (i, id) in f.roots.iter().enumerate() {
            let at = format!("{path}#/roots/{i}");
            d.shape(
                &at,
                slug(id) && roots.insert(id),
                "invalid or duplicate root",
            );
            if !local.contains(id) {
                d.add(&at, "E03", format!("root {id} missing in this file"));
            }
        }
    }
    for id in DOMAINS {
        if !domains.contains(id) {
            d.add("data/domains", missing, format!("missing {id}.json"));
        }
    }
    let (nodes, locations): (Vec<_>, Vec<_>) = records.into_values().unzip();
    let mut g = Graph::new(nodes);
    let mut incoming = vec![0; g.nodes.len()];
    let mut bottlenecks = incoming.clone();
    let mut pending = vec![false; g.nodes.len()];
    let mut pairs = BTreeMap::new();
    for (path, f) in &input.files {
        for (i, e) in f.edges.iter().enumerate() {
            let at = format!("{path}#/edges/{i}");
            if let Some(prior) = pairs.insert((&e.from, &e.to), at.clone()) {
                d.add(&at, "E04", format!("duplicate edge also at {prior}"));
            }
            if e.from == e.to {
                d.add(&at, "E04", "self edge");
            }
            let a = g.index.get(e.from.as_str()).copied();
            let b = g.index.get(e.to.as_str()).copied();
            d.edge(
                &at,
                e,
                a.map(|j| g.nodes[j]),
                b.map(|j| g.nodes[j]),
                &f.domain.id,
            );
            for (field, id, j) in [("from", &e.from, a), ("to", &e.to, b)] {
                if j.is_none() {
                    d.add(
                        &format!("{at}/{field}"),
                        if partial { "I03" } else { "E03" },
                        format!("unknown endpoint {id}"),
                    );
                }
            }
            if let Some(b) = b {
                incoming[b] += 1;
                bottlenecks[b] += usize::from(e.kind == Relation::Bottlenecks);
                if let Some(a) = a {
                    g.edges.insert((a, b), e);
                } else if partial && e.hard() {
                    pending[b] = true;
                }
            }
        }
    }
    let cycle = g.sort().err();
    for (i, n) in g.nodes.iter().enumerate() {
        let at = &locations[i];
        let root = roots.contains(&n.id);
        if (incoming[i] == 0) != root || (root && n.era != "paleolithic") {
            d.add(
                at,
                "E11",
                format!(
                    "{} must have incoming edges or be a declared Paleolithic root, exclusively",
                    n.id
                ),
            );
        }
        if !n.open() && n.year < 2010 && g.children[i].is_empty() {
            d.add(at, "W01", format!("{} has no outgoing edges", n.id));
        }
        if incoming[i] > 6 || bottlenecks[i] > 2 {
            d.add(
                at,
                "W03",
                format!(
                    "{} incoming edges, {} bottlenecks",
                    incoming[i], bottlenecks[i]
                ),
            );
        }
    }
    if let Some(cycle) = cycle {
        let ids = cycle
            .iter()
            .map(|&i| g.id(i))
            .collect::<Vec<_>>()
            .join(" -> ");
        d.add(&locations[cycle[0]], "E07", format!("cycle {ids}"));
        return None;
    }
    let analysis = Analysis::new(&g);
    let mut grounded = vec![false; g.nodes.len()];
    let mut run = vec![0; g.nodes.len()];
    for &i in &g.order {
        let n = g.nodes[i];
        let hard: Vec<_> = g.parents[i]
            .iter()
            .copied()
            .filter(|&p| g.hard(p, i))
            .collect();
        grounded[i] = !n.open() || pending[i] || hard.iter().any(|&p| grounded[p]);
        if !grounded[i] {
            d.add(
                &locations[i],
                "E13",
                format!("{} lacks a hard path to a past milestone", n.id),
            );
        }
        for &p in &hard {
            if hard.iter().any(|&q| analysis.ancestors.hard[q].has(p)) {
                d.add(
                    &pairs[&(&g.nodes[p].id, &n.id)],
                    "W04",
                    format!("redundant hard edge {} -> {}", g.id(p), n.id),
                );
            }
        }
        if n.status == Status::Forecast {
            run[i] = 1 + g.parents[i].iter().map(|&p| run[p]).max().unwrap_or(0);
            if run[i] > 3 {
                d.add(
                    &locations[i],
                    "W05",
                    format!("{} consecutive forecasts", run[i]),
                );
            }
        }
    }
    if d.count('E') > 0 {
        return None;
    }
    Some(Edition {
        input,
        as_of,
        eras,
        graph: g,
        analysis,
        warnings: d.count('W'),
    })
}
