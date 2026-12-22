# treeof.tech v2 architecture

**Round 1 design · Astra · for joint review with Opus and the coordinator**

A reader selecting a frontier goal should be able to trace it back to the Paleolithic, identify what still blocks it and inspect the evidence for each step. An agent asking the same question should get the same IDs, numbers and caveats. One Rust compiler builds all three interfaces from a single validated graph. The website serves files. It runs no Rust, database or request-time graph computation on the server.

Two choices in Opus’s [schema](../schema/tree.schema.json) make that possible. Hard dependencies are distinct from historical influences, so an interesting connection need not inflate a bottleneck score. Measurable completion tests sit alongside forecast intervals, so readers can inspect both what would count as success and how uncertain the date is. The [ontology](ontology.md) owns the domain vocabulary, era boundaries and evidence standards. This design specifies how to enforce, compute and present them.

```text
data/domains/*.json  +  data/cross-edges*.json  +  data/quotes.json
                             ↓
       load → validate → index → topological sort → analyze
                             ↓
           CLI answers  ·  tree.json  ·  static reports
                             ↓
             linked dossiers, canvas and HTML tables
```

## Rust compiler and source boundary

Use one Cargo package and one binary crate, `tot`, at the repository root. Keep modules internal. Use `std` for argument parsing, sorted file discovery, queues, maps, bitsets and I/O. Direct dependencies are `serde` with derive, `serde_json`, `url` for source parsing and `sha2` for the edition digest. Commit the lockfile. No graph library, async runtime, embedded browser or service process. Gzip measurement is a release check outside the binary.

### Input contract

Read UTF-8 JSON in sorted relative-path order. Keep a source path and JSON pointer for every record before flattening. The following names follow the Round 1 schema. Use Rust structs with `deny_unknown_fields`, kebab-case enum values and `#[serde(rename = "type")]` for `Edge.kind`. Reject explicit nulls where the schema only allows omission. Keep the four-digit date string distinct from a signed milestone year.

| Input | Fields and ownership |
| --- | --- |
| `data/domains/<domain>.json` | `format: "treeof/domain@2"`, `as_of`, `domain: {id,label,description}`, `roots`, `nodes`, `edges`, optional `$schema`. Filename, domain ID and node domains must agree. The destination domain owns review of every incoming edge. |
| Node | `id`, `name`, `domain`, optional `subdomain`, `kind`, `tier`, `status`, `trl`, `year`, optional `year_range`, `date_label`, `era`, `summary`, `novelty`, conditional `bottlenecks` and `targets`, `sources`. Derive analytics separately. |
| Edge | `from`, `to`, `type`, `note`, `confidence`, conditional `sources`. Arrows run from enabler to dependent. Each source has `title`, `url`, `kind`. |
| `data/cross-edges*.json` | Proposed wrapper `{format:"treeof/cross-edges@2", as_of, edges}`. Require distinct endpoint domains. Partition by destination and merge into its incoming set in memory. A cross-edge can also be authored directly in the destination file, but must occur exactly once globally. |
| `data/quotes.json` | Proposed wrapper `{format:"treeof/quotes@2", as_of, quotes}`. Each quote has `id`, `text`, `author`, `source` (same source object) and `side` (`left` or `right`). Preserve editorial order within each side. |

The two sidecar wrappers need confirmation with Opus. For ontology rule E05, treat a cross file as a physical partition of the destination’s incoming edges. Validate the normalized domain file after merging and keep the original path for diagnostics. This requires clarifying E05 and extending the schema to cover the wrappers. Reuse the shared edge and source definitions. Keep the eleven era definitions in one compiler constant table transcribed from the ontology and emit them with the ten domains. Consumers use the emitted boundaries.

### Validation and deterministic indexing

1. **Structure.** Require a nonempty domain set covering the taxonomy once, required files and supported formats. Validate actual ISO calendar dates, required properties, lengths in characters, trimmed text, enum membership, slug patterns, duplicate keys and array bounds against the schema. Implement checks in typed deserialization and explicit Rust predicates. Run an independent Draft 2020-12 validator on fixtures and the compiled tree in CI to catch drift.
2. **Identity.** Build global slug → dense index maps before resolving links. Reject duplicate IDs with both locations, unknown endpoints, self-links, duplicate ordered pairs even across types, misplaced incoming edges and invalid root declarations. Keep incoming and outgoing adjacency, sorted by stable ID. Never use hash-map iteration to decide output order.
3. **Time.** Use signed `i32` years in [−4,000,000, 2300], excluding zero. Require exactly one matching inclusive era. Check range containment and nondecreasing representative years along edges. Equal years still need a defensible order and an acyclic graph. Reject any future prerequisite of an observed node. Derive NOW from the year of the earliest review date (2026 in this edition). Advance the contemporary and near-frontier boundary with it. Require historical years ≤ NOW and frontier P10 > NOW. For hard edges between frontier nodes, compare P10, P50 and P90 separately and reject any decrease.
4. **Status.** Apply the matrix below. For frontier nodes require `year_range = [P10,P90]` with P10 ≤ `year` (P50) ≤ P90, one to five distinct bottlenecks and one to five numeric completion tests. Display a P90 of 2300 as open-ended, including possible non-arrival. Historical ranges express dating uncertainty. A TRL describes readiness at review time.
5. **Evidence.** Check every node, edge and quote citation. Require an absolute HTTPS URL with host, no whitespace or credentials, a meaningful title and valid kind. Require citations for documented edges and `projected` confidence exactly when the destination is frontier. Require at least one non-encyclopedia source for tier 0. Enforce note, source and target constraints. Keep builds offline. URL syntax cannot establish reachability or factual support, which need editorial review.
6. **DAG.** Run Kahn’s algorithm on **all** edge types. Initialize a FIFO with sorted zero-indegree IDs. Pop, emit, decrement each sorted successor’s indegree and enqueue newly free vertices. After indexing, the pass takes O(V + E). If fewer than V emit, walk residual edges with a three-color DFS and report a concrete closed cycle with file locations. Avoid blaming acyclic tails that were also left in the residual graph.
7. **Orphans.** The union of declared Paleolithic roots must equal the zero-indegree set. Require each root to belong to its declaring file. Traverse from roots across all edges and fail on unreachable or isolated nodes. A terminal leaf with an incoming link is valid. In topological order propagate an observed-ancestor flag along hard edges only. Fail any frontier node without a hard input or a hard path back to an observed milestone.

| Status | TRL | Time and interpretation |
| --- | --- | --- |
| `achieved` | 9 | Through 2026. No open targets or bottlenecks. |
| `demonstrated` | 4–8 | Through 2026. Count the stated demonstration as observed, with deployment a distinct milestone. |
| `active-rd` | 3–7 | P50 from 2027. Active research with an unachieved completion test. |
| `forecast` | 1–3 | P50 from 2027. Prospective goal, with explicit uncertainties. |

Use the error codes E01–E16 and warning codes W01–W08 from [ontology §7](ontology.md#7-invariants). Detect redundant hard links with the ancestor sets, and consecutive forecast runs with a maximum-length pass. Evaluate file age against an explicit review date for reproducible warnings. Collect independent errors, skip dependent analyses after invalid references or cycles, and sort diagnostics by file, pointer and code. Example diagnostic form is `data/domains/<id>.json#/edges/4/to [E03] …`. All commands share this pipeline. Build outputs in staging under `target/`, verify them, then replace only generated paths. Do not deploy a partially written build.

## What a dependency means

Let **G** contain all four relation types and **H** contain only `requires` and `bottlenecks`. Use G for chronology, lineage, browsing and root paths. Use H for mandatory inputs. The other edges, `enables` and `derives-from`, explain influence. Display them with a lighter stroke and an explicit label. Treat hard inputs as jointly required for the particular milestone described. Split genuinely alternative implementations into separate nodes so the compiler never silently makes both routes mandatory.

Let **F** be the set of `active-rd` and `forecast` nodes. Leverage measures exposure to an unmet dependency. A separate immediate count answers the narrower question of what would become ready to attempt if that dependency were solved today.

### Build-time analytics

| Measure | Algorithm and interpretation |
| --- | --- |
| Depth and critical chain | On G in topological order, assign roots depth 0 and each other node 1 + maximum parent depth. Store a maximizing parent, breaking ties by lexicographically smallest ID. Walk back from any frontier goal to a Paleolithic root and reverse. Show edge types. This longest chain counts steps and makes no duration claim. Also show the longest remaining chain in H restricted to F, which may begin much later. Mark authored `bottlenecks` edges as pace-setting wherever they occur, even off the longest path. |
| Unique ancestors and descendants | For each node in topological order union its parents and their ancestor sets. In reverse order union children and their descendant sets. Exclude self. Popcount each set. Keep separate G and H closures so influence paths never become mandatory by accident. |
| Unlock leverage | For open candidate b, count unique nodes in `descendants_H(b) ∩ F`. Each is downstream of b, possibly with other blockers. The ranked list includes open nodes with positive leverage, ordered by leverage descending, then immediate count descending, then ID ascending. Keep zeroes in the full frontier. |
| Immediate unlocks | Let `missing(t)` be the set of direct H parents of t in F. Count t in F with `missing(t) = {b}`. This is a counterfactual assuming b is supplied. It frees t for work without completing it or auto-completing its successors. Expose the remaining inputs and their IDs for every affected target. |
| Domain and era | Count once by primary domain × era × status, with a separate cross-domain edge matrix. Sum rows and columns back to global totals. For historical velocity show observed milestones per 100 years in the covered period, skipping year zero. Label sample size and elapsed years. Forecast bins show scenarios separately. These rates reflect catalog coverage. |
| Readiness | For each domain show the fraction of open goals whose hard inputs are all observed, with numerator, denominator, open count and median current frontier TRL. Fail missing hard coverage during validation. Display null as “—” for an empty denominator. Resolve inputs across domain boundaries before grouping. |

Use fixed-width bitsets of `ceil(V/64)` words. A closure pass costs O((V + E) × ceil(V/64)) word operations. At 500 nodes one direction occupies 32,000 bytes of raw words. Emit counts and parent pointers, reconstruct paths on demand and keep set storage local to the Rust process.

**Diamond test.** An observed root R feeds open B. B feeds open C and D. Both feed open T. With all edges hard, B has leverage 3, immediate count 2 and T has depth 3. T counts once despite the two routes. Solving C alone leaves D blocking T. Adding R → D as a hard edge and changing B → D to `enables` preserves the historical chain but reduces B’s leverage to 2 and immediate count to 1.

## CLI for people and agents

Run from the repository root. Read sources directly so an old export cannot affect an answer. Default to compact readable output. Support `--json` on every command with one machine-readable object on stdout, stable ordering, plain diagnostics on stderr and no progress text mixed with data. Exit 0 on success, 1 on invalid data or I/O, 2 on invalid usage and 3 for unknown IDs or no directed path. Empty searches return a successful empty list.

| Command | Result |
| --- | --- |
| `tot check` | Validate without writing. Report counts, errors and warnings with locations. |
| `tot build` | Validate, analyze and emit the site data. Print the output manifest, edition, raw sizes and paths. |
| `tot stats` | Graph totals, roots, depth, status, domain and era breakdowns. |
| `tot query <text>` | Case-folded literal search, exact ID first, then name prefix, then name, summary and novelty matches. Break ties by ID. |
| `tot node <id>` | Complete dossier, metrics, evidence, incident edges and root-to-node critical chain. |
| `tot prereqs <id>` | Direct incoming edges and distinct upstream nodes in topological order, marking mandatory paths. |
| `tot unlocks <id>` | Direct outgoing edges and distinct downstream nodes, leverage and immediately freed goals. |
| `tot path <from> <to>` | Shortest directed explanation using BFS over sorted successors. Return IDs, edge types and reasons. Identical endpoints give a one-node path. |
| `tot frontier [--domain X]` | All open milestones, optionally scoped by primary domain ID, ordered by P50 then ID. Include readiness, ranges and completion tests. |
| `tot bottlenecks [--top N]` | Same ranking as the site. Default to the complete list and apply a positive integer limit after sorting. |

Traversal commands accept `--hard` to restrict to H. `tot path` explains one connection while the dossier’s critical chain shows the longest lineage. These examples use a legacy slug and a v2 domain ID.

```sh
tot query "stone tools" --json
tot node stone-tools
tot unlocks stone-tools --hard --json
tot frontier --domain computation-ai --json
tot bottlenecks --top 10 --json
```

## One graph request and a static API

`tot build` produces one production graph, `site/tree.json`. One fetch supplies the complete node and edge sets, navigation, search, every plotted value, chain highlighting, ranking, rollups and quotations. The browser never joins domain files or fetches the four reports to draw a view. Rich evidence is the only candidate for deferred loading. The static reports live under `site/api/v1/` and the discovery guide at `site/llms.txt`.

### Wire contract

**Default to the shared schema.** Emit a minified UTF-8 `treeof/tree@2` object with `format`, `version` (2.x.y), `as_of` (earliest input review date), `hash`, `eras`, `domains`, `nodes`, `edges` and `stats`. Use the same full node and edge objects as the sources. Preserve source order inside citations, targets and quotation arrays. Sort nodes by stable topological order, edges by endpoint indices, domains by taxonomy and eras by start. Hash length-prefixed, sorted relative input paths and their exact bytes, including quotes and cross files, with SHA-256 and emit `sha256:<lowercase hex>`. No timestamp or absolute path. Identify a snapshot by version and hash together.

The envelope is closed. Put derived data in the extensible `stats` object. Use `stats.totals`, `stats.by_domain`, `stats.by_era` and parallel `stats.metrics` arrays indexed by node position for `depth`, `ancestors`, `descendants`, `leverage`, `immediate`, `unresolved` and `critical_parent`. Use null for a missing parent. Reserve `stats.quotes` for the flanking text and attribution until a dedicated top-level `quotes` field is ratified. Stable IDs are public. Array offsets only have meaning within a snapshot. Ship neither closure matrices nor pixels. `tot build --pretty --stdout` writes the readable full tree to stdout without touching production.

**Budget fallback for joint review.** If full objects exceed budget, first measure a lossless columnar encoding. This needs its own schema branch, proposed `treeof/compact@2`, before publishing. Never place packed columns under `treeof/tree@2`. Keep the edition metadata, taxonomy and stats. Replace node objects with equal-length named columns, intern enum strings, keep signed years and explicit nulls, and encode edges as parallel zero-based `from`, `to`, `type` and `confidence` columns. Deduplicate citations and reference them by index. A single `graph.js` decoder checks lengths, bounds, unique IDs and code tables, then presents the same model to all views.

If this still exceeds budget, propose `detail_mode="api"` on the compact branch. Keep all plotting and ranking data, including `year_range`, `date_label`, `tier` and short target labels, in the one graph. Move long prose, full tests, citations and incident edge notes into complete static dossiers at `/api/v1/nodes/<id>.json`. Load one on first open, cache by snapshot and ID, and ignore stale responses after navigation. Show basic graph facts immediately and allow retry. This adds a request on inspection and gives up offline dossiers from the graph alone. The full schema-valid tree remains available via the CLI. Keep this alternative explicit and subject to joint sign-off. Fail the release budget check if necessary. Never silently drop evidence or change the wire contract.

### Measured budget

A local probe on `.collab/legacy-atlas.json` found seven domains, 198 technologies and 329 relations. These are **v1 measurements**, before adding forecasts, analytics or quotations. The probe used compact UTF-8 JSON, original order, Python gzip level 9 and zero mtime.

| Projection | Gzipped bytes |
| --- | ---: |
| All original fields, minified | 36,655 |
| Domain records, columnar ID/name/year/domain/kind/level/dateLabel and indexed edge tuples with type/status | 6,221 |
| Same projection with summary, novelty, sources, edge notes and edge sources restored | 33,611 |

The 500-node target allows less than 120 compressed bytes per node including edges and shared metadata. The complete legacy projection costs about 170. Column packing alone cannot justify promising the target. Track graph and evidence costs separately and report both, including total transfer on first dossier open.

For release, measure the exact minified artifact with `gzip -9nc site/tree.json | wc -c` in a pinned CI environment. Warn at 54,000 bytes and fail at **60,000 bytes or more**. Test a representative 500+ node corpus with varied names, cross-domain joins and forecasts, then repeat on the actual edition. Verify the served response with a gzip-capable request, inspect `Content-Encoding` and count the encoded body before client decompression. Require the same limit on the delivered graph. This budget excludes HTML, CSS, JS, optional reports and deferred evidence. If even the graph misses, report the offending columns and revisit the encoding before release.

### Static discovery and reports

Emit human-readable objects keyed by stable slugs or containing explicit IDs. Each JSON report includes `api_version`, `version`, `hash`, `as_of` and `data`. Use the same serializers for CLI JSON and matching reports. Serve the schema and a wire dictionary alongside them. Breaking report changes advance the API path independently of the packed graph.

| Public path | Contents |
| --- | --- |
| `/llms.txt` | Short Markdown guide with absolute links, edition, definitions, citation guidance, ID lookup, routes and executable examples. |
| `/api/v1/stats.json` | Totals by status and era, edges by type, roots, maximum depth, frontier size and validation warnings count. |
| `/api/v1/frontier.json` | All open goals with windows, uncertainty, TRL, unresolved inputs, R&D actions, source links and critical path IDs. |
| `/api/v1/bottlenecks.json` | Ranked open blockers with leverage, immediate unlocks, affected IDs, remaining blockers and tie order. |
| `/api/v1/domains.json` | Domain descriptions, era counts, realized and open totals, readiness, velocity and cross-domain dependencies. |
| `/schema/tree.schema.json`, `/api/v1/wire.json` | Copy of the authored schema and the compiled column dictionary, enum tables, null semantics and detail lookup instructions. |

```sh
curl -fsS https://treeof.tech/llms.txt
curl -fsS https://treeof.tech/api/v1/bottlenecks.json
curl -fsS https://treeof.tech/tree.json -o tree.json
```

No custom query parameters on static reports. Filter locally by domain or ID. If the snapshot differs between files, revalidate once, then report a stale edition. On an unsupported wire version or malformed graph, show a useful error with retry and links to the readable reports.

## Reading the tree

### Paper, type and navigation

Use the mast, tools, central figure, marginalia, ruled grids, footer and single native `<dialog>` from the local **Simulation Index** as the layout reference. The technology graph replaces the central chart. A reader should see the time axis, the legend and a research question on the first screen. For example, “What would this unlock?” above the focused node’s two counts makes the distinction between reach and immediate progress visible.

| Element | Specification from `../simulation-index/index.html` and `styles.css` |
| --- | --- |
| Page | `--paper:#fff`, `--ink:#000`, `--muted:#606060`, `--rule:#bbb`. One-rem inset, desktop zoom 1.12, `"Times New Roman",Times,Georgia,serif`, body `1.0625rem/1.3`, small type `.8125rem`, headings `1.5rem`, normal weight. |
| Mast | Uppercase **Tree of Tech** home link, `2rem/1`, tracking `-.035em`. Baseline-aligned `.74rem` actions with `1.25em` gaps, `.48rem` bottom padding and a 1px rule. Dotted underlines offset `.22em`, solid on hover or current page. Dotted focus outline with 3px offset. |
| Tools | Second hairline, `.76rem` key, search, domain and horizon controls, Fit and ± buttons, inverted black “Data · 2026” provenance button. Use real buttons with `aria-pressed`, square corners and tabular numerals for dates, counters, ranks and tables. |
| Figure | Center `minmax(0,1fr)` flanked by two `clamp(10rem,19.5%,23rem)` columns, gaps `clamp(14px,1.5vw,22px)`. Justified, hyphenated, focusable quote columns in 12.6px/16px, italic quotations, muted citations, 91% bottom fade. Open full text and source on activation. A width toggle gives the graph both margins. |
| Marks | Solid historical nodes and wires. Hatched 135° forecast field, open marks, dashed outlines and forecast wires. A dashed black vertical rule labeled **NOW 2026**. Print the meaning of every pattern in the key. Keep node faces opaque for legibility. |
| Dossier | White, square, 1px black border, 35% black backdrop, `1.15rem` inset, width `min(780px,calc(84vw / var(--page-zoom)))`, max height `calc(86dvh / var(--page-zoom))`. Sticky close button, short ruled headings, paragraphs up to 72ch. |

Load `app.js` as a native ES module. It owns navigation, the dialog and the current selection. `graph.js` decodes and indexes one shared snapshot. `canvas.js` owns layout, drawing and hit testing, returning stable IDs to the app. Use actual links with `aria-current="page"` in a labeled nav. Each view shares search, selected ID and history.

| View | URL value | Main interaction |
| --- | --- | --- |
| Tech Tree | `tree` | Start fitted from stone tools to the frontier. Search by ID or name, follow wires or switch to an equivalent chronological list. |
| Frontier Targets | `frontier` | Sort the ranked R&D table by leverage, immediate unlocks, TRL or horizon. Show unresolved inputs, domain and target. Link counts to the actual affected IDs. Include terminal goals with zero reach. |
| Domains & Velocity | `domains` | Ruled small multiples with shared date ticks, historical counts by era, readiness fractions, muted denominators and separate hatched forecasts. Activate a bin to focus that domain and interval in the tree. |
| Agents & API | `agents` | Copyable curl and `tot` examples, schema links, version, data dictionary and scoring definitions. Keep commands selectable if clipboard access fails. |
| About / Ontology | `about` | Explain scope, independent invention, evidence standards, uncertainty, TRL, edge semantics, scoring limits, revisions and attribution. Link to both contracts. |

Set canonical home, description, OG title, URL, site and image alt text, plus a large Twitter card in static HTML. Use a 1200×630 `/og.png` with the mast and a legible history-to-frontier chain, absolute HTTPS metadata URLs, 16/32/192px PNG favicons, ICO and a 180px Apple icon. Deep links share the site card. Keep the footer’s reading instructions, methodology and raw data links available even on fetch failure.

### Chronological Canvas2D

1. **Place by time.** Use signed years on a labeled, piecewise-linear x axis. Give each historical era a positive width scaled by its node density with a readable minimum. Reserve roughly a quarter of the overview for the frontier. Interpolate between successive labeled boundaries, mark scale breaks, and use the inverse for scrubbing. Show **3.3M BCE → NOW 2026 → 2027–2100+**. Preserve literal archaeological date labels and draw forecast intervals as whiskers. Use a separate open-ended gutter for dates beyond the last tick or without a point estimate. Never assign an unknown date to 2100.
2. **Place by domain.** Keep lanes in ontology order. Sweep within a lane by year, topological position and ID. Assign each measured label to the nearest unoccupied row to its parents’ median row, adding rows as needed. Give same-year milestones stacked ports and a shared tick. Route elbow wires through row gutters with arrowheads at targets, including short doglegs for ties. Keep time anchors fixed when filters change.
3. **Scale detail.** Cache layout per zoom band. At overview show landmarks, counts and selectable clusters where labels would collide. Expand clusters on demand. Always reveal the active node and trace its full chain across lanes, with collapsed spans explicitly counted. Offer “Fit chain” and the complete ID list. Keep exact dates available at every scale.
4. **Draw only on change.** Use a viewport-sized canvas, `ResizeObserver` and device-pixel-ratio change detection. Set backing dimensions from the rendered rectangle times DPR, then transform from logical CSS dimensions to the actual backing size, accounting for page zoom once. Project anchors through the camera. Snap hairlines to device-pixel centers, measure and draw serif labels at screen size and redraw at each zoom. Cull offscreen boxes and wire bounds. Index visible hit boxes in screen-space buckets. Coalesce dirty frames with `requestAnimationFrame` and stop when idle.
5. **Trace on intent.** Build forward and reverse adjacency once. Hover or keyboard focus walks both directions with separate visited sets in O(V + E). Draw unrelated marks faintly first, then the entire upstream and downstream subgraphs in ink. Use incoming and outgoing arrowheads, distinct stroke weights and text counts. Keep forecast dashes independent of direction. Invert the active node. Reveal cross-domain dependencies even when filtered. Pointer leave restores the pinned selection. Hover never changes the URL or fetches prose.
6. **Inspect on activation.** Click, tap or Enter pins the chain and opens `showModal()`. Give the dialog an accessible heading and initial focus. Lead with date or window, status, TRL, evidence and the capability gained. Follow with clickable immediate prerequisites and unlocks with reasons, full transitive lists, critical chain, remaining bottlenecks, concrete agent R&D targets and cited sources. Following a link replaces the contents in place, recenters the graph and preserves Back. Close or Escape restores focus to the invoker, falling back to the selected list item. Render authored strings via `textContent` and create validated links with DOM methods.

### Input, navigation and small screens

- Drag to pan with Pointer Events and pointer capture. Zoom about the pointer with the wheel over an engaged plot, or use buttons. Separate tap from drag by a movement threshold and reset pointers on cancellation. Default mobile behavior preserves vertical page scrolling and browser pinch zoom. An explicit “Explore” mode enables two-axis pan and two-finger graph zoom inside the plot with an always-visible exit.
- Provide an HTML search field, results list, directional controls and chronological node links outside the bitmap. Use one roving tab stop for the graph navigator. Left/right follow prerequisites/unlocks, up/down cycle alternatives, Enter opens, +/− zoom, Home fits and Escape backs out. Scope shortcuts to the navigator. Announce focus, dates and counts through a polite live region. Support reduced motion, visible focus, large touch hit areas and a list-only mode when Canvas is unavailable.
- Canonical selection is `/?node=stone-tools&view=tree`. Accept `/#node=stone-tools&view=tree` on entry and hash change, prefer explicit query values and normalize via `replaceState`. Validate view and ID after loading. Push deliberate view and dossier changes, restore via `popstate` without pushing again, and remove the node parameter on dismissal. A missing ID leaves the view usable with a search suggestion. Avoid routes requiring a server rewrite.
- Follow the reference breakpoints. Four columns become three at 1080px, two at 780px and one at 350px. At 860px stack dossier headings, reduce padding to .9rem and cap height at 88dvh. At 780px reset page zoom to 1, wrap the mast and toolbar, set the title to 1.58rem and move quotations below the figure into an expandable two-line teaser. At 540px use 1.42rem, short key labels and stacked table details. Preserve rank, name and unlock counts. Refit around the selected anchor on rotation.

## Repository and release

Target layout after the v1 migration, relative to `/Users/p/tt`. Only `site/` is public.

```text
Cargo.toml  Cargo.lock  README.md  LICENSE  .gitignore  wrangler.jsonc
src/
  main.rs  cli.rs  model.rs  load.rs  validate.rs
  graph.rs  analytics.rs  emit.rs
data/
  domains/*.json  cross-edges*.json  quotes.json
schema/
  tree.schema.json
docs/
  ontology.md  architecture.md
tests/
  fixtures/  cli.rs  graph.rs  snapshots/
site/
  index.html  styles.css  app.js  graph.js  canvas.js  _headers
  og.png  favicon.ico  favicon*.png  apple-touch-icon.png
  tree.json  llms.txt  schema/  api/v1/                 [generated]
.collab/  target/  .wrangler/                  [local only]
```

Migrate the legacy export once. Preserve all 198 reserved node IDs and reconcile 329 relations, including rationales and citations. Apply [ontology §10](ontology.md#10-migrating-v1) to the fields and evidence. Of 20 legacy roots, keep `stone-tools` and `controlled-fire` as declared roots and research incoming links for the remaining 18. Account explicitly for removed claims and old links. Only after comparing the new output with that inventory, retire the root HTML, TypeScript sources and scripts, old `public/` after moving retained assets, npm manifests, `tsconfig.json`, `node_modules/` and `dist/`. Keep generated site outputs ignored and regenerate for each deployment. Round 1 changes no application or deployment files.

### Cloudflare Workers Static Assets

Simulation Index serves its root directly. Here the repository also holds Rust, research inputs and a private coordination board. Switch the current `./dist` to `./site` and remove the node_modules schema pointer. Preserve this project's compatibility date, deployment name, production flags and apex route. Keep Wrangler an external deployment tool. No Worker script, app server, database, Vite, React, Tailwind, npm build or browser framework.

```json
{
  "name": "treeof-tech",
  "compatibility_date": "2026-11-21",
  "assets": { "directory": "./site" },
  "env": {
    "production": {
      "name": "treeof-tech",
      "workers_dev": false,
      "preview_urls": false,
      "routes": [{ "pattern": "treeof.tech", "custom_domain": true }]
    }
  }
}
```

Use [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) directly. Keep missing JSON paths as 404s. In [`site/_headers`](https://developers.cloudflare.com/workers/static-assets/headers/) retain `nosniff` and `strict-origin-when-cross-origin`, revalidate stable HTML, script, CSS and data URLs with `Cache-Control: no-cache`, and allow cross-origin reads of public data. Reserve immutable caching for fingerprinted files. Deploy one validated snapshot.

```sh
set -eo pipefail
cargo test --locked
cargo build --release --locked
./target/release/tot check
./target/release/tot build
bytes=$(gzip -9nc site/tree.json | wc -c)
echo "tree.json gzip bytes $bytes"
test "$bytes" -lt 60000
wrangler deploy --env production --dry-run
# After acceptance, publish the same files
wrangler deploy --env production
```

### Acceptance checks

- Run valid and invalid fixtures through both the source schema and Rust. Cover duplicates across modules, unresolved IDs, wrong domains, orphans, bad links, chronology, ties, TRL boundaries, inconsistent windows, self-loops and a cycle with an acyclic tail. Assert source locations and no output on validation failure.
- Compare bitsets with independent traversal on small DAGs. Test diamonds, multiple roots, equal paths, disconnected pairs, cross-domain bottlenecks, soft links, zero denominators and open terminal goals. Shuffle file enumeration and require identical output bytes. Decode all supported formats and compare every ID, relationship, citation, score and CLI/API result.
- Preview with `wrangler dev`. Test 320px, 390px, tablet and wide screens, DPR 1 and 2, browser zoom, keyboard-only and touch. Check tie routing, long labels, focus restoration, live announcements, hash and query reloads, Back, missing IDs and network retry. Profile pan and hover on 500+ nodes. Confirm one initial data request, no idle repaint and no additional request on hover.
- Check production dry-run assets against the public allowlist. Smoke-test the published home, graph, reports, schema, icons, card, headers and compressed size. Confirm an unknown API file and `/.collab/board.sqlite` return 404. If a release fails, restore the previous complete snapshot.
