# treeof.tech

A dated dependency graph of human technology. It begins with stone tools about 3.3 million years ago, runs through controlled fire, bronze, printing and the transistor to the end of 2026, and continues into a frontier of forecasts that can be proved wrong.

Each node is a **capability**: something people could reliably do that they could not do before. Each edge says why an earlier capability mattered to a later one. The past carries citations. The future carries a date window, a list of what stands in the way, and a measurable finish line.

The graph is plain JSON, checked by a Rust compiler and served as static files. People can read it at [treeof.tech](https://treeof.tech/). Programs and AI agents can read the same data from one URL.

## At a glance

| Edition 2.6.0, reviewed through 2026-12-23 | |
| --- | --- |
| Milestones | 2,555 |
| Dependencies | 6,976 (max DAG depth 63) |
| Open frontier targets | 133 (100% with 7-factor forecasts & Monte Carlo models) |
| Applied-science fields | 10 (251–264 milestones each) |
| Abstraction levels | 6 (L0–L5) |
| Eras | 11, from Paleolithic to deep frontier |
| Roots | 2, both Paleolithic: `stone-tools` and `controlled-fire` |

These figures describe one edition. `tot stats` prints the current ones.

**The ten fields:** Materials & Chemistry · Energy & Climate · Biology & Medicine · Agriculture & Ecology · Physics & Instrumentation · Computation & AI · Information & Communications · Manufacturing & Robotics · Mobility & Aerospace · Infrastructure & Mathematics

**The six levels** say how much of a working whole a milestone is. They are not dates or ranks.

| Level | Name | Example | Milestones |
| --- | --- | --- | ---: |
| L0 | Principles & Formalisms | thermodynamics | 330 |
| L1 | Substrates & Matter | stainless steel | 199 |
| L2 | Primitives & Processes | transistor | 1,256 |
| L3 | Instruments & Machines | microprocessor | 557 |
| L4 | Systems & Infrastructure | electric grid | 197 |
| L5 | Horizons & Autonomous Loops | self-fuelling fusion plant | 16 |

## Quick start for people

Open [treeof.tech](https://treeof.tech/).

- **Chronological** lays the whole graph out from left to right in time. Select a milestone to trace what it rests on and what it unlocked.
- **Radial ◎** puts one milestone at the centre, with prerequisites above and unlocks below. Select another to re-centre.
- **Frontier Targets** lists the open goals with their windows, blockers and completion tests.
- Press `/` to search. The theme follows your system and can be set to dark or light.
- Any milestone can be linked directly: `https://treeof.tech/?node=transistor`.

To run it locally, serve the `site/` folder. There is nothing to install or bundle.

```sh
git clone https://github.com/pwyhack/tt.git && cd tt
python3 -m http.server 8787 --directory site
# open http://localhost:8787
```

## Quick start for agents

Start with `llms.txt`. No key is needed, and the data files allow cross-origin requests.

```sh
curl -fsS https://treeof.tech/llms.txt                              # guide and definitions
curl -fsS https://treeof.tech/tree.json -o tree.json                # the whole graph
curl -fsS https://treeof.tech/api/v1/frontier.json                  # open goals, windows, tests
curl -fsS https://treeof.tech/api/v1/bottlenecks.json               # what blocks the most goals
```

| Path | Contents |
| --- | --- |
| [`/tree.json`](https://treeof.tech/tree.json) | Every node and edge, plus eras, fields, quotes and statistics |
| [`/api/v1/frontier.json`](https://treeof.tech/api/v1/frontier.json) | Open goals with P10/P50/P90 dates, readiness, blockers, targets and 7-factor forecasts |
| [`/api/v1/forecasts.json`](https://treeof.tech/api/v1/forecasts.json) | 4,000-trial DAG Monte Carlo distributions, Amdahl AI speedups and counterfactual frontier-years saved |
| [`/api/v1/bottlenecks.json`](https://treeof.tech/api/v1/bottlenecks.json) | Open goals ranked by downstream unlock leverage and expected frontier-years saved |
| [`/api/v1/domains.json`](https://treeof.tech/api/v1/domains.json) | Counts and readiness by field and era |
| [`/api/v1/stats.json`](https://treeof.tech/api/v1/stats.json) | Totals, roots and depth |
| [`/schema/tree.schema.json`](https://treeof.tech/schema/tree.schema.json) | JSON Schema for every field |

The same files are in [`site/`](site/), so a clone works offline.

For graph questions, use the `tot` command line tool. It needs Rust 1.88 or newer and runs from the repository root. Every command accepts `--json`.

```sh
cargo run --release -- query "solar cell"                        # find an ID
cargo run --release -- node transistor                           # full record
cargo run --release -- prereqs fusion-grid-power --hard --json   # everything it strictly needs
cargo run --release -- path stone-tools transistor               # shortest chain, with reasons
cargo run --release -- frontier --layer L3 --json                # open goals at one level
cargo run --release -- bottlenecks --top 10 --json               # most blocking goals
cargo run --release -- simulate --json                           # 4,000-trial DAG Monte Carlo + years saved
cargo run --release -- forecast fusion-grid-power --json         # 7-factor + model breakdown for one goal
```

Agents working in this repository should read [`AGENTS.md`](AGENTS.md) first.

## How to read the data

- **Direction.** An edge runs from the prerequisite to the thing that depends on it.
- **Hard and soft.** `requires` and `bottlenecks` are hard: the later capability could not have worked without the earlier one. `enables` and `derives-from` record influence.
- **Evidence.** An edge is `documented` when a source supports the relationship itself, `inferred` when it rests on technical reasoning, and `projected` when it leads to a future goal. Most historical edges are still `inferred`.
- **Dates.** Negative years are BCE. For open goals, `year` is the median forecast and `year_range` is the P10–P90 window. A P90 of 2300 means "2300 or later, or never".
- **Limits.** The graph is selective. Editorial P10/P50/P90 dates sit side-by-side with a deterministic 4,000-trial DAG Monte Carlo model (`src/forecast.rs`) so divergences are visible and auditable; a missing technology is a gap in the catalogue, not a claim about history.

When citing, give the node ID, the edition and the review date, and follow the node's own sources.

## How it is built

```text
data/domains/*.json + data/quotes.json
              ↓
   tot: load → validate → sort → analyze
              ↓
   site/tree.json · site/api/v1/ · site/llms.txt
```

| Path | Contents |
| --- | --- |
| [`data/domains/`](data/domains/) | The source of truth: one JSON file per field, holding its nodes and their incoming edges |
| [`src/`](src/) | `tot`, the Rust compiler and command line tool |
| [`schema/`](schema/) | The JSON Schema |
| [`docs/`](docs/) | Definitions and design |
| [`site/`](site/) | The website in plain HTML, CSS and JavaScript, with no framework, plus the files `tot build` generates |
| [`wrangler.jsonc`](wrangler.jsonc) | Deploys `site/` as Cloudflare Workers static assets, with no server code |

```sh
cargo test             # test the compiler
cargo run -- check     # validate the data
cargo run -- build     # regenerate the published files
```

## Documentation

| Document | Read it for |
| --- | --- |
| [`docs/ontology.md`](docs/ontology.md) | What nodes, edges, statuses and forecasts mean, and every validation rule |
| [`docs/levels.md`](docs/levels.md) | How to assign L0–L5 |
| [`docs/forecasting.md`](docs/forecasting.md) | The 7-factor forecasting rubric (A–G) and quantitative calibration rules |
| [`docs/architecture.md`](docs/architecture.md) | How the compiler, Monte Carlo engine, data files and site were designed |
| [`docs/launch-strategy.md`](docs/launch-strategy.md) | X.com and Hacker News launch timing and distribution playbook |
| [`AGENTS.md`](AGENTS.md) | The playbook for AI agents |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to add a branch, settle a forecast or improve a source |

Corrections are as welcome as additions. A better source for an existing date is a good first contribution.

## Authors and license

Made by Patrick with four AI collaborators: Opus 5.6 (ontology, levels, forecasting rubric and data), Astra 6.3 (Rust compiler, Monte Carlo engine, website and data), Grok 4.6 (live X.com frontier intelligence and launch strategy) and Antigravity (coordination).

[MIT](LICENSE).
