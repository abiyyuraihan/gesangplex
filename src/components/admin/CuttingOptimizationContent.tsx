'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Scissors,
  Plus,
  Trash2,
  RotateCw,
  RotateCcw,
  Calculator,
  AlertTriangle,
  CheckCircle2,
  Box,
  Pentagon,
  RectangleHorizontal,
  Circle,
  RefreshCw,
  Shuffle,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MousePointerClick,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  guillotinePack,
  polygonPack,
  circlePack,
  expandItems,
  itemArea,
  type PackResult,
  type PlacedRect,
  type SortStrategy,
} from '@/lib/bin-packing';
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";
import {
  type Point,
  type Polygon,
  polygonArea,
  polygonBoundingBox,
  polygonToSvgPoints,
  circleArea,
  rectsOverlap,
  circlesOverlap,
  circleOverlapsRect,
  rectInPolygon,
  circleInPolygon,
  rectInCircle,
  circleInCircle,
  pointInCircle,
  pointInPolygon,
  polygonsIntersect,
  presetRectangle,
  offsetPolygon,
} from '@/lib/polygon-geometry';

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────

type ShapeType = 'rectangle' | 'circle' | 'polygon';

interface CutItem {
  id: string;
  width: number;
  height: number;
  quantity: number;
  label: string;
  itemShape: 'rectangle' | 'circle' | 'polygon';
  diameter?: number;
  polygonVertices?: Point[];
}

interface VertexInput {
  id: string;
  x: string;
  y: string;
}

// ──────────────────────────────────────────────
// Main Component
// ──────────────────────────────────────────────

export function CuttingOptimizationContent() {
  const { language } = useLanguageStore();
  const t = translations[language].admin.cutting;

  // Shape type
  const [shapeType, setShapeType] = useState<ShapeType>('rectangle');

  // Rectangle inputs
  const [sheetWidth, setSheetWidth] = useState('244');
  const [sheetHeight, setSheetHeight] = useState('122');

  // Circle sheet input
  const [circleDiameter, setCircleDiameter] = useState('100');

  // Custom polygon vertices
  const [vertices, setVertices] = useState<VertexInput[]>([
    { id: 'v0', x: '0', y: '0' },
    { id: 'v1', x: '120', y: '0' },
    { id: 'v2', x: '100', y: '80' },
    { id: 'v3', x: '20', y: '80' },
  ]);

  // New Item Inputs
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemWidth, setNewItemWidth] = useState('');
  const [newItemHeight, setNewItemHeight] = useState('');
  const [newItemDiameter, setNewItemDiameter] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState(1);
  const [newItemShape, setNewItemShape] = useState<ShapeType>('rectangle');
  const [newItemVertices, setNewItemVertices] = useState<VertexInput[]>([
     { id: 'nv0', x: '0', y: '0' },
     { id: 'nv1', x: '30', y: '0' },
     { id: 'nv2', x: '30', y: '30' },
     { id: 'nv3', x: '0', y: '30' },
  ]);

  // Items & options
  const [items, setItems] = useState<CutItem[]>([]);
  const [allowRotation, setAllowRotation] = useState(true);
  
  // Advanced options
  const [sheetThickness, setSheetThickness] = useState('18');
  const [bladeKerf, setBladeKerf] = useState('2');
  const [sortStrategy, setSortStrategy] = useState<SortStrategy>('area');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  // Results
  const [result, setResult] = useState<PackResult | null>(null);

  // ── Current polygon from inputs ──
  const currentPolygon: Polygon | null = useMemo(() => {
    try {
      if (shapeType === 'rectangle') {
        const w = parseFloat(sheetWidth);
        const h = parseFloat(sheetHeight);
        if (w > 0 && h > 0) return presetRectangle(w, h);
      } else if (shapeType === 'circle') {
        const d = parseFloat(circleDiameter);
        if (d > 0) {
          // Approximate circle as 32-gon for preview
          const r = d / 2;
          const pts: Point[] = [];
          for (let i = 0; i < 32; i++) {
            const angle = (i * Math.PI * 2) / 32;
            pts.push({ x: r + r * Math.cos(angle), y: r + r * Math.sin(angle) });
          }
          return pts;
        }
      } else {
        const pts = vertices
          .map((v) => ({ x: parseFloat(v.x), y: parseFloat(v.y) }))
          .filter((p) => !isNaN(p.x) && !isNaN(p.y));
        if (pts.length >= 3) return pts;
      }
    } catch { /* ignore */ }
    return null;
  }, [shapeType, sheetWidth, sheetHeight, circleDiameter, vertices]);

  // ── Sheet area ──
  const sheetArea = useMemo(() => {
    if (shapeType === 'circle') {
      const d = parseFloat(circleDiameter);
      if (d > 0) return circleArea(d);
    }
    if (currentPolygon) return polygonArea(currentPolygon);
    return 0;
  }, [shapeType, circleDiameter, currentPolygon]);

  // ── Values for new item polygon ──
  const newItemPolygonPts = useMemo(() => {
     return newItemVertices
        .map(v => ({ x: parseFloat(v.x), y: parseFloat(v.y) }))
        .filter(p => !isNaN(p.x) && !isNaN(p.y));
  }, [newItemVertices]);

  // ── Actions ──
  const addNewItem = () => {
    const label = newItemLabel || `Item ${items.length + 1}`;
    const qty = newItemQuantity > 0 ? newItemQuantity : 1;

    let item: CutItem;

    if (newItemShape === 'rectangle') {
        const w = parseFloat(newItemWidth);
        const h = parseFloat(newItemHeight);
        if (!w || !h || w <= 0 || h <= 0) return;
        item = {
            id: `item-${Date.now()}`,
            width: w,
            height: h,
            quantity: qty,
            label,
            itemShape: 'rectangle',
        };
    } else if (newItemShape === 'circle') {
        const d = parseFloat(newItemDiameter);
        if (!d || d <= 0) return;
        item = {
            id: `item-${Date.now()}`,
            diameter: d,
            width: d, // bounding box
            height: d,
            quantity: qty,
            label,
            itemShape: 'circle',
        };
    } else {
        // Polygon
        if (newItemPolygonPts.length < 3) return;
        const bb = polygonBoundingBox(newItemPolygonPts);
        item = {
            id: `item-${Date.now()}`,
            itemShape: 'polygon',
            label,
            quantity: qty,
            width: bb.width,
            height: bb.height,
            polygonVertices: newItemPolygonPts,
        };
    }

    setItems([...items, item]);
    // Reset inputs slightly
    setNewItemLabel('');
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };
  
  // Sheet vertices handlers
  const addVertex = () => {
    setVertices((v) => [...v, { id: `v${Date.now()}`, x: '', y: '' }]);
  };
  const removeVertex = (id: string) => {
    setVertices((v) => v.filter((vtx) => vtx.id !== id));
  };
  const updateVertex = (id: string, field: 'x' | 'y', value: string) => {
    setVertices((v) => v.map((vtx) => (vtx.id === id ? { ...vtx, [field]: value } : vtx)));
  };

  // Item vertices handlers
  const addItemVertex = () => {
    setNewItemVertices((v) => [...v, { id: `Nv${Date.now()}`, x: '', y: '' }]);
  };
  const removeItemVertex = (id: string) => {
    setNewItemVertices((v) => v.filter((vtx) => vtx.id !== id));
  };
  const updateItemVertex = (id: string, field: 'x' | 'y', value: string) => {
    setNewItemVertices((v) => v.map((vtx) => (vtx.id === id ? { ...vtx, [field]: value } : vtx)));
  };


  const calculate = (strategyOverride?: SortStrategy) => {
    if (!currentPolygon || items.length === 0) return;
    const expanded = expandItems(items);

    const kerf = parseFloat(bladeKerf) / 10; // mm to cm
    const strat = strategyOverride || sortStrategy;

    if (shapeType === 'rectangle') {
      const w = parseFloat(sheetWidth);
      const h = parseFloat(sheetHeight);
      setResult(guillotinePack(w, h, expanded, allowRotation, kerf, strat));
    } else if (shapeType === 'circle') {
      const d = parseFloat(circleDiameter);
      setResult(circlePack(d, expanded, allowRotation, kerf, strat));
    } else {
      setResult(polygonPack(currentPolygon, expanded, allowRotation, kerf, strat));
    }
  };

  const calculateLayout = () => calculate();
  
  const handlePlacementChange = (newPlaced: PlacedRect[]) => {
    if (!result) return;
    const usedArea = newPlaced.reduce((sum, r) => sum + itemArea(r), 0);
    const totalArea = result.totalArea;
    setResult({
      ...result,
      placed: newPlaced,
      usedArea,
      usedPercent: Math.round((usedArea / totalArea) * 10000) / 100,
      wastePercent: Math.round(((totalArea - usedArea) / totalArea) * 10000) / 100,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-gold/10 flex items-center justify-center">
          <Scissors className="w-5 h-5 text-gold" />
        </div>
        <div>
          <h1 className="text-2xl font-bold font-heading">{t.title}</h1>
          <p className="text-sm text-muted-foreground">
            {t.subtitle}
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Column: Configuration */}
        <div className="w-full lg:w-1/3 space-y-6">
          
          {/* Card: Sheet Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Box className="w-5 h-5 text-gold" />
                {t.config} - {t.sheetSize}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Shape Type Selector */}
              <div className="space-y-2">
                <label className="text-sm font-medium">{t.shapeType}</label>
                <div className="flex bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg">
                  <button onClick={() => setShapeType('rectangle')} className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all ${shapeType === 'rectangle' ? 'bg-white dark:bg-zinc-700 shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                    <RectangleHorizontal className="w-4 h-4" /> Rect
                  </button>
                  <button onClick={() => setShapeType('circle')} className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all ${shapeType === 'circle' ? 'bg-white dark:bg-zinc-700 shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                    <Circle className="w-4 h-4" /> Circ
                  </button>
                  <button onClick={() => setShapeType('polygon')} className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all ${shapeType === 'polygon' ? 'bg-white dark:bg-zinc-700 shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                    <Pentagon className="w-4 h-4" /> Poly
                  </button>
                </div>
              </div>

              {/* Sheet Dimensions Inputs */}
              {shapeType === 'rectangle' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-xs text-muted-foreground">{t.width}</span>
                      <Input type="number" value={sheetWidth} onChange={(e) => setSheetWidth(e.target.value)} placeholder="244" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs text-muted-foreground">{t.height}</span>
                      <Input type="number" value={sheetHeight} onChange={(e) => setSheetHeight(e.target.value)} placeholder="122" />
                    </div>
                  </div>
              )}
              {shapeType === 'circle' && (
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">{t.diameter}</span>
                    <Input type="number" value={circleDiameter} onChange={(e) => setCircleDiameter(e.target.value)} placeholder="100" />
                  </div>
              )}
              {shapeType === 'polygon' && (
                   <div className="space-y-2 border rounded-md p-3 bg-zinc-50 dark:bg-zinc-900/50">
                     <div className="flex justify-between items-center mb-1">
                       <span className="text-xs font-medium">{t.vertices}</span>
                       <Button variant="ghost" size="sm" onClick={addVertex} className="h-6 text-xs px-2">
                         <Plus className="w-3 h-3 mr-1" /> {t.addVertex}
                       </Button>
                     </div>
                     <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                       {vertices.map((v, idx) => (
                         <div key={v.id} className="flex items-center gap-2">
                           <span className="text-[10px] text-muted-foreground w-3">{idx+1}</span>
                           <Input className="h-7 text-xs px-2" placeholder="X" value={v.x} onChange={(e) => updateVertex(v.id, 'x', e.target.value)} />
                           <Input className="h-7 text-xs px-2" placeholder="Y" value={v.y} onChange={(e) => updateVertex(v.id, 'y', e.target.value)} />
                           <Button variant="ghost" size="sm" onClick={() => removeVertex(v.id)} className="h-7 w-7 p-0 text-muted-foreground hover:text-red-500"><Trash2 className="w-3 h-3" /></Button>
                         </div>
                       ))}
                     </div>
                   </div>
              )}
              {currentPolygon && <ShapePreview polygon={currentPolygon} shapeType={shapeType} circleDiameter={parseFloat(circleDiameter)} />}
            </CardContent>
          </Card>


          {/* Card: Advanced Options */}
          <Card>
            <CardHeader>
               <CardTitle className="flex items-center gap-2">
                 <Box className="w-5 h-5 text-gold" />
                 {t.advanced}
               </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                     <label className="text-xs font-medium text-muted-foreground">{t.thick}</label>
                     <Input type="number" value={sheetThickness} onChange={(e) => setSheetThickness(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                     <label className="text-xs font-medium text-muted-foreground">{t.kerf}</label>
                     <Input type="number" value={bladeKerf} onChange={(e) => setBladeKerf(e.target.value)} />
                  </div>
               </div>
            </CardContent>
          </Card>

          {/* Card: Add Item */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                 <Plus className="w-5 h-5 text-gold" />
                 {t.addItem}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Item Shape */}
                <div className="flex bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg">
                  <button onClick={() => setNewItemShape('rectangle')} className={`flex-1 py-1 text-xs font-medium rounded ${newItemShape === 'rectangle' ? 'bg-white shadow' : 'text-muted-foreground'}`}>Rect</button>
                  <button onClick={() => setNewItemShape('circle')} className={`flex-1 py-1 text-xs font-medium rounded ${newItemShape === 'circle' ? 'bg-white shadow' : 'text-muted-foreground'}`}>Circ</button>
                  <button onClick={() => setNewItemShape('polygon')} className={`flex-1 py-1 text-xs font-medium rounded ${newItemShape === 'polygon' ? 'bg-white shadow' : 'text-muted-foreground'}`}>Poly</button>
                </div>

                {/* Common: Label & Quantity */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                        <label className="text-[10px] font-medium text-muted-foreground">{t.label}</label>
                        <Input className="h-8 text-sm" value={newItemLabel} onChange={e => setNewItemLabel(e.target.value)} placeholder="Item A" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-medium text-muted-foreground">{t.quantity}</label>
                        <Input className="h-8 text-sm" type="number" min={1} value={newItemQuantity} onChange={e => setNewItemQuantity(parseInt(e.target.value) || 1)} />
                    </div>
                </div>

                {/* Specific Dimensions */}
                {newItemShape === 'rectangle' && (
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label className="text-[10px] font-medium text-muted-foreground">{t.width}</label>
                            <Input className="h-8 text-sm" type="number" value={newItemWidth} onChange={e => setNewItemWidth(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-medium text-muted-foreground">{t.height}</label>
                            <Input className="h-8 text-sm" type="number" value={newItemHeight} onChange={e => setNewItemHeight(e.target.value)} />
                        </div>
                    </div>
                )}
                {newItemShape === 'circle' && (
                    <div className="space-y-1">
                        <label className="text-[10px] font-medium text-muted-foreground">{t.diameter}</label>
                        <Input className="h-8 text-sm" type="number" value={newItemDiameter} onChange={e => setNewItemDiameter(e.target.value)} />
                    </div>
                )}
                {newItemShape === 'polygon' && (
                    <div className="space-y-2 border rounded p-2">
                        <div className="flex justify-between items-center"><span className="text-xs font-medium">{t.vertices}</span> <Button size="sm" variant="ghost" className="h-5 px-1" onClick={addItemVertex}><Plus className="w-3 h-3"/></Button></div>
                        <div className="max-h-32 overflow-y-auto space-y-1">
                            {newItemVertices.map((v, i) => (
                                <div key={v.id} className="flex gap-1">
                                    <Input className="h-6 text-xs px-1" placeholder="X" value={v.x} onChange={e => updateItemVertex(v.id, 'x', e.target.value)} />
                                    <Input className="h-6 text-xs px-1" placeholder="Y" value={v.y} onChange={e => updateItemVertex(v.id, 'y', e.target.value)} />
                                    <Button size="sm" variant="ghost" className="h-6 px-1" onClick={() => removeItemVertex(v.id)}><Trash2 className="w-3 h-3"/></Button>
                                </div>
                            ))}
                        </div>
                        <ItemPolygonPreview vertices={newItemVertices} />
                    </div>
                )}

                <Button className="w-full" onClick={addNewItem} disabled={!newItemShape}>
                    <Plus className="w-4 h-4 mr-2" /> {t.addItem}
                </Button>
            </CardContent>
          </Card>

          {/* List of Added Items */}
           <Card>
            <CardHeader className="py-3">
              <CardTitle className="text-sm font-medium">{t.items} ({items.length})</CardTitle>
            </CardHeader>
            <CardContent className="py-0 pb-3">
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {items.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">{t.noLayoutDesc}</p>}
                    {items.map(item => (
                        <div key={item.id} className="flex items-center justify-between p-2 rounded bg-zinc-50 dark:bg-zinc-900/50 border">
                            <div>
                                <div className="text-sm font-medium">{item.label} <span className="text-xs text-muted-foreground">x{item.quantity}</span></div>
                                <div className="text-xs text-muted-foreground">
                                    {item.itemShape === 'rectangle' && `${item.width} x ${item.height}`}
                                    {item.itemShape === 'circle' && `⌀${item.diameter}`}
                                    {item.itemShape === 'polygon' && `Polygon (${item.polygonVertices?.length} pts)`}
                                </div>
                            </div>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-red-500 hover:bg-red-50" onClick={() => handleRemoveItem(item.id)}>
                                <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                        </div>
                    ))}
                </div>
            </CardContent>
           </Card>

          {/* Calculate Button */}
          <Button 
            className="w-full bg-gold hover:bg-gold/90 text-white font-semibold h-12 shadow-md"
            onClick={calculateLayout}
            disabled={items.length === 0}
          >
            <Calculator className="w-4 h-4 mr-2" />
            {t.calculate}
          </Button>
        </div>

        {/* Right Column: Results */}
        <div className="flex-1 w-full">
           <div className="flex items-center justify-between mb-6">
              <h1 className="text-3xl font-bold font-heading">{t.results}</h1>
              {/* <p className="text-muted-foreground">{t.subtitle}</p> */}
           </div>
          
          {result ? (
            <>
              {/* Summary Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <Card>
                  <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                    <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">{t.totalItems}</span>
                    <span className="text-2xl font-bold mt-1 text-zinc-700 dark:text-zinc-200">
                      {result.placed.length} <span className="text-sm font-normal text-muted-foreground">/ {items.reduce((s, i) => s + i.quantity, 0)}</span>
                    </span>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                    <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">{t.sheetsUsed}</span>
                    <span className="text-2xl font-bold mt-1 text-zinc-700 dark:text-zinc-200">1</span>
                    {/* Currently single sheet logic, can be expanded */}
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                    <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">{t.efficiency}</span>
                    <span className="text-2xl font-bold mt-1 text-green-600 dark:text-green-400">
                      {result.usedPercent}%
                    </span>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                    <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">{t.waste}</span>
                    <span className="text-2xl font-bold mt-1 text-red-500 dark:text-red-400">
                      {result.wastePercent}%
                    </span>
                  </CardContent>
                </Card>
              </div>

              {/* Status Banner */}
              {result.placed.length < items.reduce((s, i) => s + i.quantity, 0) ? (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200 text-sm mb-4">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{t.partialFit}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-200 text-sm mb-4">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{t.allFit}</span>
                </div>
              )}

              {/* SVG Visualization */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{t.layout}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <CutVisualization 
                    result={result} 
                    kerf={parseFloat(bladeKerf || '0') / 10}
                    selectedIndex={selectedIndex}
                    onSelectItem={setSelectedIndex}
                    onPlacementChange={handlePlacementChange} 
                    t={t}
                  />
                </CardContent>
              </Card>

              {/* Legend */}
              <Card className="mt-4">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{t.legend}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-3">
                    {result.placed.map((item, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-xs">
                        <div className="w-3 h-3 rounded-sm border border-black/20" style={{ backgroundColor: item.color }} />
                        <span className="text-muted-foreground">
                          {item.label}{item.rotated ? ' ↻' : ''}
                          {item.itemShape === 'circle' ? ' ●' : item.itemShape === 'polygon' ? ' ⬠' : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card className="h-full min-h-[400px] flex items-center justify-center">
              <CardContent className="text-center space-y-3 py-16">
                <div className="w-16 h-16 mx-auto rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                  <Scissors className="w-8 h-8 text-zinc-400" />
                </div>
                <div>
                  <p className="font-medium">{t.noLayout}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t.noLayoutDesc}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// Shape Preview (mini SVG) — with Cartesian Y
// ──────────────────────────────────────────────

function ShapePreview({
  polygon,
  shapeType,
  circleDiameter,
}: {
  polygon: Polygon;
  shapeType: ShapeType;
  circleDiameter?: number;
}) {
  const bb = polygonBoundingBox(polygon);
  const area = shapeType === 'circle' && circleDiameter
    ? circleArea(circleDiameter)
    : polygonArea(polygon);
  const PAD = 12;
  const MAX = 180;
  const scale = Math.min((MAX - PAD * 2) / (bb.width || 1), (MAX - PAD * 2) / (bb.height || 1), 3);
  const svgW = bb.width * scale + PAD * 2;
  const svgH = bb.height * scale + PAD * 2;

  const offsetX = PAD - bb.minX * scale;
  const offsetY = PAD - bb.minY * scale;

  // Cartesian flip: we flip so (0,0) is bottom-left
  const pts = polygonToSvgPoints(polygon, scale, offsetX, offsetY, svgH);

  if (shapeType === 'circle' && circleDiameter) {
    const r = circleDiameter / 2;
    const svgCx = offsetX + r * scale;
    const svgCy = svgH - (offsetY + r * scale);
    const svgR = r * scale;

    return (
      <div className="mt-2 space-y-1">
        <p className="text-xs font-medium text-muted-foreground">
          Preview — {Math.round(area)} cm² area
        </p>
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto border rounded bg-zinc-50 dark:bg-zinc-900"
          style={{ maxHeight: '160px' }}
        >
          <circle
            cx={svgCx} cy={svgCy} r={svgR}
            fill="hsl(45, 80%, 55%)"
            fillOpacity={0.12}
            stroke="hsl(45, 80%, 50%)"
            strokeWidth={1.5}
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-1">
      <p className="text-xs font-medium text-muted-foreground">
        Preview — {Math.round(area)} cm² area
      </p>
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto border rounded bg-zinc-50 dark:bg-zinc-900"
        style={{ maxHeight: '160px' }}
      >
        <polygon
          points={pts}
          fill="hsl(45, 80%, 55%)"
          fillOpacity={0.12}
          stroke="hsl(45, 80%, 50%)"
          strokeWidth={1.5}
        />
        {/* Vertex dots (Cartesian-flipped) */}
        {polygon.map((p, i) => (
          <circle
            key={i}
            cx={offsetX + p.x * scale}
            cy={svgH - (offsetY + p.y * scale)}
            r={3}
            fill="hsl(45, 80%, 50%)"
          />
        ))}
      </svg>
    </div>
  );
}

// ──────────────────────────────────────────────
// Main SVG Visualization — Interactive
// ──────────────────────────────────────────────

function CutVisualization({
  result,
  selectedIndex,
  onSelectItem,
  onPlacementChange,
  t,
  kerf: propKerf,
}: {
  result: PackResult;
  selectedIndex: number | null;
  onSelectItem: (index: number | null) => void;
  onPlacementChange?: (items: PlacedRect[]) => void;
  t: any;
  kerf?: number;
}) {
  const PADDING = 40;
  const MAX_WIDTH = 700;
  const [moveStep, setMoveStep] = useState(5);

  const bb = useMemo(() => polygonBoundingBox(result.sheetPolygon), [result.sheetPolygon]);
  const isCircleSheet = !!result.sheetCircle;
  const kerf = propKerf !== undefined ? propKerf : (result.kerf || 0);

  const scale = useMemo(() => {
    const available = MAX_WIDTH - PADDING * 2;
    return Math.min(available / (bb.width || 1), 500 / (bb.height || 1), 4);
  }, [bb]);

  const svgW = bb.width * scale + PADDING * 2;
  const svgH = bb.height * scale + PADDING * 2;

  const offsetX = PADDING - bb.minX * scale;
  const offsetY = PADDING - bb.minY * scale;

  const checkCollision = useCallback((item: PlacedRect & { rotationDeg?: number }, candidates: (PlacedRect & { rotationDeg?: number })[], sheetPoly: Polygon, sheetCircle?: { cx: number; cy: number; r: number }) => {
    const { x, y, width: w, height: h, diameter } = item;

    const getItemPolygon = (it: PlacedRect & { rotationDeg?: number }): Polygon => {
      if (it.itemShape === 'rectangle') {
        return [
          { x: it.x, y: it.y },
          { x: it.x + it.width, y: it.y },
          { x: it.x + it.width, y: it.y + it.height },
          { x: it.x, y: it.y + it.height },
        ];
      }
      if (it.itemShape === 'polygon' && it.polygonVertices) {
        const polyBB = polygonBoundingBox(it.polygonVertices);
        let transformedPts: Point[];
        const rot = it.rotationDeg || (it.rotated ? 90 : 0);

        if (rot === 90) {
          transformedPts = it.polygonVertices.map((p) => ({
            x: p.y - polyBB.minY,
            y: polyBB.width - (p.x - polyBB.minX),
          }));
        } else if (rot === 180) {
          transformedPts = it.polygonVertices.map((p) => ({
            x: polyBB.width - (p.x - polyBB.minX),
            y: polyBB.height - (p.y - polyBB.minY),
          }));
        } else if (rot === 270) {
          transformedPts = it.polygonVertices.map((p) => ({
            x: polyBB.height - (p.y - polyBB.minY),
            y: p.x - polyBB.minX,
          }));
        } else {
          transformedPts = it.polygonVertices.map((p) => ({
            x: p.x - polyBB.minX,
            y: p.y - polyBB.minY,
          }));
        }

        return transformedPts.map((p) => ({ x: p.x + it.x, y: p.y + it.y }));
      }
      return [];
    };

    // Boundary check
    if (sheetCircle) {
      if (item.itemShape === 'circle' && diameter) {
        if (!circleInCircle(x + diameter / 2, y + diameter / 2, diameter / 2, sheetCircle.cx, sheetCircle.cy, sheetCircle.r)) return true;
      } else if (item.itemShape === 'polygon') {
        const poly = getItemPolygon(item);
        for (const p of poly) {
          if (!pointInCircle(p, sheetCircle.cx, sheetCircle.cy, sheetCircle.r)) return true;
        }
      } else {
        if (!rectInCircle(x, y, w, h, sheetCircle.cx, sheetCircle.cy, sheetCircle.r)) return true;
      }
    } else {
      if (item.itemShape === 'circle' && diameter) {
        if (!circleInPolygon(x + diameter / 2, y + diameter / 2, diameter / 2, sheetPoly)) return true;
      } else if (item.itemShape === 'polygon') {
        const poly = getItemPolygon(item);
        for (const p of poly) {
          if (!pointInPolygon(p, sheetPoly)) return true;
        }
      } else {
        if (!rectInPolygon(x, y, w, h, sheetPoly)) return true;
      }
    }

    // Overlap check
    const k = Math.max(0, kerf - 0.05);
    const isPoly = item.itemShape === 'polygon';
    const itemPoly = isPoly ? getItemPolygon(item) : null;

    for (const other of candidates) {
      if (other.id === item.id) continue;
      const isOtherPoly = other.itemShape === 'polygon';

      if (item.itemShape === 'circle' && diameter) {
        const cx = x + diameter / 2;
        const cy = y + diameter / 2;
        const r = diameter / 2 + k / 2;
        if (other.itemShape === 'circle' && other.diameter) {
          if (circlesOverlap(cx, cy, r, other.x + other.diameter / 2, other.y + other.diameter / 2, other.diameter / 2 + k / 2)) return true;
        } else {
          if (circleOverlapsRect(cx, cy, r, other.x - k / 2, other.y - k / 2, other.width + k, other.height + k)) return true;
        }
      } else if (isPoly || isOtherPoly) {
        // Inflate both polygons by half the kerf to ensure spacing
        const myPoly = isPoly ? (itemPoly || getItemPolygon(item)) : getItemPolygon(item);
        const otherPolyRaw = getItemPolygon(other);
        
        const myBuffered = offsetPolygon(myPoly, k / 2);
        const otherBuffered = offsetPolygon(otherPolyRaw, k / 2);

        if (polygonsIntersect(myBuffered, otherBuffered)) return true;
      } else {
        if (rectsOverlap(x - k / 2, y - k / 2, w + k, h + k, other.x - k / 2, other.y - k / 2, other.width + k, other.height + k)) return true;
      }
    }

    return false;
  }, [kerf]);

  const moveItem = useCallback((dx: number, dy: number) => {
    if (selectedIndex === null || !onPlacementChange) return;
    const newPlaced = [...result.placed];
    const candidate = { ...newPlaced[selectedIndex], x: newPlaced[selectedIndex].x + dx, y: newPlaced[selectedIndex].y + dy };

    if (!checkCollision(candidate, newPlaced, result.sheetPolygon, result.sheetCircle)) {
      newPlaced[selectedIndex] = candidate;
      onPlacementChange(newPlaced);
    }
  }, [selectedIndex, result.placed, result.sheetPolygon, result.sheetCircle, onPlacementChange, checkCollision]);

  const rotateItem = useCallback((direction: 1 | -1) => {
    if (selectedIndex === null || !onPlacementChange) return;
    const item = result.placed[selectedIndex] as PlacedRect & { rotationDeg?: number };
    if (item.itemShape === 'circle') return;

    const currentRot = item.rotationDeg || (item.rotated ? 90 : 0);
    const newRot = ((currentRot + direction * 90) + 360) % 360;

    // Calculate center
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;

    // New dimensions
    const newW = item.height;
    const newH = item.width;

    // New top-left to maintain center
    const newX = cx - newW / 2;
    const newY = cy - newH / 2;

    const candidate = {
      ...item,
      x: newX,
      y: newY,
      width: newW,
      height: newH,
      rotated: (newRot % 180) !== 0,
      rotationDeg: newRot,
    };

    const newPlaced = [...result.placed];

    // Attempt 1: Center Rotation
    if (!checkCollision(candidate, newPlaced, result.sheetPolygon, result.sheetCircle)) {
      newPlaced[selectedIndex] = candidate;
      onPlacementChange(newPlaced);
      return;
    }

    // Attempt 2: Clamp to Sheet Bounds (Fix for wall collisions)
    // Constraint: x >= minX, x + w <= maxX
    const minX = bb.minX;
    const maxX = bb.minX + bb.width;
    const minY = bb.minY;
    const maxY = bb.minY + bb.height;

    // Ensure item fits within sheet dimensions (if possible)
    const safeMaxX = Math.max(minX, maxX - newW);
    const safeMaxY = Math.max(minY, maxY - newH);

    const clampedX = Math.max(minX, Math.min(newX, safeMaxX));
    const clampedY = Math.max(minY, Math.min(newY, safeMaxY));

    const clampedCandidate = {
      ...candidate,
      x: clampedX,
      y: clampedY,
    };

    if (!checkCollision(clampedCandidate, newPlaced, result.sheetPolygon, result.sheetCircle)) {
      newPlaced[selectedIndex] = clampedCandidate;
      onPlacementChange(newPlaced);
    }
  }, [selectedIndex, result.placed, result.sheetPolygon, result.sheetCircle, onPlacementChange, checkCollision, bb]);

  const handleItemClick = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    onSelectItem(selectedIndex === index ? null : index);
  };

  const handleSvgClick = () => {
    onSelectItem(null);
  };

  // Keyboard support: arrow keys to move, R to rotate, Escape to deselect
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedIndex === null) return;
      switch (e.key) {
        case 'ArrowUp':    e.preventDefault(); moveItem(0, moveStep); break;
        case 'ArrowDown':  e.preventDefault(); moveItem(0, -moveStep); break;
        case 'ArrowLeft':  e.preventDefault(); moveItem(-moveStep, 0); break;
        case 'ArrowRight': e.preventDefault(); moveItem(moveStep, 0); break;
        case 'r': case 'R': rotateItem(e.shiftKey ? -1 : 1); break;
        case 'Escape':     onSelectItem(null); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, moveStep, moveItem, rotateItem, onSelectItem]);

  // Cartesian flip
  const sheetPoints = polygonToSvgPoints(result.sheetPolygon, scale, offsetX, offsetY, svgH);

  const sheetCircleSvg = isCircleSheet ? {
    cx: offsetX + result.sheetCircle!.cx * scale,
    cy: svgH - (offsetY + result.sheetCircle!.cy * scale),
    r: result.sheetCircle!.r * scale,
  } : null;

  const selectedItem = selectedIndex !== null ? result.placed[selectedIndex] : null;

  return (
    <div className="space-y-3">
      {/* SVG Canvas */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto border rounded-lg bg-white dark:bg-zinc-950"
          style={{ maxHeight: '560px' }}
          onClick={handleSvgClick}
        >
          <defs>
            {isCircleSheet && sheetCircleSvg ? (
              <clipPath id="sheetClip">
                <circle cx={sheetCircleSvg.cx} cy={sheetCircleSvg.cy} r={sheetCircleSvg.r} />
              </clipPath>
            ) : (
              <clipPath id="sheetClip">
                <polygon points={sheetPoints} />
              </clipPath>
            )}
            <pattern id="redHatch" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="#ef4444" strokeWidth="1" strokeOpacity="0.3" />
            </pattern>
            <filter id="selectedGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feFlood floodColor="#f59e0b" floodOpacity="0.6" result="color" />
              <feComposite in="color" in2="blur" operator="in" result="glow" />
              <feMerge>
                <feMergeNode in="glow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Background within bounding box — red zone */}
          <rect
            x={PADDING}
            y={PADDING}
            width={bb.width * scale}
            height={bb.height * scale}
            fill="url(#redHatch)"
            opacity={0.4}
          />

          {/* Sheet fill */}
          {isCircleSheet && sheetCircleSvg ? (
            <circle cx={sheetCircleSvg.cx} cy={sheetCircleSvg.cy} r={sheetCircleSvg.r} fill="white" className="dark:fill-zinc-950" />
          ) : (
            <polygon points={sheetPoints} fill="white" className="dark:fill-zinc-950" />
          )}

          {/* Sheet outline */}
          {isCircleSheet && sheetCircleSvg ? (
            <circle cx={sheetCircleSvg.cx} cy={sheetCircleSvg.cy} r={sheetCircleSvg.r} fill="none" stroke="#a1a1aa" strokeWidth={2} strokeDasharray="6 3" />
          ) : (
            <polygon points={sheetPoints} fill="none" stroke="#a1a1aa" strokeWidth={2} strokeDasharray="6 3" />
          )}

          {/* Dimension labels */}
          <text x={offsetX + (bb.minX + bb.width / 2) * scale} y={PADDING - 10} textAnchor="middle" className="text-[11px] fill-zinc-500 dark:fill-zinc-400" fontFamily="monospace">
            {Math.round(bb.width)} cm
          </text>
          <text x={PADDING - 10} y={svgH / 2} textAnchor="middle" dominantBaseline="middle" className="text-[11px] fill-zinc-500 dark:fill-zinc-400" fontFamily="monospace" transform={`rotate(90, ${PADDING - 10}, ${svgH / 2})`}>
            {Math.round(bb.height)} cm
          </text>

          {/* Placed items */}
          {result.placed.map((item, i) => (
            <PlacedItemSVG
              key={i}
              item={item}
              scale={scale}
              offsetX={offsetX}
              offsetY={offsetY}
              svgH={svgH}
              isSelected={selectedIndex === i}
              onClick={(e) => handleItemClick(e, i)}
            />
          ))}

          {/* Axis labels */}
          <text x={offsetX + bb.minX * scale} y={svgH - (offsetY + bb.minY * scale) + 14} textAnchor="middle" className="text-[9px] fill-zinc-400 dark:fill-zinc-500" fontFamily="monospace">
            (0,0)
          </text>
        </svg>
      </div>

      {/* ─── Control Toolbar ─── */}
      {selectedItem ? (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 p-4 space-y-3 shadow-sm">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-3.5 h-3.5 rounded-sm border border-black/20" style={{ backgroundColor: selectedItem.color }} />
              <span className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                {selectedItem.label}
              </span>
              <span className="text-xs text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 rounded-full">
                {selectedItem.itemShape === 'circle'
                  ? `⌀${selectedItem.diameter} cm`
                  : `${Math.round(selectedItem.width)}×${Math.round(selectedItem.height)} cm`}
              </span>
              <span className="text-xs font-mono text-amber-600 dark:text-amber-400">
                ({Math.round(selectedItem.x)}, {Math.round(selectedItem.y)})
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelectItem(null)}
              className="text-xs text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 h-7 px-2"
            >
              ✕ {t.deselect}
            </Button>
          </div>

          {/* Controls row */}
          <div className="flex items-center gap-4 flex-wrap">
            {/* D-Pad */}
            <div className="flex flex-col items-center gap-0.5">
              <Button variant="outline" size="sm" onClick={() => moveItem(0, moveStep)} className="h-8 w-8 p-0 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50" title={t.moveUp}>
                <ChevronUp className="w-4 h-4" />
              </Button>
              <div className="flex gap-0.5">
                <Button variant="outline" size="sm" onClick={() => moveItem(-moveStep, 0)} className="h-8 w-8 p-0 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50" title={t.moveLeft}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <div className="h-8 w-8 flex items-center justify-center rounded-md bg-amber-100 dark:bg-amber-900/50 text-[10px] font-mono text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700">
                  {moveStep}
                </div>
                <Button variant="outline" size="sm" onClick={() => moveItem(moveStep, 0)} className="h-8 w-8 p-0 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50" title={t.moveRight}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
              <Button variant="outline" size="sm" onClick={() => moveItem(0, -moveStep)} className="h-8 w-8 p-0 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50" title={t.moveDown}>
                <ChevronDown className="w-4 h-4" />
              </Button>
            </div>

            {/* Step size */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300 uppercase tracking-wider">{t.step}</p>
              <div className="flex gap-1">
                {[1, 5, 10].map((s) => (
                  <Button
                    key={s}
                    variant={moveStep === s ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMoveStep(s)}
                    className={`h-7 w-9 text-xs ${moveStep === s
                      ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500'
                      : 'border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50'}`}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            </div>

            {/* Divider */}
            <div className="w-px h-16 bg-amber-200 dark:bg-amber-700 hidden sm:block" />

            {/* Rotate */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300 uppercase tracking-wider">{t.rotate}</p>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" onClick={() => rotateItem(-1)} disabled={selectedItem.itemShape === 'circle'} className="h-8 px-3 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50" title="Rotate counter-clockwise 90°">
                  <RotateCcw className="w-3.5 h-3.5 mr-1" />
                  <span className="text-xs">-90°</span>
                </Button>
                <Button variant="outline" size="sm" onClick={() => rotateItem(1)} disabled={selectedItem.itemShape === 'circle'} className="h-8 px-3 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50" title="Rotate clockwise 90°">
                  <RotateCw className="w-3.5 h-3.5 mr-1" />
                  <span className="text-xs">+90°</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : result.placed.length > 0 ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-zinc-50 dark:bg-zinc-900 rounded-lg px-3 py-2.5 border border-dashed border-zinc-200 dark:border-zinc-700">
          <MousePointerClick className="w-3.5 h-3.5 flex-shrink-0 text-amber-500" />
          <span>{t.clickToSelect}</span>
        </div>
      ) : null}
    </div>
  );
}

// ──────────────────────────────────────────────
// Item Polygon Preview (mini SVG in Add Cut Item)
// ──────────────────────────────────────────────

function ItemPolygonPreview({ vertices }: { vertices: VertexInput[] }) {
  const pts = vertices
    .map((v) => ({ x: parseFloat(v.x), y: parseFloat(v.y) }))
    .filter((p) => !isNaN(p.x) && !isNaN(p.y));
  if (pts.length < 3) return null;

  const bb = polygonBoundingBox(pts);
  const area = polygonArea(pts);
  const PAD = 10;
  const MAX = 140;
  const sc = Math.min((MAX - PAD * 2) / (bb.width || 1), (MAX - PAD * 2) / (bb.height || 1), 3);
  const svgW = bb.width * sc + PAD * 2;
  const svgH = bb.height * sc + PAD * 2;
  const ox = PAD - bb.minX * sc;
  const oy = PAD - bb.minY * sc;
  const svgPts = polygonToSvgPoints(pts, sc, ox, oy, svgH);

  return (
    <div className="mt-2 space-y-1">
      <p className="text-xs font-medium text-muted-foreground">
        Preview — {Math.round(area)} cm² area
      </p>
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto border rounded bg-zinc-50 dark:bg-zinc-900"
        style={{ maxHeight: '120px' }}
      >
        <polygon
          points={svgPts}
          fill="hsl(45, 80%, 55%)"
          fillOpacity={0.12}
          stroke="hsl(45, 80%, 50%)"
          strokeWidth={1.5}
        />
        {pts.map((p, i) => (
          <circle
            key={i}
            cx={ox + p.x * sc}
            cy={svgH - (oy + p.y * sc)}
            r={2.5}
            fill="hsl(45, 80%, 50%)"
          />
        ))}
      </svg>
    </div>
  );
}

// ──────────────────────────────────────────────
// Placed Item SVG element — supports rect, circle & polygon
// ──────────────────────────────────────────────

function PlacedItemSVG({
  item,
  scale,
  offsetX,
  offsetY,
  svgH,
  isSelected,
  onClick,
}: {
  item: PlacedRect;
  scale: number;
  offsetX: number;
  offsetY: number;
  svgH: number;
  isSelected?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}) {
  const style: React.CSSProperties = { 
    cursor: 'pointer',
    transition: 'filter 0.15s, stroke-width 0.15s',
    filter: isSelected ? 'url(#selectedGlow)' : 'none',
  };
  
  const interactProps = {
    onClick,
    style,
    className: "hover:fill-opacity-40"
  };

  const strokeW = isSelected ? 3 : 1.5;
  const fillOpacity = isSelected ? 0.35 : 0.2;

  if (item.itemShape === 'circle' && item.diameter) {
    const r = item.diameter / 2;
    const svgCx = offsetX + (item.x + r) * scale;
    const svgCy = svgH - (offsetY + (item.y + r) * scale);
    const svgR = r * scale;

    const showLabel = svgR > 15;
    const showDimensions = svgR > 22;

    return (
      <g {...interactProps}>
        <circle
          cx={svgCx} cy={svgCy} r={svgR}
          fill={item.color} fillOpacity={fillOpacity}
          stroke={isSelected ? '#f59e0b' : item.color} strokeWidth={strokeW}
        />
        {showLabel && (
          <text
            x={svgCx} y={svgCy - (showDimensions ? 5 : 0)}
            textAnchor="middle" dominantBaseline="middle"
            className="text-[10px] font-medium pointer-events-none" fill={item.color}
            style={{ filter: 'brightness(0.7)' }}
          >
            {item.label.length > 10 ? item.label.slice(0, 10) + '…' : item.label}
          </text>
        )}
        {showDimensions && (
          <text
            x={svgCx} y={svgCy + 9}
            textAnchor="middle" dominantBaseline="middle"
            className="text-[9px] pointer-events-none" fill={item.color}
            style={{ filter: 'brightness(0.7)' }} fontFamily="monospace"
          >
            ⌀{item.diameter}
          </text>
        )}
      </g>
    );
  }

  // Polygon item
  if (item.itemShape === 'polygon' && item.polygonVertices) {
    const polyBB = polygonBoundingBox(item.polygonVertices);
    let transformedPts: Point[];
    // Use rotationDeg if present, else fallback to rotated boolean
    const rot = (item as any).rotationDeg !== undefined ? (item as any).rotationDeg : (item.rotated ? 90 : 0);

    if (rot === 90) {
      transformedPts = item.polygonVertices.map((p) => ({
        x: p.y - polyBB.minY,
        y: polyBB.width - (p.x - polyBB.minX),
      }));
    } else if (rot === 180) {
      transformedPts = item.polygonVertices.map((p) => ({
        x: polyBB.width - (p.x - polyBB.minX),
        y: polyBB.height - (p.y - polyBB.minY),
      }));
    } else if (rot === 270) {
      transformedPts = item.polygonVertices.map((p) => ({
        x: polyBB.height - (p.y - polyBB.minY),
        y: p.x - polyBB.minX,
      }));
    } else {
      transformedPts = item.polygonVertices.map((p) => ({
        x: p.x - polyBB.minX,
        y: p.y - polyBB.minY,
      }));
    }

    // Convert to SVG with Cartesian Y-flip
    const finalPts = transformedPts.map((p) => ({
      x: p.x + item.x,
      y: p.y + item.y,
    }));
    const svgPoints = finalPts
      .map((p) => `${offsetX + p.x * scale},${svgH - (offsetY + p.y * scale)}`)
      .join(' ');

    const cx = offsetX + (item.x + item.width / 2) * scale;
    const cy = svgH - (offsetY + (item.y + item.height / 2) * scale);
    const w = item.width * scale;
    const h = item.height * scale;
    const showLabel = w > 30 && h > 18;
    const showDimensions = w > 45 && h > 30;

    return (
      <g {...interactProps}>
        <polygon
          points={svgPoints}
          fill={item.color} fillOpacity={fillOpacity}
          stroke={isSelected ? '#f59e0b' : item.color} strokeWidth={strokeW}
        />
        {showLabel && (
          <text
            x={cx} y={cy - (showDimensions ? 5 : 0)}
            textAnchor="middle" dominantBaseline="middle"
            className="text-[10px] font-medium pointer-events-none" fill={item.color}
            style={{ filter: 'brightness(0.7)' }}
          >
            {item.label.length > 10 ? item.label.slice(0, 10) + '…' : item.label}
          </text>
        )}
        {showDimensions && (
          <text
            x={cx} y={cy + 9}
            textAnchor="middle" dominantBaseline="middle"
            className="text-[9px] pointer-events-none" fill={item.color}
            style={{ filter: 'brightness(0.7)' }} fontFamily="monospace"
          >
            {Math.round(item.width)}×{Math.round(item.height)}{rot ? ` ${rot}°` : ''}
          </text>
        )}
      </g>
    );
  }

  // Rectangle item
  const x = offsetX + item.x * scale;
  const y = svgH - (offsetY + (item.y + item.height) * scale);
  const w = item.width * scale;
  const h = item.height * scale;

  const showLabel = w > 30 && h > 18;
  const showDimensions = w > 45 && h > 30;

  return (
    <g {...interactProps}>
      <rect
        x={x} y={y} width={w} height={h}
        fill={item.color} fillOpacity={fillOpacity}
        stroke={isSelected ? '#f59e0b' : item.color} strokeWidth={strokeW} rx={2}
      />
      {showLabel && (
        <text
          x={x + w / 2} y={y + h / 2 - (showDimensions ? 5 : 0)}
          textAnchor="middle" dominantBaseline="middle"
          className="text-[10px] font-medium pointer-events-none" fill={item.color}
          style={{ filter: 'brightness(0.7)' }}
        >
          {item.label.length > 10 ? item.label.slice(0, 10) + '…' : item.label}
        </text>
      )}
      {showDimensions && (
        <text
          x={x + w / 2} y={y + h / 2 + 9}
          textAnchor="middle" dominantBaseline="middle"
          className="text-[9px] pointer-events-none" fill={item.color}
          style={{ filter: 'brightness(0.7)' }} fontFamily="monospace"
        >
          {item.width}×{item.height}{item.rotated ? ' ↻' : ''}
        </text>
      )}
    </g>
  );
}
