// SPDX-License-Identifier: MIT
/**
 * discuss-with-ai/icon: the button icon as SVG strings (a speech bubble with a four-point
 * sparkle), identical to `assets/discuss-with-ai.svg` and `assets/discuss-with-ai-filled.svg`.
 * No imports, no DOM: usable in Node and in any renderer.
 */

/** The outline icon, 24x24, drawn with `currentColor`. */
export const ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 4H5a2 2 0 0 0-2 2v14.5l3.5-3.5H19a2 2 0 0 0 2-2v-1.5"/><path fill="currentColor" stroke-width="1.5" d="M18 1.5Q19.35 4.65 22.5 6Q19.35 7.35 18 10.5Q16.65 7.35 13.5 6Q16.65 4.65 18 1.5Z"/></svg>';

/** The filled icon, 24x24, drawn with `currentColor`. */
export const ICON_SVG_FILLED = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" d="M10.5 4H5a2 2 0 0 0-2 2v14.5l3.5-3.5H19a2 2 0 0 0 2-2v-1.5A8 8 0 0 1 10.5 4z"/><path fill="currentColor" stroke-width="1.5" d="M18 1.5Q19.35 4.65 22.5 6Q19.35 7.35 18 10.5Q16.65 7.35 13.5 6Q16.65 4.65 18 1.5Z"/></svg>';

/** SVG path data of the outline icon's bubble and sparkle. */
export const ICON_PATHS = { bubble: 'M10.5 4H5a2 2 0 0 0-2 2v14.5l3.5-3.5H19a2 2 0 0 0 2-2v-1.5', sparkle: 'M18 1.5Q19.35 4.65 22.5 6Q19.35 7.35 18 10.5Q16.65 7.35 13.5 6Q16.65 4.65 18 1.5Z' } as const;

/** SVG path data of the filled icon's bubble and sparkle. */
export const ICON_PATHS_FILLED = { bubble: 'M10.5 4H5a2 2 0 0 0-2 2v14.5l3.5-3.5H19a2 2 0 0 0 2-2v-1.5A8 8 0 0 1 10.5 4z', sparkle: 'M18 1.5Q19.35 4.65 22.5 6Q19.35 7.35 18 10.5Q16.65 7.35 13.5 6Q16.65 4.65 18 1.5Z' } as const;

/** Options of `iconSvg`. */
export interface IconOptions {
  /** `outline` (default) or `filled`. */
  variant?: 'outline' | 'filled';
  /** Pixel size written to `width` and `height`. Default 24. */
  size?: number;
}

/**
 * The icon as an SVG string, optionally resized or filled.
 * @param options variant and size
 */
export function iconSvg(options: IconOptions = {}): string {
  const { variant = 'outline', size = 24 } = options;
  const svg = variant === 'filled' ? ICON_SVG_FILLED : ICON_SVG;
  return size === 24 ? svg : svg.replace('width="24" height="24"', `width="${size}" height="${size}"`);
}
