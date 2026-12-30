import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { EditorState, ExportOptions } from '../types/editor';
import { exportEditedPhoto, getOutputDimensions } from '../utils/canvasRenderer';
import { SliderControl } from './SliderControl';

interface ExportModalProps {
  image: HTMLImageElement;
  state: EditorState;
  defaultFilename: string;
  onClose: () => void;
}

const FORMATS: { id: ExportOptions['format']; label: string; ext: string }[] = [
  { id: 'image/png', label: 'PNG', ext: 'png' },
  { id: 'image/jpeg', label: 'JPEG', ext: 'jpg' },
  { id: 'image/webp', label: 'WebP', ext: 'webp' },
];

const SCALES = [
  { value: 0.5, label: '0.5×' },
  { value: 1, label: '1×' },
  { value: 1.5, label: '1.5×' },
  { value: 2, label: '2×' },
];

export function ExportModal({ image, state, defaultFilename, onClose }: ExportModalProps) {
  const [format, setFormat] = useState<ExportOptions['format']>('image/png');
  const [quality, setQuality] = useState(92);
  const [scale, setScale] = useState(1);
  const [filename, setFilename] = useState(defaultFilename.replace(/\.[^/.]+$/, '') + '-edited');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const base = getOutputDimensions(
    image.naturalWidth,
    image.naturalHeight,
    state.transform.rotate90,
    state.transform.crop
  );
  const outW = Math.round(base.width * scale);
  const outH = Math.round(base.height * scale);
  const ext = FORMATS.find((f) => f.id === format)?.ext ?? 'png';

  const handleDownload = async () => {
    setExporting(true);
    setError(null);
    try {
      const blob = await exportEditedPhoto(image, state, {
        format,
        quality: quality / 100,
        scale,
        filename,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeName = (filename.trim() || 'edited-photo').replace(/[^a-zA-Z0-9-_ ]/g, '_');
      a.download = `${safeName}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#161618] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="export-dialog-title" className="text-base font-semibold text-zinc-100">
            Download Photo
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* File name */}
          <div className="space-y-1.5">
            <label htmlFor="export-filename" className="text-xs font-medium text-zinc-400">
              File name
            </label>
            <div className="flex items-center overflow-hidden rounded-lg border border-zinc-700 bg-zinc-900 focus-within:border-amber-500">
              <input
                id="export-filename"
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="w-full bg-transparent px-3 py-2 text-sm text-zinc-100 focus:outline-none"
              />
              <span className="border-l border-zinc-800 px-3 py-2 font-mono text-xs text-zinc-400">
                .{ext}
              </span>
            </div>
          </div>

          {/* Format selector */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-zinc-400">Format</span>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-zinc-900 p-1">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormat(f.id)}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    format === f.id
                      ? 'bg-zinc-700 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quality (for lossy formats) */}
          {format !== 'image/png' && (
            <SliderControl
              label="Quality"
              value={quality}
              min={30}
              max={100}
              defaultValue={92}
              unit="%"
              onChange={setQuality}
            />
          )}

          {/* Resolution Scale */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">Scale</span>
              <span className="font-mono text-xs tabular-nums text-zinc-300">
                {outW} × {outH} px
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-zinc-900 p-1">
              {SCALES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setScale(s.value)}
                  className={`rounded-md py-1.5 font-mono text-xs tabular-nums transition-colors ${
                    scale === s.value
                      ? 'bg-zinc-700 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-400" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? 'Exporting...' : `Download ${ext.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
}
