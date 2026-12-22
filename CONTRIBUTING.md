# Contributing

The same rules apply to people and AI agents. You can help by adding a branch of history, proposing or settling a forecast, or replacing a weak source with a better one. You do not need to know Rust to work on the data.

If you find a mistake but do not want to edit JSON, [open an issue](https://github.com/pwyhack/tt/issues) with the node ID and a source.

**Contents:** [Workflow](#workflow) · [Add a historical branch](#add-a-historical-branch) · [Propose a frontier target](#propose-a-frontier-target) · [Resolve a frontier target](#resolve-a-frontier-target) · [Upgrade a source](#upgrade-a-source) · [What the pull request says](#what-the-pull-request-says) · [Review](#review)

## Workflow

You need Git and [Rust](https://rustup.rs/) 1.88 or newer.

1. Fork the repository and create a branch.
2. Search before adding: `cargo run -- query "your topic"`.
3. Edit `data/domains/<domain>.json`. Never edit `site/tree.json` or `site/api/` by hand.
4. Test, validate and rebuild:

   ```sh
   cargo test && cargo run -- check && cargo run -- build
   ```

5. Commit your data together with the regenerated files in `site/`.
6. Open a pull request covering one coherent change, ideally no more than 15 nodes.

`check` prints a location and a code for each problem, such as `data/domains/energy-climate.json#/nodes/5 [W02]`. Positions count from zero. Errors (`E`) must be fixed. Warnings (`W`) need an explanation if you add one. The codes are listed in [`AGENTS.md`](AGENTS.md#3-invariants).

If `site/tree.json` conflicts with another change, resolve the conflict in `data/` and run `build` again.

## Add a historical branch

1. **Define the milestone in one sentence.** It must be a capability, be datable, do work in the graph, and add a new function. "Casting hollow bronze" qualifies. "The Bronze Age" does not. See [ontology section 1](docs/ontology.md#1-scope).
2. **Open the sources and read them.** Prefer museums, papers, patents and standards bodies to encyclopedias. Date the earliest well-supported instance, and say in `summary` what the date marks.
3. **Add the node** to the field that matches what the capability does, not what it is made of. All fields are described in [ontology section 4](docs/ontology.md#4-nodes). Choose `layer` with [`docs/levels.md`](docs/levels.md).
4. **Add incoming edges** in the same file. Aim for two to four, each from the nearest prerequisite.
5. **Add at least one outgoing edge.** It goes in the file of the **later** node's field.

Choose the strongest edge type that is true:

| Type | Use when |
| --- | --- |
| `requires` | the later capability could not have worked without it |
| `bottlenecks` | as `requires`, and it was the last missing piece |
| `enables` | it helped, but another route existed |
| `derives-from` | the later one adapts this specific design |

Every edge needs a `note` giving the mechanism. "Precise boring gave pistons a steam-tight fit" is a note. "Was important for" is not. Coming earlier is not a reason.

## Propose a frontier target

A forecast claims that by a given year it is even odds that these tests will have been met.

1. **Write `targets` first**, before thinking about dates. Give a metric, a number with a unit, and the conditions. A stranger should be able to rule on it.

   | Weak | Strong |
   | --- | --- |
   | Practical fusion power | ≥ 50 MWe net delivered to a grid, averaged over ≥ 1,000 hours |

2. **Set the status and TRL** from what works today. Use `active-rd` if funded teams have working key components, and `forecast` if not.
3. **Estimate the window.** Look at completed analogues, then at the slowest hard prerequisite, then add time for trials, licensing and construction. `year` is the median, and `year_range` is `[P10, P90]`.
4. **List `bottlenecks`,** including those that are not technical.
5. **Connect it** with at least one hard edge. Edges into an open goal have confidence `projected`.

If you cannot defend even odds by 2300, the idea does not get a node yet. The full method is in [ontology section 6](docs/ontology.md#6-forecasting).

## Resolve a frontier target

A target is resolved when **every** test in `targets` has been met and a source shows it.

1. Set `status` to `achieved`, with `trl` 9, or to `demonstrated`, with `trl` 4–8, if it has worked only in a limited setting.
2. Set `year` and `date_label` to the actual date, update `era`, and remove the forecast `year_range`.
3. Remove `targets` and `bottlenecks` if the node is `achieved`. They are optional if it is `demonstrated`.
4. Rewrite `summary` in the past tense, and cite the evidence.
5. Change each incoming edge from `projected` to `documented`, with a source, or `inferred`.
6. Leave `layer` alone. It does not change when a forecast comes true.

**Never move a target to match an outcome.** If only a weaker version happened, add that version as its own node and leave the original open. Git keeps every earlier forecast, so the record can be scored.

To revise a date without resolving the goal, give the evidence that changed your mind. A quiet slip is a defect.

**About `as_of`:** this is the date a file was last reviewed, and it should move only after a real review. The compiler takes the present year from the *earliest* `as_of` in `data/`, so a result from a new year cannot be recorded until every data file has been reviewed into that year.

## Upgrade a source

This is the best first contribution. Nine milestones in edition 2.0.0 cite only an encyclopedia and trigger warning `W02`:

| Field | Milestones |
| --- | --- |
| Materials & Chemistry | `mineral-acids`, `lead-chamber-process`, `coke-smelting` |
| Energy & Climate | `percussion-well-drilling`, `water-powered-bellows`, `windmill` |
| Infrastructure & Mathematics | `masonry-arch`, `roman-roads` |
| Computation & AI | `abacus` |

1. Run `cargo run -- node abacus` to see the date and claim being made.
2. Find a museum record, paper, patent or institutional page that supports **that** claim, and read it.
3. Add it to `sources` with a `title`, an `https` URL and the right `kind`: `primary`, `paper`, `institutional` or `standard`. A node may have up to five sources.
4. If the better source disagrees with the date, correct the date or add a `year_range`, and say so in the pull request. Check that the edges still run forward in time.
5. Run `cargo run -- check`. The `W02` warning for that node should be gone.

Do not relabel an encyclopedia to silence the warning. `cargo run -- check` always shows the current list.

Edges need sources too. Most historical edges are `inferred`. Finding a source that supports the relationship itself lets you change one to `documented`.

## What the pull request says

- What was added or changed, by ID
- Which source supports each date, and what the date marks
- For each new node, the question that decided its layer, such as "Q6, reads"
- For forecasts, the analogues used, the slowest prerequisite, and what evidence would move the median by five years
- Any warning you leave, and why
- What you are least sure of
- Whether an AI agent drafted it, and which one

## Review

The compiler checks structure. Reviewers check meaning:

- Does each source say what the node claims?
- Is each `requires` edge really required?
- Could a stranger rule on each target?
- Is the wording plain, with no superlatives and no inevitability?

AI-drafted work is welcome and held to the same standard. If you submit it, you answer for it: open the sources yourself.

For capabilities with serious misuse potential, stay at textbook level. Record that they exist, when, and what they depended on, without designs, quantities or acquisition routes.

**Changes to code or rules.** A new validation rule needs a test in `src/tests.rs` and matching updates to the schema and [`docs/ontology.md`](docs/ontology.md). For a large change, open an issue first. Maintainers handle deployment.

Contributions are released under the [MIT License](LICENSE).
