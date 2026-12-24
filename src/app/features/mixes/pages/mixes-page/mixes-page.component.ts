import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, NgZone, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { mixes } from '@data/mixes.generated';
import { prefersReducedMotion } from '@shared/utils/prefers-reduced-motion';
import { MeadowComponent } from '../../components/meadow/meadow.component';
import type { MeadowScene } from '../../components/meadow/meadow.renderer';
import { formatTime, splitTitle } from '../../mix-parse';
import type { Mix, MixTrack } from '../../mix.model';
import { moodFor } from '../../moods';
import { loadWidgetApi, SoundCloudWidget } from '../../soundcloud-widget';

const entries = mixes.map(mix => {
  const mood = moodFor(mix);
  return {
    ...mix,
    ...splitTitle(mix.title, mix.genre),
    mood,
    length: formatTime(mix.durationMs / 1000),
    swatch: `linear-gradient(${mood.zenith}, ${mood.horizon} 52%, ${mood.ridge} 52% 62%, ${mood.grassHigh} 62%, ${mood.grassLow})`
  };
});

@Component({
  selector: 'app-mixes-page',
  imports: [DatePipe, MeadowComponent],
  templateUrl: './mixes-page.component.html',
  styleUrl: './mixes-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MixesPageComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly zone = inject(NgZone);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  readonly entries = entries;
  readonly formatTime = formatTime;
  readonly selected = signal(entries[0]);
  /** The mix loaded in the SoundCloud player, or null before the first play. */
  readonly loaded = signal<Mix | null>(null);
  readonly playing = signal(false);
  readonly positionMs = signal(0);

  private widget: SoundCloudWidget | null = null;
  private pendingSeekMs: number | null = null;
  private destroyed = false;

  readonly playerUrl = computed(() => {
    const mix = this.loaded();
    if (!mix) return null;
    const track = encodeURIComponent(`https://api.soundcloud.com/tracks/${mix.id}`);
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://w.soundcloud.com/player/?url=${track}&auto_play=true&show_artwork=false&show_comments=false&hide_related=true&color=%23b3262e`);
  });

  readonly scene = computed<MeadowScene>(() => {
    const { mood, ridge, durationMs } = this.selected();
    return { mood, ridge, progress: this.loaded() ? this.positionMs() / durationMs : null, playing: this.playing() };
  });

  readonly currentTrack = computed(() => {
    if (!this.loaded()) return -1;
    const seconds = this.positionMs() / 1000;
    return this.selected().tracks.filter(t => t.at !== null && t.at <= seconds).length - 1;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => { this.destroyed = true; });
  }

  /** Changes the sky. If something is already playing, the new mix takes over. */
  select(mix: (typeof entries)[number]): void {
    if (mix === this.selected()) return;
    this.selected.set(mix);
    if (this.loaded()) this.play();
  }

  selectFromList(mix: (typeof entries)[number]): void {
    this.select(mix);
    this.stage().nativeElement.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  play(fromSeconds: number | null = null): void {
    const seekMs = fromSeconds === null ? null : fromSeconds * 1000;
    if (this.loaded() === this.selected() && this.widget) {
      if (seekMs !== null) {
        this.widget.seekTo(seekMs);
        this.positionMs.set(seekMs);
      }
      this.widget.play();
      return;
    }
    this.widget = null;
    this.playing.set(false);
    this.positionMs.set(seekMs ?? 0);
    this.pendingSeekMs = seekMs;
    this.loaded.set(this.selected());
  }

  playTrack(track: MixTrack): void {
    this.play(track.at);
  }

  /** Runs when the player frame has loaded. The player works alone if the API script is blocked. */
  async connect(frame: HTMLIFrameElement): Promise<void> {
    const mix = this.loaded();
    const api = await loadWidgetApi().catch(() => null);
    if (!api || this.destroyed || mix !== this.loaded()) return;
    const widget = api.Widget(frame);
    const on = (event: string, run: (e?: { currentPosition: number }) => void) =>
      widget.bind(event, e => this.zone.run(() => { if (mix === this.loaded()) run(e); }));

    on(api.Widget.Events.READY, () => { this.widget = widget; });
    on(api.Widget.Events.PLAY, () => {
      this.playing.set(true);
      // A seek sent before playback starts is ignored by the player.
      if (this.pendingSeekMs !== null) widget.seekTo(this.pendingSeekMs);
      this.pendingSeekMs = null;
    });
    on(api.Widget.Events.PAUSE, () => this.playing.set(false));
    on(api.Widget.Events.FINISH, () => this.playing.set(false));
    on(api.Widget.Events.PLAY_PROGRESS, e => {
      // Once a second is enough for the sun and the tracklist.
      if (e && Math.abs(e.currentPosition - this.positionMs()) >= 1000) this.positionMs.set(e.currentPosition);
    });
  }
}
