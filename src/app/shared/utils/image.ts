/** Logos and vector marks are shown whole on a neutral ground instead of cropped like screenshots. */
export function isLogoImage(url: string): boolean {
  return /logo/i.test(url) || /\.svg$/i.test(url);
}
