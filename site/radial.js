import {frontier, hard, year} from './graph.js'

const turn = Math.PI*2
const polar = (r,a) => [r*Math.cos(a),r*Math.sin(a)]

// Breadth first gives each milestone its nearest ring. Keep every parent
// on the preceding ring, even when two branches share the same milestone.
export function pedigree(graph, visible, state) {
  const allowed = new Set(visible.map(n=>n.id))
  const points = new Map(), links = []
  const root = {n:graph.byId.get(state.hub), ring:0, angle:0}
  if (!root.n) return {points,links}
  points.set(root.n.id,root)
  const both = state.direction==='both'
  for (const up of [true,false]) {
    if (!both && up!==(state.direction==='up')) continue
    let previous = [root]
    for (let ring=1; ring<=+state.depth && previous.length; ring++) {
      const row = []
      for (const from of previous) {
        const edges = (up ? graph.incoming : graph.outgoing).get(from.n.id)
        for (const edge of edges) {
          const id = up ? edge.from : edge.to
          if (!allowed.has(id)) continue
          if (!points.has(id)) {
            const p = {n:graph.byId.get(id),ring,parents:[]}
            points.set(id,p)
            row.push(p)
          }
          const to = points.get(id)
          if (to.ring!==ring) continue
          to.parents.push(from)
          links.push({from,to,edge})
        }
      }
      // Order siblings by the mean bearing of their parents, preserving
      // adjacent branches across generations.
      for (const p of row) p.bearing = p.parents.reduce((sum,q)=>sum+q.angle,0)/p.parents.length
      row.sort((a,b)=>a.bearing-b.bearing || a.n.year-b.n.year)
      const arc = both ? turn*5/12 : turn
      const center = both ? (up ? -1 : 1)*turn/4 : 0
      row.forEach((p,i)=>{
        p.spacing = 2*ring*Math.sin(arc/(2*row.length))
        p.angle = center + arc*((i+.5)/row.length-.5)
      })
      previous = row
    }
  }
  links.sort((a,b)=>Number(hard(a.edge))-Number(hard(b.edge)))
  return {points,links}
}

export function radialView(c,graph,request) {
  let scene, width, height, step, depth, shiftX, shiftY, zoom, motion, pal
  function theme() {
    const s = getComputedStyle(document.documentElement)
    const g = (k, d) => s.getPropertyValue(k).trim() || d
    return {
      paper: g('--paper','#fff'), ink: g('--ink','#000'), muted: g('--muted','#555'),
      ring: g('--ring','#e2e2e2'), soft: g('--soft-link','#888'), halo: g('--axis','#aaa')
    }
  }
  function resize(w,h) {
    width = w
    height = h
    step = Math.max(12,Math.min(w-56,h-126)/(2*depth))
  }
  function fit() {
    shiftX = shiftY = 0
    zoom = 1
    motion = null
    request()
  }
  function update(state,visible,w,h) {
    const origin = scene?.points.get(state.hub)
    const changed = scene?.points.keys().next().value !== state.hub
    const old = scene
    depth = +state.depth
    resize(w,h)
    if (!changed && old && old.key===key(state)) return
    scene = pedigree(graph,visible,state)
    scene.key = key(state)
    fit()
    if (changed && Number.isFinite(origin?.x) && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      motion = {x:origin.x-width/2,y:origin.y-height/2,start:performance.now()}
  }
  function key(s) {
    return [s.direction,s.depth,s.domain,s.era,s.tier,s.layer].join('/')
  }
  function pan(x,y) {
    motion = null
    shiftX += x
    shiftY += y
    request()
  }
  function scale(factor,x=width/2,y=height/2) {
    const next = Math.min(24,Math.max(.45,zoom*factor))
    pan((shiftX+width/2-x)*(next/zoom-1),(shiftY+height/2-y)*(next/zoom-1))
    zoom = next
  }
  function circle(x,y,r) {
    c.beginPath()
    c.arc(x,y,r,0,turn)
  }
  function halo(p) {
    c.save()
    circle(p.x,p.y,p.size+5)
    c.clip()
    c.strokeStyle = pal.halo
    c.lineWidth = .8
    c.beginPath()
    for (let i=-36;i<=36;i+=4) {
      c.moveTo(p.x+i-18,p.y+18)
      c.lineTo(p.x+i+18,p.y-18)
    }
    c.stroke()
    c.restore()
  }
  function mark(p,hot) {
    const {x,y,n,size:r} = p
    if (frontier(n) && r>=3) halo(p)
    if (hot || !p.ring) {
      circle(x,y,r+4)
      c.lineWidth = 1
      c.strokeStyle = pal.ink
      c.stroke()
    }
    if (n.status==='forecast') {
      c.beginPath()
      c.moveTo(x,y-r)
      c.lineTo(x+r,y)
      c.lineTo(x,y+r)
      c.lineTo(x-r,y)
      c.closePath()
    } else circle(x,y,r)
    c.fillStyle = hot || n.status==='achieved' ? pal.ink : pal.paper
    c.fill()
    c.strokeStyle = pal.ink
    c.lineWidth = Math.min(r,2.2-.35*n.tier)
    if (n.status==='active-rd') c.setLineDash([3,2])
    c.stroke()
    c.setLineDash([])
    if (n.status==='demonstrated') {
      c.beginPath()
      c.arc(x,y,r,turn/4,turn*.75)
      c.fillStyle = pal.ink
      c.fill()
    }
  }
  function label(p,occupied,boxes) {
    const {x,y,n,size} = p
    const face = (p.ring ? '14' : 'bold 17')+'px "Times New Roman",Times,serif'
    c.font = face
    const lines = ['']
    for (const word of n.name.split(' ')) {
      const line = (lines.at(-1)+' '+word).trim()
      if (lines.at(-1) && c.measureText(line).width>126) lines.push(word)
      else lines[lines.length-1] = line
    }
    const date = (frontier(n) ? 'P50 ' : '')+year(n.year)
    const w = Math.ceil(Math.max(...lines.concat(date).map(l=>c.measureText(l).width)))+8
    const h = 16*lines.length+18
    const gap = size+6, dx = Math.cos(p.angle)<0 ? -1 : 1, dy = Math.sin(p.angle)<0 ? -1 : 1
    const sides = [[dx,0],[-dx,0]], ends = [[0,dy],[0,-dy]]
    const positions = !p.ring || Math.abs(Math.cos(p.angle))>.55 ? [...sides,...ends] : [...ends,...sides]
    for (const [sx,sy] of positions) {
      const a = x+sx*(gap+w/2), b = y+sy*(gap+h/2)
      if (a-w/2<2 || a+w/2>width-2 || b-h/2<2 || b+h/2>height-2) continue
      if (occupied.some(q=>q.n!==n && Math.abs(a-q.x)<(w+q.w)/2+2 && Math.abs(b-q.y)<(h+q.h)/2+2)) continue
      const box = {x:a,y:b,w,h,n}
      occupied.push(box)
      boxes.push(box)
      c.fillStyle = pal.paper
      c.fillRect(a-w/2,b-h/2,w,h)
      c.fillStyle = pal.ink
      lines.forEach((line,i)=>c.fillText(line,a,b-h/2+10+i*16))
      c.font = '12px "Times New Roman",Times,serif'
      c.fillStyle = pal.muted
      c.fillText(date,a,b+h/2-7)
      break
    }
  }
  function draw(hover) {
    pal = theme()
    const boxes = []
    c.save()
    c.fillStyle = pal.paper
    c.fillRect(0,0,width,height)
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    const t = motion ? Math.max(0,1-(performance.now()-motion.start)/280)**3 : 0
    const x = width/2+shiftX+(motion?.x || 0)*t, y = height/2+shiftY+(motion?.y || 0)*t
    const unit = step*zoom*(1-.45*t)
    c.globalAlpha = 1-t
    c.strokeStyle = pal.ring
    c.lineWidth = 1
    for (let i=1;i<=depth;i++) {
      circle(x,y,unit*i)
      c.stroke()
    }
    c.save()
    c.translate(x,y)
    for (const {from,to,edge} of scene.links) {
      const a = from.ring ? from.angle : to.angle, b = to.angle
      const mid = unit*(from.ring+.5)
      c.beginPath()
      c.moveTo(...polar(unit*from.ring,a))
      c.lineTo(...polar(mid,a))
      if (a!==b) c.arc(0,0,mid,a,b,Math.sin(b-a)<0)
      c.lineTo(...polar(unit*to.ring,b))
      c.strokeStyle = hard(edge) ? pal.ink : pal.soft
      c.lineWidth = hard(edge) ? 1.4 : 1.1
      c.setLineDash(hard(edge) ? [] : [4,3])
      c.stroke()
    }
    c.restore()
    const points = [...scene.points.values()]
    for (const p of points) {
      const [dx,dy] = polar(unit*p.ring,p.angle)
      p.x = x+dx
      p.y = y+dy
      p.size = p.ring ? Math.max(1,Math.min(6-p.n.tier,p.spacing*unit*.32)) : 9
      c.globalAlpha = p.ring ? 1-t : 1
      mark(p,p.n.id===hover)
      boxes.push({n:p.n,x:p.x,y:p.y,w:2*p.size+8,h:2*p.size+8})
    }
    const occupied = [...boxes]
    c.globalAlpha = 1-t
    for (const p of points) label(p,occupied,boxes)
    if (points.length<2) {
      c.fillStyle = pal.muted
      c.font = '14px Times'
      c.fillText(points.length ? 'No links here. Try All tiers or another filter.' : 'No milestones in this selection.',width/2,18)
    }
    if (t) request()
    else motion = null
    c.restore()
    return boxes
  }
  return {resize,update,draw,scale,pan,fit,count:()=>scene.points.size,nodes:()=>[...scene.points.values()].map(p=>p.n),reset:()=>{scene=null}}
}
