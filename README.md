# treeof.tech

An interactive, open-source atlas of invention. Start at the tree, then explore a graph of the capabilities that led from stone tools to machine intelligence.

## Run locally

Use Node.js 22.18 or newer.

```sh
npm ci
npm run dev
```

Scroll or choose **Explore the tree** to enter the graph. Drag to pan and scroll or pinch to zoom. The era buttons jump across history, and **Fit graph** zooms out to the full dataset. Select a technology for its sources and direct connections, then select **Trace lineage** to follow its ancestors and descendants. The technology index is available with **Ctrl/Cmd + K**. Node URLs can be shared, for example `/#transistor`.

## Model

A technology record describes a distinct capability with an identifiable technical change and a milestone that can be supported by a source. An atomic record is the smallest capability that carries a meaningful dependency or enables a downstream use. Contributors can split a larger record when independently sourced parts contribute distinct functions.

The six browsing domains are Materials, Energy, Food, Movement, Information, and Computation. Each record has a semantic zoom level: landmark, invention, or component/technique. This controls what the renderer names as you zoom. Domains and levels are browsing metadata.

Every lineage edge points from an earlier milestone to a later one. `requires` records a needed capability for the described implementation, `enables` records a contribution that made it practical or possible, and `derives-from` records a technical lineage. Two technologies may share a year if their ordering is known. Feedback between fields can be represented by successive dated milestones in each field. The era axis preserves ordering by era and compresses time to make space for clusters of inventions.

Each node carries a source for the stated milestone. Connections include a written rationale and distinguish documented claims with sources from illustrative claims that need research. The seed is selective and dates are representative. See [the ontology guide](docs/ontology.md) for the data contract and contribution practice.

## Code and deployment

- TypeScript and Vite build a static browser app. There are no runtime JavaScript library dependencies or backend services.
- Canvas 2D draws the landing tree and the graph. The tree caches its linework in a texture, and the explorer caches edge paths, culls offscreen geometry, and repaints on interaction. HTML handles search, navigation, and technology details.
- The canonical seed lives in `src/data.ts` and the types and validation in `src/ontology.ts`. The production build exports a versioned `/atlas.json` snapshot for tools and downstream reuse.
- The current layout is computed in the browser for the v0 dataset. A much larger atlas can keep the same records and edge types while precomputing layout positions and serving graph slices by era, domain, and neighborhood.

```sh
npm run check
npm run build
npm run deploy:check
```

The project deploys as Cloudflare Workers Static Assets without a Worker script. Use `npx wrangler deploy` for a Workers preview. `npm run deploy` targets `treeof.tech` and requires the active domain zone in the deploying Cloudflare account. See the [Cloudflare custom domain documentation](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

## Contribute

Pick a narrow branch and add the minimum set of technologies and relationships needed to explain it. Use stable IDs, describe what became possible, link a source for each claimed milestone, and give each proposed edge its own rationale. Review agent-drafted material against the original sources before merging. `npm run check` validates record IDs, dates, sources, edge endpoints, and acyclicity. For the license, see [MIT](LICENSE).

Interaction references were the [Sci-Fi Idea Bank](https://www.notboring.co/p/sci-fi-idea-bank), the [Factorio Technology Tree](https://factorio-tech-tree.com/), and the project's tree-to-graph sketch.
