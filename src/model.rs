use serde::{Deserialize, Deserializer, Serialize};

pub const DOMAINS: [&str; 10] = [
    "materials-chemistry",
    "energy-climate",
    "biology-medicine",
    "agriculture-ecology",
    "physics-instrumentation",
    "computation-ai",
    "information-comms",
    "manufacturing-robotics",
    "mobility-aerospace",
    "infrastructure-math",
];

#[derive(Serialize)]
pub struct Era {
    pub id: &'static str,
    pub label: &'static str,
    pub start: i32,
    pub end: i32,
}

pub fn eras(now: i32) -> [Era; 11] {
    [
        ("paleolithic", "Paleolithic", -4_000_000, -9701),
        ("neolithic", "Neolithic", -9700, -3301),
        ("bronze-iron", "Bronze & Iron", -3300, -501),
        ("classical", "Classical", -500, 499),
        ("medieval", "Medieval", 500, 1449),
        ("early-modern", "Early Modern", 1450, 1759),
        ("industrial", "Industrial", 1760, 1937),
        ("atomic-digital", "Atomic & Digital", 1938, 1990),
        ("contemporary", "Contemporary", 1991, now),
        ("near-frontier", "Near Frontier", now + 1, 2050),
        ("deep-frontier", "Deep Frontier", 2051, 2300),
    ]
    .map(|(id, label, start, end)| Era {
        id,
        label,
        start,
        end,
    })
}

// An omitted property is allowed. An explicit null must fail as the inner type.
fn present<'de, D: Deserializer<'de>, T: Deserialize<'de>>(d: D) -> Result<Option<T>, D::Error> {
    T::deserialize(d).map(Some)
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct DomainFile {
    #[serde(
        rename = "$schema",
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub _schema: Option<String>,
    pub format: String,
    pub as_of: String,
    pub domain: Domain,
    pub roots: Vec<String>,
    pub nodes: Vec<Node>,
    pub edges: Vec<Edge>,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub quotes: Option<Vec<Quote>>,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct QuotesFile {
    #[serde(
        rename = "$schema",
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub _schema: Option<String>,
    pub format: String,
    pub as_of: String,
    pub quotes: Vec<Quote>,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Domain {
    pub id: String,
    pub label: String,
    pub description: String,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Quote {
    pub id: String,
    pub text: String,
    pub author: String,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub year: Option<i32>,
    pub source: Source,
    pub side: Side,
}

#[derive(Serialize, Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Source {
    pub title: String,
    pub url: String,
    pub kind: SourceKind,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Node {
    pub id: String,
    pub name: String,
    pub domain: String,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub subdomain: Option<String>,
    pub kind: Kind,
    pub layer: Layer,
    pub tier: u8,
    pub status: Status,
    pub trl: u8,
    pub year: i32,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub year_range: Option<[i32; 2]>,
    pub date_label: String,
    pub era: String,
    pub summary: String,
    pub novelty: String,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub bottlenecks: Option<Vec<String>>,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub targets: Option<Vec<String>>,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub forecast: Option<Forecast>,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub rediscovery: Option<String>,
    pub sources: Vec<Source>,
}

impl Node {
    pub fn open(&self) -> bool {
        matches!(self.status, Status::ActiveRd | Status::Forecast)
    }
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Edge {
    pub from: String,
    pub to: String,
    #[serde(rename = "type")]
    pub kind: Relation,
    pub note: String,
    pub confidence: Confidence,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub sources: Option<Vec<Source>>,
}

impl Edge {
    pub fn hard(&self) -> bool {
        matches!(self.kind, Relation::Requires | Relation::Bottlenecks)
    }
}

#[derive(Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum SourceKind {
    Primary,
    Institutional,
    Paper,
    Standard,
    Encyclopedia,
}
#[derive(Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Side {
    Left,
    Right,
}
#[derive(Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord, Clone, Copy, Debug)]
pub enum Layer {
    L0,
    L1,
    L2,
    L3,
    L4,
    L5,
}

impl Layer {
    pub const ALL: [Self; 6] = [Self::L0, Self::L1, Self::L2, Self::L3, Self::L4, Self::L5];
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Kind {
    Technique,
    Process,
    Device,
    Material,
    System,
    Protocol,
    Theory,
    Standard,
}
#[derive(Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord, Clone, Copy)]
#[serde(rename_all = "kebab-case")]
pub enum Status {
    Achieved,
    Demonstrated,
    ActiveRd,
    Forecast,
}
#[derive(Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord, Clone, Copy)]
#[serde(rename_all = "kebab-case")]
pub enum Relation {
    Requires,
    Enables,
    DerivesFrom,
    Bottlenecks,
}
#[derive(Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "kebab-case")]
pub enum Confidence {
    Documented,
    Inferred,
    Projected,
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(deny_unknown_fields)]
pub struct Forecast {
    pub prereq_readiness: PrereqReadiness,
    pub feedback_loop: FeedbackLoop,
    pub cycle_time: String,
    pub capital: Capital,
    pub ai_acceleration: AiAcceleration,
    pub development_signal: DevelopmentSignal,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub rediscovery: Option<String>,
    #[serde(
        default,
        deserialize_with = "present",
        skip_serializing_if = "Option::is_none"
    )]
    pub scifi_lineage: Option<ScifiLineage>,
    pub rationale: String,
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(deny_unknown_fields)]
pub struct ScifiLineage {
    pub work: String,
    pub author: String,
    pub year: i32,
    pub note: String,
}

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum PrereqReadiness {
    Assembled,
    Partial,
    MissingCore,
}

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum FeedbackLoop {
    DigitalInstant,
    SimulationToBench,
    HardwareFab,
    MegaprojectRegulatory,
}

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum Capital {
    Underfunded,
    Niche,
    WellFunded,
    Megacap,
}

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum AiAcceleration {
    Low,
    Moderate,
    High,
    Transformative,
}

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum DevelopmentSignal {
    StealthOrEarly,
    ActivePilots,
    CommercialRace,
    Stalled,
}
