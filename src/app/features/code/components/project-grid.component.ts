import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Project } from '@data/projectData';
import { ProjectCardComponent } from './project-card.component';

@Component({
  selector: 'app-project-grid',
  imports: [ProjectCardComponent],
  template: `
    <div class="grid">
      @for (project of projects(); track project.slug) {
        <app-project-card
          [project]="project"
          [selected]="selected()"
          [priority]="$index < 4"
          [lead]="$first && !selected().length"
        />
      } @empty {
        <div class="none">
          <h2>No project uses {{ selected().join(' and ') }}</h2>
          <button type="button" (click)="cleared.emit()">Show all projects</button>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }

    .grid { display: grid; gap: 0.75rem; }

    .none { grid-column: 1 / -1; padding: 4rem 0; }
    .none h2 { margin: 0 0 1rem; font-size: 1.5rem; }
    .none button {
      min-height: 2.75rem;
      padding: 0 1.25rem;
      border-radius: var(--radius);
      background: hsl(var(--primary));
      color: hsl(var(--primary-foreground));
      font-weight: 600;
    }

    @media (min-width: 640px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; } }
    @media (min-width: 1024px) { .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (min-width: 1536px) { .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectGridComponent {
  readonly projects = input.required<readonly Project[]>();
  readonly selected = input.required<readonly string[]>();
  readonly cleared = output<void>();
}
