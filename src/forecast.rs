//! Scenario estimates for open goals. Editorial dates are comparison data only.
use crate::{model::*, validate::Edition};
use serde::Serialize;
use serde_json::{Value, json};
use std::{collections::BTreeMap, f64::consts::TAU};

pub const TRIALS: usize = 4_000;
const AI_SPEEDUP: f64 = 3.5;
const HORIZON: i32 = 2300;

struct SplitMix64(u64);
impl SplitMix64 {
    fn next(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9e3779b97f4a7c15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xbf58476d1ce4e5b9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94d049bb133111eb);
        z ^ (z >> 31)
    }
}

struct Xoshiro256PlusPlus {
    state: [u64; 4],
    spare: Option<f64>,
}

impl Xoshiro256PlusPlus {
    fn seeded(hex: &str) -> Self {
        // Mix all four big-endian words of the edition digest, in order.
        let mut mix = SplitMix64(0);
        let mut state = std::array::from_fn(|i| {
            let offset = 16 * i;
            mix.0 ^= u64::from_str_radix(&hex[offset..offset + 16], 16).unwrap();
            mix.next()
        });
        if state == [0; 4] {
            state[0] = 1;
        }
        Self { state, spare: None }
    }
    fn next(&mut self) -> u64 {
        let s = &mut self.state;
        let result = s[0].wrapping_add(s[3]).rotate_left(23).wrapping_add(s[0]);
        let t = s[1] << 17;
        s[2] ^= s[0];
        s[3] ^= s[1];
        s[1] ^= s[2];
        s[0] ^= s[3];
        s[2] ^= t;
        s[3] = s[3].rotate_left(45);
        result
    }
    fn uniform(&mut self) -> f64 {
        // Midpoints of 2^52 equal intervals exclude both endpoints.
        ((self.next() >> 12) as f64 + 0.5) / (1_u64 << 52) as f64
    }
    fn normal(&mut self) -> f64 {
        if let Some(z) = self.spare.take() {
            return z;
        }
        let radius = (-2.0 * self.uniform().ln()).sqrt();
        let (sin, cos) = (TAU * self.uniform()).sin_cos();
        self.spare = Some(radius * sin);
        radius * cos
    }
}

// Match observation periods, not throughput, deadlines, modelled lifetimes,
// or the upper end of a repeatable cycle range like "2-4 years".
fn observation_years(text: &str, fixed_clause: bool) -> f64 {
    let lower = text.to_lowercase();
    if lower.contains("accelerated") || lower.contains("expected to last") {
        return 0.0;
    }
    let normalized = lower
        .replace(',', "")
        .replace(['-', '–', '‑', ':'], " ")
        .replace('≥', " ≥ ")
        .replace(">=", " ≥ ");
    let words: Vec<_> = normalized
        .split_whitespace()
        .map(|s| s.trim_matches(['.', ';', '(', ')']))
        .collect();
    let mut floor: f64 = 0.0;
    for (i, word) in words.iter().enumerate() {
        let n = match *word {
            "one" => 1.,
            "two" => 2.,
            "three" => 3.,
            "four" => 4.,
            "five" => 5.,
            "six" => 6.,
            "seven" => 7.,
            "eight" => 8.,
            "nine" => 9.,
            "ten" => 10.,
            _ => match word.parse::<f64>() {
                Ok(n) => n,
                Err(_) => continue,
            },
        };
        if !n.is_finite() || n <= 0.0 {
            continue;
        }
        let before = &words[..i];
        let mut after = &words[i + 1..];
        let consecutive = after.first() == Some(&"consecutive");
        if consecutive {
            after = &after[1..];
        }
        let years = match after.first().copied() {
            Some("years" | "year" | "yr" | "yrs") => n,
            Some("months" | "month") => n / 12.0,
            Some("weeks" | "week") => n / 52.0,
            Some("days" | "day") => n / 365.0,
            Some("hours" | "hour") => n / 8760.0,
            _ => continue,
        };
        let prev = before.last().copied().unwrap_or("");
        if matches!(prev, "within" | "≤" | "<" | "per" | "to") || prev.parse::<f64>().is_ok() {
            continue;
        }
        let prefix = before
            .strip_suffix(&["≥"])
            .or_else(|| before.strip_suffix(&["at", "least"]))
            .unwrap_or(before);
        let suffix = &after[1..];
        let activity = suffix.strip_prefix(&["of"]).unwrap_or(suffix);
        if fixed_clause
            || consecutive
            || matches!(
                prefix.last(),
                Some(&("for" | "over" | "after" | "at" | "during" | "lasting" | "complete"))
            )
            || matches!(
                activity.first(),
                Some(
                    &("endurance"
                        | "follow"
                        | "followup"
                        | "observation"
                        | "measurement"
                        | "monitoring")
                )
            )
            || prefix.ends_with(&["follow", "up"])
            || prefix.ends_with(&["follow", "up", "of"])
            || prefix.ends_with(&["endurance"])
            || suffix.starts_with(&["in", "service"])
            || suffix.starts_with(&["of", "continuous"])
            || suffix.starts_with(&["of", "operation"])
            || matches!(
                activity,
                ["science", "data", ..] | [_, "band", "science", "data", ..]
            )
        {
            floor = floor.max(years);
        }
    }
    floor
}

// A cycle count alone says nothing about elapsed time. For storage tests
// assume full rated discharges in sequence, excluding recharging time.
fn discharge_years(cycle_time: &str, targets: &[String]) -> f64 {
    let Some(cycles) = cycle_time.split(';').find_map(|clause| {
        clause
            .trim()
            .strip_suffix("-cycle test")?
            .replace(',', "")
            .parse::<u32>()
            .ok()
    }) else {
        return 0.;
    };
    targets
        .iter()
        .filter(|s| !s.contains("accelerated"))
        .filter_map(|s| {
            let normalized = s.replace(['’', '\''], "").replace(">=", "≥");
            let (prefix, _) = normalized.split_once(" hours duration")?;
            let (_, hours) = prefix.rsplit_once('≥')?;
            hours.trim().parse::<u32>().ok()
        })
        .max()
        .map_or(0., |hours| f64::from(cycles) * f64::from(hours) / 8760.)
}

// Only explicit start events count. A publication date, price base year
// or the editorial quantiles must never set a project's earliest start.
fn observation_start(rationale: &str) -> Option<i32> {
    let lower = rationale.to_lowercase();
    let words: Vec<_> = lower.split_whitespace().collect();
    words
        .windows(3)
        .filter_map(|phrase| match phrase {
            ["placed", "in", year] | ["launch", "around" | "in", year] => {
                year.trim_end_matches(['.', ',', ';', ':']).parse().ok()
            }
            _ => None,
        })
        .filter(|year| (1000..=HORIZON).contains(year))
        .max()
}

pub fn factors(n: &Node, has_open_parent: bool) -> Forecast {
    if let Some(f) = &n.forecast {
        return f.clone();
    }
    // Domains mix physical and digital work (notably infrastructure-math).
    // Use the narrower field and the kind of deliverable when available.
    let field = n.subdomain.as_deref();
    let feedback_loop = match (n.domain.as_str(), n.layer) {
        ("infrastructure-math", _) if field == Some("logic") => FeedbackLoop::DigitalInstant,
        ("computation-ai", _)
            if matches!(n.kind, Kind::Technique | Kind::Theory | Kind::Protocol)
                || matches!(field, Some("software" | "machine-learning"))
                    && !matches!(n.kind, Kind::Process | Kind::Device) =>
        {
            FeedbackLoop::DigitalInstant
        }
        ("materials-chemistry", _) | ("agriculture-ecology", Layer::L1) => {
            FeedbackLoop::SimulationToBench
        }
        ("energy-climate", _) if matches!(n.kind, Kind::Device) => FeedbackLoop::HardwareFab,
        ("manufacturing-robotics", _) if field == Some("robotics") => FeedbackLoop::HardwareFab,
        (
            "biology-medicine"
            | "agriculture-ecology"
            | "energy-climate"
            | "mobility-aerospace"
            | "infrastructure-math",
            _,
        )
        | (_, Layer::L5) => FeedbackLoop::MegaprojectRegulatory,
        _ => FeedbackLoop::HardwareFab,
    };
    let prereq_readiness = if n.trl <= 2 {
        PrereqReadiness::MissingCore
    } else if has_open_parent {
        PrereqReadiness::Partial
    } else {
        PrereqReadiness::Assembled
    };
    Forecast {
        prereq_readiness,
        feedback_loop,
        cycle_time: "unspecified".into(),
        capital: if n.trl >= 5 {
            Capital::WellFunded
        } else {
            Capital::Niche
        },
        ai_acceleration: match feedback_loop {
            FeedbackLoop::DigitalInstant => AiAcceleration::Transformative,
            FeedbackLoop::SimulationToBench => AiAcceleration::High,
            FeedbackLoop::HardwareFab if field == Some("robotics") => AiAcceleration::High,
            FeedbackLoop::HardwareFab => AiAcceleration::Moderate,
            FeedbackLoop::MegaprojectRegulatory => AiAcceleration::Low,
        },
        development_signal: if n.trl >= 5 {
            DevelopmentSignal::ActivePilots
        } else {
            DevelopmentSignal::StealthOrEarly
        },
        rediscovery: None,
        scifi_lineage: None,
        rationale: "Model defaults use TRL, field, kind, layer and open prerequisites.".into(),
    }
}

#[derive(Serialize)]
struct Duration {
    baseline_years: f64,
    loop_multiplier: f64,
    capital_multiplier: f64,
    cognitive_fraction: f64,
    signal_multiplier: f64,
    own_median_years: f64,
    sigma: f64,
    floor_years: f64,
    #[serde(skip)]
    sequential_years: f64,
}

impl Duration {
    fn new(n: &Node, f: &Forecast, start: i32) -> Self {
        // Scenario priors. TRL 3 can occur in either status.
        let (baseline_years, spread) = match n.trl {
            7 => (3.5, 0.38),
            6 => (6., 0.44),
            5 => (9.5, 0.50),
            4 => (14., 0.56),
            3 => (21., 0.62),
            2 => (36., 0.68),
            1 => (60., 0.74),
            _ => unreachable!("validated open TRL"),
        };
        let sigma = (spread
            + if n.status == Status::Forecast {
                0.08
            } else {
                0.0
            })
            * if f.rediscovery.is_some() { 0.92 } else { 1.0 };
        let loop_multiplier = match f.feedback_loop {
            FeedbackLoop::DigitalInstant => 0.45,
            FeedbackLoop::SimulationToBench => 0.80,
            FeedbackLoop::HardwareFab => 1.00,
            FeedbackLoop::MegaprojectRegulatory => 1.40,
        };
        let capital_multiplier = match f.capital {
            Capital::Underfunded => 1.45,
            Capital::Niche => 1.15,
            Capital::WellFunded => 0.92,
            Capital::Megacap => 0.78,
        };
        let cognitive_fraction = match f.ai_acceleration {
            AiAcceleration::Low => 0.15,
            AiAcceleration::Moderate => 0.40,
            AiAcceleration::High => 0.70,
            AiAcceleration::Transformative => 0.90,
        };
        let signal_multiplier = match f.development_signal {
            DevelopmentSignal::CommercialRace => 0.85,
            DevelopmentSignal::ActivePilots => 0.95,
            DevelopmentSignal::StealthOrEarly => 1.12,
            DevelopmentSignal::Stalled => 1.45,
        };
        let discharge = discharge_years(&f.cycle_time, n.targets.as_deref().unwrap_or_default());
        let observation = f
            .cycle_time
            .split(';')
            .enumerate()
            .map(|(i, s)| observation_years(s, i > 0))
            .chain(
                n.targets
                    .iter()
                    .flatten()
                    .map(|s| observation_years(s, false)),
            )
            .fold(discharge, f64::max);
        let gate = observation_start(&f.rationale);
        let floor_years = (observation + f64::from(gate.unwrap_or(start) - start)).max(discharge);
        // A dated cohort must first be placed or launched. Other observation
        // periods may already be running alongside development.
        let sequential_years = if gate.is_some_and(|year| year >= start) {
            observation
        } else {
            discharge
        };
        let own_median_years =
            baseline_years * loop_multiplier * capital_multiplier * signal_multiplier
                / amdahl(cognitive_fraction);
        Self {
            baseline_years,
            loop_multiplier,
            capital_multiplier,
            cognitive_fraction,
            signal_multiplier,
            own_median_years,
            sigma,
            floor_years,
            sequential_years,
        }
    }
    fn sample(&self, z: f64) -> f64 {
        // Shift by 10% of the adjusted median, preserving that median.
        self.own_median_years * (0.1 + 0.9 * (self.sigma * z).exp())
    }
}

fn amdahl(f: f64) -> f64 {
    1.0 / ((1.0 - f) + f / AI_SPEEDUP)
}

#[derive(Serialize)]
pub struct Estimate<'a> {
    model_p10: i32,
    model_p50: i32,
    model_p90: i32,
    delta_p50: i32,
    p_by_2035: f64,
    p_by_2050: f64,
    amdahl_multiplier: f64,
    binding_prereq: Option<&'a str>,
    binding_prob: f64,
    pub years_saved: f64,
}

#[derive(Serialize)]
pub struct Row<'a> {
    id: &'a str,
    name: &'a str,
    domain: &'a str,
    trl: u8,
    status: Status,
    targets: &'a [String],
    editorial_p50: i32,
    year_range: [i32; 2],
    leverage: usize,
    factor_source: &'static str,
    factors: Forecast,
    duration: Duration,
    binding_probabilities: BTreeMap<&'a str, f64>,
    #[serde(flatten)]
    pub estimate: Estimate<'a>,
}

pub struct Simulation<'a> {
    pub model: Value,
    pub rows: BTreeMap<&'a str, Row<'a>>,
}

impl Simulation<'_> {
    pub fn report(&self, domain: Option<&str>) -> Value {
        // Filter only the output. Dependencies and benefits can cross domains.
        let forecasts: BTreeMap<_, _> = self
            .rows
            .iter()
            .filter(|(_, r)| domain.is_none_or(|d| d == r.domain))
            .collect();
        let mut ranked: Vec<_> = forecasts
            .values()
            .copied()
            .filter(|r| r.leverage > 0)
            .collect();
        ranked.sort_by(|a, b| {
            b.estimate
                .years_saved
                .total_cmp(&a.estimate.years_saved)
                .then(b.leverage.cmp(&a.leverage))
                .then(a.id.cmp(b.id))
        });
        let bottlenecks: Vec<_> = ranked
            .iter()
            .map(|r| {
                json!({
                    "id":r.id, "leverage":r.leverage, "years_saved":r.estimate.years_saved
                })
            })
            .collect();
        let mut divergent: Vec<_> = forecasts.values().copied().collect();
        divergent.sort_by_key(|r| (std::cmp::Reverse(r.estimate.delta_p50.abs()), r.id));
        let divergences: Vec<_> = divergent.iter().take(10).map(|r| r.id).collect();
        let defaults = forecasts
            .values()
            .filter(|r| r.factor_source == "default")
            .count();
        json!({"forecast_model":self.model,"domain":domain,"open":forecasts.len(),"defaulted":defaults,
            "forecasts":forecasts,"bottlenecks":bottlenecks,"divergences":divergences})
    }
}

struct Step<'a> {
    index: usize,
    domain: usize,
    parents: &'a [usize],
    factors: Forecast,
    duration: Duration,
    earliest: f64,
}

impl Step<'_> {
    fn finish(&self, ready: f64, own: f64) -> f64 {
        (ready + own + self.duration.sequential_years)
            .max(self.earliest)
            .min(HORIZON as f64)
    }
}

struct Counts {
    years: Vec<usize>,
    bindings: Vec<usize>,
    saved: f64,
}

impl Counts {
    fn quantile(&self, start: i32, rank: usize) -> i32 {
        let mut cumulative = 0;
        for (i, count) in self.years.iter().enumerate() {
            cumulative += count;
            if cumulative >= rank {
                return start + i as i32;
            }
        }
        unreachable!("one observation per trial")
    }
    fn by(&self, start: i32, end: i32, trials: usize) -> f64 {
        self.years
            .iter()
            .take((end - start + 1).max(0) as usize)
            .sum::<usize>() as f64
            / trials as f64
    }
}

impl<'a> Edition<'a> {
    pub fn simulate(&self, trials: usize) -> Simulation<'a> {
        assert!(trials > 0);
        let hex = self
            .input
            .hash
            .strip_prefix("sha256:")
            .expect("edition digest");
        let mut rng = Xoshiro256PlusPlus::seeded(hex);
        let start = self.eras[8].end;
        let now = start as f64;
        let g = &self.graph;
        let steps: Vec<_> = g
            .order
            .iter()
            .copied()
            .filter(|&i| g.nodes[i].open())
            .map(|i| {
                let n = g.nodes[i];
                let parents = &self.analysis.metrics[i].unresolved;
                let factors = factors(n, !parents.is_empty());
                let duration = Duration::new(n, &factors, start);
                Step {
                    index: i,
                    domain: DOMAINS.iter().position(|&d| d == n.domain).unwrap(),
                    parents,
                    factors,
                    earliest: now + duration.floor_years,
                    duration,
                }
            })
            .collect();
        // Descendant indices are unique and in topological order, including
        // joins. Replay only these steps after solving a bottleneck today.
        let interventions: Vec<_> = steps
            .iter()
            .enumerate()
            .filter(|(_, s)| self.analysis.metrics[s.index].leverage > 0)
            .map(|(k, s)| {
                let reach = &self.analysis.descendants.hard[s.index];
                let affected: Vec<_> = steps
                    .iter()
                    .enumerate()
                    .filter(|(_, d)| reach.has(d.index))
                    .map(|(j, _)| j)
                    .collect();
                (k, affected)
            })
            .collect();
        let mut counts: Vec<_> = steps
            .iter()
            .map(|s| Counts {
                years: vec![0; (HORIZON - start + 1) as usize],
                bindings: vec![0; s.parents.len()],
                saved: 0.0,
            })
            .collect();
        let mut base = vec![now; g.nodes.len()];
        let mut times = base.clone();
        let mut own = vec![0.; steps.len()];
        let residual = (1.0_f64 - 0.25 * 0.25 - 0.40 * 0.40).sqrt();
        for _ in 0..trials {
            let global = 0.25 * rng.normal();
            let domains = DOMAINS.map(|_| global + 0.40 * rng.normal());
            for (k, s) in steps.iter().enumerate() {
                let z = domains[s.domain] + residual * rng.normal();
                own[k] = s.duration.sample(z);
                let mut ready = now;
                let mut binding = 0;
                // Parents are in lexical order. The first wins ties at the cap.
                for (j, &p) in s.parents.iter().enumerate() {
                    if times[p] > ready {
                        ready = times[p];
                        binding = j;
                    }
                }
                let c = &mut counts[k];
                if !s.parents.is_empty() {
                    c.bindings[binding] += 1;
                }
                let t = s.finish(ready, own[k]);
                times[s.index] = t;
                base[s.index] = t;
                // Round up for calendar years, keep continuous times for merges and savings.
                c.years[(t.ceil() as i32 - start) as usize] += 1;
            }
            // Common random numbers: reuse this exact row of sampled durations.
            for (k, affected) in &interventions {
                let b = steps[*k].index;
                times[b] = now;
                let mut saved = 0.;
                for &j in affected {
                    let d = &steps[j];
                    let ready = d.parents.iter().fold(now, |t, &p| t.max(times[p]));
                    let t = d.finish(ready, own[j]);
                    times[d.index] = t;
                    saved += base[d.index] - t;
                }
                counts[*k].saved += saved;
                times[b] = base[b];
                for &j in affected {
                    let i = steps[j].index;
                    times[i] = base[i];
                }
            }
        }
        let rows = steps
            .into_iter()
            .zip(counts)
            .map(|(s, c)| {
                let n = g.nodes[s.index];
                let quantile =
                    |tenths: u64| c.quantile(start, (trials as u64 * tenths).div_ceil(10) as usize);
                let model_p50 = quantile(5);
                let mut binding_prereq = None;
                let mut binding_prob = 0.;
                let mut binding_probabilities = BTreeMap::new();
                for (&p, &count) in s.parents.iter().zip(&c.bindings) {
                    let prob = count as f64 / trials as f64;
                    binding_probabilities.insert(g.id(p), prob);
                    if prob > binding_prob {
                        binding_prereq = Some(g.id(p));
                        binding_prob = prob;
                    }
                }
                let estimate = Estimate {
                    model_p10: quantile(1),
                    model_p50,
                    model_p90: quantile(9),
                    delta_p50: model_p50 - n.year,
                    p_by_2035: c.by(start, 2035, trials),
                    p_by_2050: c.by(start, 2050, trials),
                    amdahl_multiplier: amdahl(s.duration.cognitive_fraction),
                    binding_prereq,
                    binding_prob,
                    years_saved: c.saved / trials as f64,
                };
                (
                    n.id.as_str(),
                    Row {
                        id: &n.id,
                        name: &n.name,
                        domain: &n.domain,
                        trl: n.trl,
                        status: n.status,
                        targets: n.targets.as_deref().unwrap(),
                        editorial_p50: n.year,
                        year_range: n.year_range.unwrap(),
                        leverage: self.analysis.metrics[s.index].leverage,
                        factor_source: if n.forecast.is_some() {
                            "editorial"
                        } else {
                            "default"
                        },
                        factors: s.factors,
                        duration: s.duration,
                        binding_probabilities,
                        estimate,
                    },
                )
            })
            .collect();
        let model = json!({"method":"correlated-dag-shifted-lognormal-v1","trials":trials,
            "seed_prefix":&hex[..16],"ai_speedup_param":AI_SPEEDUP});
        Simulation { model, rows }
    }
}
