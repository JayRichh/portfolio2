import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';
import { projectData } from '@data/projectData';
import { sortProjectsByDate } from '@data/techUtils';
import { toWebp } from '@shared/utils/webp';

// WHEKO first (still being built), then the three newest other projects, each dated by its last update.
const ONGOING = 'wheko';

@Component({
  selector: 'app-quest-log',
  imports: [RouterModule],
  template: `
    <section class="recent" aria-labelledby="recent-title">
      <div class="recent-head">
        <h2 id="recent-title" class="recent-title">Recent work</h2>
        <a routerLink="/code" class="recent-all">All projects</a>
      </div>

      <ol class="recent-list">
        @for (project of projects; track project.slug) {
          <li>
            <a [routerLink]="['/code', project.slug]" class="recent-link">
              <img [src]="toWebp(project.imgUrl)" alt="" width="160" height="90" loading="lazy" decoding="async" class="recent-art" />
              <span class="recent-name">{{ project.title }}</span>
              <span class="recent-meta" [class.ongoing]="project.slug === ongoing">
                {{ project.label }}
              </span>
              <span class="recent-text">{{ project.description }}</span>
            </a>
          </li>
        }
      </ol>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .recent {
      max-width: 1400px;
      margin: 0 auto;
      padding: 0 2rem 5rem;
    }
    .recent-head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.5rem 1.5rem;
      margin: 0 0 1.5rem;
    }
    .recent-title {
      font-size: clamp(1.75rem, 4vw, 2.5rem);
      font-weight: 700;
      line-height: 1.08;
      letter-spacing: -0.02em;
      margin: 0;
      text-wrap: balance;
    }
    .recent-all {
      font-size: 1.0625rem;
      color: hsl(var(--foreground));
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 0.2em;
    }
    .recent-all:hover { color: hsl(var(--primary-text)); }
    .recent-all:focus-visible {
      outline: 2px solid hsl(var(--ring));
      outline-offset: 3px;
      border-radius: 0.25rem;
    }
    .recent-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 2rem 1.5rem;
      align-items: start;
      grid-template-columns: 1fr;
    }
    @media (min-width: 600px) {
      .recent-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (min-width: 1100px) {
      .recent-list { grid-template-columns: repeat(5, minmax(0, 1fr)); }
      .recent-list > li:first-child { grid-column: span 2; }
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
      position: relative;
      align-self: flex-start;
      font-size: 1.2rem;
      font-weight: 600;
      transition: color 0.3s ease;
    }
    .recent-name::after {
      content: '';
      position: absolute;
      bottom: -2px;
      left: 0;
      width: 0;
      height: 2px;
      background: hsl(var(--primary));
      transition: width 0.3s ease;
    }
    .recent-link:hover .recent-name { color: hsl(var(--primary-text)); }
    .recent-link:hover .recent-name::after,
    .recent-link:focus-visible .recent-name::after { width: 100%; }
    .recent-meta {
      font-size: 0.9375rem;
      color: hsl(var(--muted-foreground));
    }
    .recent-meta.ongoing {
      align-self: flex-start;
      font-weight: 600;
      padding: 0.2rem 0.75rem;
      border-radius: 999px;
      border: 1px solid hsl(var(--border));
      color: hsl(var(--foreground));
    }
    .recent-text {
      color: hsl(var(--muted-foreground));
      font-size: 1.0625rem;
      line-height: 1.65;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 3;
      line-clamp: 3;
      overflow: hidden;
    }
    @media (max-width: 899px) {
      .recent { padding: 0 1.25rem 4rem; }
    }
    @media (prefers-reduced-motion: reduce) {
      .recent-name, .recent-name::after { transition: none; }
    }
  `]
})
export class QuestLogComponent {
  readonly ongoing = ONGOING;
  readonly toWebp = toWebp;
  readonly projects = (() => {
    const sorted = sortProjectsByDate(projectData);
    const current = sorted.filter((p) => p.slug === ONGOING);
    return [...current, ...sorted.filter((p) => p.slug !== ONGOING).slice(0, 3)].map((p) => ({
      ...p,
      label: p.slug === ONGOING
        ? 'In progress'
        : new Date(p.updatedAt).toLocaleDateString('en-NZ', { month: 'short', year: 'numeric' }),
    }));
  })();
}
