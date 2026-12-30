import { Check, FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from 'lucide-react';
import { ASPECT_RATIO_PRESETS } from '../data/presets';
import { CropRect, TransformState } from '../types/editor';
import { getOutputDimensions } from '../utils/canvasRenderer';
import { SliderControl } from './SliderControl';

interface CropPanelProps {
  naturalWidth: number;
  naturalHeight: number;
  transform: TransformState;
  draftCrop: CropRect;
  cropAspect: number | null;
  onSelectAspect: (ratio: number | null) => void;
  onRotate90: (delta: number) => void;
  onFlip: (axis: 'x' | 'y') => void;
  onStraighten: (angle: number, commit?: boolean) => void;
  onApplyCrop: () => void;
  onResetTransform: () => void;
}

export function CropPanel({
  naturalWidth,
  naturalHeight,
  transform,
  draftCrop,
  cropAspect,
  onSelectAspect,
  onRotate90,
  onFlip,
  onStraighten,
  onApplyCrop,
  onResetTransform,
}: CropPanelProps) {
  const out = getOutputDimensions(naturalWidth, naturalHeight, transform.rotate90, draftCrop);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-100">Crop & Rotate</h2>
        <button
          type="button"
          onClick={onResetTransform}
          className="text-xs font-medium text-amber-400 transition-colors hover:text-amber-300"
        >
          Reset
        </button>
      </div>

      {/* Rotate & Flip controls */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold text-zinc-400">Orientation</h3>
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => onRotate90(-90)}
            title="Rotate 90° left"
            className="flex flex-col items-center justify-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 text-[11px] font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            <span>-90°</span>
          </button>
          <button
            type="button"
            onClick={() => onRotate90(90)}
            title="Rotate 90° right"
            className="flex flex-col items-center justify-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 text-[11px] font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white"
          >
            <RotateCw className="h-4 w-4" />
            <span>+90°</span>
          </button>
          <button
            type="button"
            onClick={() => onFlip('x')}
            title="Flip horizontally"
            className={`flex flex-col items-center justify-center gap-1 rounded-lg border py-2.5 text-[11px] font-medium transition-colors ${
              transform.flipX
                ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:text-white'
            }`}
          >
            <FlipHorizontal2 className="h-4 w-4" />
            <span>Flip H</span>
          </button>
          <button
            type="button"
            onClick={() => onFlip('y')}
            title="Flip vertically"
            className={`flex flex-col items-center justify-center gap-1 rounded-lg border py-2.5 text-[11px] font-medium transition-colors ${
              transform.flipY
                ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:text-white'
            }`}
          >
            <FlipVertical2 className="h-4 w-4" />
            <span>Flip V</span>
          </button>
        </div>
      </section>

      {/* Straighten */}
      <section className="border-t border-zinc-800/80 pt-5">
        <SliderControl
          label="Straighten"
          value={transform.straighten}
          min={-45}
          max={45}
          step={0.5}
          unit="°"
          onChange={(v) => onStraighten(v, false)}
          onCommit={(v) => onStraighten(v, true)}
        />
      </section>

      {/* Aspect ratio presets */}
      <section className="space-y-3 border-t border-zinc-800/80 pt-5">
        <h3 className="text-xs font-semibold text-zinc-400">Aspect Ratio</h3>
        <div className="grid grid-cols-4 gap-1.5">
          {ASPECT_RATIO_PRESETS.map((preset) => {
            const isActive = cropAspect === preset.ratio;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectAspect(preset.ratio)}
                className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Output dimensions & apply */}
      <div className="space-y-3 border-t border-zinc-800/80 pt-5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-400">Crop size</span>
          <span className="font-mono tabular-nums text-zinc-200">
            {out.width} × {out.height} px
          </span>
        </div>
        <button
          type="button"
          onClick={onApplyCrop}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
        >
          <Check className="h-4 w-4" />
          Apply Crop
        </button>
      </div>
    </div>
  );
}
