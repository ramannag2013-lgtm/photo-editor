import { RotateCcw } from 'lucide-react';
import { DEFAULT_ADJUSTMENTS } from '../data/presets';
import { Adjustments } from '../types/editor';
import { SliderControl } from './SliderControl';

interface AdjustPanelProps {
  adjustments: Adjustments;
  onChange: (key: keyof Adjustments, value: number, commit?: boolean) => void;
  onResetAll: () => void;
}

const LIGHT_CONTROLS: { key: keyof Adjustments; label: string; min: number; max: number }[] = [
  { key: 'brightness', label: 'Brightness', min: -100, max: 100 },
  { key: 'contrast', label: 'Contrast', min: -100, max: 100 },
  { key: 'exposure', label: 'Exposure', min: -100, max: 100 },
];

const COLOR_CONTROLS: {
  key: keyof Adjustments;
  label: string;
  min: number;
  max: number;
  unit?: string;
}[] = [
  { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
  { key: 'temperature', label: 'Warmth', min: -100, max: 100 },
  { key: 'hue', label: 'Hue', min: -180, max: 180, unit: '°' },
];

const EFFECT_CONTROLS: {
  key: keyof Adjustments;
  label: string;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}[] = [
  { key: 'fade', label: 'Fade', min: 0, max: 100 },
  { key: 'vignette', label: 'Vignette', min: 0, max: 100 },
  { key: 'sepia', label: 'Sepia', min: 0, max: 100 },
  { key: 'grayscale', label: 'Black & White', min: 0, max: 100 },
  { key: 'blur', label: 'Blur', min: 0, max: 16, step: 0.5, unit: 'px' },
];

export function AdjustPanel({ adjustments, onChange, onResetAll }: AdjustPanelProps) {
  const hasChanges = (Object.keys(DEFAULT_ADJUSTMENTS) as (keyof Adjustments)[]).some(
    (k) => Math.abs(adjustments[k] - DEFAULT_ADJUSTMENTS[k]) > 0.01
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-100">Adjust</h2>
        <button
          type="button"
          onClick={onResetAll}
          disabled={!hasChanges}
          className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 transition-colors hover:text-amber-300 disabled:cursor-not-allowed disabled:text-zinc-600"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <section className="space-y-3.5">
        <h3 className="text-xs font-semibold text-zinc-400">Light</h3>
        {LIGHT_CONTROLS.map((c) => (
          <SliderControl
            key={c.key}
            label={c.label}
            value={adjustments[c.key]}
            min={c.min}
            max={c.max}
            onChange={(v) => onChange(c.key, v, false)}
            onCommit={(v) => onChange(c.key, v, true)}
          />
        ))}
      </section>

      <section className="space-y-3.5 border-t border-zinc-800/80 pt-5">
        <h3 className="text-xs font-semibold text-zinc-400">Color</h3>
        {COLOR_CONTROLS.map((c) => (
          <SliderControl
            key={c.key}
            label={c.label}
            value={adjustments[c.key]}
            min={c.min}
            max={c.max}
            unit={c.unit}
            onChange={(v) => onChange(c.key, v, false)}
            onCommit={(v) => onChange(c.key, v, true)}
          />
        ))}
      </section>

      <section className="space-y-3.5 border-t border-zinc-800/80 pt-5">
        <h3 className="text-xs font-semibold text-zinc-400">Effects</h3>
        {EFFECT_CONTROLS.map((c) => (
          <SliderControl
            key={c.key}
            label={c.label}
            value={adjustments[c.key]}
            min={c.min}
            max={c.max}
            step={c.step}
            unit={c.unit}
            onChange={(v) => onChange(c.key, v, false)}
            onCommit={(v) => onChange(c.key, v, true)}
          />
        ))}
      </section>
    </div>
  );
}
