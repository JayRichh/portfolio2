export interface SoundCloudWidget {
  bind(event: string, listener: (e?: { currentPosition: number }) => void): void;
  play(): void;
  seekTo(milliseconds: number): void;
}

export interface SoundCloudApi {
  Widget: ((frame: HTMLIFrameElement) => SoundCloudWidget) & {
    Events: Record<'READY' | 'PLAY' | 'PAUSE' | 'FINISH' | 'PLAY_PROGRESS', string>;
  };
}

let loading: Promise<SoundCloudApi> | null = null;

/** Loads SoundCloud's own player API the first time someone presses play, never before. */
export function loadWidgetApi(): Promise<SoundCloudApi> {
  loading ??= new Promise<SoundCloudApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://w.soundcloud.com/player/api.js';
    script.onload = () => resolve((window as unknown as { SC: SoundCloudApi }).SC);
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error('SoundCloud player API did not load'));
    };
    document.head.appendChild(script);
  });
  return loading;
}
