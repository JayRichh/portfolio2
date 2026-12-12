import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';
import { projectData } from '@data/projectData';
import { sortProjectsByDate } from '@data/techUtils';

// WHEKO first (still being built), then the three newest other projects, each dated by its last update.
const ONGOING = 'wheko';

@Component({
  selector: 'app-quest-log',
  imports: [RouterModule],
  template: `
    <section class="recent" aria-labelledby="recent-title">
      <h2 id="recent-title" class="recent-title">Recent work</h2>

      <ol class="recent-list">
        @for (project of projects; track project.slug) {
          <li>
            <a [routerLink]="['/code', project.slug]" class="recent-link">
              <img [src]="project.imgUrl" alt="" width="160" height="90" loading="lazy" decoding="async" class="recent-art" />
              <span class="recent-name">{{ project.title }}</span>
              <span class="recent-meta" [class.ongoing]="project.slug === ongoing">
                {{ project.slug === ongoing ? 'In progress' : dated(project.updatedAt) }}
              </span>
              <span class="recent-text">{{ project.description }}</span>
            </a>
          </li>
        }
      </ol>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .recent {
      max-width: 1400px;
      margin: 0 auto;
      padding: 0 2rem 5rem;
    }
    .recent-title {
      font-size: clamp(1.75rem, 4vw, 2.5rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      margin: 0 0 1.5rem;
    }
    .recent-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 2rem 1.5rem;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    }
    .recent-link {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      color: inherit;
      text-decoration: none;
    }
    .recent-link:focus-visible {
      outline: 2px solid hsl(var(--primary));
      outline-offset: 4px;
      border-radius: 0.5rem;
    }
    .recent-art {
      width: 100%;
      height: auto;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      object-position: top;
      border-radius: 0.5rem;
      border: 1px solid hsl(var(--border));
      margin-bottom: 0.35rem;
      transition: border-color 0.2s ease-out;
    }
    .recent-link:hover .recent-art { border-color: hsl(var(--primary) / 0.5); }
    .recent-name {
      font-size: 1.2rem;
      font-weight: 600;
    }
    .recent-link:hover .recent-name { color: hsl(var(--primary-text)); }
    .recent-meta {
      font-size: 0.875rem;
      color: hsl(var(--muted-foreground));
    }
    .recent-meta.ongoing { color: hsl(var(--primary-text)); }
    .recent-text {
      color: hsl(var(--muted-foreground));
      font-size: 0.95rem;
      line-height: 1.5;
    }
    @media (max-width: 767px) {
      .recent { padding: 0 1rem 4rem; }
    }
  `]
})
export class QuestLogComponent {
  readonly ongoing = ONGOING;
  readonly projects = (() => {
    const sorted = sortProjectsByDate(projectData);
    const current = sorted.filter((p) => p.slug === ONGOING);
    return [...current, ...sorted.filter((p) => p.slug !== ONGOING).slice(0, 3)];
  })();

  dated(iso: string): string {
    return new Date(iso).toLocaleDateString('en-NZ', { month: 'short', year: 'numeric' });
  }
}
