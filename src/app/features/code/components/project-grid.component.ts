import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

import { Project } from '@data/projectData';
import { ProjectCardComponent } from './project-card.component';

/**
 * The project index. Twelve columns. From 1024px every fifth entry runs eight columns wide with a
 * portrait crop beside it, then three across: a rhythm instead of a uniform card grid.
 */
@Component({
    selector: 'app-project-grid',
    imports: [ProjectCardComponent],
    template: `
    @if (filteredProjects.length === 0) {
      <div class="empty">
        <h2 class="empty-title">No projects match those filters</h2>
        <p class="empty-text">Clear a filter to see more.</p>
      </div>
    } @else {
      <div class="grid">
        @for (project of filteredProjects; track project.slug; let i = $index) {
          <app-project-card
            [project]="project"
            [index]="i"
            [class.is-wide]="i % 5 === 0"
            [class.is-beside]="i % 5 === 1"
            />
        }
      </div>
    }
    `,
    styles: [`
    :host {
      display: block;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(12, minmax(0, 1fr));
      gap: clamp(2.5rem, 5vw, 4.5rem) var(--gap);
      align-items: start;
    }
    app-project-card {
      grid-column: span 12;
      --ratio: 16 / 10;
    }
    .empty {
      padding-block: clamp(3rem, 8vw, 6rem);
      border-top: 2px solid oklch(var(--foreground));
    }
    .empty-title {
      margin: 0;
      font-size: var(--step-3);
    }
    .empty-text {
      margin: 0.75rem 0 0;
      font-family: var(--font-prose);
      font-size: var(--step-1);
      color: oklch(var(--muted-foreground));
    }
    @media (min-width: 640px) {
      app-project-card {
        grid-column: span 6;
        --ratio: 4 / 3;
      }
    }
    @media (min-width: 1024px) {
      app-project-card {
        grid-column: span 4;
      }
      app-project-card.is-wide {
        grid-column: span 8;
        --ratio: 16 / 9;
        --title: var(--step-3);
      }
      app-project-card.is-beside {
        --ratio: 8 / 9;
      }
    }
  `],
    changeDetection: ChangeDetectionStrategy.Eager
})
export class ProjectGridComponent {
  @Input() filteredProjects: Project[] = [];
}
