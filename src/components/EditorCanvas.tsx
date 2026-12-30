import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RotateCw, X } from 'lucide-react';
import {
  CropRect,
  EditorState,
  EditorTool,
  OverlayLayer,
  StickerLayer,
  TextLayer,
} from '../types/editor';
import {
  getOrientedDimensions,
  getStickerImage,
  measureTextLines,
  renderPhotoToCanvas,
} from '../utils/canvasRenderer';

interface EditorCanvasProps {
  image: HTMLImageElement;
  state: EditorState;
  activeTool: EditorTool;
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<OverlayLayer>, commit?: boolean) => void;
  onDoubleClickTextLayer: (id: string) => void;
  showOriginal: boolean;
  splitCompare: boolean;
  zoom: number;
  // Crop draft props
  draftCrop: CropRect;
  cropAspect: number | null;
  onChangeDraftCrop: (crop: CropRect) => void;
  onApplyCrop: () => void;
  onCancelCrop: () => void;
}

type CropHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

interface DragState {
  kind: 'layer-move' | 'layer-resize' | 'layer-rotate' | 'crop' | 'split';
  startX: number;
  startY: number;
  layerId?: string;
  initialLayer?: OverlayLayer;
  initialCenterPx?: { x: number; y: number };
  initialDist?: number;
  initialAngle?: number;
  cropHandle?: CropHandle;
  initialCrop?: CropRect;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function EditorCanvas({
  image,
  state,
  activeTool,
  selectedLayerId,
  onSelectLayer,
  onUpdateLayer,
  onDoubleClickTextLayer,
  showOriginal,
  splitCompare,
  zoom,
  draftCrop,
  cropAspect,
  onChangeDraftCrop,
  onApplyCrop,
  onCancelCrop,
}: EditorCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const origCanvasRef = useRef<HTMLCanvasElement>(null);
  const [stageSize, setStageSize] = useState({ width: 900, height: 600 });
  const [stickerVersion, setStickerVersion] = useState(0);
  const [splitPos, setSplitPos] = useState(0.5);
  const [snapGuides, setSnapGuides] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const dragRef = useRef<DragState | null>(null);
  const latestLayerPatchRef = useRef<{ id: string; patch: Partial<OverlayLayer> } | null>(null);

  const isCropMode = activeTool === 'crop';

  // Measure available viewport area
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) {
        setStageSize({
          width: Math.max(200, Math.floor(rect.width)),
          height: Math.max(200, Math.floor(rect.height)),
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute displayed canvas pixel dimensions fitting comfortably in container
  const oriented = getOrientedDimensions(
    image.naturalWidth,
    image.naturalHeight,
    state.transform.rotate90
  );
  const logicalW = isCropMode ? oriented.width : oriented.width * state.transform.crop.width;
  const logicalH = isCropMode ? oriented.height : oriented.height * state.transform.crop.height;

  const pad = isCropMode ? 76 : 48;
  const availW = Math.max(120, stageSize.width - pad * 2);
  const availH = Math.max(120, stageSize.height - pad * 2);
  const fitScale = Math.min(availW / Math.max(1, logicalW), availH / Math.max(1, logicalH));
  const displayW = Math.max(60, Math.round(logicalW * fitScale * (isCropMode ? 1 : zoom)));
  const displayH = Math.max(60, Math.round(logicalH * fitScale * (isCropMode ? 1 : zoom)));

  // Cap internal backing buffer for buttery 60fps interaction while keeping retina sharpness
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const maxBuffer = 2200;
  const bufferScale = Math.min(
    dpr,
    maxBuffer / Math.max(1, displayW, displayH),
    Math.max(displayW, displayH) > 0 ? Math.max(logicalW, logicalH) / Math.max(displayW, displayH) : 1
  );
  const bufW = Math.max(60, Math.round(displayW * Math.max(1, bufferScale)));
  const bufH = Math.max(60, Math.round(displayH * Math.max(1, bufferScale)));

  const bumpSticker = useCallback(() => {
    setStickerVersion((v) => v + 1);
  }, []);

  // Draw edited canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderPhotoToCanvas(canvas, image, state, bufW, bufH, {
      showOriginal: showOriginal && !splitCompare,
      ignoreCrop: isCropMode,
      onStickerLoad: bumpSticker,
    });
  }, [image, state, bufW, bufH, showOriginal, splitCompare, isCropMode, stickerVersion, bumpSticker]);

  // Draw original canvas only when split compare is active
  useEffect(() => {
    if (!splitCompare || isCropMode) return;
    const orig = origCanvasRef.current;
    if (!orig) return;
    renderPhotoToCanvas(orig, image, state, bufW, bufH, {
      showOriginal: true,
      ignoreCrop: false,
    });
  }, [image, state, bufW, bufH, splitCompare, isCropMode]);

  // Compute selection box metrics in display px for the selected overlay layer
  const getLayerBox = (layer: OverlayLayer) => {
    const cx = layer.x * displayW;
    const cy = layer.y * displayH;
    const shortEdge = Math.min(displayW, displayH);

    if (layer.type === 'text') {
      const temp = canvasRef.current?.getContext('2d');
      if (temp) {
        const m = measureTextLines(temp, layer, displayW, displayH);
        const padX = layer.bgColor ? m.fontSizePx * 0.42 + 8 : 10;
        const padY = layer.bgColor ? m.fontSizePx * 0.22 + 6 : 8;
        return { cx, cy, w: Math.max(44, m.maxWidth + padX * 2), h: Math.max(30, m.totalHeight + padY * 2) };
      }
      const fs = layer.fontSize * shortEdge;
      return { cx, cy, w: Math.max(80, layer.text.length * fs * 0.6), h: fs * 1.6 };
    } else {
      const size = Math.max(24, layer.scale * shortEdge);
      const img = getStickerImage(layer.stickerId, layer.color);
      const aspect =
        img && img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
      const boxW = aspect >= 1 ? size * 1.15 : size * 1.15 * aspect;
      const boxH = aspect >= 1 ? (size * 1.15) / aspect : size * 1.15;
      return { cx, cy, w: Math.max(32, boxW + 12), h: Math.max(32, boxH + 12) };
    }
  };

  // Global pointer move / up handler for dragging layers, resizing, rotating, cropping, split compare
  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      if (drag.kind === 'split' && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        setSplitPos(clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0.02, 0.98));
        return;
      }

      if (drag.kind === 'crop' && drag.initialCrop && drag.cropHandle) {
        const dx = (e.clientX - drag.startX) / Math.max(1, displayW);
        const dy = (e.clientY - drag.startY) / Math.max(1, displayH);
        const init = drag.initialCrop;
        const minSize = 0.08;
        const h = drag.cropHandle;

        let x = init.x;
        let y = init.y;
        let w = init.width;
        let ht = init.height;

        if (h === 'move') {
          x = clamp(init.x + dx, 0, 1 - init.width);
          y = clamp(init.y + dy, 0, 1 - init.height);
        } else {
          if (h.includes('e')) w = clamp(init.width + dx, minSize, 1 - init.x);
          if (h.includes('s')) ht = clamp(init.height + dy, minSize, 1 - init.y);
          if (h.includes('w')) {
            const nextX = clamp(init.x + dx, 0, init.x + init.width - minSize);
            w = init.width + (init.x - nextX);
            x = nextX;
          }
          if (h.includes('n')) {
            const nextY = clamp(init.y + dy, 0, init.y + init.height - minSize);
            ht = init.height + (init.y - nextY);
            y = nextY;
          }

          // Enforce locked aspect ratio relative to oriented pixel aspect
          if (cropAspect && oriented.width && oriented.height) {
            const normalizedAspect = cropAspect / (oriented.width / oriented.height);
            if (h === 'n' || h === 's') {
              const targetW = ht * normalizedAspect;
              const cx = init.x + init.width / 2;
              w = Math.min(1, Math.max(minSize, targetW));
              ht = w / normalizedAspect;
              x = clamp(cx - w / 2, 0, 1 - w);
              if (h === 'n') y = clamp(init.y + init.height - ht, 0, 1 - ht);
            } else {
              let targetH = w / normalizedAspect;
              if (targetH > 1) {
                targetH = 1;
                w = targetH * normalizedAspect;
              }
              if (h.includes('n')) {
                const maxH = init.y + init.height;
                if (targetH > maxH) {
                  targetH = maxH;
                  w = targetH * normalizedAspect;
                }
                y = init.y + init.height - targetH;
              } else {
                const maxH = 1 - y;
                if (targetH > maxH) {
                  targetH = maxH;
                  w = targetH * normalizedAspect;
                }
              }
              if (h.includes('w')) {
                x = clamp(init.x + init.width - w, 0, 1 - w);
              }
              ht = targetH;
            }
          }
        }

        onChangeDraftCrop({ x, y, width: w, height: ht });
        return;
      }

      if (!drag.layerId || !drag.initialLayer) return;

      if (drag.kind === 'layer-move') {
        const dx = (e.clientX - drag.startX) / Math.max(1, displayW);
        const dy = (e.clientY - drag.startY) / Math.max(1, displayH);
        let nx = clamp(drag.initialLayer.x + dx, 0, 1);
        let ny = clamp(drag.initialLayer.y + dy, 0, 1);

        const snapX = Math.abs(nx - 0.5) < 0.018;
        const snapY = Math.abs(ny - 0.5) < 0.018;
        if (snapX) nx = 0.5;
        if (snapY) ny = 0.5;
        setSnapGuides({ x: snapX, y: snapY });

        const patch = { x: nx, y: ny };
        latestLayerPatchRef.current = { id: drag.layerId, patch };
        onUpdateLayer(drag.layerId, patch, false);
      } else if (drag.kind === 'layer-resize' && drag.initialCenterPx && drag.initialDist) {
        const curDist = Math.hypot(
          e.clientX - drag.initialCenterPx.x,
          e.clientY - drag.initialCenterPx.y
        );
        const ratio = Math.max(0.25, curDist / Math.max(8, drag.initialDist));
        const patch: Partial<OverlayLayer> =
          drag.initialLayer.type === 'text'
            ? { fontSize: clamp((drag.initialLayer as TextLayer).fontSize * ratio, 0.025, 0.35) }
            : { scale: clamp((drag.initialLayer as StickerLayer).scale * ratio, 0.05, 0.9) };
        latestLayerPatchRef.current = { id: drag.layerId, patch };
        onUpdateLayer(drag.layerId, patch, false);
      } else if (drag.kind === 'layer-rotate' && drag.initialCenterPx && drag.initialAngle !== undefined) {
        const curAngle = Math.atan2(
          e.clientY - drag.initialCenterPx.y,
          e.clientX - drag.initialCenterPx.x
        );
        let deg = drag.initialLayer.rotation + ((curAngle - drag.initialAngle) * 180) / Math.PI;
        // Snap gently near 0, 90, -90, 180
        for (const target of [0, 90, -90, 180, -180, 45, -45]) {
          if (Math.abs(deg - target) < 4) {
            deg = target;
            break;
          }
        }
        const patch = { rotation: Math.round(deg) };
        latestLayerPatchRef.current = { id: drag.layerId, patch };
        onUpdateLayer(drag.layerId, patch, false);
      }
    };

    const handleUp = () => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      setSnapGuides({ x: false, y: false });
      if (latestLayerPatchRef.current) {
        const { id, patch } = latestLayerPatchRef.current;
        latestLayerPatchRef.current = null;
        onUpdateLayer(id, patch, true);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [displayW, displayH, cropAspect, oriented.width, oriented.height, onChangeDraftCrop, onUpdateLayer]);

  const startLayerDrag = (
    e: React.PointerEvent,
    layer: OverlayLayer,
    kind: 'layer-move' | 'layer-resize' | 'layer-rotate'
  ) => {
    e.stopPropagation();
    if (!canvasRef.current) return;
    onSelectLayer(layer.id);
    const rect = canvasRef.current.getBoundingClientRect();
    const centerX = rect.left + layer.x * rect.width;
    const centerY = rect.top + layer.y * rect.height;

    dragRef.current = {
      kind,
      startX: e.clientX,
      startY: e.clientY,
      layerId: layer.id,
      initialLayer: layer,
      initialCenterPx: { x: centerX, y: centerY },
      initialDist: Math.hypot(e.clientX - centerX, e.clientY - centerY),
      initialAngle: Math.atan2(e.clientY - centerY, e.clientX - centerX),
    };
  };

  const startCropDrag = (e: React.PointerEvent, handle: CropHandle) => {
    e.stopPropagation();
    e.preventDefault();
    dragRef.current = {
      kind: 'crop',
      startX: e.clientX,
      startY: e.clientY,
      cropHandle: handle,
      initialCrop: { ...draftCrop },
    };
  };

  const selectedLayer = !isCropMode
    ? state.layers.find((l) => l.id === selectedLayerId && l.visible) ?? null
    : null;

  return (
    <div
      ref={containerRef}
      className="relative flex flex-1 items-center justify-center overflow-auto editor-scroll studio-canvas-bg select-none"
      onPointerDown={() => {
        if (!isCropMode) onSelectLayer(null);
      }}
    >
      <div
        className="relative shrink-0 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        style={{ width: displayW, height: displayH }}
      >
        {/* Main edited canvas */}
        <canvas
          ref={canvasRef}
          className="block h-full w-full rounded-[2px] studio-checker"
          style={{ width: displayW, height: displayH }}
        />

        {/* Split-compare original curtain */}
        {splitCompare && !isCropMode && (
          <>
            <canvas
              ref={origCanvasRef}
              className="pointer-events-none absolute inset-0 block h-full w-full rounded-[2px]"
              style={{
                width: displayW,
                height: displayH,
                clipPath: `inset(0 ${(1 - splitPos) * 100}% 0 0)`,
              }}
            />
            <div
              className="pointer-events-none absolute inset-y-0 z-30 w-[2px] bg-white/90 shadow-[0_0_8px_rgba(0,0,0,0.8)]"
              style={{ left: `${splitPos * 100}%`, transform: 'translateX(-1px)' }}
            >
              <button
                type="button"
                aria-label="Drag to compare before and after"
                className="pointer-events-auto absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-zinc-900 bg-white text-xs font-bold text-zinc-900 shadow-lg"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragRef.current = { kind: 'split', startX: e.clientX, startY: e.clientY };
                }}
              >
                ↔
              </button>
            </div>
            <div className="pointer-events-none absolute top-3 left-3 z-20 rounded bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
              Original
            </div>
            <div className="pointer-events-none absolute top-3 right-3 z-20 rounded bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
              Edited
            </div>
          </>
        )}

        {/* Press-and-hold Original badge */}
        {showOriginal && !splitCompare && !isCropMode && (
          <div className="pointer-events-none absolute top-3 left-3 z-20 rounded bg-black/75 px-2.5 py-1 text-xs font-medium text-zinc-100">
            Original
          </div>
        )}

        {/* Center snap guides while dragging */}
        {snapGuides.x && (
          <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-px -translate-x-1/2 bg-amber-400/85" />
        )}
        {snapGuides.y && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-px -translate-y-1/2 bg-amber-400/85" />
        )}

        {/* Invisible hit targets for all visible overlay layers */}
        {!isCropMode &&
          !showOriginal &&
          state.layers
            .filter((l) => l.visible)
            .map((layer) => {
              const box = getLayerBox(layer);
              const isSelected = selectedLayer?.id === layer.id;
              return (
                <div
                  key={layer.id}
                  onPointerDown={(e) => startLayerDrag(e, layer, 'layer-move')}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (layer.type === 'text') onDoubleClickTextLayer(layer.id);
                  }}
                  className={`absolute z-10 cursor-move touch-none ${
                    isSelected ? 'ring-1 ring-amber-400/90' : 'hover:ring-1 hover:ring-white/40'
                  }`}
                  style={{
                    left: box.cx,
                    top: box.cy,
                    width: box.w,
                    height: box.h,
                    transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                  }}
                >
                  {isSelected && (
                    <>
                      {/* Rotation handle */}
                      <button
                        type="button"
                        aria-label="Rotate layer"
                        onPointerDown={(e) => startLayerDrag(e, layer, 'layer-rotate')}
                        className="absolute -top-8 left-1/2 flex h-6 w-6 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border border-zinc-900 bg-amber-400 text-zinc-950 shadow active:cursor-grabbing"
                      >
                        <RotateCw className="h-3 w-3" />
                      </button>
                      <div className="pointer-events-none absolute -top-2 left-1/2 h-2 w-px -translate-x-1/2 bg-amber-400" />

                      {/* Corner resize handles */}
                      {(
                        [
                          '-top-1.5 -left-1.5 cursor-nwse-resize',
                          '-top-1.5 -right-1.5 cursor-nesw-resize',
                          '-bottom-1.5 -left-1.5 cursor-nesw-resize',
                          '-bottom-1.5 -right-1.5 cursor-nwse-resize',
                        ] as const
                      ).map((pos, idx) => (
                        <div
                          key={idx}
                          onPointerDown={(e) => startLayerDrag(e, layer, 'layer-resize')}
                          className={`absolute h-3 w-3 rounded-[2px] border border-zinc-900 bg-white shadow ${pos}`}
                        />
                      ))}
                    </>
                  )}
                </div>
              );
            })}

        {/* Interactive Crop Overlay */}
        {isCropMode && (
          <div className="absolute inset-0 z-30">
            {/* Darkened mask outside crop box using box-shadow trick */}
            <div
              onPointerDown={(e) => startCropDrag(e, 'move')}
              className="absolute cursor-move border border-white/80 touch-none"
              style={{
                left: `${draftCrop.x * 100}%`,
                top: `${draftCrop.y * 100}%`,
                width: `${draftCrop.width * 100}%`,
                height: `${draftCrop.height * 100}%`,
                boxShadow: '0 0 0 9999px rgba(9, 9, 11, 0.7)',
              }}
            >
              {/* Rule of thirds grid */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="border border-white/20" />
                ))}
              </div>

              {/* Corner L-brackets */}
              <div
                onPointerDown={(e) => startCropDrag(e, 'nw')}
                className="absolute -top-1 -left-1 h-5 w-5 cursor-nwse-resize border-t-[3px] border-l-[3px] border-amber-400"
              />
              <div
                onPointerDown={(e) => startCropDrag(e, 'ne')}
                className="absolute -top-1 -right-1 h-5 w-5 cursor-nesw-resize border-t-[3px] border-r-[3px] border-amber-400"
              />
              <div
                onPointerDown={(e) => startCropDrag(e, 'sw')}
                className="absolute -bottom-1 -left-1 h-5 w-5 cursor-nesw-resize border-b-[3px] border-l-[3px] border-amber-400"
              />
              <div
                onPointerDown={(e) => startCropDrag(e, 'se')}
                className="absolute -bottom-1 -right-1 h-5 w-5 cursor-nwse-resize border-b-[3px] border-r-[3px] border-amber-400"
              />

              {/* Edge handles */}
              <div
                onPointerDown={(e) => startCropDrag(e, 'n')}
                className="absolute -top-1 left-1/2 h-2 w-8 -translate-x-1/2 cursor-ns-resize rounded-full bg-amber-400/90"
              />
              <div
                onPointerDown={(e) => startCropDrag(e, 's')}
                className="absolute -bottom-1 left-1/2 h-2 w-8 -translate-x-1/2 cursor-ns-resize rounded-full bg-amber-400/90"
              />
              <div
                onPointerDown={(e) => startCropDrag(e, 'w')}
                className="absolute top-1/2 -left-1 h-8 w-2 -translate-y-1/2 cursor-ew-resize rounded-full bg-amber-400/90"
              />
              <div
                onPointerDown={(e) => startCropDrag(e, 'e')}
                className="absolute top-1/2 -right-1 h-8 w-2 -translate-y-1/2 cursor-ew-resize rounded-full bg-amber-400/90"
              />
            </div>

            {/* Floating Apply / Cancel bar */}
            <div
              className="absolute left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/95 p-1.5 shadow-xl backdrop-blur"
              style={{ bottom: -52 }}
            >
              <button
                type="button"
                onClick={onCancelCrop}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
              <button
                type="button"
                onClick={onApplyCrop}
                className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
              >
                <Check className="h-3.5 w-3.5" />
                Apply Crop
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
