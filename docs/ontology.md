# Technology ontology

A technology record describes a repeatable capability, such as casting a hollow bronze object, switching a current with a transistor, or storing a program in electronic memory. Give it the narrowest scope that lets a reader understand what changed and why later capabilities depend on it. A larger system can have its own record when assembling existing capabilities introduces a distinct new function.

Use an identifiable milestone for each record. That might be archaeological evidence, a working demonstration, a publication, or a deployment. Explain what the date represents in the summary. For independent inventions or historically important later milestones, add separate records once each has its own evidence and relationships. Record approximate dates and uncertainty openly.

## Technology records

The TypeScript seed lives in `src/data.ts`. The build exports the same records as a versioned JSON document at `/atlas.json`.

| Field | Meaning |
| --- | --- |
| `id` | Stable lowercase slug for links and relationships. Keep it stable when changing the display name. |
| `name` | A short name based on the capability or its documented implementation. |
| `domain` | The primary browsing lane. The v0 domains cover materials, energy, food, movement, information, and computation. |
| `kind` | The form of the capability. Choose technique, process, device, material, system, protocol, or concept. |
| `level` | Visibility in the atlas. Use `0` for a landmark, `1` for a branch-level invention, and `2` for a technique or component revealed at the closest zoom. |
| `year` | The representative whole year used to order the graph. Use a negative number for BCE. |
| `dateLabel` | The label shown to readers. Represent ranges, approximations, and dates before the Common Era here. |
| `summary` | The capability and its historical milestone in plain language. |
| `novelty` | What became technically possible or practical at that milestone. |
| `sources` | Source URLs with meaningful titles that support the milestone and technical claim. |

Domain and level are browsing metadata. A component can enable technologies in other domains, and an invention can sit at the intersection of multiple branches. When a field needs broader coverage, add a contributor note about the proposed taxonomy before reorganizing existing records.

## Relationships

Each arrow points from `from`, the earlier enabling capability, to `to`, the later capability. The record describes a single relationship with a short rationale in `note`.

| Type | Test for the edge |
| --- | --- |
| `requires` | The implementation described by the target depends on the source capability. Give the specific reason it was needed. |
| `enables` | The source made the later capability more practical, helped a documented implementation, or opened a viable route to it. |
| `derives-from` | The later capability adapts or extends a specific earlier design or method. |

Use `status: 'documented'` and attach a source when the evidence supports the relationship itself. Use `status: 'illustrative'` for an explicitly provisional connection with a plausible rationale. A source for a node may establish its date while a different source supports the claimed relationship. Similarity and shared chronology alone are insufficient evidence for lineage.

The v0 edge set forms a directed acyclic graph. Milestones can share a representative year if their order can be established, and validation still checks the full graph for cycles. Technologies often improve one another over time. Model such feedback as a sequence of distinct milestones. For example, early A contributed to B, then B enabled a later generation of A. A future schema may represent membership, independent analogues, and disputed chronology with separate relationship types outside the lineage graph.

## Adding a branch

1. Pick a concrete capability and find the closest records already in the atlas.
2. Check published research, original records, or an institution’s collection notes. Record what each source establishes. Scope the milestone to the evidence, including its place or implementation where useful.
3. Add the minimum new records needed to explain the new capability. Give each edge its own rationale and cite it wherever available.
4. Run `npm run check`. It validates dates, IDs, edge endpoints, duplicate links, evidence fields, and acyclicity. Preview the branch and follow each connection in both directions.
5. Review agent-drafted changes against the cited sources before merging them. Leave ambiguous claims marked as illustrative or omit them until evidence is available.
