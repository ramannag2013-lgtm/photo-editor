interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  unit?: string;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}

export function SliderControl({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue = 0,
  unit = '',
  onChange,
  onCommit,
}: SliderControlProps) {
  const isModified = Math.abs(value - defaultValue) > 0.01;
  const pct = ((value - min) / Math.max(0.0001, max - min)) * 100;
  const zeroPct = ((defaultValue - min) / Math.max(0.0001, max - min)) * 100;
  const fillLeft = Math.min(pct, zeroPct);
  const fillWidth = Math.abs(pct - zeroPct);

  const formatted =
    step < 1 ? value.toFixed(1) : value > 0 && min < 0 ? `+${Math.round(value)}` : `${Math.round(value)}`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onDoubleClick={() => {
            onChange(defaultValue);
            onCommit?.(defaultValue);
          }}
          title="Double-click to reset"
          className={`text-xs font-medium transition-colors ${
            isModified ? 'text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {label}
        </button>
        <button
          type="button"
          onClick={() => {
            if (isModified) {
              onChange(defaultValue);
              onCommit?.(defaultValue);
            }
          }}
          title={isModified ? 'Click to reset' : undefined}
          className={`font-mono text-[11px] tabular-nums transition-colors ${
            isModified ? 'text-amber-400 hover:text-amber-300' : 'text-zinc-500'
          }`}
        >
          {formatted}
          {unit}
        </button>
      </div>

      <div className="relative flex h-5 items-center">
        {/* Background track */}
        <div className="pointer-events-none absolute inset-x-0 h-[3px] rounded-full bg-zinc-800" />
        {/* Active range segment */}
        <div
          className="pointer-events-none absolute h-[3px] rounded-full bg-amber-500"
          style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          onPointerUp={(e) => onCommit?.(parseFloat((e.target as HTMLInputElement).value))}
          onKeyUp={(e) => onCommit?.(parseFloat((e.target as HTMLInputElement).value))}
          className="editor-slider relative z-10"
        />
      </div>
    </div>
  );
}
