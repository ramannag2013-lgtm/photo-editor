import { useRef, useState } from 'react';
import { ImagePlus, Upload } from 'lucide-react';
import { SAMPLE_PHOTOS } from '../data/presets';
import { SamplePhoto } from '../types/editor';

interface UploadScreenProps {
  onFileSelected: (file: File) => void;
  onSampleSelected: (sample: SamplePhoto) => void;
  error?: string | null;
}

export function UploadScreen({ onFileSelected, onSampleSelected, error }: UploadScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || !files.length) return;
    const file = files[0];
    if (file.type.startsWith('image/')) {
      onFileSelected(file);
    }
  };

  return (
    <main
      className="flex-1 overflow-y-auto editor-scroll studio-canvas-bg"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      <div className="mx-auto flex min-h-full max-w-6xl flex-col justify-center px-6 py-12 lg:px-10">
        {/* Top split: headline + drop zone */}
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-5">
            <h1
              className="text-4xl font-semibold tracking-tight text-zinc-100 sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Color, crop, and finish any photo in your browser.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-zinc-400">
              Grade light and color with live filter previews, straighten and crop to any ratio,
              layer custom typography and vector stickers, and export at full resolution.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
              <span>Runs locally in your browser</span>
              <span aria-hidden="true">·</span>
              <span>PNG, JPEG, WebP</span>
              <span aria-hidden="true">·</span>
              <span>No uploads leave your device</span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`group flex h-full min-h-[280px] w-full flex-col items-center justify-center rounded-2xl border border-dashed px-8 py-12 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                isDragging
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-zinc-700 bg-zinc-900/70 hover:border-zinc-500 hover:bg-zinc-900'
              }`}
            >
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-xl border transition-colors ${
                  isDragging
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-400'
                    : 'border-zinc-700 bg-zinc-800/80 text-zinc-200 group-hover:border-zinc-500 group-hover:text-amber-400'
                }`}
              >
                {isDragging ? <Upload className="h-6 w-6" /> : <ImagePlus className="h-6 w-6" />}
              </div>
              <span className="mt-5 text-base font-semibold text-zinc-100">
                {isDragging ? 'Drop your photo to open' : 'Upload a photo to start editing'}
              </span>
              <span className="mt-1.5 text-sm text-zinc-400">
                Drag and drop an image here, click to browse, or paste from clipboard
              </span>
              <span className="mt-6 inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors group-hover:bg-amber-400 whitespace-nowrap">
                Choose File
              </span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
            {error && (
              <p className="mt-3 text-sm text-red-400" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>

        {/* Sample starter photos */}
        <section className="mt-14 border-t border-zinc-800/80 pt-8">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-semibold text-zinc-200">Or open a sample photograph</h2>
            <span className="text-xs text-zinc-500">Click any image to launch the studio</span>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            {SAMPLE_PHOTOS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSampleSelected(sample)}
                className="group overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60 text-left transition-colors hover:border-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-900">
                  <img
                    src={sample.url}
                    alt={sample.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm font-medium text-zinc-100">{sample.title}</span>
                  <span className="text-xs text-zinc-500">{sample.subtitle}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
