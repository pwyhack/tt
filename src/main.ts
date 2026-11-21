import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import { GRAPH, RELATIONS, TECHNOLOGIES } from "./data";
import { createGraph, getGraphDetail, type GraphCamera, type GraphOptions } from "./graph";
import { DOMAINS, type DomainId, type Relation, type Technology } from "./ontology";
import { createTree } from "./tree";

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing interface element: ${id}`);
  return found as T;
}

function button(label: string, action: () => void, className?: string) {
  const item = document.createElement("button");
  item.type = "button";
  item.textContent = label;
  if (className) item.className = className;
  item.addEventListener("click", action);
  return item;
}

const hero = element("hero");
const heroCopy = element("hero-copy");
const specimen = hero.querySelector<HTMLElement>(".specimen")!;
const heroFooter = hero.querySelector<HTMLElement>(".hero-footer")!;
const explorer = element("explorer");
const canvas = element<HTMLCanvasElement>("dag");
const inspector = element("inspector");
const focusButton = element<HTMLButtonElement>("focus-branch");
const closeInspector = element<HTMLButtonElement>("close-inspector");
const zoomIn = element<HTMLButtonElement>("zoom-in");
const zoomOut = element<HTMLButtonElement>("zoom-out");
const zoomValue = element("zoom-value");
const detail = element("graph-detail");
const index = element<HTMLDialogElement>("index-dialog");
const openIndexButton = element<HTMLButtonElement>("open-index");
const search = element<HTMLInputElement>("query");
const searchResults = element("search-results");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 660px)");

const tree = createTree(element<HTMLCanvasElement>("tree"));
const graph = createGraph(canvas, { nodes: TECHNOLOGIES, edges: RELATIONS });
const domains = new Map(DOMAINS.map(domain => [domain.id, domain.label]));
const domainButtons = new Map<DomainId | null, HTMLButtonElement>();
const eraButtons = new Map<string, HTMLButtonElement>();
const detailNames = ["Landmark", "Invention", "Component / technique"];
const fromLabel = { requires: "Requires", enables: "Enabled by", "derives-from": "Derived from" };
const toLabel = { requires: "Required by", enables: "Enables", "derives-from": "Developed into" };

let graphVisible = false;
let transition = 0;
let transitionFrame = 0;
let pendingDraw = 0;
let flight = 0;
let camera: GraphCamera = overviewCamera();
let options: GraphOptions = { selected: null, domain: null, hovered: null, focus: null };
let shownEra = "";
let firstSearchResult: HTMLButtonElement | undefined;

element("node-count").textContent = String(TECHNOLOGIES.length);
element("relation-count").textContent = String(RELATIONS.length);
element("domain-count").textContent = String(DOMAINS.length);
element("shortcut").textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";

const minScale = () => overviewCamera().scale;
const maxScale = 2.8;

function overviewCamera(): GraphCamera {
  const bounds = graph.bounds;
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  const scale = Math.min(width / (bounds.width + 40), (height - 38 > 0 ? height - 38 : height) / bounds.height, 0.85);
  return {
    x: bounds.x - (width / scale - bounds.width) / 2,
    y: bounds.y - (height / scale - bounds.height) / 2 - 12 / scale,
    scale,
  };
}

function initialCamera(): GraphCamera {
  const scale = Math.max(overviewCamera().scale, Math.min(.88, canvas.clientHeight / 700));
  return { x: graph.bounds.x, y: graph.bounds.y, scale };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function constrainCamera(next: GraphCamera): GraphCamera {
  const { x, y, width, height } = graph.bounds;
  const viewWidth = canvas.clientWidth / next.scale;
  const viewHeight = canvas.clientHeight / next.scale;
  const horizontalPadding = 160 / next.scale;
  const verticalPadding = 120 / next.scale;
  return {
    x: clamp(next.x, x - viewWidth / 2 - horizontalPadding, x + width - viewWidth / 2 + horizontalPadding),
    y: clamp(next.y, y - viewHeight / 2 - verticalPadding, y + height - viewHeight / 2 + verticalPadding),
    scale: next.scale,
  };
}

function draw() {
  pendingDraw = 0;
  graph.render(camera, options);
  const value = Math.round(camera.scale * 100) + "%";
  if (zoomValue.textContent !== value) zoomValue.textContent = value;
  zoomOut.disabled = camera.scale <= minScale() + 0.001;
  zoomIn.disabled = camera.scale >= maxScale - 0.001;
  const resolution = getGraphDetail(camera.scale);
  if (detail.textContent !== resolution) detail.textContent = resolution;

  const middle = camera.x + canvas.clientWidth / camera.scale / 2;
  const era = graph.eras.find(item => middle >= item.x && middle < item.x + item.width);
  const eraId = era?.id ?? "";
  if (eraId !== shownEra) {
    eraButtons.get(shownEra)?.removeAttribute("aria-current");
    eraButtons.get(eraId)?.setAttribute("aria-current", "true");
    shownEra = eraId;
  }
}

function scheduleDraw() {
  if (!pendingDraw) pendingDraw = requestAnimationFrame(draw);
}

function setCamera(next: GraphCamera) {
  camera = constrainCamera(next);
  scheduleDraw();
}

function stopFlight() {
  cancelAnimationFrame(flight);
  flight = 0;
}

function moveCamera(destination: GraphCamera) {
  stopFlight();
  const target = constrainCamera(destination);
  if (reducedMotion.matches || !graphVisible) {
    setCamera(target);
    return;
  }
  const start = { ...camera };
  const started = performance.now();
  function move(now: number) {
    const p = Math.min(1, (now - started) / 460);
    const eased = p * p * (3 - 2 * p);
    const scale = start.scale * (target.scale / start.scale) ** eased;
    const width = canvas.clientWidth / 2;
    const height = canvas.clientHeight / 2;
    const startCenterX = start.x + width / start.scale;
    const startCenterY = start.y + height / start.scale;
    const endCenterX = target.x + width / target.scale;
    const endCenterY = target.y + height / target.scale;
    setCamera({
      x: startCenterX + (endCenterX - startCenterX) * eased - width / scale,
      y: startCenterY + (endCenterY - startCenterY) * eased - height / scale,
      scale,
    });
    flight = p < 1 ? requestAnimationFrame(move) : 0;
  }
  flight = requestAnimationFrame(move);
}

function atPoint(x: number, y: number, scale: number, screenX: number, screenY: number): GraphCamera {
  return { x: x - screenX / scale, y: y - screenY / scale, scale };
}

function zoom(factor: number, x = canvas.clientWidth / 2, y = canvas.clientHeight / 2) {
  stopFlight();
  const scale = clamp(camera.scale * factor, minScale(), maxScale);
  setCamera(atPoint(camera.x + x / camera.scale, camera.y + y / camera.scale, scale, x, y));
}

function focusNode(node: Technology, scale?: number, immediate = false) {
  const position = graph.positions.get(node.id);
  if (!position) return;
  const panel = inspector.getBoundingClientRect();
  const width = mobile.matches ? canvas.clientWidth : canvas.clientWidth - panel.width;
  const height = mobile.matches ? canvas.clientHeight - panel.height : canvas.clientHeight;
  const target = atPoint(position.x, position.y, scale ?? Math.max(camera.scale, 1.16), Math.max(65, width * 0.52), Math.max(85, height * 0.52));
  if (immediate) setCamera(target);
  else moveCamera(target);
}

function showView(visible: boolean, instant = false, moveFocus = false) {
  if (!instant && visible === graphVisible) return;
  graphVisible = visible;
  const target = visible ? 1 : 0;
  const from = transition;
  cancelAnimationFrame(transitionFrame);
  hero.hidden = false;
  hero.inert = visible;
  explorer.inert = !visible;
  if (visible) scheduleDraw();
  const start = performance.now();

  function frame(now: number) {
    const p = instant || reducedMotion.matches ? 1 : Math.min(1, (now - start) / 920);
    const eased = p * p * (3 - 2 * p);
    transition = from + (target - from) * eased;
    tree.render(transition);
    heroCopy.style.opacity = String(1 - clamp(transition * 2.9, 0, 1));
    heroFooter.style.opacity = heroCopy.style.opacity;
    specimen.style.opacity = String(1 - clamp((transition - .37) / .63, 0, 1));
    specimen.style.transform = `translateX(${-10 * transition}%) scale(${1 + transition * .13})`;
    explorer.style.opacity = String(clamp((transition - .48) / .52, 0, 1));
    if (p < 1) transitionFrame = requestAnimationFrame(frame);
    else {
      hero.hidden = visible;
      if (moveFocus && visible && !options.selected && !index.open) {
        canvas.focus({ preventScroll: true });
      }
    }
  }
  frame(start);
}

function setDomain(domain: DomainId | null) {
  options = { ...options, domain };
  for (const [id, item] of domainButtons) item.setAttribute("aria-pressed", String(id === domain));
  scheduleDraw();
}

function addDomain(domain: DomainId | null, label: string) {
  const item = button(label, () => setDomain(options.domain === domain ? null : domain));
  domainButtons.set(domain, item);
  element("domain-filters").append(item);
}

addDomain(null, "All domains");
for (const domain of DOMAINS) addDomain(domain.id, domain.label);
setDomain(null);

for (const era of graph.eras) {
  const item = button(era.label, () => {
    const width = canvas.clientWidth;
    const scale = clamp(width / (era.width + 235), Math.max(minScale(), .66), 1.09);
    const y = graph.bounds.y + graph.bounds.height * 0.46;
    moveCamera(atPoint(era.x + era.width / 2, y, scale, width / 2, canvas.clientHeight / 2));
  });
  eraButtons.set(era.id, item);
  element("era-navigation").append(item);
}

function writeHash(id: string | null, replace = false) {
  const url = id ? `#${id}` : location.pathname + location.search;
  if (location.hash === (id ? url : "")) return;
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
}

function getLineage(id: string) {
  const lineage = new Set([id]);
  for (const [adjacency, field] of [[GRAPH.incoming, "from"], [GRAPH.outgoing, "to"]] as const) {
    const visited = new Set([id]);
    const pending = [id];
    while (pending.length) {
      for (const edge of adjacency.get(pending.pop()!) ?? []) {
        const next = edge[field];
        if (visited.has(next)) continue;
        visited.add(next);
        lineage.add(next);
        pending.push(next);
      }
    }
  }
  return lineage;
}

function renderRelationList(label: string, relations: readonly Relation[], incoming: boolean) {
  const section = document.createElement("section");
  const heading = document.createElement("h3");
  heading.textContent = `${label} · ${relations.length}`;
  section.append(heading);
  if (!relations.length) {
    const message = document.createElement("p");
    message.textContent = "None recorded in this edition.";
    section.append(message);
    return section;
  }
  const list = document.createElement("ul");
  for (const relation of relations) {
    const other = GRAPH.byId.get(incoming ? relation.from : relation.to);
    if (!other) continue;
    const item = document.createElement("li");
    item.append(button(other.name, () => selectNode(other.id, true, true, true), "relation-link"));
    const caption = document.createElement("small");
    const label = (incoming ? fromLabel : toLabel)[relation.type];
    caption.textContent = `${label} · ${relation.status === "documented" ? "Documented" : "Illustrative"} · ${relation.note}`;
    item.append(caption);
    if (relation.status === "documented") {
      const evidence = document.createElement("small");
      for (const [position, source] of relation.sources.entries()) {
        if (position > 0) evidence.append(" · ");
        const link = document.createElement("a");
        link.textContent = source.title;
        link.href = source.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        evidence.append(link);
      }
      item.append(evidence);
    }
    list.append(item);
  }
  section.append(list);
  return section;
}

function renderInspector(node: Technology) {
  inspector.hidden = false;
  inspector.scrollTop = 0;
  element("inspector-meta").textContent = `${domains.get(node.domain)} · ${detailNames[node.level]}`;
  element("node-name").textContent = node.name;
  element("node-date").textContent = node.dateLabel;
  element("node-summary").textContent = node.summary;
  element("node-novelty").textContent = node.novelty;
  focusButton.setAttribute("aria-pressed", "false");
  const inbound = GRAPH.incoming.get(node.id) ?? [];
  const outbound = GRAPH.outgoing.get(node.id) ?? [];
  element("node-relations").replaceChildren(
    renderRelationList("Upstream", inbound, true),
    renderRelationList("Downstream", outbound, false),
  );

  const heading = document.createElement("h3");
  heading.textContent = "Sources";
  const list = document.createElement("ul");
  for (const source of node.sources) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.textContent = source.title;
    link.href = source.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    item.append(link);
    list.append(item);
  }
  element("node-sources").replaceChildren(heading, list);
}

function selectNode(id: string, center: boolean, updateLink = true, moveFocus = false) {
  const node = GRAPH.byId.get(id);
  if (!node) return;
  if (options.domain && node.domain !== options.domain) setDomain(null);
  options = { ...options, selected: id, hovered: null, focus: null };
  renderInspector(node);
  if (center) focusNode(node);
  else if (mobile.matches) focusNode(node, Math.max(camera.scale, .84));
  if (moveFocus) closeInspector.focus({ preventScroll: true });
  if (updateLink) writeHash(id);
  scheduleDraw();
}

function deselect(updateLink = true, moveFocus = false) {
  if (!options.selected) return;
  options = { ...options, selected: null, focus: null };
  inspector.hidden = true;
  if (updateLink) writeHash(null);
  if (moveFocus) canvas.focus({ preventScroll: true });
  scheduleDraw();
}

function openFromHash() {
  const id = location.hash.slice(1);
  const node = GRAPH.byId.get(id);
  if (!node) {
    deselect(false);
    return;
  }
  if (!graphVisible) showView(true, true);
  if (id === options.selected) return;
  selectNode(id, false, false);
  stopFlight();
  focusNode(node, 1.16, true);
}

function showIndex() {
  if (index.open) return;
  search.value = "";
  renderSearch();
  index.showModal();
  search.focus();
}

function renderSearch() {
  const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = TECHNOLOGIES.filter(node => {
    const searchable = [node.name, node.id, node.summary, domains.get(node.domain)].join(" ").toLowerCase();
    return terms.every(term => searchable.includes(term));
  }).sort((a, b) => {
    const query = terms.join(" ");
    if (query) {
      const rank = (node: Technology) => {
        const name = node.name.toLowerCase();
        if (name === query) return 0;
        if (name.startsWith(query)) return 1;
        if (name.includes(query)) return 2;
        return 3;
      };
      const score = rank(a) - rank(b);
      if (score) return score;
    }
    return a.name.localeCompare(b.name);
  });
  element("result-summary").textContent = `${matches.length} results`;
  const results = document.createDocumentFragment();
  firstSearchResult = undefined;
  for (const node of matches) {
    const item = document.createElement("li");
    const result = button(node.name, () => {
      index.close();
      showView(true);
      selectNode(node.id, true, true, true);
    }, "result-button");
    const meta = document.createElement("small");
    meta.textContent = `${domains.get(node.domain)} · ${node.dateLabel}`;
    result.append(meta);
    item.append(result);
    results.append(item);
    firstSearchResult ??= result;
  }
  if (!matches.length) {
    const empty = document.createElement("li");
    empty.className = "empty-result";
    empty.textContent = "No technologies match your search.";
    results.append(empty);
  }
  searchResults.replaceChildren(results);
  searchResults.scrollTop = 0;
}

element("enter").addEventListener("click", event => showView(true, false, event.detail === 0));
element("home").addEventListener("click", () => {
  if (!graphVisible) return;
  deselect(false);
  writeHash(null, true);
  setDomain(null);
  stopFlight();
  setCamera(initialCamera());
  showView(false);
});
openIndexButton.addEventListener("click", showIndex);
element("close-index").addEventListener("click", () => index.close());
index.addEventListener("click", event => {
  if (event.target !== index) return;
  const { left, right, top, bottom } = index.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) index.close();
});
search.addEventListener("input", renderSearch);
search.addEventListener("keydown", event => {
  if (event.key === "Enter" && firstSearchResult) {
    event.preventDefault();
    firstSearchResult.click();
  }
  if (event.key === "ArrowDown" && firstSearchResult) {
    event.preventDefault();
    firstSearchResult.focus();
  }
});
searchResults.addEventListener("keydown", event => {
  if (!(event.target instanceof HTMLButtonElement)) return;
  const item = event.target.parentElement;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    item?.nextElementSibling?.querySelector("button")?.focus();
  }
  if (event.key === "ArrowUp") {
    event.preventDefault();
    const previousButton = item?.previousElementSibling?.querySelector("button");
    (previousButton ?? search).focus();
  }
});

closeInspector.addEventListener("click", () => deselect(true, true));
focusButton.addEventListener("click", () => {
  if (!options.selected) return;
  const focus = options.focus ? null : getLineage(options.selected);
  options = { ...options, focus };
  focusButton.setAttribute("aria-pressed", String(Boolean(focus)));
  scheduleDraw();
});
zoomOut.addEventListener("click", () => zoom(1 / 1.3));
zoomIn.addEventListener("click", () => zoom(1.3));
element("reset-view").addEventListener("click", () => moveCamera(overviewCamera()));

hero.addEventListener("wheel", event => {
  if (event.deltaY > 3) showView(true);
}, { passive: true });
let touchStartY = 0;
hero.addEventListener("touchstart", event => {
  touchStartY = event.touches[0]?.clientY ?? 0;
}, { passive: true });
hero.addEventListener("touchend", event => {
  const end = event.changedTouches[0]?.clientY ?? touchStartY;
  if (touchStartY - end > 45) showView(true);
}, { passive: true });

canvas.addEventListener("wheel", event => {
  event.preventDefault();
  const x = event.offsetX;
  const y = event.offsetY;
  const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? 120 : 1;
  if (event.shiftKey || (!event.ctrlKey && Math.abs(event.deltaX) > Math.abs(event.deltaY))) {
    stopFlight();
    const delta = event.shiftKey ? (event.deltaY || event.deltaX) : event.deltaX;
    setCamera({ ...camera, x: camera.x + delta * unit / camera.scale });
  } else {
    zoom(Math.exp(clamp(-event.deltaY * unit * .0022, -.55, .55)), x, y);
  }
}, { passive: false });

type Pointer = { x: number; y: number };
const pointers = new Map<number, Pointer>();
let dragged = false;
let origin: Pointer = { x: 0, y: 0 };
const distance = (a: Pointer, b: Pointer) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Pointer, b: Pointer) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

canvas.addEventListener("pointerdown", event => {
  if (event.button !== 0) return;
  stopFlight();
  if (!pointers.size) {
    origin = { x: event.offsetX, y: event.offsetY };
    dragged = false;
  } else dragged = true;
  pointers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", event => {
  const point = { x: event.offsetX, y: event.offsetY };
  const previous = pointers.get(event.pointerId);
  if (!previous) {
    if (pointers.size || event.pointerType === "touch") return;
    const hovered = graph.pointAt(point.x, point.y, camera, options) ?? null;
    if (hovered !== options.hovered) {
      options = { ...options, hovered };
      canvas.classList.toggle("on-node", Boolean(hovered));
      scheduleDraw();
    }
    return;
  }

  pointers.set(event.pointerId, point);
  if (pointers.size >= 2) {
    const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
    if (!other) return;
    const before = midpoint(previous, other);
    const after = midpoint(point, other);
    const factor = distance(point, other) / Math.max(1, distance(previous, other));
    const scale = clamp(camera.scale * factor, minScale(), maxScale);
    const worldX = camera.x + before.x / camera.scale;
    const worldY = camera.y + before.y / camera.scale;
    setCamera(atPoint(worldX, worldY, scale, after.x, after.y));
    return;
  }

  const panStart = dragged ? previous : origin;
  if (!dragged && distance(point, origin) < 4) return;
  dragged = true;
  canvas.classList.add("dragging");
  options = { ...options, hovered: null };
  setCamera({
    ...camera,
    x: camera.x + (panStart.x - point.x) / camera.scale,
    y: camera.y + (panStart.y - point.y) / camera.scale,
  });
});

function endPointer(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return;
  pointers.delete(event.pointerId);
  if (pointers.size) return;
  canvas.classList.remove("dragging");
  if (dragged || event.type !== "pointerup") return;
  const node = graph.pointAt(event.offsetX, event.offsetY, camera, options);
  if (node) {
    const canvasWidth = canvas.clientWidth;
    const willOpenOverNode = !mobile.matches && event.offsetX > canvasWidth - Math.min(390, window.innerWidth * .42);
    selectNode(node, willOpenOverNode || mobile.matches);
  } else deselect();
}
canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);
canvas.addEventListener("lostpointercapture", endPointer);
canvas.addEventListener("pointerleave", () => {
  canvas.classList.remove("on-node");
  if (!options.hovered) return;
  options = { ...options, hovered: null };
  scheduleDraw();
});

canvas.addEventListener("keydown", event => {
  const directions: Record<string, [number, number]> = {
    ArrowUp: [0, -100], ArrowDown: [0, 100], ArrowLeft: [-130, 0], ArrowRight: [130, 0],
  };
  const direction = directions[event.key];
  if (direction) {
    event.preventDefault();
    stopFlight();
    setCamera({ ...camera, x: camera.x + direction[0] / camera.scale, y: camera.y + direction[1] / camera.scale });
  }
  if (event.key === "=" || event.key === "+") zoom(1.3);
  if (event.key === "-") zoom(1 / 1.3);
  if (event.key === "0") moveCamera(overviewCamera());
});

window.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (index.open) index.close();
    else showIndex();
  }
  if (index.open) return;
  if (!graphVisible && (event.key === "PageDown" || event.key === "ArrowDown") && event.target === document.body) {
    event.preventDefault();
    showView(true, false, true);
  }
  if (event.key === "Escape" && options.selected) deselect(true, true);
});
window.addEventListener("hashchange", openFromHash);
window.addEventListener("popstate", openFromHash);

let lastWidth = canvas.clientWidth;
let lastHeight = canvas.clientHeight;
new ResizeObserver(() => {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width === lastWidth && height === lastHeight) return;
  stopFlight();
  const scale = clamp(camera.scale, minScale(), maxScale);
  const x = camera.x + lastWidth / (2 * camera.scale);
  const y = camera.y + lastHeight / (2 * camera.scale);
  camera = graphVisible ? constrainCamera(atPoint(x, y, scale, width / 2, height / 2)) : initialCamera();
  lastWidth = width;
  lastHeight = height;
  if (graphVisible) scheduleDraw();
}).observe(canvas);

camera = initialCamera();
if (location.hash) openFromHash();
