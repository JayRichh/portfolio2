import { Component, Input, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';

import { LearningDetail } from '@data/projectData';

@Component({
    selector: 'app-project-learnings',
    imports: [],
    template: `
    @if (learnings?.length) {
      <section class="learnings" id="learnings">
        <h2 class="section-title">Learnings</h2>
        <div class="learning-grid">
          @for (learning of learnings; track learning) {
            <article class="learning">
              <h3 class="learning-title">{{ learning.title }}</h3>
              <ul class="learning-points">
                @for (point of learning.points; track point) {
                  <li>
                    {{ point.text }}
                    @if (point.image) {
                      <button
                        type="button"
                        class="point-image-trigger"
                        (click)="imageClick.emit(point.image!)"
                        [attr.aria-label]="'Open image for ' + point.text"
                        >
                        View image
                      </button>
                    }
                  </li>
                }
              </ul>
            </article>
          }
        </div>
      </section>
    }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: block; }
    .learnings { padding-bottom: var(--section); }
    .section-title {
      margin: 0 0 clamp(1.5rem, 3vw, 2.5rem);
      padding-top: 1rem;
      border-top: 2px solid oklch(var(--foreground));
      font-size: var(--step-3);
      font-weight: 800;
      font-stretch: 85%;
      letter-spacing: -0.03em;
    }
    .learning-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 2.5rem var(--gap);
    }
    .learning-title {
      margin: 0 0 0.9rem;
      font-size: var(--step-2);
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.1;
    }
    .learning-points {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 0.7rem;
      font-family: var(--font-prose);
      font-size: 1.0625rem;
      line-height: 1.6;
      color: oklch(var(--muted-foreground));
    }
    .learning-points li {
      position: relative;
      padding-left: 1.4rem;
      max-width: 58ch;
    }
    .learning-points li::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0.55em;
      width: 0.55rem;
      height: 0.55rem;
      background: oklch(var(--flame));
    }
    .point-image-trigger {
      margin-left: 0.4rem;
      padding: 0;
      border: 0;
      background: none;
      font: inherit;
      font-family: var(--font-sans);
      font-size: var(--step-0);
      font-weight: 600;
      color: oklch(var(--foreground));
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 0.3em;
      cursor: pointer;
    }
    @media (min-width: 768px) {
      .learning-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `]
})
export class ProjectLearningsComponent {
  @Input() learnings: readonly LearningDetail[] = [];
  @Output() imageClick = new EventEmitter<string>();
}
