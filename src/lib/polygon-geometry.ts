// Polygon Geometry Utilities
// Pure TypeScript — zero dependencies

export interface Point {
  x: number;
  y: number;
}

export type Polygon = Point[];

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

// ──────────────────────────────────────────────
// Area (Shoelface / Surveyor's formula)
// ──────────────────────────────────────────────

/** Returns the **absolute** area of a simple polygon. */
export function polygonArea(poly: Polygon): number {
  let area = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += poly[i].x * poly[j].y;
    area -= poly[j].x * poly[i].y;
  }
  return Math.abs(area) / 2;
}

// ──────────────────────────────────────────────
// Point-in-polygon (Ray casting)
// ──────────────────────────────────────────────

/** Returns true if `pt` lies inside or on the edge of `poly`. */
export function pointInPolygon(pt: Point, poly: Polygon): boolean {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;

    // Check if point is exactly on an edge (within epsilon)
    const crossProduct =
      (pt.y - yi) * (xj - xi) - (pt.x - xi) * (yj - yi);
    if (
      Math.abs(crossProduct) < 1e-10 &&
      Math.min(xi, xj) - 1e-10 <= pt.x &&
      pt.x <= Math.max(xi, xj) + 1e-10 &&
      Math.min(yi, yj) - 1e-10 <= pt.y &&
      pt.y <= Math.max(yi, yj) + 1e-10
    ) {
      return true;
    }

    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// ──────────────────────────────────────────────
// Rectangle fully inside polygon
// ──────────────────────────────────────────────

/**
 * Check that every corner of the rectangle is inside the polygon.
 * Also samples midpoints of edges for concave polygons.
 */
export function rectInPolygon(
  x: number,
  y: number,
  w: number,
  h: number,
  poly: Polygon
): boolean {
  // 4 corners
  const corners: Point[] = [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];

  for (const c of corners) {
    if (!pointInPolygon(c, poly)) return false;
  }

  // Edge midpoints for concave accuracy
  const midpoints: Point[] = [
    { x: x + w / 2, y },             // top mid
    { x: x + w, y: y + h / 2 },      // right mid
    { x: x + w / 2, y: y + h },      // bottom mid
    { x, y: y + h / 2 },             // left mid
    { x: x + w / 2, y: y + h / 2 },  // center
  ];

  for (const m of midpoints) {
    if (!pointInPolygon(m, poly)) return false;
  }

  return true;
}

// ──────────────────────────────────────────────
// Bounding box
// ──────────────────────────────────────────────

export function polygonBoundingBox(poly: Polygon): BoundingBox {
  let minX = Infinity, minY = Infinity;
  let maxX = -Infinity, maxY = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

// ──────────────────────────────────────────────
// Rectangle overlap check
// ──────────────────────────────────────────────

export function rectsOverlap(
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

// ──────────────────────────────────────────────
// Circle Geometry Utilities
// ──────────────────────────────────────────────

/** Area of a circle given diameter. */
export function circleArea(diameter: number): number {
  const r = diameter / 2;
  return Math.PI * r * r;
}

/** Check if a point is inside a circle. */
export function pointInCircle(pt: Point, cx: number, cy: number, r: number): boolean {
  const dx = pt.x - cx;
  const dy = pt.y - cy;
  return dx * dx + dy * dy <= r * r + 1e-9;
}

/** Check if an axis-aligned rect is fully inside a circle. */
export function rectInCircle(
  x: number, y: number, w: number, h: number,
  cx: number, cy: number, r: number
): boolean {
  const pts: Point[] = [
    { x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h },
    { x: x + w / 2, y }, { x: x + w, y: y + h / 2 },
    { x: x + w / 2, y: y + h }, { x, y: y + h / 2 },
    { x: x + w / 2, y: y + h / 2 },
  ];
  return pts.every((p) => pointInCircle(p, cx, cy, r));
}

/** Check if a small circle (item) is fully inside a larger circle (sheet). */
export function circleInCircle(
  cx1: number, cy1: number, r1: number,
  cx2: number, cy2: number, r2: number
): boolean {
  const dx = cx1 - cx2;
  const dy = cy1 - cy2;
  return Math.sqrt(dx * dx + dy * dy) + r1 <= r2 + 1e-9;
}

/** Check if a small circle is fully inside a polygon (sample boundary points). */
export function circleInPolygon(
  cx: number, cy: number, r: number, poly: Polygon
): boolean {
  // Check center
  if (!pointInPolygon({ x: cx, y: cy }, poly)) return false;
  // Sample 12 boundary points
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI * 2) / 12;
    const pt: Point = { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    if (!pointInPolygon(pt, poly)) return false;
  }
  return true;
}

/** Check if a circle overlaps an axis-aligned rect. */
export function circleOverlapsRect(
  cx: number, cy: number, r: number,
  rx: number, ry: number, rw: number, rh: number
): boolean {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r - 1e-9;
}

/** Check if two circles overlap. */
export function circlesOverlap(
  cx1: number, cy1: number, r1: number,
  cx2: number, cy2: number, r2: number
): boolean {
  const dx = cx1 - cx2;
  const dy = cy1 - cy2;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < r1 + r2 - 1e-9;
}

// ──────────────────────────────────────────────
// Preset polygon generators
// ──────────────────────────────────────────────

/** Rectangle polygon from width & height, origin (0,0). */
export function presetRectangle(w: number, h: number): Polygon {
  return [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
}

// ──────────────────────────────────────────────
// Polygon points → SVG string
// ──────────────────────────────────────────────

/**
 * Convert polygon points to SVG points string.
 * When `flipHeight` is provided, the Y-axis is flipped so (0,0) is at bottom-left.
 */
export function polygonToSvgPoints(
  poly: Polygon, scale: number, offsetX: number, offsetY: number, flipHeight?: number
): string {
  return poly
    .map((p) => {
      const sx = offsetX + p.x * scale;
      const sy = flipHeight != null
        ? flipHeight - (offsetY + p.y * scale)
        : offsetY + p.y * scale;
      return `${sx},${sy}`;
    })
    .join(' ');
}

// ──────────────────────────────────────────────
// Line Segment Intersection
// ──────────────────────────────────────────────

/** Check if line segment p1-p2 intersects p3-p4 */
function segmentsIntersect(p1: Point, p2: Point, p3: Point, p4: Point): boolean {
  const ccw = (a: Point, b: Point, c: Point) => (c.y - a.y) * (b.x - a.x) > (b.y - a.y) * (c.x - a.x);
  return (
    ccw(p1, p3, p4) !== ccw(p2, p3, p4) &&
    ccw(p1, p2, p3) !== ccw(p1, p2, p4)
  );
}

/** Get edges of a polygon */
function getEdges(poly: Polygon): [Point, Point][] {
  const edges: [Point, Point][] = [];
  for (let i = 0; i < poly.length; i++) {
    edges.push([poly[i], poly[(i + 1) % poly.length]]);
  }
  return edges;
}

/** 
 * Check if two polygons intersect (any overlap).
 * Checks:
 * 1. Any vertex of A inside B
 * 2. Any vertex of B inside A
 * 3. Any edge of A intersects any edge of B
 */
export function polygonsIntersect(poly1: Polygon, poly2: Polygon): boolean {
  // Optimization: Check bounding boxes first
  const bb1 = polygonBoundingBox(poly1);
  const bb2 = polygonBoundingBox(poly2);
  if (!rectsOverlap(bb1.minX, bb1.minY, bb1.width, bb1.height, bb2.minX, bb2.minY, bb2.width, bb2.height)) {
    return false;
  }

  // 1. Vertices of 1 in 2
  for (const p of poly1) {
    if (pointInPolygon(p, poly2)) return true;
  }
  // 2. Vertices of 2 in 1
  for (const p of poly2) {
    if (pointInPolygon(p, poly1)) return true;
  }
  // 3. Edges intersect
  const edges1 = getEdges(poly1);
  const edges2 = getEdges(poly2);
  for (const e1 of edges1) {
    for (const e2 of edges2) {
      if (segmentsIntersect(e1[0], e1[1], e2[0], e2[1])) return true;
    }
  }
  return false;
}

// ──────────────────────────────────────────────
// Polygon Offset (Buffering)
// ──────────────────────────────────────────────

/**
 * Offsets a simple polygon by delta.
 * Note: Does not handle complex self-intersections for concave polygons perfectly,
 * but works well for convex polygons (like cut items).
 */
export function offsetPolygon(poly: Polygon, delta: number): Polygon {
  const n = poly.length;
  if (n < 3) return poly.map((p) => ({ ...p }));

  const edges = [];
  for (let i = 0; i < n; i++) {
    const p1 = poly[i];
    const p2 = poly[(i + 1) % n];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    // Normal vector pointing "left" relative to edge direction
    const nx = -dy / (len || 1);
    const ny = dx / (len || 1);
    edges.push({ p1, p2, nx, ny });
  }

  const newPoly: Polygon = [];
  for (let i = 0; i < n; i++) {
    const prev = edges[(i - 1 + n) % n];
    const curr = edges[i];

    // Intersection of shifted lines
    
    // Shifted start points
    const p1x = prev.p1.x + delta * prev.nx;
    const p1y = prev.p1.y + delta * prev.ny;
    
    const p2x = curr.p1.x + delta * curr.nx;
    const p2y = curr.p1.y + delta * curr.ny;

    // Direction vectors
    const v1x = prev.p2.x - prev.p1.x;
    const v1y = prev.p2.y - prev.p1.y;
    
    const v2x = curr.p2.x - curr.p1.x;
    const v2y = curr.p2.y - curr.p1.y;

    // Intersection of line 1 and line 2
    // p1 + t*v1 = p2 + u*v2
    const det = v1x * v2y - v1y * v2x;

    if (Math.abs(det) < 1e-6) {
      newPoly.push({ x: p2x, y: p2y });
      continue;
    }

    const t = ((p2x - p1x) * v2y - (p2y - p1y) * v2x) / det;
    
    newPoly.push({
      x: p1x + t * v1x,
      y: p1y + t * v1y
    });
  }

  return newPoly;
}
