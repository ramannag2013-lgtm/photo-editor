export type EditorTool = 'filters' | 'adjust' | 'crop' | 'text' | 'stickers';

export interface Adjustments {
  brightness: number; // -100 to 100 (0 default)
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  temperature: number; // -100 (cool) to 100 (warm)
  exposure: number; // -100 to 100
  fade: number; // 0 to 100
  vignette: number; // 0 to 100
  blur: number; // 0 to 20 (px scaled)
  hue: number; // -180 to 180 (deg)
  sepia: number; // 0 to 100
  grayscale: number; // 0 to 100
}

export interface FilterPreset {
  id: string;
  name: string;
  adjustments: Partial<Adjustments>;
}

/** Normalized crop rect (0..1) relative to the full source image */
export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TransformState {
  rotate90: number; // 0, 90, 180, 270
  straighten: number; // -45 to 45 degrees
  flipX: boolean;
  flipY: boolean;
  crop: CropRect;
}

export type TextFontId = 'sans' | 'serif' | 'display' | 'hand' | 'script' | 'mono';

export interface TextLayer {
  id: string;
  type: 'text';
  text: string;
  /** Normalized center position (0..1) relative to cropped canvas */
  x: number;
  y: number;
  /** Font size as fraction of canvas short edge (e.g. 0.08) */
  fontSize: number;
  fontFamily: TextFontId;
  color: string;
  bgColor: string | null;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
  letterSpacing: number; // -2 to 12 px at reference size
  shadow: boolean;
  opacity: number; // 0 to 1
  rotation: number; // degrees
  visible: boolean;
}

export type StickerCategory = 'marks' | 'shapes' | 'nature' | 'badges' | 'emoji';

export interface StickerLayer {
  id: string;
  type: 'sticker';
  stickerId: string;
  /** Normalized center position (0..1) relative to cropped canvas */
  x: number;
  y: number;
  /** Size as fraction of canvas short edge (e.g. 0.2) */
  scale: number;
  color: string;
  opacity: number; // 0 to 1
  rotation: number; // degrees
  flipX: boolean;
  visible: boolean;
}

export type OverlayLayer = TextLayer | StickerLayer;

export interface EditorState {
  activeFilterId: string;
  filterIntensity: number; // 0 to 100
  adjustments: Adjustments;
  transform: TransformState;
  layers: OverlayLayer[];
}

export interface StickerDef {
  id: string;
  label: string;
  category: StickerCategory;
  kind: 'svg' | 'emoji';
  defaultColor?: string;
  tintable?: boolean;
  viewBox?: string;
  svgBody?: string;
  emoji?: string;
}

export interface SamplePhoto {
  id: string;
  title: string;
  subtitle: string;
  url: string;
}

export interface ExportOptions {
  format: 'image/png' | 'image/jpeg' | 'image/webp';
  quality: number; // 0.1 to 1.0
  scale: number; // 0.25 to 1.0 (or 2 for upscale)
  filename: string;
}

export interface AspectRatioPreset {
  id: string;
  label: string;
  ratio: number | null; // null = free
}
