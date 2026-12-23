import {radialView} from './radial.js?v=2.6.1'
import {hard, frontier, statuses, year} from './graph.js?v=2.6.1'

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2)
const font = size => size + 'px "Times New Roman",Times,serif'
function palette() {
  const s = getComputedStyle(document.documentElement)
  const g = (k, d) => s.getPropertyValue(k).trim() || d
  return {
    paper: g('--paper','#fff'), ink: g('--ink','#000'), muted: g('--muted','#606060'),
    rule: g('--rule','#bbb'), hatch: g('--hatch','#eee'), grid: g('--grid-line','#ededed'),
    lane: g('--lane-line','#d8d8d8'), axis: g('--axis','#aaa'), tick: g('--tick','#777'),
    wireHard: g('--wire-hard','rgba(0,0,0,0.14)'), wireSoft: g('--wire-soft','rgba(0,0,0,0.07)'),
    ring: g('--ring','#e2e2e2'), soft: g('--soft-link','#888')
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

// Repeat a seamless diagonal tile at the device resolution. The same
// pattern can be used on both the visible canvas and its backing layers.
function stripes(c, color, pitch = 6, thickness = 1) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = Math.round(pitch*pixelRatio())
  const ctx = tile.getContext('2d')
  const scale = tile.width/pitch
  ctx.scale(scale,scale)
  ctx.lineWidth = thickness
  ctx.strokeStyle = color
  for (let i=0;i<=2*pitch;i+=pitch) {
    ctx.moveTo(i+pitch,-pitch)
    ctx.lineTo(i-2*pitch,2*pitch)
  }
  ctx.stroke()
  const pattern = c.createPattern(tile,'repeat')
  pattern.setTransform(new DOMMatrix().scale(1/scale))
  return pattern
}

// Index every cell touched by a target, including its touch padding.
// The same grid works for radial label collisions and pointer lookups.
function spatialGrid() {
  const cells = new Map()
  const key = (i,j) => j*65536+i
  const cell = v => Math.floor(v/64)
  function insert(p, pad=0) {
    const w = Math.max(pad,p.w/2), h = Math.max(pad,p.h/2)
    for (let j=cell(p.y-h);j<=cell(p.y+h);j++) for (let i=cell(p.x-w);i<=cell(p.x+w);i++) {
      const k = key(i,j)
      let list = cells.get(k)
      if (!list) cells.set(k,list=[])
      list.push(p)
    }
  }
  function overlaps(a,b,w,h,n) {
    for (let j=cell(b-h/2-2);j<=cell(b+h/2+2);j++) for (let i=cell(a-w/2-2);i<=cell(a+w/2+2);i++) {
      const list = cells.get(key(i,j))
      if (list) for (const p of list)
        if (p.n!==n && Math.abs(a-p.x)<(w+p.w)/2+2 && Math.abs(b-p.y)<(h+p.h)/2+2) return true
    }
    return false
  }
  return {insert,overlaps,at:(x,y)=>cells.get(key(cell(x),cell(y))) || []}
}

const faces = [font(12),'bold '+font(12),font(14),'bold '+font(14)]
const marginX = 180, marginY = 90
export function renderer(canvas, tip, graph, events) {
  const screen = canvas.getContext('2d')
  if (!screen) return null
  let c = screen
  const {position,ticks} = timeline(graph.now)
  const axis = 30
  const world = document.createElement('canvas'), baseCanvas = document.createElement('canvas')
  const quickCanvas = document.createElement('canvas')
  let width, height, left, span, lane, lanes, nodes, state, laneIndex, dpr, rx, ry
  let zoom = 1, panX = 0, panY = 0, base = 0, frame, settle
  let hover = '', preview, selection, dirty = true, points, selected = '', grid, packed, baseValid = false
  const request = (layout = false) => {
    dirty ||= layout
    frame ||= requestAnimationFrame(draw)
  }
  let pal
  function redraw(theme = false) {
    if (theme || !pal) {
      pal = palette()
      pal.stripes = stripes(screen,pal.hatch)
      pal.darkStripes = stripes(screen,pal.ink)
      pal.lightStripes = stripes(screen,pal.paper)
      pal.halo = stripes(screen,pal.axis,4,.8)
      dirty = true
      baseValid = false
    }
    request()
  }
  const radial = radialView(screen,graph,request,spatialGrid,world)
  const circular = () => state?.layout==='radial'
  const screenX = t => left + 8 + (t-base)*span*zoom - panX
  const yScale = () => lanes.length === 1 ? 1 : Math.min(3.8, zoom ** .55)
  const centerY = i => axis + (i+.5)*lane*yScale() - panY
  const snap = x => Math.round(x)+.5

  // Keep font metrics independent of filters, zoom and the backing store.
  const metrics = new Map(), truncated = new Map()
  for (const n of graph.nodes) {
    n._t = position(n.year)
    n._tLo = n.year_range ? position(n.year_range[0]) : n._t
    n._tHi = n.year_range ? position(n.year_range[1]) : n._t
    metrics.set(n.id,{widths:[],prefixes:[],meta:(frontier(n) ? 'P50 ' : '')+year(n.year)+' · TRL '+n.trl})
  }
  // Cache the advance of each adjacent pair, including kerning. A
  // narrow viewport can then choose a prefix without measuring text.
  for (const [i,face] of faces.entries()) {
    c.font = face
    const advances = new Map()
    const widthOf = text=>{
      if (!advances.has(text)) advances.set(text,c.measureText(text).width)
      return advances.get(text)
    }
    for (const n of graph.nodes) {
      const m = metrics.get(n.id)
      m.widths.push(c.measureText(n.name).width)
      if ((i%2===1)!==(n.tier===0)) continue
      const widths = []
      let width = 0
      for (let j=0;j<n.name.length;j++) {
        const ch = n.name[j]
        width += j ? widthOf(n.name[j-1]+ch)-widthOf(n.name[j-1]) : widthOf(ch)
        widths.push(width+widthOf(ch+'…')-widthOf(ch))
        if (width>164) break
      }
      m.prefixes[i] = widths
    }
  }
  c.font = font(12)
  const priority = [graph.now+1,1760,1945,2050,-4000000,2300,1450,1991,-3300]
  const labels = [...new Set([...priority,...ticks.map(t=>t[0])])].map(date=>{
    const [,t,label=year(date)] = ticks.find(r=>r[0]===date)
    return {date,t,label,half:c.measureText(label).width/2}
  })

  // Only labels that actually won a card slot need an ellipsis. Cache
  // by face and whole-pixel text budget, including narrow mobile views.
  function prepareLabels(cards) {
    for (const p of cards) {
      const {n,w,h} = p
      const face = (h>20 ? 2 : 0)+(n.tier===0 ? 1 : 0)
      const max = Math.floor(w-18)
      p.face = faces[face]
      p.text = n.name
      if (metrics.get(n.id).widths[face]<=max) continue
      const key = n.id+'/'+face+'/'+max
      if (!truncated.has(key)) {
        const widths = metrics.get(n.id).prefixes[face]
        const length = widths.findIndex(width=>width>max)
        truncated.set(key,n.name.slice(0,length<0 ? widths.length : length)+'…')
      }
      p.text = truncated.get(key)
    }
  }

  function bounds() {
    const pad = Math.min(120,(zoom-1)*60)
    panX = clamp(panX, -pad, (width-left-16)*(zoom-1) + pad)
    panY = clamp(panY, 0, (height-axis)*(yScale()-1))
  }
  function resize() {
    if (!state || !canvas.clientWidth || !canvas.clientHeight) return
    const rect = canvas.getBoundingClientRect()
    if (hover) leave()
    const nextDpr = pixelRatio()
    if (dpr!==nextDpr) {
      dpr = nextDpr
      redraw(true)
    }
    cancelZoom()
    baseValid = false
    grid = null
    const previous = span, oldHeight = height
    width = canvas.clientWidth
    height = canvas.clientHeight
    left = width < 450 ? 61 : 86
    canvas.width = Math.round(rect.width*dpr)
    canvas.height = Math.round(rect.height*dpr)
    rx = canvas.width/width
    ry = canvas.height/height
    screen.setTransform(rx,0,0,ry,0,0)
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
    nodes = [...visible].sort((a,b)=>(b.id===selected)-(a.id===selected) || a.tier-b.tier)
    lanes = graph.domains.filter(d => !next.domain || d.id === next.domain)
    laneIndex = new Map(lanes.map((d,i)=>[d.id,i]))
    base = next.era === 'all' ? 0 : position(next.era === 'future' ? graph.now+1 : +next.era)
    if (reset) span = 0
    resize()
    leave()
    if (circular()) {
      packed = selection = points = null
      baseCanvas.width = 0
      quickCanvas.width = 0
      radial.update(next,visible,width,height)
    } else {
      radial.reset()
      if (reset) fit()
    }
  }
  function fit() {
    if (circular()) return radial.fit()
    cancelZoom()
    zoom = 1
    panX = panY = 0
    leave()
    request(true)
  }
  function focus(id) {
    const n = graph.byId.get(id)
    if (!n || circular()) return fit()
    cancelZoom()
    zoom = Math.max(zoom, 4)
    panX = (n._t-base)*span*zoom - (width-left-16)/2
    panY = ((laneIndex.get(n.domain) ?? -1)+.5)*lane*yScale() - (height-axis)/2
    bounds()
    leave()
    request(true)
  }
  function scale(factor, x = (width+left)/2, y = (height+axis)/2) {
    if (circular()) { leave(); return radial.scale(factor,x,y) }
    const old = zoom, before = yScale()
    zoom = clamp(zoom*factor, 1, 24)
    if (zoom===old) return
    panX = (panX+x-left-8)*zoom/old - (x-left-8)
    panY = (panY+y-axis)*yScale()/before - (y-axis)
    scheduleView()
  }
  function scheduleView() {
    bounds()
    leave()
    baseValid = false
    cancelZoom()
    settle = setTimeout(()=>{
      settle = 0
      baseValid = false
      request(viewChanged())
    },65)
    request()
  }
  function cancelZoom() {
    clearTimeout(settle)
    settle = 0
  }
  function line(x,y,a,b,color,thickness=1) {
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(a,b)
    c.strokeStyle = color
    c.lineWidth = thickness
    c.stroke()
  }
  function hatch(x,y,w,h,pattern) {
    c.save()
    c.translate(x,y)
    c.fillStyle = pattern
    c.fillRect(0,0,w,h)
    c.restore()
  }
  function background() {
    c.fillStyle = pal.paper
    c.fillRect(0,0,width,height)
    const boundary = snap(screenX(.77))
    if (boundary < width) hatch(Math.max(left,boundary),axis,width-Math.max(left,boundary),height-axis,pal.stripes)
    c.font = font(12)
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    const used = []
    for (const {date,t,label,half} of labels) {
      const x = snap(screenX(t))
      if (x < left || x > width) continue
      const now = date === graph.now+1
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

  // Pack in a fixed coordinate system with an overscan border. Each
  // lane indexes every 64px column touched by a box, across short rows.
  function layout() {
    const detailed = zoom>=3 || lanes.length===1
    const band = lane*yScale()
    const rows = lanes.map(()=>new Map())
    const start = screenX(base), now = screenX(.77), end = screenX(1)
    const cap = detailed ? 182 : Math.min(158,(width-left)*.34)
    const cards = [], dots = [], ports = []
    points = new Map()
    grid = spatialGrid()
    for (const n of nodes) {
      const i = laneIndex.get(n.domain)
      const center = centerY(i), anchor = screenX(n._t)
      const row = rows[i], open = frontier(n)
      const max = Math.min(cap,open ? end-now : now-start)
      const full = max>=46 && (detailed || n.id===selected || n.tier<2)
      const face = (detailed ? 2 : 0)+(n.tier===0 ? 1 : 0)
      const wide = full ? Math.min(max,Math.ceil(metrics.get(n.id).widths[face])+21) : 9
      // Include one more card width in collision checks so a displaced
      // card just outside the bitmap still reserves its row.
      if (anchor<left-marginX-cap || anchor>width+marginX+cap ||
          center+band/2<axis-marginY || center-band/2>height+marginY) {
        // Preserve long wires crossing the window even if neither end
        // needs packing. Unpacked anchors are never pointer targets.
        points.set(n.id,{n,x:anchor,y:center,w:wide,h:0,remote:true})
        continue
      }
      let box
      for (let w=wide;w>=9;w=w===9 ? 0 : 9) {
        const h = w===9 ? 9 : detailed ? 38 : 19
        const first = open ? now+w/2+3 : start+w/2-5
        const last = open ? end-w/2+5 : now-w/2-3
        if (last<first) continue
        const ideal = clamp(anchor,first,last)
        const steps = Math.max(1,Math.floor((band-3)/(h+2)))
        const offsets = w===9 ? [0,-12,12,-24,24,-36,36,-48,48] : [0,-w*.32,w*.32]
        search: for (const offset of offsets) {
          const x = clamp(ideal+offset,first,last)
          const lo = Math.floor((x-w/2-3)/64), hi = Math.floor((x+w/2+3)/64)
          slots: for (let j=0;j<steps;j++) {
            const slot = (j%2 ? 1 : -1)*(Math.floor((j+steps%2)/2)+(steps%2 ? 0 : .5))
            const y = center+slot*(h+2)
            for (let k=lo;k<=hi;k++) {
              const column = row.get(k)
              if (column) for (const p of column)
                if (Math.abs(p.x-x)<(p.w+w)/2+3 && Math.abs(p.y-y)<(p.h+h)/2+1) continue slots
            }
            box = {n,x,y,w,h}
            for (let k=Math.floor((x-w/2)/64);k<=Math.floor((x+w/2)/64);k++) {
              let column = row.get(k)
              if (!column) row.set(k,column=[])
              column.push(box)
            }
            break search
          }
        }
        if (box) break
      }
      if (!box) box = {n,x:anchor,y:center+band/2-2,w:4,h:4,port:true}
      points.set(n.id,box)
      if (box.x+box.w/2<left-marginX || box.x-box.w/2>width+marginX ||
          box.y+box.h/2<axis-marginY || box.y-box.h/2>height+marginY) {
        box.remote = true
        continue
      }
      grid.insert(box,7)
      if (box.port) ports.push(box)
      else if (box.w<=9) dots.push(box)
      else cards.push(box)
    }
    return {cards,dots,ports}
  }

  function wire(path,a,b,arrows) {
    const from = a.x+a.w/2, to = b.x-b.w/2
    path.moveTo(from,a.y)
    if (to-from<14) {
      const middle = (a.y+b.y)/2
      path.bezierCurveTo(from+15,a.y,from+15,middle,(from+to)/2,middle)
      path.bezierCurveTo(to-15,middle,to-15,b.y,to,b.y)
    } else {
      const mid = (from+to)/2
      path.bezierCurveTo(mid,a.y,mid,b.y,to,b.y)
    }
    if (arrows) {
      arrows.moveTo(to,b.y)
      arrows.lineTo(to-6,b.y-3)
      arrows.lineTo(to-6,b.y+3)
      arrows.closePath()
    }
  }
  function stroke(path,color,thickness,dashed=false) {
    c.lineWidth = thickness
    c.strokeStyle = color
    if (dashed) c.setLineDash([4,3])
    c.stroke(path)
    if (dashed) c.setLineDash([])
  }
  function outside(a,b,x,y) {
    return Math.max(a.x+a.w/2,b.x)+16<left-x || Math.min(a.x,b.x-b.w/2)-16>width+x ||
      Math.max(a.y,b.y)+4<axis-y || Math.min(a.y,b.y)-4>height+y
  }
  function wires() {
    const solid = new Path2D(), soft = new Path2D(), projected = new Path2D()
    const dashed = new Path2D(), arrows = zoom>=3 ? new Path2D() : null
    for (const e of graph.edges) {
      const a = points.get(e.from), b = points.get(e.to)
      if (!a || !b || a.port || b.port || outside(a,b,marginX,marginY)) continue
      const strong = hard(e)
      if (!strong && zoom<3 && lanes.length>1 && (a.w<=9 || b.w<=9)) continue
      const path = e.confidence==='projected' ? (strong ? dashed : projected) : (strong ? solid : soft)
      wire(path,a,b,strong && arrows)
    }
    return {soft,projected,dashed,solid,arrows}
  }
  function compact(dots,ports) {
    const ticks = new Path2D()
    for (const p of ports) ticks.rect(Math.round(p.x),Math.round(p.y)-2,1,4)
    c.fillStyle = pal.soft
    c.fill(ticks)
    const paths = new Map(), halves = new Path2D()
    for (const {n,x,y} of dots) {
      let path = paths.get(n.status)
      if (!path) paths.set(n.status,path=new Path2D())
      if (n.status==='forecast') {
        path.moveTo(x,y-4); path.lineTo(x+4,y); path.lineTo(x,y+4); path.lineTo(x-4,y); path.closePath()
      } else {
        path.moveTo(x+2.25,y)
        path.arc(x,y,2.25,0,2*Math.PI)
        if (n.status==='demonstrated') {
          halves.moveTo(x,y+2.25)
          halves.arc(x,y,2.25,Math.PI/2,Math.PI*1.5)
        }
      }
    }
    for (const [status,path] of paths) {
      c.fillStyle = status==='achieved' ? pal.ink : pal.paper
      c.fill(path)
      stroke(path,pal.ink,1)
    }
    c.fillStyle = pal.ink
    c.fill(halves)
  }
  function card(p, active) {
    const {n,w,h} = p
    const x = snap(p.x-w/2), y = snap(p.y-h/2)
    if (p.port && !active) {
      c.fillStyle = pal.ink
      c.fillRect(Math.round(p.x),Math.round(p.y)-2,2,4)
      return
    }
    const open = frontier(n), forecast = n.status === 'forecast'
    const color = pal.ink
    const paper = active ? pal.ink : pal.paper
    const pen = active ? pal.paper : color
    if (w > 9) {
      if (open && h>20 && active) {
        const lo = packedX(n._tLo), hi = packedX(n._tHi)
        line(lo,y-1,hi,y-1,pal.tick)
      }
      c.fillStyle = paper
      c.fillRect(x,y,w,h)
      c.lineWidth = 1
      c.strokeStyle = color
      if (open) c.setLineDash(forecast ? [1,2] : [4,2])
      if (h>20 || active) c.strokeRect(x,y,w,h)
      c.setLineDash([])
      if (forecast && h>20) hatch(x,y,w,4,active ? pal.lightStripes : pal.darkStripes)
      else if (n.tier === 0 && h>20) line(x,y+.5,x+w,y+.5,color,2)
      c.fillStyle = pen
      c.font = p.face
      c.fillText(p.text,x+14,y+(h>20 ? 13 : 10))
      if (h>20) {
        c.font = font(10)
        c.fillText(metrics.get(n.id).meta,x+6,y+28,w-11)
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
  }

  // Packed screen space -> live screen space. The inverse is also the
  // hit-test transform, so dragging does not rebuild the spatial grid.
  const packedX = t => left+8+(t-base)*span*packed.zoom-packed.panX
  function transform() {
    const sx = zoom/packed.zoom, sy = yScale()/packed.scale
    const dx = left+8-panX-(left+8-packed.panX)*sx
    const dy = axis-panY-(axis-packed.panY)*sy
    return {sx,sy,dx,dy}
  }
  function viewChanged() {
    return !packed || packed.zoom!==zoom || packed.panX!==panX || packed.panY!==panY
  }
  function needsPack() {
    if (dirty || !packed || (zoom>=3)!==(packed.zoom>=3)) return true
    const {sx,sy,dx,dy} = transform()
    if (sx>1.38 || sx<1/1.38) return true
    // Allow extra space for displaced cards near the buffer edges.
    return (left-dx)/sx<left-marginX+96 || (width-dx)/sx>width+marginX-96 ||
      (axis-dy)/sy<axis-marginY+24 || (height-dy)/sy>height+marginY-24
  }
  function layerContext(layer) {
    const w = Math.ceil((width-left+2*marginX)*rx)
    const h = Math.ceil((height-axis+2*marginY)*ry)
    const ctx = layer.getContext('2d')
    if (layer.width===w && layer.height===h) {
      ctx.resetTransform()
      ctx.clearRect(0,0,w,h)
    } else {
      if (layer.width!==w) layer.width = w
      if (layer.height!==h) layer.height = h
    }
    ctx.setTransform(rx,0,0,ry,(marginX-left)*rx,(marginY-axis)*ry)
    ctx.textBaseline = 'middle'
    return ctx
  }
  function pack() {
    const {cards,dots,ports} = layout()
    prepareLabels(cards)
    packed = {zoom,scale:yScale(),panX,panY}
    selection = null
    const {soft,projected,dashed,solid,arrows} = wires()
    const backgroundLayer = layerContext(world)
    c = backgroundLayer
    stroke(soft,pal.wireSoft,.85)
    stroke(projected,pal.wireHard,.85,true)
    // At low zoom the gesture buffer doubles as the foreground of the full scene.
    if (zoom<3) c = layerContext(quickCanvas)
    else if (quickCanvas.width) quickCanvas.width = 0
    stroke(dashed,pal.wireHard,.85,true)
    stroke(solid,pal.wireHard,.85)
    if (arrows) {
      c.fillStyle = pal.wireHard
      c.fill(arrows)
    }
    compact(dots,ports)
    for (const p of cards) card(p,false)
    if (zoom<3) {
      backgroundLayer.resetTransform()
      backgroundLayer.drawImage(quickCanvas,0,0)
    }
    c = screen
    dirty = baseValid = false
    // Prime the hover composite off the interaction path when possible.
    window.requestIdleCallback?.(primeBase)
  }
  function primeBase() {
    if (!circular() && !baseValid && !dirty && !settle && !viewChanged()) cacheBase()
  }
  function clip() {
    c.beginPath()
    c.rect(left,axis,width-left,height-axis)
    c.clip()
  }
  function selectedLayer() {
    if (!selection) {
      selection = document.createElement('canvas')
      c = layerContext(selection)
      // Detailed views always include soft wires, so the dimmed world
      // can be composited with the trace once for the whole gesture.
      if (packed.zoom>=3) {
        c.globalAlpha = .12
        blit(world)
        c.globalAlpha = 1
      }
      paintTrace(selected,false)
      c = screen
    }
    return selection
  }
  function blit(layer) {
    c.drawImage(layer,left-marginX,axis-marginY,world.width/rx,world.height/ry)
  }
  function scene(dim,withSelection=false) {
    background()
    c.save()
    clip()
    const {sx,sy,dx,dy} = transform()
    c.transform(sx,0,0,sy,dx,dy)
    if (withSelection && packed.zoom>=3) {
      blit(selectedLayer())
    } else {
      const layer = settle && zoom<2.5 ? quickCanvas : world
      if (dim) c.globalAlpha = .12
      blit(layer)
      if (withSelection) {
        c.globalAlpha = 1
        blit(selectedLayer())
      }
    }
    c.restore()
    if (!nodes.length) {
      c.fillStyle = pal.ink
      c.font = font(14)
      c.fillText('No milestones in this selection.',left+10,axis+24)
    }
  }
  function paintTrace(id,immediate) {
    const related = new Map()
    const arrows = new Path2D()
    let solid = new Path2D(), soft = new Path2D(), count = 0
    // Thousands of intersecting, dashed curves in one highlighted
    // stroke can cost more to rasterize than bounded groups.
    function flush() {
      stroke(solid,pal.ink,2)
      stroke(soft,pal.ink,1.4,true)
    }
    function get(key) {
      if (key===id) return points.get(id)
      if (related.has(key)) return related.get(key)
      const n = graph.byId.get(key), i = laneIndex.get(n.domain)
      if (i===undefined || n._t<base) return
      // Filtered intermediates still participate in the trace.
      const p = points.get(key) || {n,x:packedX(n._t),y:axis+(i+.5)*lane*packed.scale-packed.panY,w:5,h:5}
      related.set(key,p)
      return p
    }
    for (const up of [true,false]) {
      const edges = immediate ? (up ? graph.incoming : graph.outgoing).get(id) : graph.walk(id,up,false).links
      for (const e of edges) {
        const a = get(e.from), b = get(e.to)
        if (!a || !b || outside(a,b,marginX,marginY)) continue
        wire(hard(e) ? solid : soft,a,b,arrows)
        if (++count===32) {
          flush()
          solid = new Path2D()
          soft = new Path2D()
          count = 0
        }
      }
    }
    if (count) flush()
    c.fillStyle = pal.ink
    c.fill(arrows)
    const dots = []
    for (const p of related.values()) {
      if (p.remote || p.x+p.w/2<left-marginX || p.x-p.w/2>width+marginX ||
          p.y+p.h/2<axis-marginY || p.y-p.h/2>height+marginY) continue
      if (p.w<=9 && !p.port) dots.push(p)
      else card(p,false)
    }
    compact(dots,[])
    if (points.has(id) && !points.get(id).remote) card(points.get(id),true)
  }
  function highlight(id) {
    c.save()
    clip()
    const {sx,sy,dx,dy} = transform()
    c.transform(sx,0,0,sy,dx,dy)
    c.textBaseline = 'middle'
    c.textAlign = 'left'
    paintTrace(id,!!preview)
    c.restore()
  }
  function draw() {
    frame = 0
    if (!width || !state) return
    if (circular()) {
      grid = radial.draw(hover,pal)
      return
    }
    if (needsPack()) pack()
    const id = hover || selected
    if (!id || id===selected) {
      scene(!!id,!!id)
      return
    }
    // Keep the veil in the cached composite. This leaves the grid and
    // axes at full contrast and avoids re-blending every mark on hover.
    if (!baseValid) cacheBase()
    c.setTransform(1,0,0,1,0,0)
    c.drawImage(baseCanvas,0,0)
    c.setTransform(rx,0,0,ry,0,0)
    highlight(id)
  }
  function cacheBase() {
    baseCanvas.width = canvas.width
    baseCanvas.height = canvas.height
    c = baseCanvas.getContext('2d')
    c.setTransform(rx,0,0,ry,0,0)
    scene(true)
    c = screen
    baseValid = true
  }

  function coords(e) {
    const rect = canvas.getBoundingClientRect()
    return {x:(e.clientX-rect.left)*width/rect.width,y:(e.clientY-rect.top)*height/rect.height}
  }
  function hit({x,y}) {
    if (!circular() && (x<left || y<axis)) return
    if (!grid) return
    if (!circular()) {
      const {sx,sy,dx,dy} = transform()
      x = (x-dx)/sx
      y = (y-dy)/sy
    }
    if (circular() && grid.scale) {
      x = (x-grid.dx)/grid.scale
      y = (y-grid.dy)/grid.scale
    }
    // Dense rings can have intersecting touch targets. Prefer a direct
    // hit over padding, then the nearest mark over paint order.
    let best, score = Infinity
    for (const p of grid.at(x,y)) {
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
    clearTimeout(preview)
    preview = 0
    if (hover) events.hover('')
    hover = ''
    tip.hidden = true
    canvas.style.cursor = ''
    request()
  }
  let tipWidth, tipHeight
  function over(pos) {
    const n = hit(pos)
    if (!n) return hover && leave()
    if (hover !== n.id) {
      hover = n.id
      clearTimeout(preview)
      preview = 0
      // A single early milestone can reach almost every edge. Show
      // its neighbors immediately while crossing dense clusters and
      // expand the full chain once the pointer stays on that mark.
      const m = graph.metrics.get(hover)
      if (!circular() && hover!==selected && m.ancestors+m.descendants>100) {
        preview = setTimeout(()=>{
          preview = 0
          request()
        },45)
      }
      canvas.style.cursor = 'pointer'
      events.hover(hover)
      tip.textContent = [n.name, n.date_label, statuses[n.status], 'TRL '+n.trl,graph.metrics.get(n.id).hard_descendants+' hard reach'].join(' · ')
      tip.hidden = false
      tipWidth = tip.offsetWidth
      tipHeight = tip.offsetHeight
      request()
    }
    tip.style.left = Math.max(0,Math.min(pos.x+12,width-tipWidth))+'px'
    tip.style.top = (pos.y > height-70 ? pos.y-tipHeight-14 : pos.y+14)+'px'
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
      baseValid = false
      request()
    }
  })
  function release(e) {
    if (pointers.delete(e.pointerId) && !pointers.size && moved && !circular() && !settle) request(viewChanged())
  }
  canvas.addEventListener('pointerup',release)
  canvas.addEventListener('pointercancel', release)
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
  canvas.addEventListener('lostpointercapture',release)
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    const {x,y} = coords(e)
    if (e.ctrlKey) {
      scale(Math.exp(clamp(-e.deltaY*.008,-.35,.35)),x,y)
    } else if (!circular() && zoom>1.02 && Math.abs(e.deltaX)>Math.abs(e.deltaY)) {
      panX += e.deltaX
      scheduleView()
    } else {
      scale(Math.exp(clamp(-e.deltaY*.0012,-.25,.25)),x,y)
    }
  },{passive:false})
  return {update, fit, focus, scale, redraw, count:radial.count, radialNodes:radial.nodes}
}
