// 2D Bin Packing Algorithms
// Supports rectangular, circular, and polygon sheets
// Supports rectangular, circular, and polygon items
// Supports kerf (blade thickness) between items

import {
  type Point,
  type Polygon,
  polygonArea,
  polygonBoundingBox,
  rectInPolygon,
  rectsOverlap,
  circleArea,
  pointInCircle,
  rectInCircle,
  circleInCircle,
  circleInPolygon,
  circleOverlapsRect,
  circlesOverlap,
  polygonToSvgPoints,
} from './polygon-geometry';

// ──────────────────────────────────────────────
// Shared Types
// ──────────────────────────────────────────────

export type SortStrategy = 'area' | 'longest-side' | 'shortest-side' | 'random';

export interface Rect {
  id: string;
  width: number;
  height: number;
  label: string;
  itemShape: 'rectangle' | 'circle' | 'polygon';
  diameter?: number;
  polygonVertices?: Polygon;
}

export interface PlacedRect extends Rect {
  x: number;
  y: number;
  rotated: boolean;
  color: string;
}

export interface PackResult {
  placed: PlacedRect[];
  unplaced: Rect[];
  wastePercent: number;
  usedPercent: number;
  usedArea: number;
  totalArea: number;
  sheetWidth: number;
  sheetHeight: number;
  sheetPolygon: Polygon;
  sheetCircle?: { cx: number; cy: number; r: number };
  kerf: number;
}

interface FreeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ──────────────────────────────────────────────
// Colors
// ──────────────────────────────────────────────

const COLORS = [
  '#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6',
  '#ec4899', '#06b6d4', '#f97316', '#14b8a6', '#a855f7',
  '#eab308', '#6366f1', '#84cc16', '#e11d48', '#0ea5e9',
];

function getColor(index: number): string {
  return COLORS[index % COLORS.length];
}

// ──────────────────────────────────────────────
// Compute real area of an item
// ──────────────────────────────────────────────

export function itemArea(item: Rect): number {
  if (item.itemShape === 'circle' && item.diameter) {
    return circleArea(item.diameter);
  }
  if (item.itemShape === 'polygon' && item.polygonVertices) {
    return polygonArea(item.polygonVertices);
  }
  return item.width * item.height;
}

// ──────────────────────────────────────────────
// Sort items by strategy
// ──────────────────────────────────────────────

function sortItems(items: Rect[], strategy: SortStrategy): Rect[] {
  const copy = [...items];
  switch (strategy) {
    case 'area':
      return copy.sort((a, b) => itemArea(b) - itemArea(a));
    case 'longest-side':
      return copy.sort((a, b) => Math.max(b.width, b.height) - Math.max(a.width, a.height));
    case 'shortest-side':
      return copy.sort((a, b) => Math.min(b.width, b.height) - Math.min(a.width, a.height));
    case 'random':
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    default:
      return copy.sort((a, b) => itemArea(b) - itemArea(a));
  }
}

// ──────────────────────────────────────────────
// Expand items with quantity
// ──────────────────────────────────────────────

export function expandItems(
  items: {
    width: number;
    height: number;
    quantity: number;
    label: string;
    itemShape?: 'rectangle' | 'circle' | 'polygon';
    diameter?: number;
    polygonVertices?: Polygon;
  }[]
): Rect[] {
  const rects: Rect[] = [];
  let idx = 0;
  for (const item of items) {
    for (let q = 0; q < item.quantity; q++) {
      const shape = item.itemShape || 'rectangle';
      rects.push({
        id: `item-${idx++}`,
        width: item.width,
        height: item.height,
        label: item.label || (shape === 'circle' ? `⌀${item.diameter}` : `${item.width}×${item.height}`),
        itemShape: shape,
        diameter: item.diameter,
        polygonVertices: item.polygonVertices,
      });
    }
  }
  return rects;
}

// ══════════════════════════════════════════════
// ALGORITHM 1: Guillotine Pack (Rectangle sheets)
// ══════════════════════════════════════════════

function findBestFit(
  freeRects: FreeRect[],
  w: number,
  h: number
): { index: number; rotated: boolean } | null {
  let bestIndex = -1;
  let bestRotated = false;
  let bestShortSide = Infinity;

  for (let i = 0; i < freeRects.length; i++) {
    const fr = freeRects[i];
    if (w <= fr.width && h <= fr.height) {
      const shortSide = Math.min(fr.width - w, fr.height - h);
      if (shortSide < bestShortSide) {
        bestShortSide = shortSide;
        bestIndex = i;
        bestRotated = false;
      }
    }
    if (h <= fr.width && w <= fr.height) {
      const shortSide = Math.min(fr.width - h, fr.height - w);
      if (shortSide < bestShortSide) {
        bestShortSide = shortSide;
        bestIndex = i;
        bestRotated = true;
      }
    }
  }

  if (bestIndex === -1) return null;
  return { index: bestIndex, rotated: bestRotated };
}

function splitFreeRect(
  freeRect: FreeRect,
  placedW: number,
  placedH: number
): FreeRect[] {
  const newRects: FreeRect[] = [];
  const rightW = freeRect.width - placedW;
  const bottomH = freeRect.height - placedH;

  if (rightW > 0 && bottomH > 0) {
    if (rightW < bottomH) {
      newRects.push({ x: freeRect.x + placedW, y: freeRect.y, width: rightW, height: freeRect.height });
      newRects.push({ x: freeRect.x, y: freeRect.y + placedH, width: placedW, height: bottomH });
    } else {
      newRects.push({ x: freeRect.x, y: freeRect.y + placedH, width: freeRect.width, height: bottomH });
      newRects.push({ x: freeRect.x + placedW, y: freeRect.y, width: rightW, height: placedH });
    }
  } else if (rightW > 0) {
    newRects.push({ x: freeRect.x + placedW, y: freeRect.y, width: rightW, height: freeRect.height });
  } else if (bottomH > 0) {
    newRects.push({ x: freeRect.x, y: freeRect.y + placedH, width: freeRect.width, height: bottomH });
  }
  return newRects;
}

export function guillotinePack(
  sheetWidth: number,
  sheetHeight: number,
  items: Rect[],
  allowRotation: boolean = true,
  kerf: number = 0,
  strategy: SortStrategy = 'area'
): PackResult {
  const sorted = sortItems(items, strategy);
  const freeRects: FreeRect[] = [{ x: 0, y: 0, width: sheetWidth, height: sheetHeight }];
  const placed: PlacedRect[] = [];
  const unplaced: Rect[] = [];
  let colorIndex = 0;

  for (const item of sorted) {
    const bw = item.itemShape === 'circle' && item.diameter ? item.diameter : item.width;
    const bh = item.itemShape === 'circle' && item.diameter ? item.diameter : item.height;

    // Inflate by kerf for placement spacing
    const kw = bw + kerf;
    const kh = bh + kerf;

    let fit: { index: number; rotated: boolean } | null = null;

    if (allowRotation && item.itemShape !== 'circle') {
      fit = findBestFit(freeRects, kw, kh);
    } else {
      fit = findBestFit(freeRects, kw, kh);
      if (fit && fit.rotated && item.itemShape === 'circle') {
        fit.rotated = false;
      } else if (fit && fit.rotated && !allowRotation) {
        let bestIndex = -1;
        let bestShortSide = Infinity;
        for (let i = 0; i < freeRects.length; i++) {
          const fr = freeRects[i];
          if (kw <= fr.width && kh <= fr.height) {
            const shortSide = Math.min(fr.width - kw, fr.height - kh);
            if (shortSide < bestShortSide) {
              bestShortSide = shortSide;
              bestIndex = i;
            }
          }
        }
        fit = bestIndex >= 0 ? { index: bestIndex, rotated: false } : null;
      }
    }

    if (!fit) { unplaced.push(item); continue; }

    const fr = freeRects[fit.index];
    const placedKW = fit.rotated ? kh : kw;
    const placedKH = fit.rotated ? kw : kh;
    const placedW = fit.rotated ? bh : bw;
    const placedH = fit.rotated ? bw : bh;

    placed.push({
      ...item, x: fr.x, y: fr.y, width: placedW, height: placedH,
      rotated: fit.rotated, color: getColor(colorIndex++),
    });

    // Split free rects using the inflated (kerf-inclusive) footprint
    const newFree = splitFreeRect(fr, placedKW, placedKH);
    freeRects.splice(fit.index, 1, ...newFree);
  }

  const sheetArea = sheetWidth * sheetHeight;
  const usedArea = placed.reduce((sum, r) => sum + itemArea(r), 0);
  const sheetPolygon: Polygon = [
    { x: 0, y: 0 }, { x: sheetWidth, y: 0 },
    { x: sheetWidth, y: sheetHeight }, { x: 0, y: sheetHeight },
  ];

  return {
    placed, unplaced,
    wastePercent: Math.round(((sheetArea - usedArea) / sheetArea) * 10000) / 100,
    usedPercent: Math.round((usedArea / sheetArea) * 10000) / 100,
    usedArea, totalArea: sheetArea,
    sheetWidth, sheetHeight, sheetPolygon,
    kerf,
  };
}

// ══════════════════════════════════════════════
// ALGORITHM 2: Polygon Pack (Grid-scan placement)
// For irregular sheet shapes. Supports mixed items.
// ══════════════════════════════════════════════

export function polygonPack(
  sheetPolygon: Polygon,
  items: Rect[],
  allowRotation: boolean = true,
  kerf: number = 0,
  strategy: SortStrategy = 'area',
  gridStep: number = 1
): PackResult {
  const bb = polygonBoundingBox(sheetPolygon);
  const totalArea = polygonArea(sheetPolygon);

  const sorted = sortItems(items, strategy);
  const placed: PlacedRect[] = [];
  const unplaced: Rect[] = [];
  let colorIndex = 0;

  const adaptiveStep = Math.max(gridStep, Math.floor(Math.min(bb.width, bb.height) / 100));

  for (const item of sorted) {
    let bestPos: { x: number; y: number; w: number; h: number; rotated: boolean } | null = null;

    const isCircleItem = item.itemShape === 'circle' && item.diameter;
    const circleR = isCircleItem ? item.diameter! / 2 : 0;

    const orientations: [number, number, boolean][] = isCircleItem
      ? [[item.diameter!, item.diameter!, false]]
      : [[item.width, item.height, false]];
    if (allowRotation && !isCircleItem && item.width !== item.height) {
      orientations.push([item.height, item.width, true]);
    }

    outer:
    for (let y = bb.minY; y <= bb.maxY; y += adaptiveStep) {
      for (let x = bb.minX; x <= bb.maxX; x += adaptiveStep) {
        for (const [w, h, rotated] of orientations) {
          if (isCircleItem) {
            const cx = x + circleR;
            const cy = y + circleR;
            if (cx + circleR > bb.maxX + 0.01 || cy + circleR > bb.maxY + 0.01) continue;
            if (!circleInPolygon(cx, cy, circleR, sheetPolygon)) continue;

            let overlaps = false;
            for (const p of placed) {
              // Use kerf as extra spacing between items
              if (p.itemShape === 'circle' && p.diameter) {
                const pcx = p.x + p.diameter / 2;
                const pcy = p.y + p.diameter / 2;
                if (circlesOverlap(cx, cy, circleR + kerf / 2, pcx, pcy, p.diameter / 2 + kerf / 2)) { overlaps = true; break; }
              } else {
                if (circleOverlapsRect(cx, cy, circleR + kerf / 2, p.x - kerf / 2, p.y - kerf / 2, p.width + kerf, p.height + kerf)) { overlaps = true; break; }
              }
            }
            if (overlaps) continue;

            bestPos = { x, y, w, h, rotated: false };
            break outer;
          } else {
            if (x + w > bb.maxX + 0.01 || y + h > bb.maxY + 0.01) continue;
            if (!rectInPolygon(x, y, w, h, sheetPolygon)) continue;

            let overlaps = false;
            for (const p of placed) {
              if (p.itemShape === 'circle' && p.diameter) {
                const pcx = p.x + p.diameter / 2;
                const pcy = p.y + p.diameter / 2;
                if (circleOverlapsRect(pcx, pcy, p.diameter / 2 + kerf / 2, x - kerf / 2, y - kerf / 2, w + kerf, h + kerf)) { overlaps = true; break; }
              } else {
                if (rectsOverlap(x - kerf / 2, y - kerf / 2, w + kerf, h + kerf, p.x, p.y, p.width, p.height)) { overlaps = true; break; }
              }
            }
            if (overlaps) continue;

            bestPos = { x, y, w, h, rotated };
            break outer;
          }
        }
      }
    }

    if (!bestPos) {
      unplaced.push(item);
      continue;
    }

    placed.push({
      ...item,
      x: bestPos.x, y: bestPos.y,
      width: bestPos.w, height: bestPos.h,
      rotated: bestPos.rotated,
      color: getColor(colorIndex++),
    });
  }

  const usedArea = placed.reduce((sum, r) => sum + itemArea(r), 0);

  return {
    placed, unplaced,
    wastePercent: Math.round(((totalArea - usedArea) / totalArea) * 10000) / 100,
    usedPercent: Math.round((usedArea / totalArea) * 10000) / 100,
    usedArea, totalArea,
    sheetWidth: bb.width, sheetHeight: bb.height,
    sheetPolygon,
    kerf,
  };
}

// ══════════════════════════════════════════════
// ALGORITHM 3: Circle Sheet Pack (Grid-scan placement)
// For circular sheet shapes.
// ══════════════════════════════════════════════

export function circlePack(
  sheetDiameter: number,
  items: Rect[],
  allowRotation: boolean = true,
  kerf: number = 0,
  strategy: SortStrategy = 'area',
  gridStep: number = 1
): PackResult {
  const sheetR = sheetDiameter / 2;
  const cx = sheetR;
  const cy = sheetR;
  const totalArea = circleArea(sheetDiameter);

  const sorted = sortItems(items, strategy);
  const placed: PlacedRect[] = [];
  const unplaced: Rect[] = [];
  let colorIndex = 0;

  const adaptiveStep = Math.max(gridStep, Math.floor(sheetDiameter / 100));

  for (const item of sorted) {
    let bestPos: { x: number; y: number; w: number; h: number; rotated: boolean } | null = null;

    const isCircleItem = item.itemShape === 'circle' && item.diameter;
    const itemR = isCircleItem ? item.diameter! / 2 : 0;

    const orientations: [number, number, boolean][] = isCircleItem
      ? [[item.diameter!, item.diameter!, false]]
      : [[item.width, item.height, false]];
    if (allowRotation && !isCircleItem && item.width !== item.height) {
      orientations.push([item.height, item.width, true]);
    }

    outer:
    for (let py = 0; py <= sheetDiameter; py += adaptiveStep) {
      for (let px = 0; px <= sheetDiameter; px += adaptiveStep) {
        for (const [w, h, rotated] of orientations) {
          if (isCircleItem) {
            const icx = px + itemR;
            const icy = py + itemR;

            if (!circleInCircle(icx, icy, itemR, cx, cy, sheetR)) continue;

            let overlaps = false;
            for (const p of placed) {
              if (p.itemShape === 'circle' && p.diameter) {
                const pcx = p.x + p.diameter / 2;
                const pcy = p.y + p.diameter / 2;
                if (circlesOverlap(icx, icy, itemR + kerf / 2, pcx, pcy, p.diameter / 2 + kerf / 2)) { overlaps = true; break; }
              } else {
                if (circleOverlapsRect(icx, icy, itemR + kerf / 2, p.x - kerf / 2, p.y - kerf / 2, p.width + kerf, p.height + kerf)) { overlaps = true; break; }
              }
            }
            if (overlaps) continue;

            bestPos = { x: px, y: py, w, h, rotated: false };
            break outer;
          } else {
            if (px + w > sheetDiameter + 0.01 || py + h > sheetDiameter + 0.01) continue;
            if (!rectInCircle(px, py, w, h, cx, cy, sheetR)) continue;

            let overlaps = false;
            for (const p of placed) {
              if (p.itemShape === 'circle' && p.diameter) {
                const pcx = p.x + p.diameter / 2;
                const pcy = p.y + p.diameter / 2;
                if (circleOverlapsRect(pcx, pcy, p.diameter / 2 + kerf / 2, px - kerf / 2, py - kerf / 2, w + kerf, h + kerf)) { overlaps = true; break; }
              } else {
                if (rectsOverlap(px - kerf / 2, py - kerf / 2, w + kerf, h + kerf, p.x, p.y, p.width, p.height)) { overlaps = true; break; }
              }
            }
            if (overlaps) continue;

            bestPos = { x: px, y: py, w, h, rotated };
            break outer;
          }
        }
      }
    }

    if (!bestPos) {
      unplaced.push(item);
      continue;
    }

    placed.push({
      ...item,
      x: bestPos.x, y: bestPos.y,
      width: bestPos.w, height: bestPos.h,
      rotated: bestPos.rotated,
      color: getColor(colorIndex++),
    });
  }

  const usedArea = placed.reduce((sum, r) => sum + itemArea(r), 0);

  // Create a polygon approximation of the circle for rendering (32-gon)
  const sheetPolygon: Polygon = [];
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI * 2) / 32;
    sheetPolygon.push({ x: cx + sheetR * Math.cos(angle), y: cy + sheetR * Math.sin(angle) });
  }

  return {
    placed, unplaced,
    wastePercent: Math.round(((totalArea - usedArea) / totalArea) * 10000) / 100,
    usedPercent: Math.round((usedArea / totalArea) * 10000) / 100,
    usedArea, totalArea,
    sheetWidth: sheetDiameter, sheetHeight: sheetDiameter,
    sheetPolygon,
    sheetCircle: { cx, cy, r: sheetR },
    kerf,
  };
}
