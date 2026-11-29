import { Component, Input, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';

import { ChallengeDetail } from '@data/projectData';

@Component({
    selector: 'app-project-challenges',
    imports: [],
    template: `
    @if (challenges?.length) {
      <section class="challenges" id="challenges">
        <h2 class="section-title">Challenges</h2>
        <ul class="challenge-list">
          @for (challenge of challenges; track challenge) {
            <li class="challenge-item">
              <h3 class="challenge-title">{{ challenge.title }}</h3>
              <div class="challenge-body">
                <p class="challenge-text">{{ challenge.text }}</p>
                @if (challenge.image) {
                  <button type="button" class="challenge-image" (click)="imageClick.emit(challenge.image)" [attr.aria-label]="'Open image: ' + challenge.title">
                    <img [src]="challenge.image" [alt]="challenge.title" width="1600" height="1000" loading="lazy" decoding="async" />
                  </button>
                }
              </div>
            </li>
          }
        </ul>
      </section>
    }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: block; }
    .challenges { padding-bottom: var(--section); }
    .section-title {
      margin: 0 0 clamp(1rem, 2vw, 1.5rem);
      padding-top: 1rem;
      border-top: 2px solid oklch(var(--foreground));
      font-size: var(--step-3);
      font-weight: 800;
      font-stretch: 85%;
      letter-spacing: -0.03em;
    }
    .challenge-list {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .challenge-item {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 0.5rem var(--gap);
      padding-block: 1.5rem;
      border-top: 1px solid oklch(var(--foreground) / 0.25);
    }
    .challenge-item:first-child { border-top: 0; }
    .challenge-title {
      margin: 0;
      font-size: var(--step-2);
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.1;
    }
    .challenge-text {
      margin: 0;
      max-width: 60ch;
      font-family: var(--font-prose);
      font-size: 1.0625rem;
      line-height: 1.65;
      color: oklch(var(--muted-foreground));
    }
    .challenge-image {
      display: block;
      width: 100%;
      max-width: 44rem;
      margin: 1.25rem 0 0;
      padding: 0;
      border: 0;
      aspect-ratio: 16 / 10;
      overflow: hidden;
      background: oklch(var(--muted));
      cursor: zoom-in;
    }
    .challenge-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: left top;
    }
    @media (min-width: 768px) {
      .challenge-item {
        grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
      }
    }
  `]
})
export class ProjectChallengesComponent {
  @Input() challenges: readonly ChallengeDetail[] = [];
  @Output() imageClick = new EventEmitter<string>();
}
