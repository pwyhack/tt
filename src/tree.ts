type Point = { x: number; y: number };
type Curve = [Point, Point, Point, Point];
type Branch = [
  startX: number, startY: number,
  controlX: number, controlY: number,
  turnX: number, turnY: number,
  endX: number, endY: number,
  angle: number, reach: number, thickness: number,
];
type TreeNode = { point: Point; size: number; alpha: number; marked: boolean };

const width = 920;
const height = 820;
const tau = 2 * Math.PI;

// The major limbs set the silhouette. Smaller branches inherit their local direction.
const crown: Branch[] = [
  [-6, 171, -28, 24, -175, -55, -312, -63, -3.02, 43, 3.5],
  [-7, 142, -9, 39, -122, -101, -299, -126, -2.86, 62, 3.2],
  [-3, 125, -29, -37, -155, -120, -250, -191, -2.65, 64, 3.4],
  [-4, 126, -1, 10, -95, -176, -180, -239, -2.41, 57, 3.2],
  [2, 111, -20, -14, -33, -157, -115, -264, -2.16, 56, 2.7],
  [3, 103, 28, -25, -19, -179, -42, -275, -1.79, 57, 2.7],
  [1, 104, 12, -49, 48, -173, 47, -278, -1.51, 54, 3.1],
  [6, 115, 3, -45, 126, -199, 136, -250, -1.26, 53, 3.0],
  [6, 121, 25, -32, 154, -113, 220, -212, -0.88, 62, 3.6],
  [8, 130, 36, 6, 157, -134, 276, -172, -0.47, 62, 3.8],
  [7, 138, 49, 27, 116, -49, 308, -117, -0.30, 65, 3.4],
  [8, 155, 29, 49, 157, -12, 330, -56, -0.07, 54, 3.3],
  [4, 112, 20, 19, 106, -24, 185, -51, 0.15, 54, 2.3],
  [0, 110, -18, 29, -102, -14, -175, -55, -2.98, 54, 2.5],
  [4, 105, 26, -12, 68, -72, 111, -135, -0.68, 61, 2.5],
  [1, 102, -16, 19, -52, -62, -87, -135, -2.33, 57, 2.6],
  [0, 101, 13, 22, -16, -71, 3, -179, -1.45, 51, 2.2],
  [0, 109, 16, 14, 48, -41, 57, -78, -1.19, 46, 2.1],
];

const roots: Branch[] = [
  [-4, 115, -9, 202, -138, 228, -294, 250, 2.92, 44, 2.9],
  [-4, 130, -12, 224, -108, 255, -254, 278, 2.82, 57, 4.2],
  [-5, 100, -23, 233, -93, 269, -177, 311, 2.65, 48, 4.6],
  [1, 115, -17, 239, -72, 274, -101, 326, 2.03, 41, 3.1],
  [4, 125, 7, 229, -35, 269, -37, 337, 1.86, 35, 2.7],
  [2, 125, -10, 260, 32, 287, 34, 342, 1.44, 31, 2.7],
  [4, 128, 13, 225, 75, 263, 110, 329, 1.05, 37, 3.0],
  [6, 143, 37, 245, 108, 264, 197, 308, 0.56, 45, 4.1],
  [7, 127, 21, 221, 149, 249, 260, 282, 0.31, 47, 3.6],
  [11, 144, 43, 216, 172, 233, 301, 248, 0.19, 53, 3.1],
  [-3, 149, -8, 200, -72, 214, -136, 243, 2.85, 43, 2.5],
  [10, 155, 19, 205, 74, 215, 129, 232, 0.17, 44, 2.7],
];

const point = (x: number, y: number): Point => ({ x, y });
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const move = (from: Point, angle: number, distance: number): Point =>
  point(from.x + Math.cos(angle) * distance, from.y + Math.sin(angle) * distance);

function randomSequence() {
  let seed = 813472;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function pointOn([a, b, c, d]: Curve, t: number): Point {
  const s = 1 - t;
  const first = s * s * s;
  const second = 3 * t * s * s;
  const third = 3 * t * t * s;
  const fourth = t * t * t;
  return point(
    first * a.x + second * b.x + third * c.x + fourth * d.x,
    first * a.y + second * b.y + third * c.y + fourth * d.y,
  );
}

function trace(context: CanvasRenderingContext2D, [start, first, second, end]: Curve) {
  context.beginPath();
  context.moveTo(start.x, start.y);
  context.bezierCurveTo(first.x, first.y, second.x, second.y, end.x, end.y);
}

function drawTree(context: CanvasRenderingContext2D) {
  const random = randomSequence();
  const between = (a: number, b: number) => mix(a, b, random());
  const nodes: TreeNode[] = [];
  const junctions: Point[] = [];
  context.lineCap = 'round';
  context.lineJoin = 'round';

  function stroke(curve: Curve, weight: number, alpha: number) {
    trace(context, curve);
    context.lineWidth = weight;
    context.strokeStyle = `rgba(255,255,255,${alpha})`;
    context.stroke();
  }

  function structure() {
    context.lineWidth = 0.65;
    // A faint plotting reticle sits behind the network.
    for (const [start, end] of [[-1.47, -0.65], [-0.57, 0.28], [0.39, 0.99], [2.07, 2.76], [3.07, 4.12], [4.24, 4.67]]) {
      context.strokeStyle = 'rgba(255,255,255,0.105)';
      context.beginPath();
      context.ellipse(4, 9, 391, 343, 0, start, end);
      context.stroke();
    }
    context.strokeStyle = 'rgba(255,255,255,0.065)';
    context.setLineDash([1, 7]);
    context.beginPath();
    context.moveTo(4, -363);
    context.lineTo(4, 379);
    context.moveTo(-417, 9);
    context.lineTo(424, 9);
    context.stroke();
    context.setLineDash([]);

    for (let i = 0; i < 290; i++) {
      const theta = between(0, tau);
      const radius = Math.sqrt(random());
      const x = 421 * radius * Math.cos(theta);
      const y = 365 * radius * Math.sin(theta);
      context.fillStyle = `rgba(255,255,255,${between(0.06, 0.24)})`;
      context.beginPath();
      context.arc(x, y, between(0.24, 0.76), 0, tau);
      context.fill();
    }
  }

  function trunk() {
    // Vary the control points across a bundle to give the taper a fibrous outline.
    const left: Curve = [point(-39, 240), point(-4, 204), point(-24, 138), point(-39, 67)];
    const right: Curve = [point(44, 245), point(6, 207), point(22, 131), point(53, 63)];
    for (let i = 0; i < 46; i++) {
      const fraction = i / 45;
      const weave = between(-0.26, 0.26);
      const curve = left.map((p, index) => {
        const q = right[index];
        const offset = index % 2 === 0 ? weave : -weave;
        return point(mix(p.x, q.x, fraction + offset), mix(p.y, q.y, fraction) + between(-12, 12));
      }) as Curve;
      stroke(curve, between(0.42, 0.88), between(0.12, 0.41));
    }
    stroke([point(-27, 233), point(7, 194), point(-8, 130), point(6, 81)], 1.15, 0.58);
    stroke([point(33, 235), point(-2, 200), point(20, 125), point(9, 103)], 0.9, 0.48);
  }

  function grow(origin: Point, angle: number, length: number, depth: number, intensity: number, isRoot: boolean) {
    const target = move(origin, angle, length);
    const edge = isRoot ? 380 : 373;
    if (Math.abs(target.x) > 421 || target.y < -edge || target.y > edge) return;

    const sweep = between(-0.37, 0.39);
    const curve: Curve = [
      origin,
      move(origin, angle + sweep, length * 0.40),
      move(target, angle + Math.PI - sweep * 0.6, length * 0.32),
      target,
    ];
    const weight = depth > 0 ? 0.50 + depth * 0.16 : between(0.30, 0.66);
    stroke(curve, weight, intensity * between(0.47, 1));

    if (depth >= 2 && random() > 0.45) junctions.push(target);
    if (depth === 0) {
      const marked = random() > 0.96 && !isRoot;
      nodes.push({ point: target, size: marked ? between(1.35, 2.35) : between(0.45, 1.35), alpha: between(0.24, 0.81), marked });
      return;
    }

    const spread = between(0.36, 0.67);
    const nextLength = length * between(0.55, 0.74);
    grow(target, angle + spread, nextLength, depth - 1, intensity * 0.83, isRoot);
    grow(target, angle - spread * between(0.74, 1.29), nextLength * between(0.70, 1.15), depth - 1, intensity * 0.91, isRoot);
    if (depth > 1 || random() > 0.73) {
      const split = pointOn(curve, between(0.45, 0.86));
      grow(split, angle + (random() > 0.5 ? 1 : -1) * between(0.72, 1.34), nextLength * between(0.7, 0.95), depth - 1, intensity * 0.58, isRoot);
    }
  }

  function limb(branch: Branch, isRoot: boolean) {
    const [sx, sy, ax, ay, bx, by, ex, ey, angle, reach, thickness] = branch;
    const curve: Curve = [point(sx, sy), point(ax, ay), point(bx, by), point(ex, ey)];
    const fibers = Math.round(thickness * 4);
    for (let i = 0; i < fibers; i++) {
      const shift = (i - (fibers - 1) / 2) * (isRoot ? 1.9 : 1.6);
      stroke([
        point(sx + shift * 0.9, sy + between(-8, 14)),
        point(ax + shift * between(1, 3.1), ay + between(-21, 21)),
        point(bx + shift * between(0.8, 1.7), by + between(-21, 21)),
        point(ex + shift * 0.36, ey + between(-9, 9)),
      ], between(0.36, 0.94), between(0.093, 0.25));
    }
    stroke(curve, thickness * 0.34, isRoot ? 0.48 : 0.54);
    const depth = isRoot ? 2 : 3;
    grow(curve[3], angle, reach, depth, 0.78, isRoot);
    grow(curve[3], angle + between(0.25, 0.65), reach * 0.77, depth, 0.56, isRoot);
    grow(curve[3], angle - between(0.25, 0.56), reach * 0.71, depth, 0.53, isRoot);
    for (let i = 0; i < (isRoot ? 3 : 5); i++) {
      const t = 0.33 + 0.125 * i + between(-0.022, 0.022);
      const origin = pointOn(curve, t);
      const ahead = pointOn(curve, t + 0.02);
      const tangent = Math.atan2(ahead.y - origin.y, ahead.x - origin.x);
      const direction = tangent + (i % 2 === 0 ? -1 : 1) * between(0.47, 0.99);
      grow(origin, direction, reach * between(0.48, 0.89), depth - 1, 0.56, isRoot);
    }
    nodes.push({ point: curve[3], size: between(1.18, 1.73), alpha: 0.80, marked: false });
  }

  function bridges() {
    // Cross-links suggest recombination between branches.
    for (let i = 0; i < junctions.length; i++) {
      if (random() > 0.37) continue;
      const start = junctions[i];
      const end = junctions[Math.floor(random() * junctions.length)];
      const x = end.x - start.x;
      const y = end.y - start.y;
      const distance = Math.hypot(x, y);
      if (distance < 39 || distance > 210) continue;
      const bend = between(-0.32, 0.32);
      stroke([
        start,
        point(start.x + x * 0.36 + y * bend, start.y + y * 0.36 - x * bend),
        point(start.x + x * 0.64 + y * bend, start.y + y * 0.64 - x * bend),
        end,
      ], between(0.42, 0.78), between(0.14, 0.28));
    }
  }

  function lights() {
    for (const { point: { x, y }, size, alpha, marked } of nodes) {
      if (marked) {
        context.fillStyle = `rgba(255,255,255,${alpha * 0.09})`;
        context.beginPath();
        context.arc(x, y, size * 3.8, 0, tau);
        context.fill();
        context.strokeStyle = `rgba(255,255,255,${alpha * 0.44})`;
        context.lineWidth = 0.55;
        context.beginPath();
        context.arc(x, y, size * 2.05, 0, tau);
        context.stroke();
      }
      context.fillStyle = `rgba(255,255,255,${alpha})`;
      context.beginPath();
      context.arc(x, y, size, 0, tau);
      context.fill();
    }
  }

  structure();
  trunk();
  for (const branch of roots) limb(branch, true);
  for (const branch of crown) limb(branch, false);
  bridges();
  lights();
}

export function createTree(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable');
  const art = canvas.ownerDocument.createElement('canvas');
  const artContext = art.getContext('2d');
  if (!artContext) throw new Error('Canvas 2D is unavailable');

  // Cache the intricate geometry, then composite a single layer during the scroll transition.
  const density = 1.75;
  art.width = Math.round(width * density);
  art.height = Math.round(height * density);
  artContext.setTransform(density, 0, 0, density, art.width / 2, art.height / 2);
  drawTree(artContext);

  let viewWidth = 0;
  let viewHeight = 0;
  let ratio = 1;
  let progress = -1;

  function paint(amount: number) {
    if (!context || viewWidth === 0 || viewHeight === 0) return;
    const t = Math.max(0, Math.min(1, amount));
    progress = t;
    const turn = t * t * (3 - 2 * t);
    const scale = Math.min(viewWidth / width, viewHeight / height) * mix(1.02, 2.35, turn);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, viewWidth, viewHeight);
    context.translate(viewWidth * mix(0.5, 0.48, turn), viewHeight * 0.5);
    context.rotate(turn * Math.PI / 2);
    context.scale(scale, scale);
    context.drawImage(art, -width / 2, -height / 2, width, height);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const nextRatio = Math.min(canvas.ownerDocument.defaultView?.devicePixelRatio || 1, 2);
    if (rect.width === viewWidth && rect.height === viewHeight && ratio === nextRatio) return;
    viewWidth = rect.width;
    viewHeight = rect.height;
    ratio = nextRatio;
    canvas.width = Math.round(viewWidth * ratio);
    canvas.height = Math.round(viewHeight * ratio);
    paint(Math.max(0, progress));
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    render(amount: number) {
      if (amount !== progress) paint(amount);
    },
    destroy() {
      observer.disconnect();
    },
  };
}
