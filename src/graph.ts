import { DOMAINS, getGraph, type DomainId, type Relation, type Technology } from './ontology.ts'

export type GraphCamera = { x: number; y: number; scale: number }
export type GraphPosition = { x: number; y: number; width: number; height: number }
export type GraphBounds = { x: number; y: number; width: number; height: number }
export type GraphEra = { id: string; label: string; dates: string; x: number; width: number }

export interface GraphOptions {
  selected?: string | null
  hovered?: string | null
  domain?: DomainId | null
  focus?: ReadonlySet<string> | null
}

interface GraphDataset {
  nodes: readonly Technology[]
  edges: readonly Relation[]
}

type GraphIndex = ReturnType<typeof getGraph>

interface PlacedNode {
  tech: Technology
  position: GraphPosition
  title: string
  shortTitle: string
}

interface PlacedEdge {
  relation: Relation
  path: Path2D
  bounds: GraphBounds
}

const ERAS = [
  { id: 'early-tools', label: 'Early tools', dates: 'Before 12,000 BCE', from: Number.NEGATIVE_INFINITY },
  { id: 'agriculture', label: 'Agricultural societies', dates: '12,000–3500 BCE', from: -12000 },
  { id: 'early-civilizations', label: 'Early civilizations', dates: '3500 BCE–500 CE', from: -3500 },
  { id: 'preindustrial', label: 'Preindustrial systems', dates: '500–1760 CE', from: 500 },
  { id: 'industrial', label: 'Industrial systems', dates: '1760–1880 CE', from: 1760 },
  { id: 'electrical', label: 'Electrification', dates: '1880–1945 CE', from: 1880 },
  { id: 'electronic', label: 'Electronic systems', dates: '1945–1980 CE', from: 1945 },
  { id: 'networked', label: 'Networked systems', dates: '1980 CE onward', from: 1980 },
] as const

const LEFT_GUTTER = 146
const AXIS_HEIGHT = 60
const LANE_HEIGHT = 105
const LANE_TOP = 75
const CARD_WIDTH = 156
const CARD_HEIGHT = 61
const CARD_GAP = 26
const MEDIUM_SCALE = 0.60
const DETAIL_SCALE = 1.12
const NODE_WHITE = '#f0f0ed'
const NODE_SURFACE = '#101010'
const MONO = 'ui-monospace, "SFMono-Regular", Consolas, monospace'
const SANS = 'system-ui, sans-serif'

export function getGraphDetail(scale: number): 'Landmarks' | 'Inventions' | 'Components' {
  if (scale < MEDIUM_SCALE) return 'Landmarks'
  if (scale < DETAIL_SCALE) return 'Inventions'
  return 'Components'
}

function chronologicalOrder(dataset: GraphDataset, index: GraphIndex): Technology[] {
  const { byId, incoming, outgoing } = index
  const incomingCount = new Map(dataset.nodes.map((tech) => [tech.id, incoming.get(tech.id)?.length ?? 0]))
  const ordered: Technology[] = []
  const compare = (a: Technology, b: Technology) => a.year - b.year || a.id.localeCompare(b.id)
  const ready = dataset.nodes.filter((tech) => !incomingCount.get(tech.id)).sort(compare)
  while (ready.length) {
    const tech = ready.shift()
    if (!tech) break
    ordered.push(tech)
    for (const { to } of outgoing.get(tech.id) ?? []) {
      const remaining = (incomingCount.get(to) ?? 1) - 1
      incomingCount.set(to, remaining)
      const next = byId.get(to)
      if (remaining === 0 && next) ready.push(next)
    }
    ready.sort(compare)
  }

  if (ordered.length !== dataset.nodes.length) {
    throw new Error('The graph renderer requires an acyclic technology dataset.')
  }
  return ordered
}

function layoutGraph(dataset: GraphDataset, index: GraphIndex) {
  const ordered = chronologicalOrder(dataset, index)
  const positions = new Map<string, GraphPosition>()
  const lanes = new Map(DOMAINS.map(({ id }, i) => [id, LANE_TOP + (i + 0.5) * LANE_HEIGHT]))
  const eras: GraphEra[] = []
  let nextEraX = LEFT_GUTTER

  for (const [eraIndex, era] of ERAS.entries()) {
    const after = ERAS[eraIndex + 1]?.from ?? Number.POSITIVE_INFINITY
    const technologies = ordered.filter((tech) => tech.year >= era.from && tech.year < after)
    if (!technologies.length) continue

    const dates = [...new Set(technologies.map((tech) => tech.year))].sort((a, b) => a - b)
    const datePositions = new Map(dates.map((year, i) => [year, i / Math.max(1, dates.length - 1)]))
    const laneTail = new Map<DomainId, number>()
    const horizontalSpan = Math.max(130, 33 * (dates.length - 1))
    const eraStart = nextEraX + CARD_WIDTH / 2 + 28
    let eraTail = eraStart

    for (const tech of technologies) {
      const nominal = eraStart + horizontalSpan * (datePositions.get(tech.year) ?? 0)
      const spacing = CARD_WIDTH + CARD_GAP
      let x = Math.max(nominal, (laneTail.get(tech.domain) ?? Number.NEGATIVE_INFINITY) + spacing)
      for (const { from } of index.incoming.get(tech.id) ?? []) {
        const position = positions.get(from)
        if (position) x = Math.max(x, position.x + spacing)
      }

      const y = lanes.get(tech.domain) ?? LANE_TOP
      positions.set(tech.id, { x, y, width: CARD_WIDTH, height: CARD_HEIGHT })
      laneTail.set(tech.domain, x)
      eraTail = Math.max(eraTail, x)
    }

    const width = Math.max(340, eraTail + CARD_WIDTH / 2 + 32 - nextEraX)
    eras.push({ id: era.id, label: era.label, dates: era.dates, x: nextEraX, width })
    nextEraX += width
  }

  const height = LANE_TOP + DOMAINS.length * LANE_HEIGHT + 24
  const bounds: GraphBounds = { x: 0, y: 0, width: nextEraX + 24, height }
  return { positions, eras, bounds, lanes }
}

function getContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is required to draw the technology graph.')
  return context
}

function isCard(tech: Technology, scale: number): boolean {
  return scale >= DETAIL_SCALE || (scale >= MEDIUM_SCALE && tech.level < 2)
}

function shorten(context: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (context.measureText(text).width <= maxWidth) return text
  let prefix = text
  while (prefix.length && context.measureText(prefix + '…').width > maxWidth) {
    prefix = prefix.slice(0, -1)
  }
  return prefix + '…'
}

function overlaps(rect: GraphBounds, view: GraphBounds): boolean {
  return (
    rect.x <= view.x + view.width &&
    rect.x + rect.width >= view.x &&
    rect.y <= view.y + view.height &&
    rect.y + rect.height >= view.y
  )
}

function placeEdge(relation: Relation, from: GraphPosition, to: GraphPosition): PlacedEdge {
  const path = new Path2D()
  const distance = to.x - from.x
  const bend = Math.min(distance * 0.48, Math.max(79, Math.abs(to.y - from.y) * 0.67 + 34))
  const arch = from.y === to.y && distance > CARD_WIDTH * 2 + CARD_GAP ? 50 : 0
  path.moveTo(from.x, from.y)
  if (arch) {
    const exit = from.x + CARD_WIDTH / 2
    const entry = to.x - CARD_WIDTH / 2
    const handle = Math.min(73, (entry - exit) / 3)
    const y = from.y - arch
    path.lineTo(exit, from.y)
    path.bezierCurveTo(exit + handle, from.y, exit, y, exit + handle, y)
    path.lineTo(entry - handle, y)
    path.bezierCurveTo(entry, y, entry - handle, to.y, entry, to.y)
    path.lineTo(to.x, to.y)
  } else {
    path.bezierCurveTo(from.x + bend, from.y, to.x - bend, to.y, to.x, to.y)
  }

  return {
    relation,
    path,
    bounds: {
      x: Math.min(from.x, to.x),
      y: Math.min(from.y, to.y) - arch,
      width: Math.abs(from.x - to.x),
      height: Math.abs(from.y - to.y) + arch,
    },
  }
}

function drawCard(
  context: CanvasRenderingContext2D,
  node: PlacedNode,
  scale: number,
  selected: boolean,
  hovered: boolean,
  emphasized: boolean,
) {
  const { tech, position, title, shortTitle } = node
  const { x, y, width, height } = position
  const left = x - width / 2
  const top = y - height / 2
  const bright = selected || hovered
  const compact = scale < 0.82

  context.fillStyle = selected ? '#e7e7e3' : hovered ? '#181818' : NODE_SURFACE
  context.strokeStyle = bright ? NODE_WHITE : emphasized ? '#817f7a' : tech.level === 0 ? '#676765' : '#3c3c3a'
  context.lineWidth = 1 / scale
  context.beginPath()
  context.roundRect(left, top, width, height, 6)
  context.fill()
  context.stroke()

  if (tech.level === 0 || emphasized || bright) {
    context.fillStyle = selected ? '#141414' : bright ? NODE_WHITE : '#aaa9a3'
    context.beginPath()
    context.arc(left, y, 2.4 / scale, 0, Math.PI * 2)
    context.arc(left + width, y, 2.4 / scale, 0, Math.PI * 2)
    context.fill()
  }

  context.textAlign = 'left'
  context.textBaseline = 'middle'
  context.fillStyle = selected ? '#0a0a0a' : NODE_WHITE
  context.font = `600 ${compact ? 15 : 13.2}px ${SANS}`
  context.fillText(compact ? shortTitle : title, left + 12, y - 8)
  context.fillStyle = selected ? '#4e4e4e' : '#969692'
  context.font = `400 ${compact ? 12 : 10.7}px ${MONO}`
  context.fillText(tech.dateLabel, left + 12, y + 11, width - 24)
}

function drawMarker(
  context: CanvasRenderingContext2D,
  node: PlacedNode,
  camera: GraphCamera,
  selected: boolean,
  hovered: boolean,
  emphasized: boolean,
) {
  const { tech, position } = node
  const landmark = tech.level === 0
  const bright = selected || hovered
  const radius = bright ? 5.1 : landmark ? 3.5 : 2.0
  const x = (position.x - camera.x) * camera.scale
  const y = (position.y - camera.y) * camera.scale

  context.fillStyle = bright || emphasized ? '#f4f4f2' : landmark ? '#c4c4bf' : '#757573'
  context.beginPath()
  context.arc(x, y, radius, 0, Math.PI * 2)
  context.fill()

  if (bright) {
    context.strokeStyle = 'rgba(255, 255, 255, 0.45)'
    context.lineWidth = 1
    context.beginPath()
    context.arc(x, y, radius + 4, 0, Math.PI * 2)
    context.stroke()
  }
}

export function createGraph(canvas: HTMLCanvasElement, dataset: GraphDataset) {
  const context = getContext(canvas)
  const index = getGraph(dataset.nodes, dataset.edges)
  const { positions, bounds, eras, lanes } = layoutGraph(dataset, index)
  const neighbors = new Map<string, Set<string>>()
  const nodes: PlacedNode[] = []
  for (const tech of dataset.nodes) {
    const position = positions.get(tech.id)
    if (!position) continue
    context.font = `600 13.2px ${SANS}`
    const title = shorten(context, tech.name, CARD_WIDTH - 24)
    context.font = `600 15px ${SANS}`
    const shortTitle = shorten(context, tech.name, CARD_WIDTH - 24)
    nodes.push({ tech, position, title, shortTitle })
    neighbors.set(tech.id, new Set([tech.id]))
  }

  const edges: PlacedEdge[] = []
  for (const relation of dataset.edges) {
    const from = positions.get(relation.from)
    const to = positions.get(relation.to)
    if (!from || !to) continue
    edges.push(placeEdge(relation, from, to))
    neighbors.get(relation.from)?.add(relation.to)
    neighbors.get(relation.to)?.add(relation.from)
  }

  let destroyed = false
  let labelCamera: GraphCamera | undefined
  const labelPositions = new Map<string, GraphBounds>()

  function drawGuides(camera: GraphCamera, width: number, height: number) {
    context.lineWidth = 1
    context.strokeStyle = '#1e1e1e'
    context.beginPath()
    for (const era of eras) {
      const x = Math.round((era.x - camera.x) * camera.scale) + 0.5
      if (x < 0 || x > width) continue
      context.moveTo(x, AXIS_HEIGHT)
      context.lineTo(x, height)
    }
    for (let i = 0; i <= DOMAINS.length; i++) {
      const y = Math.round((LANE_TOP + i * LANE_HEIGHT - camera.y) * camera.scale) + 0.5
      if (y < AXIS_HEIGHT || y > height) continue
      context.moveTo(0, y)
      context.lineTo(width, y)
    }
    context.stroke()
  }

  function drawGuideLabels(camera: GraphCamera, width: number, height: number, options: GraphOptions) {
    const labelStart = width < 540 ? 94 : 126
    const laneInset = width < 540 ? 12 : 20
    const axisBackground = context.createLinearGradient(0, 0, 0, AXIS_HEIGHT + 11)
    axisBackground.addColorStop(0, '#080808')
    axisBackground.addColorStop(0.83, '#080808')
    axisBackground.addColorStop(1, 'rgba(8, 8, 8, 0)')
    context.fillStyle = axisBackground
    context.fillRect(0, 0, width, AXIS_HEIGHT + 11)

    context.strokeStyle = '#232323'
    context.lineWidth = 1
    context.beginPath()
    context.moveTo(0, AXIS_HEIGHT - 0.5)
    context.lineTo(width, AXIS_HEIGHT - 0.5)
    context.stroke()

    context.textAlign = 'left'
    context.textBaseline = 'middle'
    context.font = `500 10px ${MONO}`
    context.fillStyle = '#858581'
    context.fillText('DOMAINS', laneInset, 32)
    for (const era of eras) {
      const start = (era.x - camera.x) * camera.scale
      const end = (era.x + era.width - camera.x) * camera.scale
      const labelX = Math.max(labelStart, start + 15)
      const available = Math.min(width, end) - labelX - 9
      if (available < 45) continue
      context.font = `600 12px ${SANS}`
      context.fillStyle = '#dbdbd7'
      context.fillText(shorten(context, era.label, available), labelX, 23)
      if (available > 75) {
        context.font = `400 10px ${MONO}`
        context.fillStyle = '#92928c'
        context.fillText(shorten(context, era.dates, available), labelX, 40)
      }
    }

    for (const { id, label } of DOMAINS) {
      const laneY = lanes.get(id)
      if (laneY === undefined) continue
      const y = (laneY - camera.y) * camera.scale
      if (y < AXIS_HEIGHT + 10 || y > height - 10) continue
      const active = !options.domain || options.domain === id
      context.font = `500 ${width < 540 ? 9 : 10}px ${MONO}`
      const uppercase = label.toUpperCase()
      const padding = 7
      const labelWidth = context.measureText(uppercase).width + 2 * padding
      context.fillStyle = '#0a0a0a'
      context.fillRect(laneInset - padding, y - 9, labelWidth, 18)
      context.fillStyle = options.domain === id ? NODE_WHITE : active ? '#92928e' : '#585854'
      context.fillText(uppercase, laneInset, y)
    }
  }

  function render(camera: GraphCamera, options: GraphOptions = {}) {
    if (destroyed) return
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return
    const deviceScale = Math.min(window.devicePixelRatio || 1, 2)
    const pixelWidth = Math.round(width * deviceScale)
    const pixelHeight = Math.round(height * deviceScale)
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight

    const { x, y, scale } = camera
    const view = { x, y, width: width / scale, height: height / scale }
    const active = options.focus ?? (options.selected ? neighbors.get(options.selected) : undefined)
    const visibleNodes = nodes.filter(({ position }) => overlaps({
      x: position.x - position.width / 2 - 20,
      y: position.y - position.height / 2 - 20,
      width: position.width + 40,
      height: position.height + 40,
    }, view))

    context.setTransform(deviceScale, 0, 0, deviceScale, 0, 0)
    context.clearRect(0, 0, width, height)
    drawGuides(camera, width, height)

    context.save()
    context.beginPath()
    context.rect(0, AXIS_HEIGHT, width, height)
    context.clip()
    context.scale(scale, scale)
    context.translate(-x, -y)

    const selected = options.selected
    const hovered = options.hovered
    const visibleEdges = edges.filter((edge) => overlaps(edge.bounds, view))
    for (const edge of visibleEdges) {
      const { from, to, type } = edge.relation
      const highlighted = from === selected || to === selected || from === hovered || to === hovered
      const inFocus = active?.has(from) && active.has(to)
      const inDomain = !options.domain || index.byId.get(from)?.domain === options.domain || index.byId.get(to)?.domain === options.domain
      context.strokeStyle = highlighted ? '#adadab' : inFocus ? '#737373' : active || !inDomain ? '#1e1e1e' : '#424242'
      context.lineWidth = (highlighted ? 1.2 : 1) / scale
      context.setLineDash(type === 'derives-from' ? [3 / scale, 4 / scale] : [])
      context.stroke(edge.path)
    }
    context.setLineDash([])

    const restoreWorld = () => context.setTransform(
      deviceScale * scale, 0, 0, deviceScale * scale, -x * deviceScale * scale, -y * deviceScale * scale,
    )

    const markerLabels: { node: PlacedNode; priority: number; faded: boolean }[] = []

    function drawNode(node: PlacedNode) {
      const { tech } = node
      const selectedNode = tech.id === selected
      const hoveredNode = tech.id === hovered
      const emphasized = active?.has(tech.id) ?? false
      const faded = !selectedNode && !hoveredNode && !emphasized &&
        (Boolean(active) || Boolean(options.domain && tech.domain !== options.domain))
      context.globalAlpha = faded ? 0.30 : 1
      if (isCard(tech, scale)) {
        restoreWorld()
        drawCard(context, node, scale, selectedNode, hoveredNode, emphasized)
      } else {
        context.setTransform(deviceScale, 0, 0, deviceScale, 0, 0)
        drawMarker(context, node, camera, selectedNode, hoveredNode, emphasized)
        if (tech.level === 0 || selectedNode || hoveredNode) {
          markerLabels.push({ node, priority: selectedNode ? 2 : hoveredNode ? 1 : 0, faded })
        }
      }
    }

    const onTop: PlacedNode[] = []
    for (const node of visibleNodes) {
      if (node.tech.id === selected || node.tech.id === hovered) onTop.push(node)
      else drawNode(node)
    }
    for (const node of onTop) drawNode(node)

    context.setTransform(deviceScale, 0, 0, deviceScale, 0, 0)
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    labelCamera = camera
    labelPositions.clear()
    const occupiedLabels: GraphBounds[] = []
    markerLabels.sort((a, b) => b.priority - a.priority || Number(a.faded) - Number(b.faded))
    for (const { node, priority, faded } of markerLabels) {
      const bright = priority > 0
      const centerX = (node.position.x - x) * scale
      const centerY = (node.position.y - y) * scale - 19
      context.font = `600 ${bright ? 12 : 10.5}px ${SANS}`
      const labelWidth = context.measureText(node.title).width + 10
      const left = centerX - labelWidth / 2
      const label = { x: left, y: centerY - 7, width: labelWidth, height: 14 }
      if (label.y < AXIS_HEIGHT || left < 3 || left + labelWidth > width - 3) continue
      if (occupiedLabels.some((other) => overlaps(label, other))) continue
      occupiedLabels.push(label)
      labelPositions.set(node.tech.id, label)
      context.globalAlpha = faded ? 0.30 : 1
      context.fillStyle = '#0a0a0a'
      context.fillRect(label.x, label.y, label.width, label.height)
      context.fillStyle = bright ? NODE_WHITE : '#c9c9c6'
      context.fillText(node.title, centerX, centerY)
    }
    context.restore()

    drawGuideLabels(camera, width, height, options)
  }

  function pointAt(screenX: number, screenY: number, camera: GraphCamera, options: GraphOptions = {}) {
    if (destroyed || screenY < AXIS_HEIGHT) return undefined
    let nearest: string | undefined
    let nearestDistance = Number.POSITIVE_INFINITY
    for (const node of nodes) {
      const centerX = (node.position.x - camera.x) * camera.scale
      const centerY = (node.position.y - camera.y) * camera.scale
      const dx = screenX - centerX
      const dy = screenY - centerY
      const distance = Math.hypot(dx, dy)
      const label = labelCamera === camera ? labelPositions.get(node.tech.id) : undefined
      const onLabel = label && screenX >= label.x && screenX <= label.x + label.width &&
        screenY >= label.y && screenY <= label.y + label.height
      const hit = isCard(node.tech, camera.scale)
        ? Math.abs(dx) <= node.position.width * camera.scale / 2 && Math.abs(dy) <= node.position.height * camera.scale / 2
        : distance <= 11 || onLabel
      if (!hit) continue
      if (node.tech.id === options.selected) return node.tech.id
      const proximity = onLabel ? 0 : distance
      if (proximity < nearestDistance) {
        nearestDistance = proximity
        nearest = node.tech.id
      }
    }
    return nearest
  }

  return {
    render,
    pointAt,
    positions: positions as ReadonlyMap<string, GraphPosition>,
    bounds,
    eras: eras as readonly GraphEra[],
    destroy() {
      destroyed = true
    },
  }
}
