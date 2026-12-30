import { DEFAULT_ADJUSTMENTS, FILTER_PRESETS } from '../data/presets';
import { buildCssFilter } from '../utils/canvasRenderer';
import { SliderControl } from './SliderControl';

interface FiltersPanelProps {
  thumbnailUrl: string;
  activeFilterId: string;
  filterIntensity: number;
  onSelectFilter: (id: string) => void;
  onChangeIntensity: (value: number, commit?: boolean) => void;
}

export function FiltersPanel({
  thumbnailUrl,
  activeFilterId,
  filterIntensity,
  onSelectFilter,
  onChangeIntensity,
}: FiltersPanelProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-100">Filters</h2>
        {activeFilterId !== 'original' && (
          <button
            type="button"
            onClick={() => onSelectFilter('original')}
            className="text-xs font-medium text-amber-400 transition-colors hover:text-amber-300"
          >
            Clear
          </button>
        )}
      </div>

      {activeFilterId !== 'original' && (
        <div className="border-b border-zinc-800/80 pb-4">
          <SliderControl
            label="Intensity"
            value={filterIntensity}
            min={0}
            max={100}
            defaultValue={100}
            unit="%"
            onChange={(v) => onChangeIntensity(v, false)}
            onCommit={(v) => onChangeIntensity(v, true)}
          />
        </div>
      )}

      <div className="grid grid-cols-3 gap-2.5">
        {FILTER_PRESETS.map((preset) => {
          const isActive = preset.id === activeFilterId;
          const merged = { ...DEFAULT_ADJUSTMENTS, ...preset.adjustments };
          const cssFilter = buildCssFilter(merged, 0.25);

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectFilter(preset.id)}
              className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                isActive
                  ? 'border-amber-500 bg-zinc-800/90'
                  : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-600'
              }`}
            >
              <div className="relative aspect-square w-full overflow-hidden bg-zinc-950">
                <img
                  src={thumbnailUrl}
                  alt={`${preset.name} preview`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                  style={{ filter: cssFilter }}
                />
                {merged.temperature !== 0 && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      mixBlendMode: 'soft-light',
                      backgroundColor:
                        merged.temperature > 0
                          ? `rgba(255, 165, 60, ${Math.abs(merged.temperature) / 210})`
                          : `rgba(80, 165, 255, ${Math.abs(merged.temperature) / 210})`,
                    }}
                  />
                )}
                {merged.fade > 0 && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      mixBlendMode: 'lighten',
                      backgroundColor: `rgba(38, 36, 40, ${(merged.fade / 100) * 0.8})`,
                    }}
                  />
                )}
              </div>
              <span
                className={`truncate px-1.5 py-1.5 text-center text-[11px] font-medium ${
                  isActive ? 'text-amber-400' : 'text-zinc-300'
                }`}
              >
                {preset.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
