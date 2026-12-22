# Forecasting: the seven factors

A forecast on treeof.tech is three dates and a finish line. This document explains where the dates come from.

Seven factors, A to G, describe what stands between today and the finish line. They are recorded in the optional `forecast` object on a node, so that a reader can see why a window sits where it does and argue with the right part of it.

[`ontology.md`](ontology.md#6-forecasting) defines P10, P50, P90 and targets. This document is the authority on the `forecast` object. [`levels.md`](levels.md) covers abstraction levels, which say nothing about timing. All evidence is as of 2026-12-22.

**Contents:** [1 The model](#1-the-model) · [2 The factors](#2-the-factors) · [3 The forecast object](#3-the-forecast-object) · [4 When a date may move](#4-when-a-date-may-move) · [5 Recalibration synthesis](#5-recalibration-synthesis) · [6 Limits](#6-limits) · [Sources](#sources)

## 1. The model

A milestone arrives when three things have happened, roughly in order:

```text
arrival  =  now
          + wait for missing prerequisites                 (A)
          + number of learning cycles × time per cycle     (B, shortened by C and D)
          + observation that cannot be shortened           (B)
```

- **Prerequisites** set the start. Work on the whole cannot finish before the last part exists.
- **Cycles** are where effort helps. Capital runs more of them side by side. AI shortens the thinking inside each one and may reduce how many are needed.
- **Observation** is elapsed time that a target demands: five years of implant data, ten years of concrete in service. Neither money nor intelligence shortens it.

This gives one hard rule, the **observation floor**:

> P10 cannot be earlier than the year a qualifying cohort could be in place, plus the observation period the target requires.

The factors divide into three groups:

| Group | Factors | Effect on dates |
| --- | --- | --- |
| Set the clock | A, B | Can rule dates out |
| Change the speed | C, D | Can move P10 and P50, never past an observation floor |
| Supply evidence | E, F, G | E and F can move dates within limits. G never does. |

The formula is a way to reason, not a fitted model. We do not multiply scores together, because the seven factors are not independent and we have no data to weight them.

## 2. The factors

### Factor A: Prerequisite assembly

**Field:** `prereq_readiness`. **Question:** does everything the milestone needs already exist somewhere?

| Value | Test | Example |
| --- | --- | --- |
| `assembled` | Every hard prerequisite has been shown to work, perhaps in separate fields. What remains is combination, scale or proof. | `multi-day-iron-air-storage` |
| `partial` | At least one hard prerequisite is still open or works only far below the required level, but a known route leads to it. | `chronic-high-bandwidth-bci`: needs 10,000 working channels per person |
| `missing-core` | A central effect, material or component has never been shown, and no route is established. | `ambient-superconductor` |

- **The graph gives a limit.** A node with an open parent across a hard edge is `partial` at best.
- **The graph does not give the answer.** A node with no open parents may still lack something we have not drawn. `fusion-grid-power` has none, yet no plant has bred and recovered its own tritium, which the target requires. It is `missing-core`.
- `assembled` milestones can move quickly when another field delivers the last piece. For `missing-core`, separate two questions: is it possible, and how long after that? Doubt about the first belongs in a long P90.

### Factor B: Physical feedback loop

**Fields:** `feedback_loop` and `cycle_time`. **Question:** how long until a failed attempt teaches you something?

| Value | One cycle | Anchor |
| --- | --- | --- |
| `digital-instant` | seconds to hours; long searches take days | A proof checker accepts or rejects a proof mechanically. |
| `simulation-to-bench` | 1–21 days | The A-Lab ran a 17-day automated synthesis campaign. Its novelty claims were later corrected and are still disputed [[1]](#sources). |
| `hardware-fab` | 3–24 months | A chip can take up to four months from design to mass production [[2]](#sources). |
| `megaproject-regulatory` | 2–15 years | A phase 3 drug trial runs one to four years [[3]](#sources). |

The ranges are engineering priors from scout-sol. The anchors show the scale; they do not prove the ranges.

**Record the slowest loop that must repeat, not the fastest one in the building.** Chip designers simulate in seconds, but `autonomous-chip-design` requires working first silicon, so it is `hardware-fab`.

**Keep the loop apart from the wait.** They respond to different things:

| | Loop | Fixed wait |
| --- | --- | --- |
| Example | revise an electrode and test it again | show that it still works after five years |
| Shortened by | simulation, parallel work, better tools | nothing, unless the target accepts an accelerated test |
| Recorded in | `cycle_time`, first part | `cycle_time`, after a semicolon |

A `cycle_time` therefore reads `2-4 years; 5-year follow-up`.

**Observation floors in the current graph**

| Node | The target requires | Consequence |
| --- | --- | --- |
| `self-healing-concrete` | cracks sealed after ≥ 10 years in service | Concrete placed in 2027 qualifies no earlier than 2037. Only older trial sites could be sooner. |
| `chronic-high-bandwidth-bci` | ≥ 10,000 channels for ≥ 5 years in ≥ 100 people | The present P10 of 2032 needs 100 such implants by 2027. Neuralink had announced 21 participants in January 2026 [[4]](#sources). |
| `multicancer-mortality-screen` | mortality at 10 years in ≥ 100,000 people | A new trial that finished enrolling in 2030 would report after 2040. |
| `multi-day-iron-air-storage` | ≥ 40% efficiency after ≥ 1,000 cycles | If each cycle is a full 100-hour discharge, discharging alone takes 11.4 years. The target does not state cycle depth. |

### Factor C: Capital and economic pull

**Field:** `capital`. **Question:** how much is spent each year, worldwide, on this milestone?

| Value | Annual spending (2026 USD) | What it buys |
| --- | --- | --- |
| `underfunded` | < $50M | a few laboratories, one approach at a time |
| `niche` | $50M to < $500M | several teams and a pilot |
| `well-funded` | $500M to $5B | competing designs and first plants |
| `megacap` | > $5B | parallel approaches, dedicated supply chains |

**2025–2026 benchmarks**

| Field | Flow | Value | Basis |
| --- | --- | --- | --- |
| Hyperscale computing | > $700B expected capital spending in 2026 | `megacap` | IEA, via scout-sol |
| Chip factories (300 mm equipment) | $133B forecast for 2026 | `megacap` | SEMI, via scout-sol |
| Fusion companies | $4.48B in the 12 months to July 2026 | `well-funded` | opened [[5]](#sources) |
| Humanoid robots | $3B in 2025; $3.8B in the first half of 2026 | `well-funded`, rising | opened [[6]](#sources) |
| Durable carbon removal companies | $1.6B in 2025 | `well-funded` | State of CDR, via scout-sol |
| Iron-air storage | $750M round, one company, August 2026 | `well-funded` | opened [[7]](#sources) |
| Brain implants | $650M round, one company, June 2025 | `well-funded` | opened [[8]](#sources) |
| Superhot-rock geothermal | $315M for two companies, Q3 2026 | `niche` | opened [[9]](#sources) |
| DNA data storage | $155M round, one company, May 2025 | `niche` | Twist, via scout-sol |

"Via scout-sol" means the figure is from the research dossier and was not reopened for this document. Open the original before citing it on a node.

- **Score the milestone, not its industry.** Chips are `megacap`; near-Landauer logic is not. If only the parent figure is known, choose the narrow value and say so in `rationale`.
- **Do not mix kinds of money.** A venture round, a yearly budget, a loan and an order backlog are different things. One round is evidence for one year.
- **Missing data is not zero.** There is no value for "unknown", so say it in `rationale`.
- **Money buys width, not waiting.** It moves P50 when progress is limited by the number of attempts. It cannot cross an observation floor.

### Factor D: AI acceleration

**Field:** `ai_acceleration`. **Question:** if thinking became nearly free, how much sooner would this arrive?

**The arithmetic.** Amdahl's law says the part you do not speed up soon dominates. Let `f` be the share of the critical path that is cognitive work, and `s` how much faster that work becomes:

```text
overall speed-up = 1 / ((1 − f) + f / s)
```

| Value | Cognitive share `f` | Speed-up at `s` = 10 | Limit as `s` → ∞ |
| --- | :---: | :---: | :---: |
| `low` | 0–0.25 | up to 1.3× | 1.3× |
| `moderate` | 0.25–0.55 | 1.3–2.0× | 2.2× |
| `high` | 0.55–0.85 | 2.0–4.3× | 6.7× |
| `transformative` | > 0.85 | > 4.3× | > 6.7× |

A measured example: Google reports that AlphaEvolve made one kernel used in training Gemini 23% faster. Total training time fell by 1% [[10]](#sources).

**What compresses.** Three ingredients together produced the gains of 2025–2026: a model that generates many attempts, reinforcement learning on the results, and a verifier that is fast, cheap and hard to fool. Remove the verifier and the loop stalls.

| Evidence, December 2026 | Result | What it does and does not show |
| --- | --- | --- |
| FrontierMath Tiers 1–3 | about 95% | Problems with checkable answers are nearly saturated. (Both dossiers; not reopened.) |
| FrontierMath Tier 4, revised set | 100% for several models [[11]](#sources) | Saturated. It can no longer time anything. |
| FrontierMath Erdős, 68 problems open in August 2026 | best score 37%; GPT-6.3 Astra 31% [[11]](#sources) | Real open mathematics, still unsaturated. This is the benchmark to watch. |
| The same set, 32 times the budget | a 32-agent GPT-6.2 Astra swarm reached 25%. One $300 attempt by that model solved 12%, more than the earlier GPT-6 Astra managed at $9,600 per problem [[12]](#sources) | A better model beat a much larger budget. |
| Lean proof search | 9 of 353 open Erdős problems, May 2026 [[13]](#sources) | Machine-checked discovery is real. Most problems still resist. |
| Lean autoformalization | 11.5 on translating claims, against 28.6 on proving claims already formalized [[14]](#sources); 20 whole papers compiled, then needed human repair of meaning [[15]](#sources) | The checker verifies the proof. Nothing cheap yet verifies that the statement is the right one. |
| ARC-AGI-2 | 95.8% [[16]](#sources) | Static visual puzzles are nearly saturated. |
| SWE-bench Verified | about 77–95%, depending on the board | Too noisy and too near its ceiling to use. (Both dossiers; not reopened.) |
| Robots: Gemini Robotics 2.5 | 96% on one factory pick-and-pack job [[17]](#sources) | One task, reported by the developer. |
| Robots: Figure Helix 2.5 | 56% on three household tasks in 30 unseen homes, up from 9% [[18]](#sources) | Fast progress, far from 95% on 1,000 unseen tasks. Reported by the developer. |

**Why mathematics and materials search move but fusion does not**

| Milestone | Verifier | What stays slow | Value |
| --- | --- | --- | --- |
| Machine-checked proof | proof checker, seconds | fidelity of the statement | `transformative` |
| Software and algorithms | tests, minutes | field exposure, if the target requires it | `high` to `transformative` |
| Materials search | simulation, then a furnace, days | synthesis, and confirmation by another laboratory | `high` |
| Robot skills | simulation, then real trials | wear, and hours between failures | `high` |
| Fusion power | a plant, years | neutron damage, tritium recovery, licensing, construction | `moderate` |
| In-space propulsion and landing | a flight, months to years | manufacture, launch windows, flight proof | `low` to `moderate` |
| Long-term clinical outcome | patients, years | enrolment and follow-up | `low` |

In the first rows the world does not have to be touched, or only briefly. In the last ones each answer comes from matter at its own pace. AI still helps there: it can choose better experiments, so that fewer cycles are needed. That is a reason to move P10, and sometimes P50. It is not a reason to shorten P90.

**The singularity scenario.** If AI greatly speeds up AI research itself, `s` rises everywhere, but `f` does not. The table's right-hand column is the ceiling until robots and laboratories also scale. We treat a takeoff as a reason for an earlier P10 on `high` and `transformative` nodes, not as the median case.

### Factor E: Rediscovery and latent prior art

**Fields:** `forecast.rediscovery` on open nodes, `rediscovery` on past ones. **Question:** has someone already done part of this, before the world was ready?

An old demonstration is worth more than a new proposal, because it settles whether the thing can work. It re-enters the graph when a complement arrives.

| Earlier work | Why it paused | What changed | Place in the graph |
| --- | --- | --- | --- |
| **Roman concrete** with lime clasts | The mechanism was not understood. | In 2023 a team showed that hot mixing with quicklime leaves reactive clasts. Cracks in its test samples healed within two weeks [[19]](#sources). | `roman-concrete`, `self-healing-concrete` |
| **Molten-salt reactor**, Oak Ridge, 1965–1969 | The U.S. programme was committed to sodium-cooled breeders and shut this one down in 1973 [[20]](#sources). | China's TMSR-LF1 went critical in October 2023, according to a trade source [[21]](#sources). Salt-*cooled* reactors with solid fuel, such as Kairos Power's Hermes [[39]](#sources), revive only part of the design. | no node yet |
| **Optical matrix multiplication**, Goodman and colleagues, 1978 | Digital electronics improved faster. *(Our inference.)* | Neural networks made matrix multiplication the dominant workload, and silicon photonics put the optics on a chip. Work today still builds on that design [[22]](#sources). | `photonic-ai-accelerator` |
| **Stirling engine**, patented 1816 [[23]](#sources) | Steam and internal combustion took its markets. *(Our inference.)* | Bearings without contact or wear. Three NASA units have each run for over 17 years without maintenance [[24]](#sources). | no node yet |
| **Solid-state transformer**, General Electric patent filed 1968, granted 1970 [[25]](#sources) | Switches could not handle grid voltages efficiently. *(Our inference.)* | Silicon carbide switches: one tested unit runs at over 6 kV and about 180 kHz [[38]](#sources). AI data centres add demand [[26]](#sources). | `power-transformer`; no node for the solid-state type |
| **Redox flow battery**, NASA patent granted 1976 [[40]](#sources) | Grids had little need for long storage. *(scout-sonnet's reading.)* | Wind and solar power created the need. *(scout-sonnet's reading.)* | no node yet |

**Rules**

- Name the earlier work, then the complement that arrived. "Was forgotten" is not enough.
- A revival may raise confidence in feasibility and pull **P10**. It moves **P50** only if the reason it paused has gone. Many ideas were shelved for good reasons.
- Prior art is an edge only if the new work depends on it or adapts it. Otherwise it is a note.
- scout-sonnet's dossier, `.collab/research/rediscovery-and-history-gaps.md`, has 16 cases, including early electric cars, heat pipes and proof assistants. Four attach to existing nodes and twelve would be new. Check each source before entering one: the Oak Ridge history link there opens an unrelated paper.

### Factor F: Active development signal

**Field:** `development_signal`. **Question:** what has been built or tested in the last 18 months?

| Value | Test |
| --- | --- |
| `stealth-or-early` | Papers, simulations, laboratory parts or undisclosed work. No integrated prototype. |
| `active-pilots` | At least one integrated prototype, pilot plant, field deployment or clinical trial is running. |
| `commercial-race` | At least two independent organizations are building production capacity or serving customers. |
| `stalled` | The leading efforts were stopped or suspended, and nothing has replaced them. |

**Rank evidence by how hard it is to fake**

| Strength | Evidence | May move |
| :---: | --- | --- |
| 1 | An independent party measured one of the target's own numbers | P10, P50 and P90 |
| 2 | Integrated hardware completed a public test | P10 and P50 |
| 3 | Peer-reviewed result, regulatory approval or audited filing | P10, sometimes P50 |
| 4 | Preprint or company report with stated methods | P10 only |
| 5 | Roadmap, funding round, order backlog | nothing by itself; informs C and F |
| 6 | Social media post, demo video, rumour | nothing; a lead to follow up |

**Hype must not touch the target.** For every announcement, write down the difference between what was shown and what the target says:

| Signal | What was shown | What the target needs |
| --- | --- | --- |
| Starship Flight 16, 21 December 2026 | third-generation booster caught; no reflight plan given for either stage [[27]](#sources) | both of the same stages flown again within 7 days, with ≥ 50 t to orbit |
| Commonwealth Fusion's SPARC | about 80% complete; net energy gain expected in 2027 [[28]](#sources) | ≥ 50 MWe to a grid over ≥ 1,000 hours, with tritium recovered |
| Intel's High-NA lithography | over 1 million wafers exposed, including research and tool certification [[29]](#sources) | 10,000 wafers a month for 6 months, at ≤ 16 nm pitch and ≥ 80% yield |
| Fervo's Cape Station | a 33 MW block in commercial operation [[30]](#sources) | nothing in `superhot-rock-geothermal`, which needs rock at ≥ 400 °C |

If a weaker version has happened, it may deserve its own node. The original target stays.

### Factor G: Science-fiction provenance and physics horizons

**Field:** `scifi_lineage`. **Question:** who described this, and does physics allow a path to it?

Fiction and speculative engineering are good at naming destinations. Packy McCormick's [Sci-Fi Idea Bank](https://www.notboring.co/p/sci-fi-idea-bank) lists 3,567 of them. They become nodes only when we can work backwards from the destination to something that exists.

**An idea enters the graph only if all five hold:**

1. **Physics allows it.** No known law forbids it, and an order-of-magnitude estimate closes.
2. **It has real prerequisites.** At least one hard edge does specific work. "Requires electromagnetism" does not count.
3. **It has a measurable target** that a stranger could rule on.
4. **Its readiness is honest.** This is usually TRL 1–2, with status `forecast`.
5. **We can defend even odds by 2300**, counting the chance of never.

Provenance never moves a date and never counts as evidence. `scifi_lineage` records that a work described the idea. It does not claim that the work came first or influenced anyone.

| Author | Idea | Ruling |
| --- | --- | --- |
| K. Eric Drexler, *Engines of Creation*, 1986 [[31]](#sources) | machines that place atoms | Lineage for `atomically-precise-manufacturing` |
| Philip K. Dick, "Autofac", 1955 [[32]](#sources) | factories that run themselves | Lineage for `autonomous-general-factory` |
| Gerard K. O'Neill, "The Colonization of Space", 1974 [[33]](#sources) | industry and cities in orbit | Lineage for `orbital-manufacturing`; supports a rotating-habitat candidate |
| Isaac Asimov, "Reason", 1941 * | solar power beamed from space | Candidate: `space-based-solar-power` |
| Neal Stephenson, *The Diamond Age*, 1995 * | household matter compilers | Covered by `atomically-precise-manufacturing`; no separate node |
| Greg Egan, *Permutation City*, 1994 * | copied minds | Only a bounded version qualifies, such as a validated mouse-brain model. Tests 2 and 5 remain open. |
| Arthur C. Clarke, *The Fountains of Paradise*, 1979 * | space elevator | Excluded: no defensible median by 2300 |
| Freeman Dyson, 1960 * | shells of collectors around a star | Excluded: fails tests 2, 3 and 5 |
| Iain M. Banks, the Culture novels * | world-sized habitats, benevolent machine minds | Excluded: no path from present prerequisites, and no measurable target |

\* Attribution not checked against a source for this document. Open one before entering it on a node.

The science-fiction dossiers propose 20 candidates. None is approved here. The commonest weakness is test 2: a laser sail whose only hard prerequisite is `laser` says too little about what stands in the way.

## 3. The forecast object

It is allowed on `demonstrated`, `active-rd` and `forecast` nodes, and forbidden on `achieved` ones. It is optional for now. If present, only `rediscovery` and `scifi_lineage` may be left out.

| Field | Type | Factor |
| --- | --- | :---: |
| `prereq_readiness` | `assembled`, `partial`, `missing-core` | A |
| `feedback_loop` | `digital-instant`, `simulation-to-bench`, `hardware-fab`, `megaproject-regulatory` | B |
| `cycle_time` | text, up to 40 characters | B |
| `capital` | `underfunded`, `niche`, `well-funded`, `megacap` | C |
| `ai_acceleration` | `low`, `moderate`, `high`, `transformative` | D |
| `rediscovery` | optional text, up to 200 | E |
| `development_signal` | `stealth-or-early`, `active-pilots`, `commercial-race`, `stalled` | F |
| `scifi_lineage` | optional `{work, author, year, note}`, all four required; up to 160, 80, a year, 160 | G |
| `rationale` | text, up to 260 | all |

```json
"forecast": {
  "prereq_readiness": "partial",
  "feedback_loop": "megaproject-regulatory",
  "cycle_time": "2-4 years; 5-year follow-up",
  "capital": "well-funded",
  "ai_acceleration": "low",
  "development_signal": "active-pilots",
  "rationale": "Five years of recordings in 100 people sets the median. Enrolling 100 people with 10,000-channel implants before 2030 would move it earlier."
}
```

- **It holds no dates.** `year` and `year_range` remain the forecast.
- **On a `demonstrated` node** it describes the path from the demonstration to routine use. Put prior art in the node's own `rediscovery` field.
- **`rediscovery` on the node itself** is for `achieved` and `demonstrated` nodes only.
- **Evidence goes in the node's `sources`,** as before.
- `rationale` names the factor that sets the median, and the evidence that would move it.

**Rollout order.** The Rust `Node` rejects unknown fields, so data must not gain these fields before the code accepts them: first the code, then the data, then the interface.

## 4. When a date may move

1. **Read the target.** Never the headline.
2. **Apply the floors:** the observation floor, then P10 after the `as_of` year (`E10`).
3. **Ask for two keys.** P50 moves only when two reviews working from the same target agree on the direction, or when a date can be ruled out by arithmetic or by strength 1–2 evidence. One opinion opens a question. It does not move a date.
4. **Move P10, P50 and P90 separately.** Good news usually moves P10. P90 moves only if a way of failing has been removed.
5. **Walk the graph.** Across a hard edge between open nodes, no quantile of the child may come before the parent's (`E14`). Check parents and children together, before editing.
6. **If a floor looks wrong, question the edge, not the rule.** A child forced later by a parent it could do without has an edge of the wrong type.
7. **Update `date_label` and `era`** with the dates, and state the reason in the pull request.

## 5. Recalibration synthesis

Two reviews examined the 94 open nodes in December 2026: Grok 4.6 on benchmarks and hardware, and scout-sol on loops, capital and AI. This table applies section 4 to their advice. **These are recommendations. No date in `data/` has changed.**

Windows read P10 / P50 / P90. A dash means the review proposed no change or did not list the node.

### Move

Domains drafted by opus:

| Node | Now | Grok 4.6 | scout-sol P50 | **Recommended** | Why |
| --- | --- | --- | --- | --- | --- |
| `autoformalized-mathematics` | 2028 / 2032 / 2043 | 2028 / 2030 / 2040 | 2029–2031 | **2028 / 2031 / 2043** | Both agree. We take the late end: 20 papers in 2026 is far from 100,000, and faithful translation is the weak step. |
| `autonomous-research-agent` | 2028 / 2031 / 2045 | 2028 / 2029 / 2045 | 2028–2029 | **2028 / 2030 / 2045** | Both agree. Peer review and independent replication add fixed time after the work is done. |
| `ai-open-conjecture-proofs` | 2028 / 2032 / 2046 | 2027 / 2029 / 2042 | 2029–2031 | **2028 / 2031 / 2046** | Both agree, but `E14` holds it to its parents. See the note below. |
| `autonomous-materials-lab` | 2028 / 2031 / 2041 | 2028 / 2030 / 2041 | 2028–2030 | **2028 / 2030 / 2041** | Both agree. Independent confirmation keeps the tail. |
| `multi-day-iron-air-storage` | 2029 / 2033 / 2045 | 2029 / 2031 / 2043 | 2038–2045 | **2030 / 2036 / 2055** | They disagree. Orders support deployment, but 1,000 full discharges take over 11 years. The median weighs both readings of "cycle". |
| `self-healing-concrete` | 2029 / 2036 / 2054 | – | 2039–2045 | **2030 / 2039 / 2058** | Observation floor: ten years in service. |

Domains drafted by astra:

| Node | Now | Grok 4.6 | scout-sol P50 | **Recommended** | Why |
| --- | --- | --- | --- | --- | --- |
| `general-purpose-robot` | 2030 / 2036 / 2052 | 2028 / 2034 / 2052 | 2032–2035 | **2029 / 2034 / 2052** | Both agree on P50. 56% on three tasks makes a P10 of 2028 too early for 95% on 1,000. |
| `high-na-volume-fab` | 2028 / 2031 / 2041 | 2027 / 2030 / 2041 | 2028–2030 | **2028 / 2030 / 2041** | Both agree on P50. No public yield or monthly volume supports a P10 of 2027. |
| `ipv6-majority-access` | 2029 / 2036 / 2055 | – | 2043–2055 | **2037 / 2050 / 2085** | Arithmetic: 42% worldwide in April 2026 [[34]](#sources), and 4% in the African region in 2025 [[35]](#sources). The target is 95% in all five regions. |
| `chronic-high-bandwidth-bci` | 2032 / 2039 / 2056 | hold | 2042–2050 | **2035 / 2043 / 2062** | Observation floor: a P10 of 2032 needs 100 qualifying implants by 2027. |
| `multicancer-mortality-screen` | 2034 / 2042 / 2063 | – | 2044–2050 | **2034 / 2044 / 2066** | The first large randomized trial missed its primary endpoint on late-stage cancer [[36]](#sources). A new trial needs ten years of follow-up. Continued follow-up of the first keeps P10. |

**`biology-medicine`, `information-comms` and `manufacturing-robotics` carry these moves.** Nothing in `agriculture-ecology` or `mobility-aerospace` passed the two-key rule. The same is true of `physics-instrumentation` and `computation-ai`, apart from `autonomous-research-agent`.

**Note on `ai-open-conjecture-proofs`.** Grok's window comes before the parents' at all three quantiles, so it would fail `E14`. The floor itself is doubtful. Ten proofs may not need a library of 100,000 formalized papers, and an agent had already produced nine machine-checked results by May 2026 [[13]](#sources). Review whether the edge from `autoformalized-mathematics` should be `enables`. That is a separate change with its own reason, not a way to fit a date.

### Hold

| Node | Window kept | Advice | Why it holds | What would move it |
| --- | --- | --- | --- | --- |
| `fully-reusable-heavy-launch` | 2027 / 2029 / 2036 | Grok: P50 2028 | Catches are shown; reflight of an upper stage is not. | First reflight of a ship |
| `fusion-grid-power` | 2034 / 2045 / 2080 | Grok: 2031 / 2042 / 2080 | One key. Tritium recovery is unproven. | SPARC's result, expected 2027; a working breeding blanket |
| `fault-tolerant-quantum-computer` | 2029 / 2034 / 2050 | Grok: 2029 / 2038 / 2055 | Grok argued that roadmaps promise less than our target. IBM's promises the same size: 100 million gates on 200 logical qubits by 2029 [[37]](#sources). A roadmap is not evidence of delivery, so nothing moves. | IBM's intermediate machines arriving on time or late |
| `quantum-chemistry-simulation` | 2031 / 2038 / 2060 | Grok: 2033 / 2042 / 2065 | Followed the quantum computer, which holds. | The parent moving |
| `low-cost-electrolytic-hydrogen` | 2031 / 2041 / 2075 | Grok: 2033 / 2045 / 2075 | One key, though the argument about power prices is reasonable. | Audited cost from a plant of ≥ 100 MW |
| `hydrogen-reduced-steel` | 2028 / 2032 / 2043 | Grok: P50 2031 | One key, and the plant has not started. | A first year of output from Sweden |
| `tandem-solar-module` | 2028 / 2031 / 2041 | Grok: 2028 / 2030 / 2040 | One key. Durability is unproven. | Accepted lifetime tests at full size |
| `home-speech-implant` | 2029 / 2035 / 2052 | Grok: 2029 / 2033 / 2050 | One key. The approved pivotal trial is not this product. | A speech trial with ≥ 50 people |
| `predictive-virtual-cell` | 2031 / 2041 / 2070 | Grok: hold; scout-sol: 2033–2038 | They disagree. | Error near replicate noise on ≥ 20 cell types |
| `autonomous-chip-design` | 2028 / 2032 / 2045 | scout-sol: 2029–2031 | One key. | First silicon from a mostly automatic flow |
| `autonomous-general-factory` | 2038 / 2052 / 2095 | scout-sol: 2042–2048 | One key, low confidence. | The robot milestone being met |
| `forest-recovery-contracts` | 2035 / 2045 / 2070 | scout-sol: 2050–2060 | One key. Depends on whether matched sites exist already. | An inventory of current programmes |
| `superhot-rock-geothermal` | 2031 / 2039 / 2064 | both: no change | Ordinary hot-rock progress is a different milestone. | A producing well at ≥ 400 °C |
| `solid-state-ev-battery` | 2028 / 2032 / 2043 | Grok: hold | Demonstration vehicles are not 10 GWh a year. | Cycle life at ≤ 1 MPa, measured independently |

Every open node not listed keeps its window.

**A gap in the graph.** `enhanced-geothermal` records a 30-day test in 2023. Commercial operation at Cape Station in September 2026 [[30]](#sources) is a separate milestone and may deserve its own node.

### Starter values

For the eleven moves and three of the most-watched holds. B and D follow scout-sol. A, C and F are opus's reading, and C is low confidence wherever the milestone is narrower than its industry.

| Node | A | B | `cycle_time` | C | D | F |
| --- | --- | --- | --- | --- | --- | --- |
| `autoformalized-mathematics` | assembled | digital-instant | `seconds-hours` | niche | transformative | active-pilots |
| `autonomous-research-agent` | assembled | digital-instant | `minutes-hours; months to replicate` | well-funded | transformative | commercial-race |
| `ai-open-conjecture-proofs` | partial | digital-instant | `seconds to check; days to search` | niche | transformative | active-pilots |
| `autonomous-materials-lab` | assembled | simulation-to-bench | `1-14 days` | niche | high | active-pilots |
| `multi-day-iron-air-storage` | assembled | hardware-fab | `12-24 months; 1,000-cycle test` | well-funded | low | active-pilots |
| `self-healing-concrete` | assembled | hardware-fab | `3-12 months; 10 years in service` | underfunded | moderate | active-pilots |
| `general-purpose-robot` | partial | hardware-fab | `3-18 months` | well-funded | high | commercial-race |
| `high-na-volume-fab` | assembled | hardware-fab | `4-18 months` | megacap | moderate | active-pilots |
| `ipv6-majority-access` | assembled | megaproject-regulatory | `2-5 years; 12-month measurement` | niche | low | active-pilots |
| `chronic-high-bandwidth-bci` | partial | megaproject-regulatory | `2-4 years; 5-year follow-up` | well-funded | low | active-pilots |
| `multicancer-mortality-screen` | assembled | megaproject-regulatory | `3-year enrolment; 10-year follow-up` | niche | low | active-pilots |
| `fully-reusable-heavy-launch` | assembled | megaproject-regulatory | `weeks-months per flight` | well-funded | moderate | active-pilots |
| `fusion-grid-power` | missing-core | megaproject-regulatory | `5-15 years` | well-funded | moderate | active-pilots |
| `fault-tolerant-quantum-computer` | partial | hardware-fab | `6-24 months` | megacap | moderate | active-pilots |

## 6. Limits

- **The factors are judgments.** The cognitive shares in Factor D are priors, not measurements. Two careful people may differ by one value.
- **The reviews are not independent of each other's era.** Both are AI models reading much of the same news. Two keys reduce error. They do not remove it.
- **Benchmarks age quickly.** Several cited here are already saturated. Treat any result over a year old as history.
- **Score the method, not only the forecasts.** Git keeps every window. As nodes resolve, check whether about one in ten beat P10, and whether the two-key rule helped.

## Sources

Opened on 2026-12-22 unless marked otherwise in the text. Developer reports are labelled where they are used.

1. [C&EN: *Nature* robot chemist paper corrected](https://cen.acs.org/research-integrity/Nature-robot-chemist-paper-corrected/104/web/2026/01)
2. [ASML: How microchips are made](https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made)
3. [FDA: Clinical research phases](https://www.fda.gov/patients/drug-development-process/step-3-clinical-research)
4. [Neuralink: company updates](https://neuralink.com/updates/company/)
5. [Fusion Industry Association, July 2026](https://www.fusionindustryassociation.org/fusion-industry-attracts-record-annual-funding-of-4-48bn-raising-total-to-14-24bn/)
6. [Tracxn: humanoid robotics funding](https://tracxn.com/d/insights/market-reports/humanoid-robotics-report/__-CYgah_3g1YfQrxh4IvBor3oG7ldj3ZaIEgEVUCaarU)
7. [Form Energy: Series G](https://formenergy.com/form-energy-secures-750m-in-series-g-financing/)
8. [Neuralink: Series E](https://neuralink.com/updates/neuralink-raises-650m-series-e/)
9. [Wood Mackenzie: geothermal, Q3 2026](https://www.woodmac.com/reports/energy-markets-geothermal-market-update-q3-2026-150512721/)
10. [Google DeepMind: AlphaEvolve](https://deepmind.google/blog/alphaevolve-a-gemini-powered-coding-agent-for-designing-advanced-algorithms/)
11. [Epoch AI: benchmark hub](https://epoch.ai/benchmarks) and [GPT-6.3 Astra page](https://epoch.ai/models/gpt-6-3-astra)
12. [Epoch AI: inference scaling on research mathematics](https://epoch.ai/publications/inference-scaling-research-mathematics)
13. [Tsoukalas et al.: Lean proof search on open problems](https://arxiv.org/abs/2605.22763)
14. [FormalTCS](https://arxiv.org/abs/2608.20153)
15. [Paper2Lean](https://arxiv.org/abs/2611.26272)
16. [ARC Prize: GPT-6.3 Astra results](https://arcprize.org/results/openai-gpt-6-3-astra)
17. [Google DeepMind: Gemini Robotics 2.5](https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/)
18. [Figure: news, Helix 2.5, 17 September 2026](https://www.figure.ai/news)
19. [MIT News: Roman concrete, 2023](https://news.mit.edu/2023/roman-concrete-durability-lime-casts-0106)
20. [Oak Ridge National Laboratory: the reactor experiment at 50](https://www.ornl.gov/news/msres-50th)
21. [AVEVA: TMSR-LF1](https://www.aveva.com/en/our-industrial-life/type/article/chinas-tmsr-lf1-fuses-two-nuclear-breakthroughs-in-one-reactor/)
22. [Zhang et al., 2023: optical matrix multiplication, crediting Goodman](https://arxiv.org/html/2309.10232v1)
23. [NASA: free-piston Stirling convertor history, 2007](https://ntrs.nasa.gov/api/citations/20070022840/downloads/20070022840.pdf)
24. [NASA Glenn: dynamic thermal energy conversion](https://www.nasa.gov/glenn/research/dynamic-thermal-energy-conversion)
25. [U.S. patent 3,517,300, W. McMurray](https://patents.google.com/patent/US3517300A/en)
26. [Review: power delivery for AI data centres, 2026](https://arxiv.org/abs/2606.25095)
27. [Spaceflight Now: Starship Flight 16](https://spaceflightnow.com/2026/12/20/live-coverage-spacex-attempts-full-rocket-recovery-with-starship-flight-16/)
28. [Utility Dive: Commonwealth Fusion Systems, August 2026](https://www.utilitydive.com/news/what-a-billion-dollar-funding-means-for-commonwealth-fusion-systems-and-its/828515/)
29. [heise online: one million High-NA wafers](https://www.heise.de/en/news/Milestone-Intel-has-exposed-one-million-wafers-with-High-NA-EUV-11444606.html)
30. [TechCrunch: Fervo Energy, 16 December 2026](https://techcrunch.com/2026/12/16/fervo-energy-gets-4-8b-doe-loan-to-expand-its-geothermal-power-plant-for-google/)
31. [Drexler, *Engines of Creation*, chapter 1](https://web.mit.edu/cortiz/www/3.052/3.052CourseReader/3_EnginesofCreation.pdf)
32. [Philip K. Dick archive: "Autofac"](https://www.philipdick.com/mirror/websites/pkdweb/short_stories/Autofac.htm)
33. [O'Neill, "The Colonization of Space"](https://nss.org/the-colonization-of-space-gerard-k-o-neill-physics-today-1974/)
34. [APNIC: Google hits 50% IPv6, April 2026](https://blog.apnic.net/2026/04/28/google-hits-50-ipv6/)
35. [APNIC: IPv6 by region, April 2025](https://blog.apnic.net/2025/04/23/ipv6-capability-reaches-50-in-the-asia-pacific-region/)
36. [The ASCO Post: NHS-Galleri trial, June 2026](https://ascopost.com/articles/2026/06-june/annual-galleri-screening-reduced-stage-iv-cancer-diagnoses-but-missed-primary-endpoint-in-first-randomized-mced-trial/)
37. [IBM: large-scale fault-tolerant quantum computing](https://www.ibm.com/quantum/blog/large-scale-ftqc)
38. [Modular silicon carbide solid-state transformer, OSTI](https://www.osti.gov/pages/biblio/1971329-modular-sic-high-frequency-solid-state-transformer-medium-voltage-applications-design-implementation-testing)
39. [U.S. Department of Energy: Kairos Power salt facility, 2024](https://www.energy.gov/node/4845535)
40. [NASA: rechargeable redox flow cell, U.S. patent 3,996,064](https://ntrs.nasa.gov/citations/19770007638)
