import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, NgZone, signal, untracked, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { mixes } from '@data/mixes.generated';
import { prefersReducedMotion } from '@shared/utils/prefers-reduced-motion';
import { MeadowComponent } from '../../components/meadow/meadow.component';
import type { MeadowScene } from '../../components/meadow/meadow.renderer';
import { formatTime, splitTitle } from '../../mix-parse';
import type { Mix, MixTrack } from '../../mix.model';
import { moodFor } from '../../moods';
import { loadWidgetApi, SoundCloudWidget, widgetApi } from '../../soundcloud-widget';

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
  /** The sky button under the pointer or focus. */
  readonly hinted = signal<(typeof entries)[number] | null>(null);
  /** The mix loaded in the SoundCloud player, or null before the first play. */
  readonly loaded = signal<Mix | null>(null);
  readonly playing = signal(false);
  readonly positionMs = signal(0);

  private readonly frame = viewChild<ElementRef<HTMLIFrameElement>>('frame');
  private widget: SoundCloudWidget | null = null;
  private started = false;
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
    effect(() => {
      const frame = this.frame()?.nativeElement;
      if (frame) untracked(() => this.connect(frame));
    });
  }

  /** Changes the sky. If something is already playing, the new mix takes over. */
  select(mix: (typeof entries)[number]): void {
    if (mix === this.selected()) return;
    this.selected.set(mix);
    if (this.loaded()) void this.play();
  }

  selectFromList(mix: (typeof entries)[number]): void {
    this.select(mix);
    this.stage().nativeElement.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  async play(fromSeconds: number | null = null): Promise<void> {
    const mix = this.selected();
    const seekMs = fromSeconds === null ? null : fromSeconds * 1000;
    if (this.loaded() === mix) {
      if (seekMs !== null) this.positionMs.set(seekMs);
      // The player ignores a seek until it has started, so hold it for the first PLAY.
      if (!this.started) this.pendingSeekMs = seekMs ?? this.pendingSeekMs;
      else if (seekMs !== null) this.widget?.seekTo(seekMs);
      this.widget?.play();
      return;
    }
    this.pendingSeekMs = seekMs;
    // The API must be listening before the player frame exists, or its ready message is lost.
    // If the API is blocked or slow, the player still works on its own.
    await loadWidgetApi().catch(() => null);
    if (this.destroyed || mix !== this.selected()) return;
    this.widget = null;
    this.started = false;
    this.playing.set(false);
    this.positionMs.set(this.pendingSeekMs ?? 0);
    this.loaded.set(mix);
  }

  playTrack(track: MixTrack): void {
    void this.play(track.at);
  }

  private connect(frame: HTMLIFrameElement): void {
    // Play removes its own button, so hand keyboard focus to the player that replaced it.
    if (document.activeElement === document.body) frame.focus({ preventScroll: true });
    const mix = this.loaded();
    const api = widgetApi();
    if (!api) return;
    const widget = api.Widget(frame);
    const on = (event: string, run: (e?: { currentPosition: number }) => void) =>
      widget.bind(event, e => this.zone.run(() => { if (!this.destroyed && mix === this.loaded()) run(e); }));

    on(api.Widget.Events.READY, () => { this.widget = widget; });
    on(api.Widget.Events.PLAY, () => {
      this.playing.set(true);
      this.started = true;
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
