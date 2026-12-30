import { useState } from 'react';
import { Copy, Eye, EyeOff, FlipHorizontal2, Trash2 } from 'lucide-react';
import {
  COLOR_SWATCHES,
  STICKER_CATEGORIES,
  STICKERS,
  getStickerDef,
  getStickerSvgMarkup,
} from '../data/presets';
import { StickerCategory, StickerLayer } from '../types/editor';
import { SliderControl } from './SliderControl';

interface StickersPanelProps {
  layers: StickerLayer[];
  selectedId: string | null;
  onAddSticker: (stickerId: string) => void;
  onSelect: (id: string) => void;
  onUpdate: (id: string, patch: Partial<StickerLayer>, commit?: boolean) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export function StickersPanel({
  layers,
  selectedId,
  onAddSticker,
  onSelect,
  onUpdate,
  onDuplicate,
  onDelete,
}: StickersPanelProps) {
  const [category, setCategory] = useState<StickerCategory>('marks');
  const selected = layers.find((l) => l.id === selectedId) ?? null;
  const selectedDef = selected ? getStickerDef(selected.stickerId) : null;
  const items = STICKERS.filter((s) => s.category === category);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-100">Stickers</h2>
        <span className="text-xs text-zinc-500">Click to place</span>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-1 rounded-lg bg-zinc-900 p-1">
        {STICKER_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              category === cat.id
                ? 'bg-zinc-700 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Sticker picker grid */}
      <div className="grid grid-cols-3 gap-2">
        {items.map((def) => {
          const previewSrc =
            def.kind === 'svg'
              ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
                  getStickerSvgMarkup(def, def.defaultColor ?? '#FFFFFF')
                )}`
              : null;

          return (
            <button
              key={def.id}
              type="button"
              onClick={() => onAddSticker(def.id)}
              title={`Add ${def.label}`}
              className="group flex flex-col items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 px-2 py-3 transition-colors hover:border-amber-500/70 hover:bg-zinc-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <div className="flex h-10 w-10 items-center justify-center">
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt={def.label}
                    className="max-h-10 max-w-10 object-contain transition-transform duration-150 group-hover:scale-110"
                  />
                ) : (
                  <span className="text-3xl leading-none transition-transform duration-150 group-hover:scale-110">
                    {def.emoji}
                  </span>
                )}
              </div>
              <span className="w-full truncate text-center text-[10px] font-medium text-zinc-400 group-hover:text-zinc-200">
                {def.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected sticker inspector */}
      {selected && (
        <div className="space-y-4 border-t border-zinc-800/80 pt-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-200">
              {selectedDef?.label ?? 'Selected Sticker'}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Flip sticker"
                onClick={() => onUpdate(selected.id, { flipX: !selected.flipX }, true)}
                className={`rounded p-1.5 transition-colors ${
                  selected.flipX
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Duplicate sticker"
                onClick={() => onDuplicate(selected.id)}
                className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Delete sticker"
                onClick={() => onDelete(selected.id)}
                className="rounded p-1.5 text-zinc-400 hover:bg-red-500/20 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {selectedDef?.kind === 'svg' && selectedDef.tintable && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-400">Tint Color</span>
                <input
                  type="color"
                  aria-label="Custom sticker color"
                  value={selected.color}
                  onChange={(e) => onUpdate(selected.id, { color: e.target.value }, false)}
                  onBlur={(e) => onUpdate(selected.id, { color: e.target.value }, true)}
                  className="h-5 w-7 cursor-pointer rounded border border-zinc-700 bg-transparent"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${c}`}
                    onClick={() => onUpdate(selected.id, { color: c }, true)}
                    className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${
                      selected.color.toLowerCase() === c.toLowerCase()
                        ? 'border-amber-400 ring-2 ring-amber-500/40'
                        : 'border-zinc-700'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <SliderControl
              label="Size"
              value={Math.round(selected.scale * 100)}
              min={6}
              max={85}
              defaultValue={22}
              onChange={(v) => onUpdate(selected.id, { scale: v / 100 }, false)}
              onCommit={(v) => onUpdate(selected.id, { scale: v / 100 }, true)}
            />
            <SliderControl
              label="Opacity"
              value={Math.round(selected.opacity * 100)}
              min={10}
              max={100}
              defaultValue={100}
              unit="%"
              onChange={(v) => onUpdate(selected.id, { opacity: v / 100 }, false)}
              onCommit={(v) => onUpdate(selected.id, { opacity: v / 100 }, true)}
            />
            <SliderControl
              label="Rotation"
              value={selected.rotation}
              min={-180}
              max={180}
              defaultValue={0}
              unit="°"
              onChange={(v) => onUpdate(selected.id, { rotation: v }, false)}
              onCommit={(v) => onUpdate(selected.id, { rotation: v }, true)}
            />
          </div>
        </div>
      )}

      {/* Placed sticker layers list */}
      {layers.length > 0 && (
        <div className="space-y-1.5 border-t border-zinc-800/80 pt-4">
          <h3 className="mb-2 text-xs font-medium text-zinc-400">Placed stickers</h3>
          {layers.map((layer) => {
            const def = getStickerDef(layer.stickerId);
            const isActive = layer.id === selectedId;
            return (
              <div
                key={layer.id}
                onClick={() => onSelect(layer.id)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                  isActive
                    ? 'border-amber-500/80 bg-zinc-800/90 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <span className="truncate font-medium">
                  {def?.kind === 'emoji' ? `${def.emoji} ` : ''}
                  {def?.label ?? 'Sticker'}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={layer.visible ? 'Hide sticker' : 'Show sticker'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdate(layer.id, { visible: !layer.visible }, true);
                    }}
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-700 hover:text-white"
                  >
                    {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    aria-label="Delete sticker"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(layer.id);
                    }}
                    className="rounded p-1 text-zinc-400 hover:bg-red-500/20 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
