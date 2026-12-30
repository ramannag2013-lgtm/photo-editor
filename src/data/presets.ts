import {
  Adjustments,
  AspectRatioPreset,
  EditorState,
  FilterPreset,
  SamplePhoto,
  StickerCategory,
  StickerDef,
  TextFontId,
} from '../types/editor';

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  exposure: 0,
  fade: 0,
  vignette: 0,
  blur: 0,
  hue: 0,
  sepia: 0,
  grayscale: 0,
};

export const INITIAL_EDITOR_STATE: EditorState = {
  activeFilterId: 'original',
  filterIntensity: 100,
  adjustments: { ...DEFAULT_ADJUSTMENTS },
  transform: {
    rotate90: 0,
    straighten: 0,
    flipX: false,
    flipY: false,
    crop: { x: 0, y: 0, width: 1, height: 1 },
  },
  layers: [],
};

export const SAMPLE_PHOTOS: SamplePhoto[] = [
  {
    id: 'coastal',
    title: 'Pacific Dusk',
    subtitle: 'Landscape · 16:9',
    url: '/src/assets/images/sample_coastal_sunset_1798626797762.jpg',
  },
  {
    id: 'portrait',
    title: 'Window Light',
    subtitle: 'Portrait · 3:4',
    url: '/src/assets/images/sample_studio_portrait_1798626797273.jpg',
  },
  {
    id: 'cafe',
    title: 'Morning Pour',
    subtitle: 'Still Life · 4:3',
    url: '/src/assets/images/sample_artisan_cafe_1798626797134.jpg',
  },
];

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'original', name: 'Original', adjustments: {} },
  {
    id: 'vivid',
    name: 'Vivid',
    adjustments: { contrast: 18, saturation: 28, brightness: 4, temperature: 6 },
  },
  {
    id: 'warm-film',
    name: 'Warm Film',
    adjustments: { temperature: 28, contrast: 8, saturation: -8, fade: 14, sepia: 12 },
  },
  {
    id: 'noir',
    name: 'Noir',
    adjustments: { grayscale: 100, contrast: 32, brightness: -4, vignette: 26 },
  },
  {
    id: 'matte',
    name: 'Matte',
    adjustments: { fade: 28, contrast: -10, saturation: -14, brightness: 5 },
  },
  {
    id: 'cool-mist',
    name: 'Cool Mist',
    adjustments: { temperature: -28, brightness: 6, contrast: 6, saturation: -12, fade: 10 },
  },
  {
    id: 'cinema',
    name: 'Cinema',
    adjustments: { contrast: 24, temperature: -10, saturation: -18, vignette: 28, fade: 12 },
  },
  {
    id: 'vintage',
    name: 'Vintage',
    adjustments: { sepia: 38, contrast: -6, temperature: 18, fade: 22, vignette: 24, saturation: -16 },
  },
  {
    id: 'dramatic',
    name: 'Dramatic',
    adjustments: { contrast: 42, saturation: -15, exposure: -8, vignette: 35 },
  },
  {
    id: 'crisp',
    name: 'Crisp',
    adjustments: { contrast: 22, exposure: 6, saturation: 12, brightness: 4 },
  },
  {
    id: 'golden',
    name: 'Golden',
    adjustments: { temperature: 42, exposure: 8, saturation: 14, sepia: 16, contrast: 6 },
  },
  {
    id: 'silver',
    name: 'Silver',
    adjustments: { grayscale: 100, brightness: 8, contrast: 14, fade: 16 },
  },
];

export const ASPECT_RATIO_PRESETS: AspectRatioPreset[] = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1-1', label: '1:1', ratio: 1 },
  { id: '4-5', label: '4:5', ratio: 4 / 5 },
  { id: '4-3', label: '4:3', ratio: 4 / 3 },
  { id: '3-2', label: '3:2', ratio: 3 / 2 },
  { id: '16-9', label: '16:9', ratio: 16 / 9 },
  { id: '9-16', label: '9:16', ratio: 9 / 16 },
];

export const TEXT_FONTS: { id: TextFontId; label: string; cssFamily: string }[] = [
  { id: 'sans', label: 'Jakarta', cssFamily: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { id: 'serif', label: 'Fraunces', cssFamily: '"Fraunces", Georgia, serif' },
  { id: 'display', label: 'Oswald', cssFamily: '"Oswald", sans-serif' },
  { id: 'hand', label: 'Caveat', cssFamily: '"Caveat", cursive' },
  { id: 'script', label: 'Pacifico', cssFamily: '"Pacifico", cursive' },
  { id: 'mono', label: 'Mono', cssFamily: '"JetBrains Mono", monospace' },
];

export const COLOR_SWATCHES = [
  '#FFFFFF',
  '#0F0F10',
  '#F59E0B',
  '#EF4444',
  '#10B981',
  '#3B82F6',
  '#EC4899',
  '#A855F7',
  '#FDE68A',
  '#E4E4E7',
];

export const STICKER_CATEGORIES: { id: StickerCategory; label: string }[] = [
  { id: 'marks', label: 'Marks' },
  { id: 'shapes', label: 'Shapes' },
  { id: 'nature', label: 'Nature' },
  { id: 'badges', label: 'Stamps' },
  { id: 'emoji', label: 'Emoji' },
];

export const STICKERS: StickerDef[] = [
  // Marks (tintable crisp SVGs)
  {
    id: 'spark',
    label: 'Starburst',
    category: 'marks',
    kind: 'svg',
    tintable: true,
    defaultColor: '#F59E0B',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M50 4 L58 34 L88 22 L66 46 L96 56 L64 62 L76 92 L50 70 L24 92 L36 62 L4 56 L34 46 L12 22 L42 34 Z" fill="CURRENT"/>',
  },
  {
    id: 'four-star',
    label: 'Four Point',
    category: 'marks',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FFFFFF',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M50 4 C54 36 64 46 96 50 C64 54 54 64 50 96 C46 64 36 54 4 50 C36 46 46 36 50 4 Z" fill="CURRENT"/>',
  },
  {
    id: 'arrow-curve',
    label: 'Arrow',
    category: 'marks',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FFFFFF',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M14 78 C24 38 52 24 84 26" stroke="CURRENT" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M68 12 L88 26 L70 42" stroke="CURRENT" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'check-mark',
    label: 'Check',
    category: 'marks',
    kind: 'svg',
    tintable: true,
    defaultColor: '#10B981',
    viewBox: '0 0 100 100',
    svgBody:
      '<circle cx="50" cy="50" r="44" fill="CURRENT"/><path d="M30 51 L44 65 L72 36" stroke="#FFFFFF" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'heart-solid',
    label: 'Heart',
    category: 'marks',
    kind: 'svg',
    tintable: true,
    defaultColor: '#EF4444',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M50 86 C18 64 10 44 10 31 C10 18 20 10 32 10 C40 10 46 15 50 22 C54 15 60 10 68 10 C80 10 90 18 90 31 C90 44 82 64 50 86 Z" fill="CURRENT"/>',
  },
  {
    id: 'crown',
    label: 'Crown',
    category: 'marks',
    kind: 'svg',
    tintable: true,
    defaultColor: '#F59E0B',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M12 76 L8 28 L32 48 L50 18 L68 48 L92 28 L88 76 Z" fill="CURRENT" stroke="CURRENT" stroke-width="4" stroke-linejoin="round"/>',
  },

  // Shapes
  {
    id: 'frame-corners',
    label: 'Viewfinder',
    category: 'shapes',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FFFFFF',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M10 30 L10 10 L30 10 M70 10 L90 10 L90 30 M90 70 L90 90 L70 90 M30 90 L10 90 L10 70" stroke="CURRENT" stroke-width="6" fill="none" stroke-linecap="square"/><path d="M50 42 L50 58 M42 50 L58 50" stroke="CURRENT" stroke-width="4" stroke-linecap="round"/>',
  },
  {
    id: 'ring',
    label: 'Ring',
    category: 'shapes',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FFFFFF',
    viewBox: '0 0 100 100',
    svgBody: '<circle cx="50" cy="50" r="40" fill="none" stroke="CURRENT" stroke-width="8"/>',
  },
  {
    id: 'pill-blob',
    label: 'Arch',
    category: 'shapes',
    kind: 'svg',
    tintable: true,
    defaultColor: '#F59E0B',
    viewBox: '0 0 100 100',
    svgBody: '<path d="M18 88 L18 46 A32 32 0 0 1 82 46 L82 88 Z" fill="none" stroke="CURRENT" stroke-width="7"/>',
  },
  {
    id: 'speech-bubble',
    label: 'Speech',
    category: 'shapes',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FFFFFF',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M14 22 C14 14 20 10 28 10 L76 10 C84 10 90 14 90 22 L90 60 C90 68 84 74 76 74 L44 74 L22 90 L26 74 C18 74 14 68 14 60 Z" fill="CURRENT"/>',
  },
  {
    id: 'lightning',
    label: 'Bolt',
    category: 'shapes',
    kind: 'svg',
    tintable: true,
    defaultColor: '#F59E0B',
    viewBox: '0 0 100 100',
    svgBody: '<polygon points="56,6 18,56 48,56 42,94 82,42 52,42" fill="CURRENT"/>',
  },
  {
    id: 'star-outline',
    label: 'Star',
    category: 'shapes',
    kind: 'svg',
    tintable: true,
    defaultColor: '#F59E0B',
    viewBox: '0 0 100 100',
    svgBody:
      '<polygon points="50,8 62,36 93,38 69,58 76,89 50,72 24,89 31,58 7,38 38,36" fill="CURRENT"/>',
  },

  // Nature
  {
    id: 'sun-rays',
    label: 'Sun',
    category: 'nature',
    kind: 'svg',
    tintable: true,
    defaultColor: '#F59E0B',
    viewBox: '0 0 100 100',
    svgBody:
      '<circle cx="50" cy="50" r="21" fill="CURRENT"/><g stroke="CURRENT" stroke-width="6" stroke-linecap="round"><line x1="50" y1="8" x2="50" y2="20"/><line x1="50" y1="80" x2="50" y2="92"/><line x1="8" y1="50" x2="20" y2="50"/><line x1="80" y1="50" x2="92" y2="50"/><line x1="20" y1="20" x2="29" y2="29"/><line x1="71" y1="71" x2="80" y2="80"/><line x1="80" y1="20" x2="71" y2="29"/><line x1="29" y1="71" x2="20" y2="80"/></g>',
  },
  {
    id: 'moon',
    label: 'Crescent',
    category: 'nature',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FDE68A',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M68 12 A38 38 0 1 0 88 64 A30 30 0 1 1 68 12 Z" fill="CURRENT"/>',
  },
  {
    id: 'leaf',
    label: 'Leaf',
    category: 'nature',
    kind: 'svg',
    tintable: true,
    defaultColor: '#10B981',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M18 82 C18 42 46 16 86 14 C84 54 58 82 18 82 Z" fill="CURRENT"/><path d="M18 82 L68 32" stroke="#0F0F10" stroke-opacity="0.35" stroke-width="4" stroke-linecap="round"/>',
  },
  {
    id: 'wave',
    label: 'Waves',
    category: 'nature',
    kind: 'svg',
    tintable: true,
    defaultColor: '#3B82F6',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M8 38 Q22 22 36 38 T64 38 T92 38 M8 58 Q22 42 36 58 T64 58 T92 58 M8 78 Q22 62 36 78 T64 78 T92 78" stroke="CURRENT" stroke-width="7" fill="none" stroke-linecap="round"/>',
  },
  {
    id: 'cloud',
    label: 'Cloud',
    category: 'nature',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FFFFFF',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M26 72 L76 72 A16 16 0 0 0 76 40 A22 22 0 0 0 34 36 A18 18 0 0 0 26 72 Z" fill="CURRENT"/>',
  },
  {
    id: 'mountain',
    label: 'Peaks',
    category: 'nature',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FFFFFF',
    viewBox: '0 0 100 100',
    svgBody:
      '<path d="M8 78 L38 26 L58 58 L70 40 L92 78 Z" fill="none" stroke="CURRENT" stroke-width="6" stroke-linejoin="round"/>',
  },

  // Editorial Stamps / Badges
  {
    id: 'stamp-35mm',
    label: '35mm',
    category: 'badges',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FFFFFF',
    viewBox: '0 0 120 60',
    svgBody:
      '<rect x="4" y="4" width="112" height="52" rx="6" fill="none" stroke="CURRENT" stroke-width="4"/><text x="60" y="40" text-anchor="middle" fill="CURRENT" font-family="JetBrains Mono, monospace" font-weight="700" font-size="24">35MM</text>',
  },
  {
    id: 'stamp-film',
    label: 'Kodak Style',
    category: 'badges',
    kind: 'svg',
    tintable: true,
    defaultColor: '#F59E0B',
    viewBox: '0 0 140 50',
    svgBody:
      '<rect x="3" y="3" width="134" height="44" rx="4" fill="CURRENT"/><text x="70" y="33" text-anchor="middle" fill="#0F0F10" font-family="Oswald, sans-serif" font-weight="700" font-size="22" letter-spacing="2">FILM SHOT</text>',
  },
  {
    id: 'stamp-rec',
    label: 'REC',
    category: 'badges',
    kind: 'svg',
    tintable: false,
    defaultColor: '#EF4444',
    viewBox: '0 0 110 44',
    svgBody:
      '<rect x="2" y="2" width="106" height="40" rx="6" fill="#0F0F10" fill-opacity="0.72" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="2"/><circle cx="24" cy="22" r="8" fill="#EF4444"/><text x="68" y="29" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-weight="700" font-size="18">REC</text>',
  },
  {
    id: 'stamp-new',
    label: 'NEW',
    category: 'badges',
    kind: 'svg',
    tintable: true,
    defaultColor: '#EF4444',
    viewBox: '0 0 100 100',
    svgBody:
      '<circle cx="50" cy="50" r="44" fill="CURRENT"/><text x="50" y="59" text-anchor="middle" fill="#FFFFFF" font-family="Oswald, sans-serif" font-weight="700" font-size="28" letter-spacing="2">NEW</text>',
  },
  {
    id: 'stamp-seal',
    label: 'Original',
    category: 'badges',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FFFFFF',
    viewBox: '0 0 100 100',
    svgBody:
      '<circle cx="50" cy="50" r="44" fill="none" stroke="CURRENT" stroke-width="3" stroke-dasharray="6 4"/><circle cx="50" cy="50" r="35" fill="none" stroke="CURRENT" stroke-width="2"/><text x="50" y="47" text-anchor="middle" fill="CURRENT" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="11" letter-spacing="1.5">ORIGINAL</text><text x="50" y="61" text-anchor="middle" fill="CURRENT" font-family="JetBrains Mono, monospace" font-weight="500" font-size="10">EDITION</text>',
  },
  {
    id: 'stamp-polaroid',
    label: 'Date Stamp',
    category: 'badges',
    kind: 'svg',
    tintable: true,
    defaultColor: '#FB923C',
    viewBox: '0 0 160 40',
    svgBody:
      '<text x="80" y="29" text-anchor="middle" fill="CURRENT" font-family="JetBrains Mono, monospace" font-weight="700" font-size="22" letter-spacing="2">\'26 12 30</text>',
  },

  // Emoji
  { id: 'em-fire', label: 'Fire', category: 'emoji', kind: 'emoji', emoji: '🔥' },
  { id: 'em-heart', label: 'Heart', category: 'emoji', kind: 'emoji', emoji: '❤️' },
  { id: 'em-sparkle', label: 'Sparkles', category: 'emoji', kind: 'emoji', emoji: '✨' },
  { id: 'em-camera', label: 'Camera', category: 'emoji', kind: 'emoji', emoji: '📸' },
  { id: 'em-sun', label: 'Sun', category: 'emoji', kind: 'emoji', emoji: '☀️' },
  { id: 'em-coffee', label: 'Coffee', category: 'emoji', kind: 'emoji', emoji: '☕' },
  { id: 'em-sunglasses', label: 'Cool', category: 'emoji', kind: 'emoji', emoji: '😎' },
  { id: 'em-party', label: 'Party', category: 'emoji', kind: 'emoji', emoji: '🎉' },
  { id: 'em-star', label: 'Star', category: 'emoji', kind: 'emoji', emoji: '⭐' },
  { id: 'em-wave', label: 'Ocean', category: 'emoji', kind: 'emoji', emoji: '🌊' },
  { id: 'em-flower', label: 'Bloom', category: 'emoji', kind: 'emoji', emoji: '🌸' },
  { id: 'em-crown', label: 'Crown', category: 'emoji', kind: 'emoji', emoji: '👑' },
];

export function getFontCssFamily(id: TextFontId): string {
  return TEXT_FONTS.find((f) => f.id === id)?.cssFamily ?? TEXT_FONTS[0].cssFamily;
}

export function getStickerDef(id: string): StickerDef | undefined {
  return STICKERS.find((s) => s.id === id);
}

export function getStickerSvgMarkup(def: StickerDef, color: string): string {
  const body = (def.svgBody ?? '').replaceAll('CURRENT', def.tintable ? color : def.defaultColor ?? color);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def.viewBox ?? '0 0 100 100'}">${body}</svg>`;
}
