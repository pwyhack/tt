export const hard = e => e.type === 'requires' || e.type === 'bottlenecks'
export const frontier = n => n.status === 'active-rd' || n.status === 'forecast'
export const year = y => y < 0 ? Math.abs(y).toLocaleString('en-US') + ' BCE' : String(y)
export const statuses = {achieved:'Observed', demonstrated:'Demonstrated', 'active-rd':'Active R&D', forecast:'Forecast'}

export async function loadGraph() {
  const response = await fetch('/tree.json')
  if (!response.ok) throw Error('Edition unavailable (' + response.status + ')')
  return decode(await response.json())
}

// The compact tree omits inferred factor values. Only join the same edition.
export async function loadFactorDefaults(g) {
  const response = await fetch('/api/v1/forecasts.json')
  if (!response.ok) throw Error('Forecast report unavailable')
  const report = await response.json()
  if (report.hash!==g.hash || report.version!==g.version) throw Error('Forecast edition mismatch')
  return new Map(Object.values(report.data.forecasts)
    .filter(row=>row.factor_source==='default').map(row=>[row.id,row.factors]))
}

export function decode(tree) {
  if (tree.format !== 'treeof/tree@2' || !tree.stats?.metrics || !tree.nodes?.length)
    throw Error('Expected a compiled treeof/tree@2 edition')
  const {nodes, edges, domains, stats} = tree
  const byId = new Map(nodes.map(n => [n.id, n]))
  const domain = new Map(domains.map(d => [d.id, d]))
  const incoming = new Map(), outgoing = new Map(), metrics = new Map()
  const columns = Object.entries(stats.metrics)
  const labels = []
  nodes.forEach((n, i) => {
    incoming.set(n.id, [])
    outgoing.set(n.id, [])
    metrics.set(n.id, Object.fromEntries(columns.map(([key, values]) => [key, values[i]])))
    labels.push([n, normalize(n.name), normalize(n.id), normalize(domain.get(n.domain).label)])
  })
  for (const e of edges) {
    incoming.get(e.to).push(e)
    outgoing.get(e.from).push(e)
  }

  // Traverse hard-only paths independently. A soft shortcut must never
  // prevent a second visit along a longer chain of required inputs.
  function walk(id, upstream, strict) {
    const adjacency = upstream ? incoming : outgoing
    const ids = new Set([id]), links = new Set()
    for (const current of ids) {
      for (const edge of adjacency.get(current)) {
        if (strict && !hard(edge)) continue
        links.add(edge)
        ids.add(upstream ? edge.from : edge.to)
      }
    }
    ids.delete(id)
    return {ids, links}
  }
  function chain(id, upstream) {
    return {all:walk(id, upstream, false), hard:walk(id, upstream, true)}
  }
  function path(id, remaining = false) {
    const ids = []
    while (id) {
      ids.push(id)
      id = metrics.get(id)[remaining ? 'remaining_parent' : 'critical_parent']
    }
    return ids.reverse()
  }
  function search(text) {
    const q = normalize(text)
    if (!q) return []
    const words = q.split(' ')
    const results = []
    for (const [n, name, slug, field] of labels) {
      const score = name === q || slug === q ? 0 : name.startsWith(q) || slug.startsWith(q) ? 1 :
        words.every(w => (name + ' ' + slug + ' ' + field).includes(w)) ? 2 : -1
      if (score >= 0) results.push({n, score})
    }
    return results.sort((a,b) => a.score - b.score).map(r => r.n)
  }
  return {...tree, byId, domain, incoming, outgoing, metrics, walk, chain, path, search,
    now:Number(tree.as_of.slice(0,4)), chronological:[...nodes].sort((a,b) => a.year - b.year)}
}

function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu, '').replace(/[^\p{Letter}\d]+/gu, ' ').trim()
}

export const layers = ['Principles','Substrates','Primitives','Machines','Systems','Horizons']
// Only older snapshots lack an authored layer.
const kinds = {theory:0, standard:0, concept:0, material:1, process:2, technique:2, device:3, system:4, protocol:2}
export function layer(n) {
  if (n.layer != null) return n.layer
  if (n.kind==='device' && (n.tier===2 || n.id==='transistor')) return 'L2'
  return 'L'+(kinds[n.kind] ?? 2)
}

export const loops = ['digital-instant','simulation-to-bench','hardware-fab','megaproject-regulatory']
export const aiTiers = ['transformative','high','moderate','low']
export const sorts = {years_saved:'Expected years saved',leverage:'Unlock leverage',immediate:'Immediate unlocks',
  delta_p50:'Model vs editorial Δ',year:'Earliest P50',trl:'Highest TRL'}
export const defaults = {view:'tree', node:'', domain:'', tier:'1', era:'all', layer:'', sort:'leverage', loop:'', ai:'',
  layout:'chronological', depth:'2', direction:'both', hub:''}
export function readState(g) {
  const params = new URLSearchParams(location.search || location.hash.slice(1))
  const state = {...defaults}
  const choices = {
    view:['tree','frontier','domains','agents','about'], tier:['0','1','2'],
    era:['all','1760','1945','future'], layer:layers.map((_,i)=>'L'+i),
    layout:['chronological','radial'], depth:['2','3','4'], direction:['both','up','down'],
    loop:loops, ai:aiTiers, sort:Object.keys(sorts)
  }
  for (const [key, values] of Object.entries(choices)) {
    if (values.includes(params.get(key))) state[key] = params.get(key)
  }
  state.dagTier = '1'
  state.radialTier = '2'
  if (state.layout==='radial' && !params.has('tier')) state.tier = '2'
  if (g?.domain.has(params.get('domain'))) state.domain = params.get('domain')
  if (g?.byId.has(params.get('node'))) state.node = params.get('node')
  if (g?.byId.has(params.get('hub'))) state.hub = params.get('hub')
  return state
}
export function writeState(state, replace = false) {
  const params = new URLSearchParams({layout:state.layout,view:state.view})
  for (const key of Object.keys(defaults)) {
    if (state[key] !== defaults[key] || (key==='tier' && state.layout==='radial')) params.set(key, state[key])
  }
  const url = '?' + params
  if (url !== location.search || location.hash)
    history[replace ? 'replaceState' : 'pushState'](null, '', url)
}
