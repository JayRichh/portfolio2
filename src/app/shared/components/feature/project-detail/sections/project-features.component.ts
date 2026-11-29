import { Component, Input, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';

import { FeatureDetail } from '@data/projectData';

@Component({
    selector: 'app-project-features',
    imports: [],
    template: `
    @if (features?.length) {
      <section class="features" id="features">
        <h2 class="section-title">Key features</h2>
        <ul class="feature-list">
          @for (feature of features; track feature; let i = $index) {
            <li class="feature-row" [class.has-media]="!!feature.image" [class.reverse]="i % 2 === 1">
              <div class="feature-text">
                <h3 class="feature-title">{{ feature.title }}</h3>
                <p class="feature-body">{{ feature.text }}</p>
              </div>
              @if (feature.image) {
                <button type="button" class="feature-media" (click)="imageClick.emit(feature.image)" [attr.aria-label]="'Open image: ' + feature.title">
                  <img [src]="feature.image" [alt]="feature.title" width="1600" height="1000" loading="lazy" decoding="async" />
                </button>
              }
            </li>
          }
        </ul>
      </section>
    }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: block; }
    .features { padding-bottom: var(--section); }
    .section-title {
      margin: 0 0 clamp(1.5rem, 3vw, 2.5rem);
      padding-top: 1rem;
      border-top: 2px solid oklch(var(--foreground));
      font-size: var(--step-3);
      font-weight: 800;
      font-stretch: 85%;
      letter-spacing: -0.03em;
    }
    .feature-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: clamp(2.5rem, 6vw, 5rem);
    }
    .feature-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 1.25rem var(--gap);
      align-items: start;
    }
    .feature-title {
      margin: 0;
      font-size: var(--step-2);
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.1;
    }
    .feature-body {
      margin: 0.75rem 0 0;
      max-width: 60ch;
      font-family: var(--font-prose);
      font-size: 1.0625rem;
      line-height: 1.65;
      color: oklch(var(--muted-foreground));
    }
    .feature-media {
      display: block;
      width: 100%;
      margin: 0;
      padding: 0;
      border: 0;
      aspect-ratio: 16 / 10;
      overflow: hidden;
      background: oklch(var(--muted));
      cursor: zoom-in;
    }
    .feature-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: left top;
      transition: transform var(--t-slow) var(--ease-out);
    }
    .feature-media:hover img { transform: scale(1.03); }
    @media (min-width: 768px) {
      .feature-row.has-media {
        grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
      }
      .feature-row.has-media.reverse {
        grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
      }
      .feature-row.reverse .feature-text { order: 2; }
      .feature-row.reverse .feature-media { order: 1; }
      .feature-row:not(.has-media) {
        grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
      }
      .feature-row:not(.has-media) .feature-text { display: contents; }
      .feature-row:not(.has-media) .feature-body { margin-top: 0; }
    }
  `]
})
export class ProjectFeaturesComponent {
  @Input() features: readonly FeatureDetail[] = [];
  @Output() imageClick = new EventEmitter<string>();
}
