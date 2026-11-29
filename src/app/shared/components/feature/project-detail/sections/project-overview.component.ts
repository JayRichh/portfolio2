import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

import { Project } from '@data/projectData';
import { TechBadgeComponent } from '@features/code/components/tech-badge.component';

@Component({
    selector: 'app-project-overview',
    imports: [TechBadgeComponent],
    template: `
    @if (project) {
      <section class="project-overview" id="overview">
        <p class="lede">{{ project.details.description }}</p>
        <ul class="tech-row" aria-label="Technologies">
          @for (tech of project.details.technologies; track tech) {
            <li>
              <app-tech-badge [tech]="tech" [isClickable]="false" />
            </li>
          }
        </ul>
      </section>
    }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: block; }
    .project-overview {
      display: flex;
      flex-direction: column;
      gap: 2rem;
      padding-bottom: var(--section);
    }
    .lede {
      margin: 0;
      max-width: 34em;
      font-family: var(--font-prose);
      font-size: var(--step-2);
      line-height: 1.42;
      color: oklch(var(--foreground));
      text-wrap: pretty;
    }
    .tech-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
  `]
})
export class ProjectOverviewComponent {
  @Input() project: Project | null = null;
}
