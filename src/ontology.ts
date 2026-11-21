export const DOMAINS = [
  { id: 'materials', label: 'Materials', description: 'Making and transforming matter' },
  { id: 'energy', label: 'Energy', description: 'Capturing, converting, and distributing power' },
  { id: 'food', label: 'Food', description: 'Growing, preparing, and preserving food' },
  { id: 'movement', label: 'Movement', description: 'Moving people, goods, and instruments' },
  { id: 'information', label: 'Information', description: 'Recording and communicating knowledge' },
  { id: 'computation', label: 'Computation', description: 'Representing and processing information' },
] as const

export type DomainId = (typeof DOMAINS)[number]['id']
const TECHNOLOGY_KINDS = ['technique', 'process', 'device', 'material', 'system', 'protocol', 'concept'] as const
export type TechnologyKind = (typeof TECHNOLOGY_KINDS)[number]
export type TechnologyLevel = 0 | 1 | 2

export interface Source {
  title: string
  url: string
}

export interface Technology {
  id: string
  name: string
  domain: DomainId
  kind: TechnologyKind
  level: TechnologyLevel
  /** A representative year for ordering. Negative years represent BCE. */
  year: number
  dateLabel: string
  summary: string
  novelty: string
  sources: readonly Source[]
}

export const RELATION_LABELS = {
  requires: 'Prerequisite',
  enables: 'Enables',
  'derives-from': 'Lineage',
} as const

export type RelationType = keyof typeof RELATION_LABELS

/** Read every arrow from an earlier capability toward a later one. */
export type Relation = {
  from: string
  to: string
  type: RelationType
  note: string
} & (
  | { status: 'illustrative' }
  | { status: 'documented'; sources: readonly Source[] }
)

export function getGraph(nodes: readonly Technology[], relations: readonly Relation[]) {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const incoming = new Map(nodes.map((node) => [node.id, [] as Relation[]]))
  const outgoing = new Map(nodes.map((node) => [node.id, [] as Relation[]]))

  for (const relation of relations) {
    incoming.get(relation.to)?.push(relation)
    outgoing.get(relation.from)?.push(relation)
  }

  return { byId, incoming, outgoing }
}

function hasSources(sources: readonly Source[]): boolean {
  return sources.length > 0 && sources.every((source) => {
    const url = URL.parse(source.url)
    return source.title.trim() && url?.protocol === 'https:'
  })
}

export function validateGraph(nodes: readonly Technology[], relations: readonly Relation[]): string[] {
  const errors: string[] = []
  const ids = new Set<string>()
  for (const node of nodes) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(node.id) || ids.has(node.id)) errors.push(`Invalid or duplicate technology ID: ${node.id}`)
    ids.add(node.id)
    if (!DOMAINS.some((domain) => domain.id === node.domain)) errors.push(`Unknown domain on ${node.id}`)
    if (!TECHNOLOGY_KINDS.includes(node.kind)) errors.push(`Unknown technology kind on ${node.id}`)
    if (!Number.isSafeInteger(node.year) || node.year === 0) errors.push(`Invalid milestone year on ${node.id}`)
    if (![0, 1, 2].includes(node.level)) errors.push(`Invalid zoom level on ${node.id}`)
    if (![node.name, node.dateLabel, node.summary, node.novelty].every((value) => value.trim())) errors.push(`Missing description on ${node.id}`)
    if (!hasSources(node.sources)) errors.push(`Missing or invalid sources on ${node.id}`)
  }

  const { byId, outgoing } = getGraph(nodes, relations)
  const inDegree = new Map([...byId.keys()].map((id) => [id, 0]))
  const pairs = new Set<string>()
  for (const relation of relations) {
    const { from, to } = relation
    const name = `${from} → ${to}`
    const earlier = byId.get(from)
    const later = byId.get(to)
    if (!earlier || !later) {
      errors.push(`Unknown endpoint on ${name}`)
      continue
    }
    if (pairs.has(name)) errors.push(`Duplicate relation on ${name}`)
    pairs.add(name)
    if (from === to) errors.push(`Self-relation on ${name}`)
    if (earlier.year > later.year) errors.push(`Milestone dates run backwards on ${name}`)
    if (!Object.hasOwn(RELATION_LABELS, relation.type) || !relation.note.trim()) errors.push(`Invalid relation on ${name}`)
    if (relation.status !== 'documented' && relation.status !== 'illustrative') errors.push(`Unknown evidence status on ${name}`)
    if (relation.status === 'documented' && !hasSources(relation.sources)) errors.push(`Missing or invalid relation sources on ${name}`)
    inDegree.set(to, (inDegree.get(to) ?? 0) + 1)
  }

  // Kahn's algorithm catches cycles, including cycles among same-year milestones.
  const sorted = [...inDegree].filter(([, degree]) => degree === 0).map(([id]) => id)
  for (let index = 0; index < sorted.length; index += 1) {
    for (const { to } of outgoing.get(sorted[index]) ?? []) {
      const degree = inDegree.get(to)
      if (degree === undefined) continue
      inDegree.set(to, degree - 1)
      if (degree === 1) sorted.push(to)
    }
  }
  if (sorted.length !== byId.size) errors.push('The lineage contains a directed cycle')

  return errors
}
