export interface MixTrack {
  /** Seconds into the mix, or null when the tracklist has no times. */
  readonly at: number | null;
  readonly name: string;
}

export interface Mix {
  readonly id: number;
  readonly slug: string;
  readonly title: string;
  readonly url: string;
  readonly publishedAt: string;
  readonly durationMs: number;
  readonly genre: string;
  readonly artists: string;
  /** Loudness across the mix, 0 to 1. Drawn as the hills on the horizon. */
  readonly ridge: readonly number[];
  readonly tracks: readonly MixTrack[];
}
