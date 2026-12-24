export const toWebp = (src: string): string => src.replace(/\.(png|jpe?g)$/i, '.webp');

export const toWebpAt = (src: string, width: number): string => toWebp(src).replace(/\.webp$/, `-${width}.webp`);

export const CARD_WIDTHS = [320, 640, 960] as const;

export const CARD_SIZES = '(min-width: 1536px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 7rem';
export const LEAD_CARD_SIZES = '(min-width: 1024px) 40vw, (min-width: 640px) 60vw, 100vw';

export const cardSrcset = (src: string): string | null =>
  toWebp(src) === src ? null : [...CARD_WIDTHS.map((w) => `${toWebpAt(src, w)} ${w}w`), `${toWebp(src)} 1280w`].join(', ');
