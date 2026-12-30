import { useEffect, useRef } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Copy,
  Eye,
  EyeOff,
  Italic,
  Plus,
  Trash2,
} from 'lucide-react';
import { COLOR_SWATCHES, TEXT_FONTS } from '../data/presets';
import { TextFontId, TextLayer } from '../types/editor';
import { SliderControl } from './SliderControl';

interface TextPanelProps {
  layers: TextLayer[];
  selectedId: string | null;
  focusRequestToken: number;
  onAddText: () => void;
  onSelect: (id: string) => void;
  onUpdate: (id: string, patch: Partial<TextLayer>, commit?: boolean) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export function TextPanel({
  layers,
  selectedId,
  focusRequestToken,
  onAddText,
  onSelect,
  onUpdate,
  onDuplicate,
  onDelete,
}: TextPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const selected = layers.find((l) => l.id === selectedId) ?? null;

  useEffect(() => {
    if (focusRequestToken > 0 && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [focusRequestToken]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-100">Text</h2>
        <button
          type="button"
          onClick={onAddText}
          className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Text
        </button>
      </div>

      {/* Existing text layers */}
      {layers.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-800 px-4 py-6 text-center">
          <p className="text-xs text-zinc-400">No text layers yet.</p>
          <p className="mt-1 text-[11px] text-zinc-500">
            Click Add Text to place a title, caption, or watermark on your photo.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {layers.map((layer) => {
            const isActive = layer.id === selectedId;
            return (
              <div
                key={layer.id}
                onClick={() => onSelect(layer.id)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                  isActive
                    ? 'border-amber-500/80 bg-zinc-800/90 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <span className="min-w-0 flex-1 truncate text-xs font-medium">
                  {layer.text.trim() || 'Empty text'}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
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
                    aria-label="Duplicate text layer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicate(layer.id);
                    }}
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-700 hover:text-white"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete text layer"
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

      {/* Selected text inspector */}
      {selected && (
        <div className="space-y-4 border-t border-zinc-800/80 pt-5">
          <div className="space-y-1.5">
            <label htmlFor="layer-text-input" className="text-xs font-medium text-zinc-400">
              Content
            </label>
            <textarea
              id="layer-text-input"
              ref={textareaRef}
              rows={2}
              value={selected.text}
              onChange={(e) => onUpdate(selected.id, { text: e.target.value }, false)}
              onBlur={() => onUpdate(selected.id, { text: selected.text }, true)}
              className="w-full resize-none rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
              placeholder="Type your text..."
            />
          </div>

          {/* Font family */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-zinc-400">Font</span>
            <div className="grid grid-cols-3 gap-1.5">
              {TEXT_FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onUpdate(selected.id, { fontFamily: f.id as TextFontId }, true)}
                  style={{ fontFamily: f.cssFamily }}
                  className={`truncate rounded-md border px-2 py-1.5 text-xs transition-colors ${
                    selected.fontFamily === f.id
                      ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Style toggles & Alignment */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-zinc-900 p-1">
              <button
                type="button"
                aria-label="Bold"
                onClick={() => onUpdate(selected.id, { bold: !selected.bold }, true)}
                className={`rounded-md p-1.5 transition-colors ${
                  selected.bold ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Bold className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Italic"
                onClick={() => onUpdate(selected.id, { italic: !selected.italic }, true)}
                className={`rounded-md p-1.5 transition-colors ${
                  selected.italic ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Italic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onUpdate(selected.id, { shadow: !selected.shadow }, true)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  selected.shadow ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Shadow
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-zinc-900 p-1">
              {(
                [
                  { id: 'left', Icon: AlignLeft },
                  { id: 'center', Icon: AlignCenter },
                  { id: 'right', Icon: AlignRight },
                ] as const
              ).map(({ id, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={`Align ${id}`}
                  onClick={() => onUpdate(selected.id, { align: id }, true)}
                  className={`rounded-md p-1.5 transition-colors ${
                    selected.align === id ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          </div>

          {/* Text Color */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">Text Color</span>
              <input
                type="color"
                aria-label="Custom text color"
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

          {/* Optional Text Background */}
          <div className="flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-400">
              <input
                type="checkbox"
                checked={Boolean(selected.bgColor)}
                onChange={(e) =>
                  onUpdate(
                    selected.id,
                    { bgColor: e.target.checked ? '#0F0F10' : null },
                    true
                  )
                }
                className="h-3.5 w-3.5 rounded border-zinc-600 accent-amber-500"
              />
              Background label
            </label>
            {selected.bgColor && (
              <input
                type="color"
                aria-label="Background color"
                value={selected.bgColor}
                onChange={(e) => onUpdate(selected.id, { bgColor: e.target.value }, false)}
                onBlur={(e) => onUpdate(selected.id, { bgColor: e.target.value }, true)}
                className="h-5 w-7 cursor-pointer rounded border border-zinc-700 bg-transparent"
              />
            )}
          </div>

          {/* Sliders */}
          <div className="space-y-3 border-t border-zinc-800/80 pt-4">
            <SliderControl
              label="Size"
              value={Math.round(selected.fontSize * 100)}
              min={3}
              max={28}
              defaultValue={9}
              onChange={(v) => onUpdate(selected.id, { fontSize: v / 100 }, false)}
              onCommit={(v) => onUpdate(selected.id, { fontSize: v / 100 }, true)}
            />
            <SliderControl
              label="Letter Spacing"
              value={selected.letterSpacing}
              min={-2}
              max={14}
              step={0.5}
              defaultValue={0}
              onChange={(v) => onUpdate(selected.id, { letterSpacing: v }, false)}
              onCommit={(v) => onUpdate(selected.id, { letterSpacing: v }, true)}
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
    </div>
  );
}
