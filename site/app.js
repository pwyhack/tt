import {loadGraph, loadFactorDefaults, readState, writeState, frontier, hard, statuses, year, layer, layers, loops, aiTiers, sorts} from './graph.js'
import {renderer} from './canvas.js'

const $ = id => document.getElementById(id)
const dialog = $('detail'), search = $('search'), canvas = $('dag-canvas')
const views = ['tree','frontier','domains','agents','about']
const tiers = ['Landmark','Branch','Detail']
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button = (id, text) => '<button data-id="'+esc(id)+'">'+esc(text)+'</button>'
const progress = (value,max) => '<progress value="'+value+'" max="'+max+'"></progress>'
const list = items => '<ul>'+items.map(s=>'<li>'+s+'</li>').join('')+'</ul>'
const link = source => /^https:\/\//i.test(source.url)
  ? '<a href="'+esc(source.url)+'" rel="noopener" target="_blank">'+esc(source.title)+'</a> <small>['+esc(source.kind)+']</small>'
  : esc(source.title)
const svg = (w,h,content) => '<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true">'+content+'</svg>'
let g, state, plot, visible = [], trail = []
const node = id => g.byId.get(id)
const metric = id => g.metrics.get(id)
const estimate = n => g.stats.forecasts?.[n.id]
const delta = v => (v>0 ? '+' : '')+v+'y'
const percent = p => p>0 && p<.005 ? '&lt;1%' : p<1 && p>=.995 ? '&gt;99%' : Math.round(p*100)+'%'
const saved = v => v>0 && v<.05 ? '&lt;0.1' : '+'+v.toFixed(1)
const upper = y => y===2300 ? '2300+' : y
const nameLink = id => button(id,node(id).name)
const domainName = n => g.domain.get(n.domain).label
const openInputs = id => g.incoming.get(id).filter(e=>hard(e) && frontier(node(e.from))).map(e=>e.from)
const byRank = (a,b) => metric(b.id).leverage-metric(a.id).leverage ||
  metric(b.id).immediate-metric(a.id).immediate || a.id.localeCompare(b.id)

function modal(title, html, brief = false) {
  $('modal-title').textContent = title
  $('content').innerHTML = html
  dialog.classList.toggle('brief',brief)
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('body').focus({preventScroll:true})
}
$('close').onclick = () => dialog.close()

dialog.onclick = e => {
  const r = dialog.getBoundingClientRect()
  if (e.target === dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close()
}
$('plot-key').onclick = () => modal('Chart key',
  '<p>Read from left to right. The scale expands near the present. Bold labels mark landmarks. Dots represent milestones with limited label space. Zoom in to see dates and technology readiness levels (TRL 1–9).</p>'+
  '<h3>Record and frontier</h3>'+list([
    '● Observed · a capability in use.',
    '◐ Demonstrated · shown under limited conditions.',
    '○ Active R&amp;D · work toward a measurable target.',
    '◇ Forecast · hatched rule and estimated median year.',
    'NOW · '+(g?.now || 2026)+' separates evidence from forecasts. Whiskers show the P10–P90 interval.'
  ])+'<h3>Research chains</h3><p>Black traces follow inputs and unlocks. Solid links in a trace mean a hard prerequisite or bottleneck. Dashes indicate an influence. In Radial, each ring is one more step away. Ancestors sit above the hub and unlocks below. Hatching marks frontier nodes. Switch to All tiers to include detail nodes.</p>'+
  '<p>Hard reach counts all descendants connected by hard links. Leverage counts open goals reached from an open node. Immediate unlocks have only that one hard input left.</p>'+
  '<p>Use the index for crowded marks. The arrow keys navigate the tree. Left and right follow the first input and output, up and down move through time.</p>',true)
$('feed-status').onclick = () => modal('Edition & provenance',
  '<p>Reviewed through '+esc(g.as_of)+' · tot '+esc(g.version)+'</p>'+
  '<p>'+g.nodes.length+' nodes · '+g.edges.length+' edges · '+g.domains.length+' domains · '+g.stats.totals.frontier+' open goals</p>'+
  '<h3>Source fingerprint</h3><code>'+esc(g.hash)+'</code>'+
  '<p>Each dossier cites the evidence for its milestone. Edge notes distinguish documented relationships, inferences and projections. Forecasts reflect editorial judgment at the review date.</p>'+
  '<p><a href="/tree.json">Graph</a> · <a href="/api/v1/stats.json">Statistics</a> · <a href="/schema/tree.schema.json">Schema</a></p>',true)

$('marginalia').onclick = () => modal('Marginalia', g.quotes.map(q=>
  '<blockquote><p>“'+esc(q.text)+'”</p><cite>— '+esc(q.author)+(q.year ? ', '+year(q.year) : '')+
  '</cite><br>'+link(q.source)+'</blockquote>').join(''),true)

const menus = {}
let expanded
function collapse(refocus = false) {
  if (!expanded) return
  const {trigger,menu} = expanded
  menu.hidden = true
  trigger.setAttribute('aria-expanded','false')
  expanded = null
  if (refocus) trigger.focus()
}
function dropdown(id, title, entries, change) {
  const host = $(id)
  host.className = 'dropdown'
  host.innerHTML = '<button aria-haspopup="listbox" aria-expanded="false" aria-controls="'+id+'-options"></button>'+
    '<ul hidden id="'+id+'-options" role="listbox" aria-label="'+title+'"></ul>'
  const [trigger, menu] = host.children
  const items = entries.map(([value,label],i)=>{
    const li = document.createElement('li')
    li.setAttribute('role','option')
    li.tabIndex = -1
    li.textContent = label
    li.onclick = () => {
      collapse(true)
      if (i!==selected) change(value)
    }
    menu.append(li)
    return li
  })
  let selected = 0
  menus[id] = value => {
    selected = Math.max(0,entries.findIndex(([v])=>v===value))
    trigger.textContent = entries[selected][1]
    trigger.setAttribute('aria-label',title+', '+trigger.textContent)
    items.forEach((item,i)=>item.setAttribute('aria-selected',i===selected))
  }
  function open() {
    collapse()
    expanded = {host,menu,trigger}
    trigger.setAttribute('aria-expanded','true')
    menu.hidden = false
    menu.style.left = '0'
    const r = menu.getBoundingClientRect()
    menu.style.left = Math.min(0,innerWidth-r.right-12)+'px'
    items[selected].focus()
  }
  trigger.onclick = () => menu.hidden ? open() : collapse(true)
  host.onkeydown = e => {
    const i = items.indexOf(e.target)
    if (e.key==='Escape' && !menu.hidden) collapse(true)
    else if (['ArrowUp','ArrowDown','Home','End'].includes(e.key)) {
      if (menu.hidden) open()
      else items[e.key==='Home' ? 0 : e.key==='End' ? items.length-1 :
        (i+items.length+(e.key==='ArrowDown' ? 1 : -1))%items.length].focus()
    } else if (i>=0 && (e.key==='Enter' || e.key===' ')) items[i].click()
    else return
    e.preventDefault()
    e.stopPropagation()
  }
}
for (const type of ['pointerdown','focusin']) document.addEventListener(type,e=>{
  if (expanded && !expanded.host.contains(e.target)) collapse()
})
function filters() {
  const domains = [['','All domains'],...g.domains.map(d=>[d.id,d.label])]
  const filter = key => value => navigate({[key]:value,node:'',hub:''})
  dropdown('domain','Domain',domains,filter('domain'))
  dropdown('scope','Frontier domain',domains,filter('domain'))
  dropdown('tier','Tier',[['2','All tiers'],['1','Landmarks + Branches'],['0','Landmarks']],filter('tier'))
  dropdown('layer','Layer',[['','All layers'],...layers.map((label,i)=>['L'+i,'L'+i+' '+label])],filter('layer'))
  dropdown('era','Era',[['all','All history'],['1760','Since 1760'],['1945','Since 1945'],['future','Frontier '+(g.now+1)+'+']],filter('era'))
  dropdown('direction','Direction',[['both','Lineage (Both)'],['down','Unlocks Only 360°'],['up','Prereqs Only 360°']],direction=>navigate({direction}))
  const choices = values => values.map(v=>[v,v[0].toUpperCase()+v.slice(1)])
  dropdown('loop','Feedback loop',[['','All loops'],...choices(loops)],loop=>navigate({loop}))
  dropdown('ai','AI acceleration',[['','All AI tiers'],...choices(aiTiers)],ai=>navigate({ai}))
  dropdown('sort','Sort targets',Object.entries(sorts),sort=>navigate({sort}))
}

function pathLinks(ids) {
  return ids.map(nameLink).join(' → ')
}
function relations(edges, upstream) {
  if (!edges.length) return '<p>None in this edition.</p>'
  return list(edges.map(e => {
    const n = node(upstream ? e.from : e.to)
    return '<button class="relation" data-id="'+esc(n.id)+'"><span>'+ (hard(e) ? '■' : '○')+' '+esc(n.name)+
      '</span> <small>'+esc(e.type)+' · '+esc(e.confidence)+'</small><br>'+esc(e.note)+'</button>'+
      (e.sources || []).map(link).join(' · ')
  }))
}
function comparison(n, f) {
  const [lo,hi] = n.year_range || [n.year,n.year]
  const start = Math.min(lo,f.model_p10), end = Math.max(hi,f.model_p90)
  const x = y => start===end ? 140 : 4+Math.round(272*(y-start)/(end-start))
  const track = (a,b,c,y) => '<path d="M'+x(a)+' '+y+'H'+x(c)+' M'+x(b)+' '+(y-7)+'v14"/>'
  const chart = svg(280,40,'<path stroke="var(--hair)" d="M0 10H280 M0 30H280"/>'+
    '<g stroke="var(--ink)" stroke-width="2">'+track(lo,n.year,hi,10)+'</g>'+
    '<g stroke="var(--muted)" stroke-width="2" stroke-dasharray="4 2">'+track(f.model_p10,f.model_p50,f.model_p90,30)+'</g>')
  const binding = f.binding_prereq ? nameLink(f.binding_prereq)+' ('+percent(f.binding_prob)+')' : 'None'
  const cell = (label,value) => '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>'
  const gain = f.years_saved>0
  return '<section class="comparison"><h3>Quantitative Model vs. Editorial</h3>'+
    '<p class="note">Ticks mark P50. Ranges span P10–P90.</p>'+
    '<div class="windows"><span>Editorial: <b>'+n.year+'</b>'+(n.year_range ? ' ('+lo+'–'+upper(hi)+')' : '')+'</span>'+
    chart+'<span>MC Model: <b>'+f.model_p50+'</b> ('+f.model_p10+'–'+upper(f.model_p90)+') · Δ '+delta(f.delta_p50)+'</span></div>'+
    '<dl class="telemetry">'+cell('P(≤2035)',percent(f.p_by_2035))+cell('P(≤2050)',percent(f.p_by_2050))+
    cell('Amdahl AI factor',f.amdahl_multiplier.toFixed(2)+'×')+
    (gain ? cell('If solved today',saved(f.years_saved)+' frontier-yrs saved') : cell('Binding prereq',binding))+'</dl>'+
    (gain && f.binding_prereq ? '<p>Binding prereq: '+binding+'</p>' : '')+
    (n.forecast ? '' : '<p class="note">Simulation uses model defaults.</p>')+'</section>'
}

function factors(f) {
  const row = (label,value) => '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>'
  const s = f.scifi_lineage
  return '<h3>7-Factor Forecast (A–G)</h3><p>'+esc(f.rationale)+'</p><dl class="factors">'+
    row('A · Prerequisites',esc(f.prereq_readiness))+
    row('B · Feedback loop',esc(f.feedback_loop)+' · '+esc(f.cycle_time))+
    row('C · Capital',esc(f.capital))+
    row('D · AI acceleration',esc(f.ai_acceleration))+
    row('F · Development',esc(f.development_signal))+
    (f.rediscovery ? row('E · Prior art / Rediscovery',esc(f.rediscovery)) : '')+
    (s ? row('G · Sci-Fi lineage <em>(provenance, not evidence)</em>',
      '“<cite>'+esc(s.work)+'</cite>” ('+esc(s.author)+', '+year(s.year)+') — '+esc(s.note)) : '')+'</dl>'
}

function dossier(id) {
  const rail = $('inspector')
  rail.hidden = !id
  if (!id) {
    $('dossier').replaceChildren()
    return
  }
  const n = node(id), m = metric(id), open = frontier(n)
  const model = (open || n.status==='demonstrated') && estimate(n)
  const [lo,hi] = n.year_range || []
  const dates = open ? 'P10 '+lo+' · P50 '+n.year+' · P90 '+upper(hi)
    : lo!=null ? 'Dating range '+year(lo)+' – '+year(hi) : ''
  const inputs = openInputs(id)
  const root = g.path(id)
  const radial = state.layout==='radial'
  $('dossier').innerHTML = '<div class="folio"><span class="tag">'+layer(n)+'</span> '+esc(domainName(n))+'</div>'+
    '<h2 id="focus-name" tabindex="-1">'+esc(n.name)+'</h2>'+
    '<small>'+esc(n.kind)+' · '+tiers[n.tier]+' · '+esc(id)+'</small>'+
    (open && model ? '' : '<p>'+esc(n.date_label)+(dates ? '<br>'+dates : '')+'</p>')+
    '<div class="readiness">'+esc(statuses[n.status])+progress(n.trl,9)+'TRL '+n.trl+'/9</div>'+
    (model ? comparison(n,model) : '')+
    '<button class="inverse" data-layout="'+(radial?'chronological':'radial')+'">'+(radial?'Focus in DAG':'Center in Radial ◎')+'</button>'+
    '<h3>Summary</h3><p>'+esc(n.summary)+'</p>'+
    (!open && n.rediscovery ? '<section class="rediscovery"><h3>Rediscovery / Latent Prior Art</h3><p>'+esc(n.rediscovery)+'</p></section>' : '')+
    (n.forecast ? factors(n.forecast) : '')+
    (n.novelty ? '<h3>Novelty</h3><p>'+esc(n.novelty)+'</p>' : '')+
    (open ? '<div class="targets"><h3>Bottlenecks</h3>'+list(n.bottlenecks.map(esc))+
      '<h3>Numeric Completion Targets</h3>'+list(n.targets.map(esc))+'</div>'+
      (inputs.length ? '<p>Unresolved hard inputs · '+inputs.map(nameLink).join(', ')+'</p>'+
      '<p>Longest remaining chain · '+pathLinks(g.path(id,true))+'</p>' : '') : '')+
    '<h3>Prerequisites (Upstream)</h3>'+relations(g.incoming.get(id),true)+
    '<h3>Unlocks (Downstream)</h3><p>'+m.hard_descendants+' hard reach · '+m.leverage+' leverage · '+m.immediate+' immediate</p>'+
    relations(g.outgoing.get(id),false)+
    '<h3>Primary References / Sources</h3>'+(n.sources.length ? list(n.sources.map(link)) : '<p>Awaiting source review.</p>')+
    '<h3>Critical Path from '+(node(root[0]).era==='paleolithic' ? 'Paleolithic Root' : 'Recorded Root')+'</h3>'+
    '<p class="path">'+pathLinks(root)+'</p><small>Longest path by number of steps, including influences.</small>'
  rail.scrollTop = 0
}

function matchesEra(n) {
  return state.era==='all' || (state.era==='future' ? frontier(n) : n.year>=+state.era)
}
function readout(id) {
  $('counts').textContent = id ? node(id).name+' · '+node(id).date_label :
    (state.layout==='radial' ? (plot?.count() || 0)+' in view' : visible.length+' milestones · '+visible.filter(frontier).length+' frontier targets')
}
function tree() {
  const radial = state.layout==='radial'
  visible = g.chronological.filter(n => (!state.domain || n.domain===state.domain) && n.tier<=+state.tier &&
    (!state.layer || layer(n)===state.layer) && matchesEra(n))
  for (const key of ['domain','tier','layer','era','direction']) menus[key](state[key])
  for (const key of ['layout','depth']) for (const b of document.querySelectorAll('[data-'+key+']'))
    b.setAttribute('aria-pressed',b.dataset[key]===state[key])
  $('radial-tools').hidden = !radial
  $('guide').textContent = radial ? (state.direction==='both' ? '↑ Prerequisites · ↓ Unlocks' : 'One ring per generation')+' · Click to re-center' :
    'Time scale varies by era · Hover to trace · Click to inspect'
  if (radial) {
    const hub = [state.node,state.hub,'transistor','electric-grid','controlled-fire'].find(id=>visible.includes(node(id))) ||
      visible.find(n=>!n.tier)?.id || visible[0]?.id
    state.hub = hub || ''
    if (!hub) trail = []
    else if (trail.at(-1)!==hub) trail.push(hub)
    $('trail').innerHTML = trail.map((id,i)=>'<button data-step="'+i+'">'+esc(node(id).name)+'</button>').join(' → ')
    $('trail').scrollLeft = $('trail').scrollWidth
  } else { trail = []; state.hub = '' }
  $('index-count').textContent = ' · '+visible.length
  $('entries').innerHTML = visible.map(n=>'<li><span>'+year(n.year)+'</span> '+nameLink(n.id)+'</li>').join('')
  dossier(state.node)
  plot?.update(state,visible)
  // Fallback content exposes the active neighborhood to screen readers.
  canvas.innerHTML = radial && plot ? plot.radialNodes().map(n=>nameLink(n.id)).join(' ') : ''
  readout('')
}
function horizon(n) {
  const [lo,hi] = n.year_range, f = estimate(n)
  const x = v=>Math.round((v-g.now)/(2300-g.now)*138)+1
  const bar = svg(140,12,'<path stroke="var(--rule)" d="M0 6H140"/><path stroke="var(--muted)" stroke-width="4" d="M'+x(lo)+' 6H'+x(hi)+'"/><path stroke="var(--ink)" stroke-width="2" d="M'+x(n.year)+' 0v12"/>')
  return '<span class="horizon"><span class="window-label">Editorial </span>'+lo+' – <b>'+n.year+'</b> – '+upper(hi)+bar+
    (f ? '<small>Model P50: '+f.model_p50+' (Δ '+delta(f.delta_p50)+' · P35 '+percent(f.p_by_2035)+')</small>' : '')+'</span>'
}
function impact(n) {
  const f = estimate(n)
  return f ? '<strong class="saved">'+saved(f.years_saved)+'y saved</strong>' : ''
}
function strip() {
  const ranked = g.nodes.filter(frontier).sort(byRank)
  $('strip-title').textContent = ranked.some(n=>metric(n.id).leverage) ? 'Top Frontier Bottlenecks' : ranked.length ? 'Frontier targets' : 'Historical landmarks'
  const rows = ranked.length ? ranked : g.chronological.filter(n=>!n.tier)
  $('ledger').innerHTML = rows.slice(0,4).map((n,i)=>{
    const m = metric(n.id)
    return '<button data-id="'+esc(n.id)+'"><span class="kind"><span>0'+(i+1)+' · '+esc(domainName(n))+'</span><span>'+
      (frontier(n) ? 'TRL '+n.trl : year(n.year))+'</span></span><span class="name">'+esc(n.name)+'</span>'+
      (frontier(n) ? horizon(n) : progress(n.trl,9))+
      '<span class="reading"><span>'+m.leverage+' leverage · '+m.immediate+' immediate</span>'+impact(n)+'</span></button>'
  }).join('')
}
let modelDefaults
async function prepareFilters() {
  modelDefaults = new Map()
  if (!g.nodes.some(n=>frontier(n) && !n.forecast)) return
  const note = $('factor-note')
  note.textContent = 'Loading model defaults for filters…'
  try {
    modelDefaults = await loadFactorDefaults(g)
    note.textContent = 'Loop and AI filters use model defaults for unrated goals.'
  } catch {
    note.textContent = 'Model defaults unavailable. Loop and AI filters cover only goals rated by editors.'
  }
  if (state.view==='frontier' && (state.loop || state.ai)) rankings()
}
function rankings() {
  if (!modelDefaults) prepareFilters()
  menus.scope(state.domain)
  for (const key of ['loop','ai','sort']) menus[key](state[key])
  const score = n => {
    if (state.sort==='year') return -n.year
    if (state.sort==='trl') return n.trl
    if (state.sort==='years_saved') return estimate(n)?.years_saved ?? -1
    if (state.sort==='delta_p50') return Math.abs(estimate(n)?.delta_p50 ?? 0)
    return metric(n.id)[state.sort]
  }
  const rows = g.nodes.filter(n=>{
    if (!frontier(n) || (state.domain && n.domain!==state.domain)) return false
    const f = n.forecast || modelDefaults.get(n.id)
    return (!state.loop || state.loop===f?.feedback_loop) && (!state.ai || state.ai===f?.ai_acceleration)
  }).sort((a,b)=>score(b)-score(a) || byRank(a,b))
  $('total').textContent = ' · '+rows.length
  $('rankings').innerHTML = rows.map((n,i)=>{
    const m = metric(n.id)
    return '<tr data-id="'+esc(n.id)+'"><td>'+(i+1)+'</td><td>'+nameLink(n.id)+'<small>'+esc(n.targets[0])+'</small></td>'+
      '<td>'+esc(domainName(n))+'</td><td>'+esc(statuses[n.status])+' · '+n.trl+progress(n.trl,9)+'</td>'+
      '<td>'+horizon(n)+'</td><td>'+(openInputs(n.id).map(id=>esc(node(id).name)).join(', ') || 'None')+'</td>'+
      '<td>'+m.leverage+' / '+m.immediate+impact(n)+'</td></tr>'
  }).join('') || '<tr class="empty"><td colspan="7">No frontier goals match these filters.</td></tr>'
}
function multiples() {
  $('multiples').innerHTML = g.domains.map((d,i)=>{
    const s = g.stats.by_domain[d.id]
    const values = g.eras.map(e=>s.by_era[e.id].nodes)
    const peak = Math.max(...values,1)
    const ready = s.readiness===null ? '—' : Math.round(100*s.readiness)+'%'
    const bars = values.map((v,j)=>{
      const h = Math.round(53*v/peak)
      return '<rect x="'+(j*22+2)+'" y="'+(68-h)+'" width="17" height="'+h+'" fill="'+(g.eras[j].start>g.now ? 'url(#fill'+i+')' : 'var(--ink)')+'"><title>'+esc(g.eras[j].label)+' · '+v+'</title></rect>'+
        (v ? '<text x="'+(j*22+10)+'" y="'+(64-h)+'" text-anchor="middle" font-size="10" fill="var(--ink)">'+v+'</text>' : '')
    }).join('')
    const plot = svg(242,74,'<defs><pattern id="fill'+i+'" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path stroke="var(--ink)" stroke-width="2" d="M0 0v4"/></pattern></defs>'+bars+'<path stroke="var(--axis)" d="M0 68.5H242"/>')
    const rate = s.by_era.contemporary.velocity.per_100_years
    return '<button data-domain="'+esc(d.id)+'"><span class="kind"><span>'+s.nodes+' milestones</span><span>'+s.frontier+' open</span></span>'+
      '<span class="name">'+esc(d.label)+' →</span>'+plot+progress(s.ready,s.frontier || 1)+
      '<span class="reading">Ready '+s.ready+'/'+s.frontier+' · '+ready+'<span>Median TRL '+(s.median_frontier_trl ?? '—')+'</span></span>'+
      '<small>1991–'+g.now+' · '+rate.toFixed(1)+' per century</small></button>'
  }).join('')
}

function commands() {
  const command = s=>'<div class="command"><code>'+esc(s)+'</code><button data-copy>Copy</button></div>'
  $('requests').innerHTML = ['tree.json','llms.txt','api/v1/bottlenecks.json','api/v1/frontier.json','api/v1/forecasts.json','api/v1/domains.json','api/v1/stats.json']
    .map(path=>command('curl https://treeof.tech/'+path)).join('')
  const id = g?.byId.has('transistor') ? 'transistor' : g?.nodes.at(-1).id || 'transistor'
  const goal = g?.byId.has('fusion-grid-power') ? 'fusion-grid-power' : g?.nodes.find(frontier)?.id || '<id>'
  $('commands').innerHTML = ['tot check','tot simulate --json','tot forecast '+goal+' --json',
    'tot unlocks '+id+' --hard --json','tot path '+(g?.path(id)[0] || 'stone-tools')+' '+id].map(command).join('')
}
async function copy(b) {
  const code = b.previousElementSibling
  try {
    await navigator.clipboard.writeText(code.textContent)
    b.textContent = 'Copied'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(code)
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    b.textContent = 'Selected'
  }
  setTimeout(()=>b.textContent='Copy',1500)
}

function render() {
  collapse()
  if (dialog.open) dialog.close()
  $('controls').hidden = state.view!=='tree' || !g
  for (const view of views) $('view-'+view).hidden = state.view!==view || (!g && !['agents','about'].includes(view))
  for (const a of document.querySelectorAll('nav a')) {
    if (a.dataset.view===state.view) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  if (!g) return
  if (state.view==='tree') tree()
  if (state.view==='frontier') rankings()
}
function reveal() {
  const n = node(state.node)
  if (!n || state.view!=='tree') return
  if (state.domain && state.domain!==n.domain) state.domain = ''
  if (state.layer && state.layer!==layer(n)) state.layer = ''
  if (n.tier>+state.tier) state.tier = String(n.tier)
  if (!matchesEra(n)) state.era = 'all'
}
function navigate(patch, center = false) {
  const changed = patch.view && state.view!==patch.view
  state = {...state,...patch}
  reveal()
  state[state.layout==='radial' ? 'radialTier' : 'dagTier'] = state.tier
  render()
  writeState(state)
  if (center && state.layout==='chronological') plot?.focus(state.node)
  if (changed || center) window.scrollTo(0,0)
}
function select(id) {
  navigate({node:id})
}
function jump(id) {
  const inRail = $('inspector').contains(document.activeElement)
  navigate({view:'tree',node:id},true)
  search.value = ''
  $('results').hidden = true
  const target = inRail ? $('focus-name') : canvas
  target.focus({preventScroll:true})
}
function restore() {
  state = readState(g)
  if (g) {
    const requested = new URLSearchParams(location.search || location.hash.slice(1)).get('node')
    $('notice').textContent = requested && !state.node ? 'Unknown milestone. Try a name or ID in search.' : ''
    reveal()
  }
  render()
  state[state.layout==='radial' ? 'radialTier' : 'dagTier'] = state.tier
  if (g) writeState(state,true)
  if (state.view==='tree' && state.node && state.layout==='chronological') plot?.focus(state.node)
}
window.onpopstate = restore
window.onhashchange = restore
document.addEventListener('click', e=>{
  const el = e.target.closest('button,a,tr[data-id]')
  if (!e.target.closest('.search')) $('results').hidden = true
  if (!el || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
  const data = el.dataset
  if (data.view) {
    e.preventDefault()
    navigate({view:data.view,node:''})
  } else if (data.id || data.jump) jump(data.id || data.jump)
  else if (data.step) {
    trail.length = +data.step+1
    jump(trail.at(-1))
  } else if (data.layout && state.layout!==data.layout) {
    const tier = data.layout==='radial' ? state.radialTier : state.dagTier
    navigate({layout:data.layout,tier,hub:''},!!state.node)
  } else if (data.depth) navigate({depth:data.depth})
  else if (data.domain) navigate({view:'tree',domain:data.domain,tier:'2',era:'all',layer:'',node:'',hub:''})
  else if ('copy' in data) copy(el)
})
$('explore').onclick = ()=> {
  const enabled = canvas.classList.toggle('exploring')
  $('explore').setAttribute('aria-pressed',enabled)
  $('explore').textContent = enabled ? 'Exit touch exploration' : 'Explore by touch'
}
$('clear').onclick = ()=>{
  select('')
  canvas.focus({preventScroll:true})
}
$('fit').onclick = ()=>plot?.fit()
$('minus').onclick = ()=>plot?.scale(1/1.5)
$('plus').onclick = ()=>plot?.scale(1.5)

const results = $('results')
search.oninput = () => {
  results.hidden = !search.value.trim() || !g
  if (results.hidden) return
  results.innerHTML = g.search(search.value).slice(0,12).map(n=>
    '<button data-jump="'+esc(n.id)+'">'+esc(n.name)+'<small>'+esc(n.date_label)+' · '+esc(domainName(n))+'</small></button>'
  ).join('') || '<p>No matching milestones.</p>'
}
search.onfocus = search.oninput
document.addEventListener('focusin',e=>{
  if (!e.target.closest('.search')) results.hidden = true
})
document.addEventListener('keydown', e=>{
  if (dialog.open || e.ctrlKey || e.metaKey || e.altKey) return
  const key = e.key
  if (e.target.closest('.search')) {
    const options = [...results.querySelectorAll('button')]
    if (key==='Escape') {
      search.value = ''
      results.hidden = true
      search.blur()
    } else if (!results.hidden && (key==='ArrowDown' || key==='ArrowUp')) {
      const i = options.indexOf(e.target)+(key==='ArrowDown' ? 1 : -1)
      ;(options[i] || search).focus()
    } else if (key==='Enter' && e.target===search && !results.hidden) options[0]?.click()
    else return
  } else if (key==='/') search.focus()
  else if (!g || state.view!=='tree' || expanded) return
  else if (key==='Escape') select('')
  else if (key==='+' || key==='=') plot?.scale(1.5)
  else if (key==='-') plot?.scale(1/1.5)
  else if (key==='0' || (key==='Home' && e.target===canvas)) plot?.fit()
  else if (key.toLowerCase()==='f') plot?.focus(state.node)
  else if (e.target===canvas && key==='Enter' && (state.node || state.hub)) jump(state.node || state.hub)
  else if (e.target===canvas && key.startsWith('Arrow')) {
    const i = visible.indexOf(node(state.node || state.hub))
    let id
    if (i<0) id = visible[0]?.id
    else if (key==='ArrowLeft') id = g.incoming.get(state.node || state.hub)[0]?.from
    else if (key==='ArrowRight') id = g.outgoing.get(state.node || state.hub)[0]?.to
    else id = visible[i+(key==='ArrowDown' ? 1 : -1)]?.id
    if (id) jump(id)
  } else return
  e.preventDefault()
})

async function start() {
  const loader = $('boot-loader')
  if (loader) loader.hidden = false
  $('notice').textContent = ''
  try {
    g = await loadGraph()
  } catch (err) {
    if (loader) loader.hidden = true
    $('notice').innerHTML = esc(err.message)+'. Run <code>tot build</code> to publish the edition.'
    $('retry').hidden = false
    $('retry').onclick = start
    $('feed-status').textContent = 'Data unavailable'
    commands()
    restore()
    return
  }
  if (loader) loader.hidden = true
  $('retry').hidden = true
  if (g.stats.forecast_model) $('trial-count').textContent = g.stats.forecast_model.trials.toLocaleString('en-US')
  const date = new Date(g.as_of+'T00:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'})
  $('feed-status').innerHTML = 'Edition · '+esc(date)
  $('feed-status').disabled = false
  $('marginalia').hidden = !g.quotes.length
  filters()
  commands()
  strip()
  multiples()
  plot = renderer(canvas,$('tip'),g,{select,hover:readout})
  if (!plot) {
    $('tree-stage').hidden = true
    $('index').open = true
  }
  restore()
}
function initTheme() {
  const btn = $('theme-toggle')
  if (!btn) return
  const modes = ['auto','dark','light']
  const labels = {auto:'Theme · Auto', dark:'Theme · Dark', light:'Theme · Light'}
  let mode = localStorage.getItem('tot-theme')
  if (!modes.includes(mode)) mode = 'auto'
  const apply = (next, save = false) => {
    mode = next
    if (mode === 'auto') {
      delete document.documentElement.dataset.theme
      if (save) localStorage.removeItem('tot-theme')
    } else {
      document.documentElement.dataset.theme = mode
      if (save) localStorage.setItem('tot-theme', mode)
    }
    btn.textContent = labels[mode]
    if (plot?.redraw) plot.redraw()
    else if (plot && g) plot.update(state, visible())
  }
  btn.onclick = () => apply(modes[(modes.indexOf(mode)+1)%modes.length], true)
  const mq = matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener?.('change', () => { if (mode === 'auto') apply('auto', false) })
  apply(mode, false)
}
initTheme()
new ResizeObserver(([entry])=>{
  document.documentElement.style.setProperty('--header',entry.target.getBoundingClientRect().bottom+window.scrollY+'px')
}).observe(document.querySelector('.site-header'))
state = readState()
start()
