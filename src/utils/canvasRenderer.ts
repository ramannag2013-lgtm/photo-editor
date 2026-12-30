import {
  DEFAULT_ADJUSTMENTS,
  FILTER_PRESETS,
  getFontCssFamily,
  getStickerDef,
  getStickerSvgMarkup,
} from '../data/presets';
import {
  Adjustments,
  CropRect,
  EditorState,
  ExportOptions,
  StickerLayer,
  TextLayer,
} from '../types/editor';

/** Combine active filter preset (scaled by intensity) with manual adjustments. */
export function computeEffectiveAdjustments(state: EditorState): Adjustments {
  const preset = FILTER_PRESETS.find((f) => f.id === state.activeFilterId);
  const k = Math.max(0, Math.min(1, state.filterIntensity / 100));
  const merged: Adjustments = { ...DEFAULT_ADJUSTMENTS };

  (Object.keys(DEFAULT_ADJUSTMENTS) as (keyof Adjustments)[]).forEach((key) => {
    const manual = state.adjustments[key] ?? 0;
    const fromPreset = (preset?.adjustments[key] ?? 0) * k;
    merged[key] = manual + fromPreset;
  });

  return merged;
}

/** Build a CSS filter string matching the effective adjustments. */
export function buildCssFilter(adj: Adjustments, blurScale = 1): string {
  const brightness = Math.max(0.05, 1 + (adj.brightness + adj.exposure * 0.75) / 100);
  const contrast = Math.max(0.05, 1 + adj.contrast / 100);
  const saturate = Math.max(0, 1 + adj.saturation / 100);
  const sepia = Math.max(0, Math.min(1, adj.sepia / 100));
  const grayscale = Math.max(0, Math.min(1, adj.grayscale / 100));
  const hue = Math.round(adj.hue);
  const blur = Math.max(0, adj.blur * blurScale);

  const parts = [
    `brightness(${brightness.toFixed(3)})`,
    `contrast(${contrast.toFixed(3)})`,
    `saturate(${saturate.toFixed(3)})`,
  ];
  if (sepia > 0.001) parts.push(`sepia(${sepia.toFixed(3)})`);
  if (grayscale > 0.001) parts.push(`grayscale(${grayscale.toFixed(3)})`);
  if (Math.abs(hue) > 0) parts.push(`hue-rotate(${hue}deg)`);
  if (blur > 0.05) parts.push(`blur(${blur.toFixed(2)}px)`);

  return parts.join(' ');
}

/** Get bounding dimensions after 90-degree rotation only. */
export function getOrientedDimensions(
  naturalWidth: number,
  naturalHeight: number,
  rotate90: number
): { width: number; height: number } {
  const norm = ((rotate90 % 360) + 360) % 360;
  if (norm === 90 || norm === 270) {
    return { width: naturalHeight, height: naturalWidth };
  }
  return { width: naturalWidth, height: naturalHeight };
}

/** Get final cropped pixel dimensions from natural image + transform. */
export function getOutputDimensions(
  naturalWidth: number,
  naturalHeight: number,
  rotate90: number,
  crop: CropRect
): { width: number; height: number } {
  const oriented = getOrientedDimensions(naturalWidth, naturalHeight, rotate90);
  return {
    width: Math.max(1, Math.round(oriented.width * crop.width)),
    height: Math.max(1, Math.round(oriented.height * crop.height)),
  };
}

/** Cache rendered SVG sticker images so canvas rendering stays 60fps. */
const stickerImageCache = new Map<string, HTMLImageElement>();

export function getStickerImage(
  stickerId: string,
  color: string,
  onReady?: () => void
): HTMLImageElement | null {
  const def = getStickerDef(stickerId);
  if (!def || def.kind !== 'svg') return null;

  const key = `${stickerId}|${def.tintable ? color : def.defaultColor ?? ''}`;
  const cached = stickerImageCache.get(key);
  if (cached) {
    return cached.complete && cached.naturalWidth > 0 ? cached : null;
  }

  const svg = getStickerSvgMarkup(def, color);
  const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const img = new Image();
  img.onload = () => {
    onReady?.();
  };
  img.src = encoded;
  stickerImageCache.set(key, img);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function loadStickerImageAsync(stickerId: string, color: string): Promise<HTMLImageElement | null> {
  const def = getStickerDef(stickerId);
  if (!def || def.kind !== 'svg') return Promise.resolve(null);
  const key = `${stickerId}|${def.tintable ? color : def.defaultColor ?? ''}`;
  const cached = stickerImageCache.get(key);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve) => {
    const svg = getStickerSvgMarkup(def, color);
    const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = encoded;
    stickerImageCache.set(key, img);
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function measureTextLines(
  ctx: CanvasRenderingContext2D,
  layer: TextLayer,
  canvasWidth: number,
  canvasHeight: number
) {
  const shortEdge = Math.min(canvasWidth, canvasHeight);
  const fontSizePx = Math.max(8, layer.fontSize * shortEdge);
  const fontFamily = getFontCssFamily(layer.fontFamily);
  const weight = layer.bold ? '700' : '500';
  const style = layer.italic ? 'italic' : 'normal';
  ctx.font = `${style} ${weight} ${fontSizePx}px ${fontFamily}`;

  const lines = (layer.text || ' ').split('\n');
  const spacingPx = (layer.letterSpacing / 60) * fontSizePx;
  const lineHeight = fontSizePx * 1.18;

  const lineWidths = lines.map((line) => {
    if (!line.length) return 0;
    let w = 0;
    for (let i = 0; i < line.length; i++) {
      w += ctx.measureText(line[i]).width;
      if (i < line.length - 1) w += spacingPx;
    }
    return w;
  });

  const maxWidth = Math.max(fontSizePx * 0.6, ...lineWidths);
  const totalHeight = lines.length * lineHeight;

  return {
    fontSizePx,
    fontFamily,
    weight,
    style,
    lines,
    lineWidths,
    spacingPx,
    lineHeight,
    maxWidth,
    totalHeight,
  };
}

export function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  layer: TextLayer,
  canvasWidth: number,
  canvasHeight: number
) {
  if (!layer.visible || !layer.text.trim()) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
  ctx.translate(layer.x * canvasWidth, layer.y * canvasHeight);
  ctx.rotate((layer.rotation * Math.PI) / 180);

  const m = measureTextLines(ctx, layer, canvasWidth, canvasHeight);
  ctx.font = `${m.style} ${m.weight} ${m.fontSizePx}px ${m.fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  // Optional background plate behind text
  if (layer.bgColor) {
    const padX = m.fontSizePx * 0.42;
    const padY = m.fontSizePx * 0.22;
    ctx.fillStyle = layer.bgColor;
    drawRoundedRect(
      ctx,
      -m.maxWidth / 2 - padX,
      -m.totalHeight / 2 - padY,
      m.maxWidth + padX * 2,
      m.totalHeight + padY * 2,
      m.fontSizePx * 0.22
    );
    ctx.fill();
  }

  if (layer.shadow && !layer.bgColor) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
    ctx.shadowBlur = m.fontSizePx * 0.28;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = m.fontSizePx * 0.07;
  }

  ctx.fillStyle = layer.color;

  m.lines.forEach((line, lineIdx) => {
    const lw = m.lineWidths[lineIdx];
    let startX = -lw / 2;
    if (layer.align === 'left') startX = -m.maxWidth / 2;
    if (layer.align === 'right') startX = m.maxWidth / 2 - lw;

    const y = -m.totalHeight / 2 + m.lineHeight * (lineIdx + 0.5);

    if (Math.abs(m.spacingPx) < 0.01) {
      ctx.fillText(line, startX, y);
    } else {
      let cx = startX;
      for (let i = 0; i < line.length; i++) {
        ctx.fillText(line[i], cx, y);
        cx += ctx.measureText(line[i]).width + m.spacingPx;
      }
    }
  });

  ctx.restore();
}

export function drawStickerLayer(
  ctx: CanvasRenderingContext2D,
  layer: StickerLayer,
  canvasWidth: number,
  canvasHeight: number,
  preloadedImg?: HTMLImageElement | null,
  onStickerLoad?: () => void
) {
  if (!layer.visible) return;
  const def = getStickerDef(layer.stickerId);
  if (!def) return;

  const shortEdge = Math.min(canvasWidth, canvasHeight);
  const size = Math.max(12, layer.scale * shortEdge);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
  ctx.translate(layer.x * canvasWidth, layer.y * canvasHeight);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  if (layer.flipX) ctx.scale(-1, 1);

  if (def.kind === 'emoji' && def.emoji) {
    ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.emoji, 0, size * 0.05);
  } else {
    const img = preloadedImg ?? getStickerImage(layer.stickerId, layer.color, onStickerLoad);
    if (img) {
      const aspect = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
      const drawW = aspect >= 1 ? size * 1.15 : size * 1.15 * aspect;
      const drawH = aspect >= 1 ? (size * 1.15) / aspect : size * 1.15;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    }
  }

  ctx.restore();
}

interface RenderBaseOptions {
  showOriginal?: boolean;
  ignoreCrop?: boolean;
  preloadedStickers?: Map<string, HTMLImageElement>;
  onStickerLoad?: () => void;
}

/**
 * Renders the full composed photo (filters, temperature, fade, vignette, transforms, crop,
 * and optional overlay layers) onto the provided canvas context at (width x height).
 */
export function renderPhotoToCanvas(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  state: EditorState,
  targetWidth: number,
  targetHeight: number,
  options: RenderBaseOptions = {}
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = Math.max(1, Math.round(targetWidth));
  canvas.height = Math.max(1, Math.round(targetHeight));

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const { rotate90, straighten, flipX, flipY, crop } = state.transform;
  const activeCrop: CropRect = options.ignoreCrop
    ? { x: 0, y: 0, width: 1, height: 1 }
    : crop;

  const oriented = getOrientedDimensions(image.naturalWidth, image.naturalHeight, rotate90);
  const croppedW = oriented.width * activeCrop.width;
  const croppedH = oriented.height * activeCrop.height;

  const adj = options.showOriginal ? DEFAULT_ADJUSTMENTS : computeEffectiveAdjustments(state);

  // 1. Draw the transformed photo into canvas
  ctx.save();
  ctx.filter = options.showOriginal
    ? 'none'
    : buildCssFilter(adj, w / Math.max(400, croppedW));

  // Scale factor from oriented image coords -> target canvas coords
  const sx = w / croppedW;
  const sy = h / croppedH;

  // Center of the full oriented image in canvas coordinate space
  const originX = (-activeCrop.x * oriented.width + oriented.width / 2) * sx;
  const originY = (-activeCrop.y * oriented.height + oriented.height / 2) * sy;

  ctx.translate(originX, originY);

  // Slight zoom when straightening so corners never show blank triangles
  if (Math.abs(straighten) > 0.05) {
    const rad = (Math.abs(straighten) * Math.PI) / 180;
    const aspect = oriented.width / oriented.height;
    const coverScale = Math.max(
      Math.cos(rad) + Math.sin(rad) * aspect,
      Math.cos(rad) + Math.sin(rad) / aspect
    );
    ctx.scale(coverScale, coverScale);
  }

  ctx.rotate(((rotate90 + straighten) * Math.PI) / 180);
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);

  ctx.drawImage(
    image,
    (-image.naturalWidth / 2) * sx,
    (-image.naturalHeight / 2) * sy,
    image.naturalWidth * sx,
    image.naturalHeight * sy
  );
  ctx.restore();

  if (!options.showOriginal) {
    // 2. Temperature / Warmth overlay
    if (Math.abs(adj.temperature) > 0.5) {
      ctx.save();
      const amount = Math.min(1, Math.abs(adj.temperature) / 100);
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle =
        adj.temperature > 0
          ? `rgba(255, 165, 60, ${(amount * 0.48).toFixed(3)})`
          : `rgba(80, 165, 255, ${(amount * 0.48).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 3. Fade (matte lifted shadows)
    if (adj.fade > 0.5) {
      ctx.save();
      const amount = Math.min(1, adj.fade / 100);
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = `rgba(38, 36, 40, ${(amount * 0.85).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 4. Vignette
    if (adj.vignette > 0.5) {
      ctx.save();
      const amount = Math.min(1, adj.vignette / 100);
      const outerR = Math.hypot(w, h) * 0.55;
      const grad = ctx.createRadialGradient(w / 2, h / 2, outerR * 0.32, w / 2, h / 2, outerR);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, `rgba(0, 0, 0, ${(amount * 0.82).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // 5. Render text & sticker overlay layers (skipped when in original compare or crop mode)
  if (!options.showOriginal && !options.ignoreCrop) {
    for (const layer of state.layers) {
      if (layer.type === 'text') {
        drawTextLayer(ctx, layer, w, h);
      } else {
        const pre = options.preloadedStickers?.get(`${layer.stickerId}|${layer.color}`);
        drawStickerLayer(ctx, layer, w, h, pre, options.onStickerLoad);
      }
    }
  }
}

/** Export the edited photo at high resolution to a downloadable Blob. */
export async function exportEditedPhoto(
  image: HTMLImageElement,
  state: EditorState,
  options: ExportOptions
): Promise<Blob> {
  const base = getOutputDimensions(
    image.naturalWidth,
    image.naturalHeight,
    state.transform.rotate90,
    state.transform.crop
  );

  const outW = Math.max(1, Math.round(base.width * options.scale));
  const outH = Math.max(1, Math.round(base.height * options.scale));

  // Preload all SVG stickers before final draw
  const preloaded = new Map<string, HTMLImageElement>();
  await Promise.all(
    state.layers
      .filter((l): l is StickerLayer => l.type === 'sticker' && l.visible)
      .map(async (layer) => {
        const img = await loadStickerImageAsync(layer.stickerId, layer.color);
        if (img) {
          preloaded.set(`${layer.stickerId}|${layer.color}`, img);
        }
      })
  );

  // Ensure web fonts used in text layers are loaded before export
  if (document.fonts && state.layers.some((l) => l.type === 'text')) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  renderPhotoToCanvas(canvas, image, state, outW, outH, { preloadedStickers: preloaded });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not export image.'));
      },
      options.format,
      options.format === 'image/png' ? undefined : options.quality
    );
  });
}

/** Produce a small thumbnail data URL for the filter preset gallery. */
export function generateThumbnailDataUrl(image: HTMLImageElement, maxSide = 180): string {
  const ratio = image.naturalWidth / image.naturalHeight;
  const w = ratio >= 1 ? maxSide : Math.max(1, Math.round(maxSide * ratio));
  const h = ratio >= 1 ? Math.max(1, Math.round(maxSide / ratio)) : maxSide;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.drawImage(image, 0, 0, w, h);
  }
  return c.toDataURL('image/jpeg', 0.82);
}
