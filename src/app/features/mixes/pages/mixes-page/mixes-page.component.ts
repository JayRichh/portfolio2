import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { prefersReducedMotion } from '@shared/utils/prefers-reduced-motion';
import { entries, MixEntry, MixStageComponent } from '../../components/mix-stage/mix-stage.component';
import { formatTime } from '../../mix-parse';

@Component({
  selector: 'app-mixes-page',
  imports: [DatePipe, MixStageComponent],
  templateUrl: './mixes-page.component.html',
  styleUrl: './mixes-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MixesPageComponent {
  private readonly stage = viewChild.required(MixStageComponent);
  private readonly stageElement = viewChild.required(MixStageComponent, { read: ElementRef<HTMLElement> });

  readonly entries = entries;
  readonly formatTime = formatTime;

  constructor() {
    const slug = inject(ActivatedRoute).snapshot.queryParamMap.get('mix');
    const mix = entries.find(m => m.slug === slug);
    // After the first render, because the prerendered page always shows the newest mix.
    if (mix) afterNextRender(() => this.stage().select(mix));
  }

  selectFromList(mix: MixEntry): void {
    this.stage().select(mix);
    this.stageElement().nativeElement.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }
}
