export interface SoundCloudWidget {
  bind(event: string, listener: (e?: { currentPosition: number }) => void): void;
  play(): void;
  seekTo(milliseconds: number): void;
  /** 0 to 100. */
  setVolume(volume: number): void;
}

export interface SoundCloudApi {
  Widget: ((frame: HTMLIFrameElement) => SoundCloudWidget) & {
    Events: Record<'READY' | 'PLAY' | 'PAUSE' | 'FINISH' | 'PLAY_PROGRESS', string>;
  };
}

const LOAD_TIMEOUT_MS = 4000;
let loading: Promise<SoundCloudApi> | null = null;

/** The API if it has loaded, otherwise null. */
export function widgetApi(): SoundCloudApi | null {
  return (window as unknown as { SC?: SoundCloudApi }).SC ?? null;
}

/** Loads SoundCloud's own player API the first time someone presses play, never before. */
export function loadWidgetApi(): Promise<SoundCloudApi> {
  loading ??= new Promise<SoundCloudApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://w.soundcloud.com/player/api.js';
    script.onload = () => {
      const api = widgetApi();
      if (api) resolve(api); else reject(new Error('SoundCloud player API is empty'));
    };
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error('SoundCloud player API did not load'));
    };
    setTimeout(() => reject(new Error('SoundCloud player API timed out')), LOAD_TIMEOUT_MS);
    document.head.appendChild(script);
  });
  return loading;
}
