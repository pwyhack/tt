import {radialView} from './radial.js'
import {hard, frontier, statuses, year} from './graph.js'

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const font = size => size + 'px "Times New Roman",Times,serif'
function palette() {
  const s = getComputedStyle(document.documentElement)
  const g = (k, d) => s.getPropertyValue(k).trim() || d
  return {
    paper: g('--paper','#fff'), ink: g('--ink','#000'), muted: g('--muted','#606060'),
    rule: g('--rule','#bbb'), hatch: g('--hatch','#eee'), grid: g('--grid-line','#ededed'),
    lane: g('--lane-line','#d8d8d8'), axis: g('--axis','#aaa'), tick: g('--tick','#777'),
    wireHard: g('--wire-hard','rgba(0,0,0,0.14)'), wireSoft: g('--wire-soft','rgba(0,0,0,0.07)'),
    soft: g('--soft-link','#888')
  }
}

// Fixed era weights keep every tick in place while filtering the graph.
export function timeline(now) {
  const ticks = [
    [-4000000,0,'4M BCE'],[-9700,.078,'9700 BCE'],[-3300,.14,'3300 BCE'],
    [-500,.19,'500 BCE'],[500,.23],[1450,.28],[1760,.36],[1850,.42],
    [1938,.50],[1945,.515],[1970,.575],[1991,.63],[2010,.69],
    [now,.759],[now+1,.77,'NOW · '+now],[2035,.82],[2050,.885],[2100,.955],[2300,1,'2300+']
  ]
  const position = y => {
    const i = ticks.findIndex(t => t[0] >= y)
    if (i < 1) return i === 0 ? 0 : 1
    const [a,x] = ticks[i-1], [b,z] = ticks[i]
    return x + (y-a)/(b-a)*(z-x)
  }
  return {position, ticks}
}

export function renderer(canvas, tip, graph, events) {
  const c = canvas.getContext('2d')
  if (!c) return null
  const {position, ticks} = timeline(graph.now)
  const axis = 30
  let width, height, left, span, lane, lanes, nodes, state
  let zoom = 1, panX = 0, panY = 0, base = 0, frame, boxes = []
  let hover = '', trace, dirty = true, points, selected = ''
  const request = (layout = false) => {
    dirty ||= layout
    frame ||= requestAnimationFrame(draw)
  }
  const radial = radialView(c,graph,request)
  const circular = () => state?.layout==='radial'
  const screenX = t => left + 8 + (t-base)*span*zoom - panX
  const yScale = () => lanes.length === 1 ? 1 : zoom ** .72
  const centerY = i => axis + (i+.5)*lane*yScale() - panY
  const snap = x => Math.round(x)+.5
  function bounds() {
    const pad = Math.min(120,(zoom-1)*60)
    panX = clamp(panX, -pad, (width-left-16)*(zoom-1) + pad)
    panY = clamp(panY, 0, (height-axis)*(yScale()-1))
  }
  function resize() {
    if (!state || !canvas.clientWidth) return
    const rect = canvas.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    const previous = span, oldHeight = height
    width = canvas.clientWidth
    height = canvas.clientHeight
    left = width < 450 ? 61 : 86
    canvas.width = Math.round(rect.width*dpr)
    canvas.height = Math.round(rect.height*dpr)
    c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
    if (circular()) {
      radial.resize(width,height)
      request()
      return
    }
    if (oldHeight) panY *= (height-axis)/(oldHeight-axis)
    span = (width-left-16)/(1-base)
    lane = (height-axis)/lanes.length
    if (previous) panX *= span/previous
    bounds()
    request(true)
  }
  new ResizeObserver(resize).observe(canvas)
  window.addEventListener('resize', resize)

  function update(next, visible) {
    const reset = !state || ['layout','domain','tier','era','layer'].some(k=>state[k]!==next[k])
    state = next
    selected = next.node
    nodes = visible
    lanes = graph.domains.filter(d => !next.domain || d.id === next.domain)
    base = next.era === 'all' ? 0 : position(next.era === 'future' ? graph.now+1 : +next.era)
    if (reset) span = 0
    resize()
    leave()
    if (circular()) {
      radial.update(next,visible,width,height)
    } else {
      radial.reset()
      if (reset) fit()
    }
  }
  function fit() {
    if (circular()) return radial.fit()
    zoom = 1
    panX = panY = 0
    leave()
    request(true)
  }
  function focus(id) {
    const n = graph.byId.get(id)
    if (!n || circular()) return fit()
    zoom = Math.max(zoom, 4)
    panX = (position(n.year)-base)*span*zoom - (width-left-16)/2
    panY = (lanes.findIndex(d => d.id === n.domain)+.5)*lane*yScale() - (height-axis)/2
    bounds()
    leave()
    request(true)
  }
  function scale(factor, x = (width+left)/2, y = (height+axis)/2) {
    if (circular()) { leave(); return radial.scale(factor,x,y) }
    const old = zoom, before = yScale()
    zoom = clamp(zoom*factor, 1, 96)
    panX = (panX+x-left-8)*zoom/old - (x-left-8)
    panY = (panY+y-axis)*yScale()/before - (y-axis)
    bounds()
    leave()
    request(true)
  }
  function line(x,y,a,b,color,thickness=1) {
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(a,b)
    c.strokeStyle = color
    c.lineWidth = thickness
    c.stroke()
  }
  function hatch(x,y,w,h,color) {
    c.save()
    c.beginPath()
    c.rect(x,y,w,h)
    c.clip()
    for (let i=x; i<x+w+h; i+=6) line(i,y,i-h,y+h,color)
    c.restore()
  }
  let pal = palette()
  function background() {
    c.fillStyle = pal.paper
    c.fillRect(0,0,width,height)
    const boundary = snap(screenX(.77))
    if (boundary < width) hatch(Math.max(left,boundary),axis,width-Math.max(left,boundary),height-axis,pal.hatch)
    c.font = font(12)
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    const used = []
    // Give the present and the main scale breaks first choice of label space.
    const priority = [graph.now+1,1760,1945,2050,-4000000,2300,1450,1991,-3300]
    const ordered = [...new Set([...priority,...ticks.map(t=>t[0])])]
    for (const date of ordered) {
      const [,t,label = year(date)] = ticks.find(r => r[0] === date)
      const x = snap(screenX(t))
      if (x < left || x > width) continue
      const now = date === graph.now+1
      const half = c.measureText(label).width/2
      const mid = clamp(x,left+half+2,width-half-2)
      if (used.some(([a,b]) => mid+half+6 > a && mid-half-6 < b)) continue
      used.push([mid-half,mid+half])
      c.fillStyle = now ? pal.ink : pal.muted
      c.fillText(label,mid,12)
      if (now) c.setLineDash([4,3])
      line(x,22,x,height,now ? pal.ink : pal.grid)
      c.setLineDash([])
      line(x,22,x,axis,pal.tick)
    }
    for (let i=0; i<lanes.length; i++) {
      const y = snap(centerY(i) - lane*yScale()/2)
      if (y >= axis) line(0,y,width,y,pal.lane)
    }
    line(0,axis+.5,width,axis+.5,pal.axis)
    c.textAlign = 'left'
    c.fillStyle = pal.muted
    c.fillText('Domain',2,12)
    lanes.forEach((d,i) => {
      const y = centerY(i)
      const half = lane*yScale()/2
      if (y+half<axis+14 || y-half>height-14) return
      const name = d.label.split(' & ')[0]
      const label = width < 450 && name.length > 10 ? name.slice(0,8)+'…' : name
      c.fillText(label,2,clamp(y,axis+10,height-8),left-6)
    })
    line(left-.5,axis,left-.5,height,pal.rule)
  }

  // Pack cards first in tier order. An exact year remains the anchor for
  // every compact mark. The placement is stable across hover redraws.
  function layout() {
    const detailed = zoom >= 3 || lanes.length === 1
    const band = lane*yScale()
    const rows = lanes.map(() => [])
    const placed = new Map()
    const order = [...nodes].sort((a,b) => (b.id === selected)-(a.id === selected) || a.tier-b.tier)
    for (const n of order) {
      const i = lanes.findIndex(d => d.id === n.domain)
      const center = centerY(i)
      const anchor = screenX(position(n.year))
      c.font = (n.tier===0 ? 'bold ' : '')+font(detailed ? 14 : 12)
      const labelWidth = Math.ceil(c.measureText(n.name).width)
      const full = detailed || n.id === selected || n.tier < 2
      const space = frontier(n) ? screenX(1)-screenX(.77) : screenX(.77)-screenX(base)
      const max = Math.min(space,detailed ? 182 : Math.min(158, (width-left)*.34))
      const sizes = full && max>=46 ? [Math.min(max,labelWidth+21), 9] : [9]
      for (const w of sizes) {
        const h = w === 9 ? 9 : detailed ? 38 : 19
        const first = frontier(n) ? screenX(.77)+w/2+3 : screenX(base)+w/2-5
        const last = frontier(n) ? screenX(1)-w/2+5 : screenX(.77)-w/2-3
        if (last < first) continue
        const ideal = clamp(anchor,first,last)
        const steps = Math.max(1,Math.floor((band-3)/(h+2)))
        let box
        // Try nearby free columns before reducing a milestone to a point.
        const offsets = w===9 ? [0,-12,12,-24,24,-36,36,-48,48] : [0,-w*.32,w*.32]
        search: for (const offset of offsets) for (let j=0; j<steps; j++) {
          const x = clamp(ideal+offset,first,last)
          const slot = (j%2 ? 1 : -1) * (Math.floor((j+steps%2)/2) + (steps%2 ? 0 : .5))
          const y = center+slot*(h+2)
          if (rows[i].some(p=>Math.abs(p.x-x)<(p.w+w)/2+3 && Math.abs(p.y-y)<(p.h+h)/2+1)) continue
          box = {n,x,y,w,h,anchor}
          break search
        }
        if (!box) continue
        rows[i].push(box)
        placed.set(n.id,box)
        break
      }
      // Retain a port for the trace even inside an unresolved cluster.
      if (!placed.has(n.id)) placed.set(n.id,{n,x:anchor,y:center+band/2-2,w:4,h:4,anchor,port:true})
    }
    return placed
  }
  function wire(e, active) {
    const a = points.get(e.from), b = points.get(e.to)
    if (!a || !b || Math.max(a.x,b.x)<left-100 || Math.min(a.x,b.x)>width+100) return
    const upstream = trace?.up.all.links.has(e)
    const lit = upstream || trace?.down.all.links.has(e)
    if (!!lit !== active) return
    const solid = hard(e)
    if (!lit && (a.port || b.port)) return
    if (!active && zoom < 3 && lanes.length > 1 && !solid && (a.w<=9 || b.w<=9)) return
    const color = lit ? pal.ink : solid ? pal.wireHard : pal.wireSoft
    const from = a.x+a.w/2, to = b.x-b.w/2
    const tight = to-from < 14
    c.beginPath()
    c.moveTo(from,a.y)
    if (tight) {
      const middle = (a.y+b.y)/2
      c.bezierCurveTo(from+15,a.y,from+15,middle,(from+to)/2,middle)
      c.bezierCurveTo(to-15,middle,to-15,b.y,to,b.y)
    } else {
      const mid = (from+to)/2
      c.bezierCurveTo(mid,a.y,mid,b.y,to,b.y)
    }
    c.lineWidth = lit ? solid ? 2 : 1.4 : .85
    c.strokeStyle = color
    if (lit ? !solid : e.confidence === 'projected') c.setLineDash([4,3])
    c.stroke()
    c.setLineDash([])
    if (lit || (zoom >= 3 && solid)) {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(to,b.y)
      c.lineTo(to-6,b.y-3)
      c.lineTo(to-6,b.y+3)
      c.fill()
    }
  }
  function card(p, active) {
    const {n,w,h} = p
    const x = snap(p.x-w/2), y = snap(p.y-h/2)
    if (x+w<left || x>width || y+h<axis || y>height) return
    if (p.port && !active) {
      c.fillStyle = trace ? pal.ink : pal.soft
      c.fillRect(Math.round(p.x),Math.round(p.y)-2,trace ? 2 : 1,4)
      boxes.push(p)
      return
    }
    const open = frontier(n), forecast = n.status === 'forecast'
    const color = pal.ink
    const paper = active ? pal.ink : pal.paper
    const pen = active ? pal.paper : color
    if (w > 9) {
      if (open && h>20 && active) {
        const [lo,hi] = n.year_range.map(v => screenX(position(v)))
        line(lo,y-1,hi,y-1,pal.tick)
      }
      c.fillStyle = paper
      c.fillRect(x,y,w,h)
      c.lineWidth = 1
      c.strokeStyle = color
      if (open) c.setLineDash(forecast ? [1,2] : [4,2])
      if (h>20 || active) c.strokeRect(x,y,w,h)
      c.setLineDash([])
      if (forecast && h>20) hatch(x,y,w,4,pen)
      else if (n.tier === 0 && h>20) line(x,y+.5,x+w,y+.5,color,2)
      c.fillStyle = pen
      c.font = (n.tier===0 ? 'bold ' : '')+font(h>20 ? 14 : 12)
      let text = n.name
      if (c.measureText(text).width > w-18) {
        while (text && c.measureText(text+'…').width > w-18) text = text.slice(0,-1)
        text += '…'
      }
      c.fillText(text,x+14,y+(h>20 ? 13 : 10))
      if (h>20) {
        c.font = font(10)
        const meta = (open ? 'P50 ' : '')+year(n.year)+' · TRL '+n.trl
        c.fillText(meta,x+6,y+28,w-11)
      }
    }
    const px = w>9 ? x+7 : p.x, py = h>20 ? y+13 : p.y
    const radius = w>9 || active ? 3 : 2.25
    c.beginPath()
    if (forecast) {
      c.moveTo(px,py-4); c.lineTo(px+4,py); c.lineTo(px,py+4); c.lineTo(px-4,py); c.closePath()
    } else c.arc(px,py,radius,0,2*Math.PI)
    c.fillStyle = active && w<=9 ? pal.ink : n.status === 'achieved' ? pen : paper
    c.fill()
    c.strokeStyle = w<=9 ? color : pen
    c.lineWidth = 1
    c.stroke()
    if (n.status === 'demonstrated') {
      c.beginPath()
      c.arc(px,py,radius,Math.PI/2,Math.PI*1.5)
      c.fillStyle = pen
      c.fill()
    }
    if (active && w<=9) c.strokeRect(px-6,py-6,12,12)
    boxes.push(p)
  }
  function draw() {
    frame = 0
    if (!width || !state) return
    pal = palette()
    if (circular()) { boxes = radial.draw(hover); return }
    const id = hover || selected
    if (trace?.id !== id) trace = id ? {id,up:graph.chain(id,true),down:graph.chain(id,false)} : null
    if (dirty) points = layout()
    dirty = false
    boxes = []
    background()
    c.save()
    c.beginPath()
    c.rect(left,axis,width-left,height-axis)
    c.clip()
    c.globalAlpha = id ? .14 : 1
    for (const edge of graph.edges) wire(edge,false)
    c.globalAlpha = 1
    if (id) {
      // Include filtered intermediate steps in the trace when they fall
      // inside the current time axis and domain lanes.
      const compact = []
      for (const branch of [trace.up,trace.down]) for (const related of branch.all.ids) {
        if (points.has(related)) continue
        const n = graph.byId.get(related)
        const i = lanes.findIndex(d=>d.id===n.domain)
        if (i<0 || position(n.year)<base) continue
        points.set(related,{n,x:screenX(position(n.year)),y:centerY(i),w:5,h:5})
        compact.push(related)
      }
      for (const edge of graph.edges) wire(edge,true)
      for (const related of compact) {
        card(points.get(related),false)
        points.delete(related)
      }
    }
    for (const p of points.values()) {
      if (p.n.id === id) continue
      c.globalAlpha = !id || trace.up.all.ids.has(p.n.id) || trace.down.all.ids.has(p.n.id) ? 1 : .12
      card(p,false)
    }
    c.globalAlpha = 1
    if (points.has(id)) card(points.get(id),true)
    if (!nodes.length) {
      c.fillStyle = pal.ink
      c.font = font(14)
      c.fillText('No milestones in this selection.',left+10,axis+24)
    }
    c.restore()
  }

  function coords(e) {
    const rect = canvas.getBoundingClientRect()
    return {x:(e.clientX-rect.left)*width/rect.width,y:(e.clientY-rect.top)*height/rect.height}
  }
  function hit({x,y}) {
    if (!circular() && (x<left || y<axis)) return
    // Dense rings can have intersecting touch targets. Prefer a direct
    // hit over padding, then the nearest mark over paint order.
    let best, score = Infinity
    for (const p of boxes) {
      const dx = Math.abs(p.x-x), dy = Math.abs(p.y-y)
      if (dx>Math.max(7,p.w/2) || dy>Math.max(7,p.h/2)) continue
      const distance = Math.hypot(dx,dy)+(dx>p.w/2 || dy>p.h/2 ? 1000 : 0)
      if (distance<=score) {
        best = p.n
        score = distance
      }
    }
    return best
  }
  function leave() {
    if (hover) events.hover('')
    hover = ''
    tip.hidden = true
    canvas.style.cursor = ''
    request()
  }
  function over(pos) {
    const n = hit(pos)
    if (!n) return hover && leave()
    if (hover !== n.id) {
      hover = n.id
      canvas.style.cursor = 'pointer'
      events.hover(hover)
      tip.textContent = [n.name, n.date_label, statuses[n.status], 'TRL '+n.trl,graph.metrics.get(n.id).hard_descendants+' hard reach'].join(' · ')
      tip.hidden = false
      request()
    }
    tip.style.left = Math.max(0,Math.min(pos.x+12,width-tip.offsetWidth))+'px'
    tip.style.top = (pos.y > height-70 ? pos.y-tip.offsetHeight-14 : pos.y+14)+'px'
  }
  const pointers = new Map()
  let start, last, moved, multi, pressed, initialX, initialY
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    last = start = coords(e)
    pointers.set(e.pointerId,start)
    multi = moved = pointers.size>1
    pressed = hit(start)
    initialX = panX
    initialY = panY
    leave()
  })
  canvas.addEventListener('pointermove', e => {
    const pos = coords(e), old = pointers.get(e.pointerId)
    if (!old) return e.pointerType !== 'touch' && over(pos)
    if (!moved && Math.hypot(pos.x-start.x,pos.y-start.y)<4) return
    moved = true
    last = pos
    pointers.set(e.pointerId,pos)
    if (pointers.size === 2) {
      const other = [...pointers.values()].find(p=>p!==pos)
      const distance = p=>Math.max(1,Math.hypot(other.x-p.x,other.y-p.y))
      scale(distance(pos)/distance(old),(pos.x+other.x)/2,(pos.y+other.y)/2)
    } else if (circular()) radial.pan(pos.x-old.x,pos.y-old.y)
    else {
      panX -= pos.x-old.x
      panY -= pos.y-old.y
      bounds()
      request(true)
    }
  })
  canvas.addEventListener('pointerup', e=>pointers.delete(e.pointerId))
  canvas.addEventListener('pointercancel', e=>pointers.delete(e.pointerId))
  canvas.addEventListener('click', e => {
    // Pointer capture may report a transient move and then return to
    // the press point. Distinguish a tap by its final displacement.
    const end = coords(e)
    if (!start || multi || Math.hypot(end.x-start.x,end.y-start.y)>=4) return
    if (moved) {
      if (circular()) radial.pan(start.x-last.x,start.y-last.y)
      else { panX = initialX; panY = initialY }
    }
    events.select(pressed?.id || '')
  })
  canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId))
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    const {x,y} = coords(e)
    scale(Math.exp(clamp(-e.deltaY*(e.ctrlKey ? .012 : .0025),-.6,.6)),x,y)
  },{passive:false})
  return {update, fit, focus, scale, redraw:()=>request(false), count:radial.count, radialNodes:radial.nodes}
}
