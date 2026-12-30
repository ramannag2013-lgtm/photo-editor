import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Columns2,
  Crop,
  Download,
  Eye,
  FolderOpen,
  Palette,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Smile,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AdjustPanel } from './components/AdjustPanel';
import { CropPanel } from './components/CropPanel';
import { EditorCanvas } from './components/EditorCanvas';
import { ExportModal } from './components/ExportModal';
import { FiltersPanel } from './components/FiltersPanel';
import { StickersPanel } from './components/StickersPanel';
import { TextPanel } from './components/TextPanel';
import { UploadScreen } from './components/UploadScreen';
import {
  DEFAULT_ADJUSTMENTS,
  INITIAL_EDITOR_STATE,
  getStickerDef,
} from './data/presets';
import {
  Adjustments,
  CropRect,
  EditorState,
  EditorTool,
  OverlayLayer,
  SamplePhoto,
  StickerLayer,
  TextLayer,
} from './types/editor';
import {
  generateThumbnailDataUrl,
  getOrientedDimensions,
  getOutputDimensions,
} from './utils/canvasRenderer';

const MAX_HISTORY = 40;

const TOOL_ITEMS: { id: EditorTool; label: string; Icon: typeof Palette }[] = [
  { id: 'filters', label: 'Filters', Icon: Palette },
  { id: 'adjust', label: 'Adjust', Icon: SlidersHorizontal },
  { id: 'crop', label: 'Crop', Icon: Crop },
  { id: 'text', label: 'Text', Icon: Type },
  { id: 'stickers', label: 'Stickers', Icon: Smile },
];

function cloneState(s: EditorState): EditorState {
  return {
    ...s,
    adjustments: { ...s.adjustments },
    transform: { ...s.transform, crop: { ...s.transform.crop } },
    layers: s.layers.map((l) => ({ ...l })),
  };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function computeCenteredCropForAspect(
  naturalWidth: number,
  naturalHeight: number,
  rotate90: number,
  targetAspect: number
): CropRect {
  const oriented = getOrientedDimensions(naturalWidth, naturalHeight, rotate90);
  const currentAspect = oriented.width / Math.max(1, oriented.height);
  if (targetAspect > currentAspect) {
    const height = currentAspect / targetAspect;
    return { x: 0, y: (1 - height) / 2, width: 1, height };
  } else {
    const width = targetAspect / currentAspect;
    return { x: (1 - width) / 2, y: 0, width, height: 1 };
  }
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState('photo');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);

  const [state, setState] = useState<EditorState>(() => cloneState(INITIAL_EDITOR_STATE));
  const stateRef = useRef<EditorState>(state);
  stateRef.current = state;
  const [history, setHistory] = useState<EditorState[]>([]);
  const [future, setFuture] = useState<EditorState[]>([]);

  const [activeTool, setActiveTool] = useState<EditorTool>('filters');
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [textFocusToken, setTextFocusToken] = useState(0);

  const [draftCrop, setDraftCrop] = useState<CropRect>({ x: 0, y: 0, width: 1, height: 1 });
  const [cropAspect, setCropAspect] = useState<number | null>(null);

  const [zoom, setZoom] = useState(1);
  const [showOriginal, setShowOriginal] = useState(false);
  const [splitCompare, setSplitCompare] = useState(false);
  const [showExport, setShowExport] = useState(false);

  const commitSnapshot = useCallback((next: EditorState, current: EditorState) => {
    setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), cloneState(current)]);
    setFuture([]);
    stateRef.current = next;
    setState(next);
  }, []);

  const updateState = useCallback(
    (updater: (prev: EditorState) => EditorState, commit = true) => {
      const prev = stateRef.current;
      const next = updater(prev);
      if (commit) {
        setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), cloneState(prev)]);
        setFuture([]);
      }
      stateRef.current = next;
      setState(next);
    },
    []
  );

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const loadImageFromUrl = useCallback((url: string, name: string, isObjectUrl: boolean) => {
    setLoadError(null);
    const img = new Image();
    img.onload = () => {
      if (objectUrlRef.current && objectUrlRef.current !== url) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      objectUrlRef.current = isObjectUrl ? url : null;

      setImage(img);
      setImageName(name);
      setThumbnailUrl(generateThumbnailDataUrl(img, 180));
      setState(cloneState(INITIAL_EDITOR_STATE));
      setHistory([]);
      setFuture([]);
      setSelectedLayerId(null);
      setDraftCrop({ x: 0, y: 0, width: 1, height: 1 });
      setCropAspect(null);
      setZoom(1);
      setSplitCompare(false);
      setShowOriginal(false);
      setActiveTool('filters');
    };
    img.onerror = () => {
      if (isObjectUrl) URL.revokeObjectURL(url);
      setLoadError('Could not load that image. Try a PNG, JPEG, or WebP file.');
    };
    img.src = url;
  }, []);

  const handleFileSelected = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        setLoadError('Please select a valid image file (PNG, JPEG, WebP, or GIF).');
        return;
      }
      const url = URL.createObjectURL(file);
      loadImageFromUrl(url, file.name, true);
    },
    [loadImageFromUrl]
  );

  const handleSampleSelected = useCallback(
    (sample: SamplePhoto) => {
      loadImageFromUrl(sample.url, sample.title.toLowerCase().replace(/\s+/g, '-'), false);
    },
    [loadImageFromUrl]
  );

  // Allow pasting images straight from clipboard
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleFileSelected(file);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFileSelected]);

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    const current = cloneState(stateRef.current);
    setHistory((prev) => prev.slice(0, -1));
    setFuture((f) => [current, ...f.slice(0, MAX_HISTORY - 1)]);
    stateRef.current = last;
    setState(last);
  }, [history]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const [next, ...rest] = future;
    const current = cloneState(stateRef.current);
    setFuture(rest);
    setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), current]);
    stateRef.current = next;
    setState(next);
  }, [future]);

  const handleResetAll = useCallback(() => {
    commitSnapshot(cloneState(INITIAL_EDITOR_STATE), state);
    setSelectedLayerId(null);
    setDraftCrop({ x: 0, y: 0, width: 1, height: 1 });
    setCropAspect(null);
    setZoom(1);
    setSplitCompare(false);
  }, [commitSnapshot, state]);

  const handleSwitchTool = useCallback(
    (tool: EditorTool) => {
      if (tool === 'crop' && activeTool !== 'crop') {
        setDraftCrop({ ...state.transform.crop });
        setSplitCompare(false);
        setShowOriginal(false);
        setSelectedLayerId(null);
      }
      setActiveTool(tool);
    },
    [activeTool, state.transform.crop]
  );

  // Layer actions
  const handleAddText = useCallback(() => {
    const newLayer: TextLayer = {
      id: makeId('txt'),
      type: 'text',
      text: 'Your Text',
      x: 0.5,
      y: 0.5,
      fontSize: 0.09,
      fontFamily: 'sans',
      color: '#FFFFFF',
      bgColor: null,
      bold: true,
      italic: false,
      align: 'center',
      letterSpacing: 0,
      shadow: true,
      opacity: 1,
      rotation: 0,
      visible: true,
    };
    updateState((prev) => ({ ...prev, layers: [...prev.layers, newLayer] }), true);
    setSelectedLayerId(newLayer.id);
    setActiveTool('text');
    setTextFocusToken((t) => t + 1);
  }, [updateState]);

  const handleAddSticker = useCallback(
    (stickerId: string) => {
      const def = getStickerDef(stickerId);
      if (!def) return;
      const offset = (state.layers.length % 5) * 0.025;
      const newLayer: StickerLayer = {
        id: makeId('stk'),
        type: 'sticker',
        stickerId,
        x: Math.min(0.85, 0.5 + offset),
        y: Math.min(0.85, 0.5 + offset),
        scale: 0.22,
        color: def.defaultColor ?? '#FFFFFF',
        opacity: 1,
        rotation: 0,
        flipX: false,
        visible: true,
      };
      updateState((prev) => ({ ...prev, layers: [...prev.layers, newLayer] }), true);
      setSelectedLayerId(newLayer.id);
    },
    [state.layers.length, updateState]
  );

  const handleUpdateLayer = useCallback(
    (id: string, patch: Partial<OverlayLayer>, commit = true) => {
      updateState(
        (prev) => ({
          ...prev,
          layers: prev.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as OverlayLayer) : l)),
        }),
        commit
      );
    },
    [updateState]
  );

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      const target = state.layers.find((l) => l.id === id);
      if (!target) return;
      const copy: OverlayLayer = {
        ...target,
        id: makeId(target.type === 'text' ? 'txt' : 'stk'),
        x: Math.min(0.92, target.x + 0.04),
        y: Math.min(0.92, target.y + 0.04),
      };
      updateState((prev) => ({ ...prev, layers: [...prev.layers, copy] }), true);
      setSelectedLayerId(copy.id);
    },
    [state.layers, updateState]
  );

  const handleDeleteLayer = useCallback(
    (id: string) => {
      updateState(
        (prev) => ({
          ...prev,
          layers: prev.layers.filter((l) => l.id !== id),
        }),
        true
      );
      setSelectedLayerId((cur) => (cur === id ? null : cur));
    },
    [updateState]
  );

  // When a layer is selected directly on canvas, switch to matching panel
  const handleSelectLayerFromCanvas = useCallback(
    (id: string | null) => {
      setSelectedLayerId(id);
      if (!id) return;
      const layer = state.layers.find((l) => l.id === id);
      if (layer?.type === 'text' && activeTool !== 'text') setActiveTool('text');
      if (layer?.type === 'sticker' && activeTool !== 'stickers') setActiveTool('stickers');
    },
    [state.layers, activeTool]
  );

  // Crop actions
  const handleSelectAspect = useCallback(
    (ratio: number | null) => {
      setCropAspect(ratio);
      if (!image) return;
      if (ratio === null) {
        return;
      }
      setDraftCrop(
        computeCenteredCropForAspect(
          image.naturalWidth,
          image.naturalHeight,
          state.transform.rotate90,
          ratio
        )
      );
    },
    [image, state.transform.rotate90]
  );

  const handleApplyCrop = useCallback(() => {
    updateState(
      (prev) => ({
        ...prev,
        transform: { ...prev.transform, crop: { ...draftCrop } },
      }),
      true
    );
    setActiveTool('filters');
  }, [draftCrop, updateState]);

  const handleCancelCrop = useCallback(() => {
    setDraftCrop({ ...state.transform.crop });
    setActiveTool('filters');
  }, [state.transform.crop]);

  const handleRotate90 = useCallback(
    (delta: number) => {
      updateState(
        (prev) => ({
          ...prev,
          transform: {
            ...prev.transform,
            rotate90: ((prev.transform.rotate90 + delta) % 360 + 360) % 360,
            crop: { x: 0, y: 0, width: 1, height: 1 },
          },
        }),
        true
      );
      setDraftCrop({ x: 0, y: 0, width: 1, height: 1 });
      setCropAspect(null);
    },
    [updateState]
  );

  const handleFlip = useCallback(
    (axis: 'x' | 'y') => {
      updateState(
        (prev) => ({
          ...prev,
          transform: {
            ...prev.transform,
            flipX: axis === 'x' ? !prev.transform.flipX : prev.transform.flipX,
            flipY: axis === 'y' ? !prev.transform.flipY : prev.transform.flipY,
          },
        }),
        true
      );
    },
    [updateState]
  );

  const handleResetTransform = useCallback(() => {
    updateState(
      (prev) => ({
        ...prev,
        transform: {
          rotate90: 0,
          straighten: 0,
          flipX: false,
          flipY: false,
          crop: { x: 0, y: 0, width: 1, height: 1 },
        },
      }),
      true
    );
    setDraftCrop({ x: 0, y: 0, width: 1, height: 1 });
    setCropAspect(null);
  }, [updateState]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (e.key === 'Escape') {
        if (showExport) {
          setShowExport(false);
        } else if (activeTool === 'crop') {
          handleCancelCrop();
        } else {
          setSelectedLayerId(null);
        }
        return;
      }

      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerId && activeTool !== 'crop') {
        e.preventDefault();
        handleDeleteLayer(selectedLayerId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showExport, activeTool, selectedLayerId, handleCancelCrop, handleRedo, handleUndo, handleDeleteLayer]);

  const textLayers = useMemo(
    () => state.layers.filter((l): l is TextLayer => l.type === 'text'),
    [state.layers]
  );
  const stickerLayers = useMemo(
    () => state.layers.filter((l): l is StickerLayer => l.type === 'sticker'),
    [state.layers]
  );

  const outputDims = image
    ? getOutputDimensions(
        image.naturalWidth,
        image.naturalHeight,
        state.transform.rotate90,
        state.transform.crop
      )
    : null;

  const isDirty =
    state.activeFilterId !== 'original' ||
    state.layers.length > 0 ||
    state.transform.rotate90 !== 0 ||
    state.transform.straighten !== 0 ||
    state.transform.flipX ||
    state.transform.flipY ||
    state.transform.crop.width < 0.999 ||
    state.transform.crop.height < 0.999 ||
    (Object.keys(DEFAULT_ADJUSTMENTS) as (keyof Adjustments)[]).some(
      (k) => Math.abs(state.adjustments[k] - DEFAULT_ADJUSTMENTS[k]) > 0.01
    );

  return (
    <div className="flex h-full flex-col bg-[#0F0F10] text-zinc-100">
      {/* Hidden shared file input for changing photos */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelected(file);
          e.target.value = '';
        }}
      />

      {/* Top Header Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-6 border-b border-zinc-800/90 bg-[#141416] px-5">
        <button
          type="button"
          onClick={() => {
            if (image && activeTool === 'crop') handleCancelCrop();
          }}
          className="text-[17px] font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0"
        >
          Clearframe
        </button>

        {image ? (
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Editor actions">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white whitespace-nowrap shrink-0"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Open Photo</span>
            </button>
            <div className="mx-1 h-4 w-px bg-zinc-800" aria-hidden="true" />
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="rounded-lg p-1.5 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:text-zinc-600 shrink-0"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={future.length === 0}
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo"
              className="rounded-lg p-1.5 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:text-zinc-600 shrink-0"
            >
              <Redo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              disabled={!isDirty}
              title="Reset all edits"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:text-zinc-600 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </nav>
        ) : (
          <div className="hidden sm:block" />
        )}

        <div className="flex items-center gap-2 shrink-0">
          {image ? (
            <button
              type="button"
              onClick={() => setShowExport(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              Upload Photo
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      {!image ? (
        <UploadScreen
          onFileSelected={handleFileSelected}
          onSampleSelected={handleSampleSelected}
          error={loadError}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Desktop Left Tool Rail */}
          <aside className="hidden w-[68px] shrink-0 flex-col items-center gap-1 border-r border-zinc-800/90 bg-[#141416] py-3 lg:flex">
            {TOOL_ITEMS.map(({ id, label, Icon }) => {
              const isActive = activeTool === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSwitchTool(id)}
                  className={`flex w-14 flex-col items-center gap-1 rounded-xl py-2.5 text-[10px] font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-100'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  <span>{label}</span>
                </button>
              );
            })}
          </aside>

          {/* Center Canvas Stage + Bottom Bar */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:order-2">
            <EditorCanvas
              image={image}
              state={state}
              activeTool={activeTool}
              selectedLayerId={selectedLayerId}
              onSelectLayer={handleSelectLayerFromCanvas}
              onUpdateLayer={handleUpdateLayer}
              onDoubleClickTextLayer={(id) => {
                setSelectedLayerId(id);
                setActiveTool('text');
                setTextFocusToken((t) => t + 1);
              }}
              showOriginal={showOriginal}
              splitCompare={splitCompare}
              zoom={zoom}
              draftCrop={draftCrop}
              cropAspect={cropAspect}
              onChangeDraftCrop={setDraftCrop}
              onApplyCrop={handleApplyCrop}
              onCancelCrop={handleCancelCrop}
            />

            {/* Compact Studio Viewport Bar */}
            <div className="flex h-11 shrink-0 items-center justify-between gap-4 border-t border-zinc-800/90 bg-[#141416] px-4">
              <div className="flex items-center gap-3 text-xs text-zinc-400">
                {outputDims && (
                  <span className="font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                    {outputDims.width} × {outputDims.height} px
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {activeTool !== 'crop' && (
                  <>
                    <button
                      type="button"
                      onPointerDown={() => setShowOriginal(true)}
                      onPointerUp={() => setShowOriginal(false)}
                      onPointerLeave={() => setShowOriginal(false)}
                      onPointerCancel={() => setShowOriginal(false)}
                      title="Hold to view original"
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        showOriginal
                          ? 'bg-zinc-700 text-white'
                          : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Original</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSplitCompare((v) => !v)}
                      title="Toggle split before/after comparison"
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        splitCompare
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                      }`}
                    >
                      <Columns2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Split</span>
                    </button>
                    <div className="mx-1 h-4 w-px bg-zinc-800" aria-hidden="true" />
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100))}
                  disabled={activeTool === 'crop' || zoom <= 0.5}
                  aria-label="Zoom out"
                  className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:text-zinc-600"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  disabled={activeTool === 'crop'}
                  title="Reset zoom to Fit"
                  className="min-w-[46px] rounded-md px-1.5 py-1 font-mono text-[11px] tabular-nums text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:text-zinc-600"
                >
                  {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, Math.round((z + 0.25) * 100) / 100))}
                  disabled={activeTool === 'crop' || zoom >= 2.5}
                  aria-label="Zoom in"
                  className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:text-zinc-600"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Inspector Panel (Left on desktop beside tool rail, bottom drawer on mobile) */}
          <section className="h-[38vh] shrink-0 overflow-y-auto editor-scroll border-t border-zinc-800/90 bg-[#161618] p-4 lg:order-1 lg:h-auto lg:w-[300px] lg:border-t-0 lg:border-r lg:p-5">
            {activeTool === 'filters' && (
              <FiltersPanel
                thumbnailUrl={thumbnailUrl}
                activeFilterId={state.activeFilterId}
                filterIntensity={state.filterIntensity}
                onSelectFilter={(id) =>
                  updateState(
                    (prev) => ({
                      ...prev,
                      activeFilterId: id,
                      filterIntensity: id === 'original' ? 100 : prev.filterIntensity,
                    }),
                    true
                  )
                }
                onChangeIntensity={(v, commit) =>
                  updateState((prev) => ({ ...prev, filterIntensity: v }), commit ?? false)
                }
              />
            )}

            {activeTool === 'adjust' && (
              <AdjustPanel
                adjustments={state.adjustments}
                onChange={(key, value, commit) =>
                  updateState(
                    (prev) => ({
                      ...prev,
                      adjustments: { ...prev.adjustments, [key]: value },
                    }),
                    commit ?? false
                  )
                }
                onResetAll={() =>
                  updateState(
                    (prev) => ({ ...prev, adjustments: { ...DEFAULT_ADJUSTMENTS } }),
                    true
                  )
                }
              />
            )}

            {activeTool === 'crop' && (
              <CropPanel
                naturalWidth={image.naturalWidth}
                naturalHeight={image.naturalHeight}
                transform={state.transform}
                draftCrop={draftCrop}
                cropAspect={cropAspect}
                onSelectAspect={handleSelectAspect}
                onRotate90={handleRotate90}
                onFlip={handleFlip}
                onStraighten={(angle, commit) =>
                  updateState(
                    (prev) => ({ ...prev, transform: { ...prev.transform, straighten: angle } }),
                    commit ?? false
                  )
                }
                onApplyCrop={handleApplyCrop}
                onResetTransform={handleResetTransform}
              />
            )}

            {activeTool === 'text' && (
              <TextPanel
                layers={textLayers}
                selectedId={selectedLayerId}
                focusRequestToken={textFocusToken}
                onAddText={handleAddText}
                onSelect={(id) => setSelectedLayerId(id)}
                onUpdate={handleUpdateLayer}
                onDuplicate={handleDuplicateLayer}
                onDelete={handleDeleteLayer}
              />
            )}

            {activeTool === 'stickers' && (
              <StickersPanel
                layers={stickerLayers}
                selectedId={selectedLayerId}
                onAddSticker={handleAddSticker}
                onSelect={(id) => setSelectedLayerId(id)}
                onUpdate={handleUpdateLayer}
                onDuplicate={handleDuplicateLayer}
                onDelete={handleDeleteLayer}
              />
            )}
          </section>

          {/* Mobile Bottom Tool Tabs */}
          <nav
            aria-label="Editor tools"
            className="flex shrink-0 items-center justify-around border-t border-zinc-800 bg-[#141416] px-1 py-1.5 lg:hidden"
          >
            {TOOL_ITEMS.map(({ id, label, Icon }) => {
              const isActive = activeTool === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSwitchTool(id)}
                  className={`flex min-w-[56px] flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-colors whitespace-nowrap ${
                    isActive ? 'bg-amber-500/15 text-amber-400' : 'text-zinc-400'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Export Dialog */}
      {showExport && image && (
        <ExportModal
          image={image}
          state={state}
          defaultFilename={imageName}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
}
