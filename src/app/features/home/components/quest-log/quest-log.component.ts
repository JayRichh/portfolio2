import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';
import { projectData, Project } from '@data/projectData';
import { sortProjectsByDate } from '@data/techUtils';
import { fieldFor } from '@shared/utils/field';

// WHEKO first (still being built), then the three newest other projects, each dated by its last update.
// The first two get a full-width field each; the rest sit two-up below.
const ONGOING = 'wheko';
const FEATURED = 2;

@Component({
  selector: 'app-quest-log',
  imports: [RouterModule],
  template: `
    <section class="recent" aria-labelledby="recent-title">
      <div class="wrap">
        <h2 id="recent-title" class="recent-title">Recent work</h2>
      </div>

      @for (project of featured; track project.slug; let i = $index) {
        <article class="panel field" [attr.data-field]="field(project)" [class.flip]="i % 2 === 1">
          <div class="panel-copy">
            <h3 class="panel-title">
              <a [routerLink]="['/code', project.slug]">{{ project.title }}</a>
            </h3>
            <p class="panel-meta">{{ meta(project) }}</p>
            <p class="panel-text">{{ project.description }}</p>
            <a [routerLink]="['/code', project.slug]" class="btn" [attr.aria-label]="'Read the ' + project.title + ' case study'">
              Read the case study
              <svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7"/></svg>
            </a>
          </div>
          <a [routerLink]="['/code', project.slug]" class="panel-art" tabindex="-1" aria-hidden="true">
            <img [src]="project.imgUrl" alt="" width="1600" height="900" loading="lazy" decoding="async" />
          </a>
        </article>
      }

      <ol class="recent-list wrap">
        @for (project of rest; track project.slug) {
          <li class="recent-item">
            <a [routerLink]="['/code', project.slug]" class="recent-link">
              <span class="recent-frame">
                <img [src]="project.imgUrl" alt="" width="640" height="400" loading="lazy" decoding="async" class="recent-art" />
              </span>
              <span class="recent-name">{{ project.title }}</span>
              <span class="recent-meta">{{ meta(project) }}</span>
              <span class="recent-text">{{ project.description }}</span>
            </a>
          </li>
        }
      </ol>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    :host { display: block; }
    .recent { padding-top: var(--section); }
    .recent-title {
      margin: 0 0 clamp(1.5rem, 4vw, 3rem);
      font-size: var(--step-4);
      font-weight: 800;
      font-stretch: 85%;
      letter-spacing: -0.03em;
    }

    .panel {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
    .panel-art {
      display: block;
      order: -1;
      aspect-ratio: 4 / 3;
      overflow: hidden;
    }
    .panel-art img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: left top;
      transition: transform var(--t-slow) var(--ease-out);
    }
    .panel:hover .panel-art img { transform: scale(1.025); }
    .panel-copy {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;
      padding: clamp(2rem, 6vw, 5rem) var(--gutter) clamp(2.5rem, 7vw, 5rem);
    }
    .panel-title {
      margin: 0;
      font-size: var(--step-5);
      font-weight: 800;
      font-stretch: 84%;
      line-height: 0.92;
      letter-spacing: -0.02em;
    }
    .panel-title a { color: inherit; text-decoration: none; }
    .panel-title a:hover { text-decoration: underline; text-decoration-thickness: 0.06em; text-underline-offset: 0.12em; }
    .panel-meta {
      margin: 1rem 0 0;
      font-size: var(--step-0);
      font-weight: 600;
    }
    .panel-text {
      margin: 1rem 0 2rem;
      max-width: 40ch;
      font-family: var(--font-prose);
      font-size: clamp(1.0625rem, 0.95rem + 0.5vw, 1.375rem);
      line-height: 1.5;
    }

    .recent-list {
      list-style: none;
      padding: 0;
      margin-top: var(--section);
      display: grid;
      gap: clamp(2.5rem, 5vw, 4rem) var(--gap);
      grid-template-columns: minmax(0, 1fr);
    }
    .recent-link {
      display: grid;
      gap: 0.35rem;
      color: inherit;
      text-decoration: none;
    }
    .recent-frame {
      display: block;
      aspect-ratio: 16 / 10;
      overflow: hidden;
      margin-bottom: 0.9rem;
      background: oklch(var(--muted));
      border-bottom: 6px solid oklch(var(--foreground));
      transition: border-color var(--t-fast) var(--ease-out);
    }
    .recent-art {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top;
      transition: transform var(--t-slow) var(--ease-out);
    }
    .recent-link:hover .recent-art { transform: scale(1.03); }
    .recent-link:hover .recent-frame { border-color: oklch(var(--flame)); }
    .recent-name {
      font-family: var(--font-display);
      font-size: var(--step-3);
      font-weight: 800;
      font-stretch: 85%;
      letter-spacing: -0.03em;
      line-height: 1;
    }
    .recent-meta { font-size: var(--step-0); font-weight: 600; }
    .recent-text {
      max-width: 52ch;
      font-family: var(--font-prose);
      font-size: 1.0625rem;
      line-height: 1.55;
      color: oklch(var(--muted-foreground));
    }

    @media (min-width: 768px) {
      .recent-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }

    @media (min-width: 1024px) {
      .panel {
        grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
        min-height: min(86vh, 50rem);
      }
      .panel.flip { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); }
      .panel-art {
        order: 0;
        aspect-ratio: auto;
        min-height: 100%;
        border-bottom-left-radius: clamp(6rem, 14vw, 14rem);
      }
      .panel-art img { position: absolute; inset: 0; }
      .panel-art { position: relative; }
      .panel.flip .panel-art {
        order: -1;
        border-bottom-left-radius: 0;
        border-bottom-right-radius: clamp(6rem, 14vw, 14rem);
      }
      .panel-copy {
        padding-left: max(var(--gutter), calc((100vw - var(--wrap)) / 2));
        padding-right: clamp(2rem, 4vw, 5rem);
      }
      .panel.flip .panel-copy {
        padding-left: clamp(2rem, 4vw, 5rem);
        padding-right: max(var(--gutter), calc((100vw - var(--wrap)) / 2));
      }
    }
  `]
})
export class QuestLogComponent {
  private readonly projects = (() => {
    const sorted = sortProjectsByDate(projectData);
    const current = sorted.filter((p) => p.slug === ONGOING);
    return [...current, ...sorted.filter((p) => p.slug !== ONGOING).slice(0, 3)];
  })();

  readonly featured = this.projects.slice(0, FEATURED);
  readonly rest = this.projects.slice(FEATURED);

  field(project: Project): string {
    return fieldFor(project.slug);
  }

  meta(project: Project): string {
    const when = project.slug === ONGOING ? 'In progress' : this.dated(project.updatedAt);
    const stack = project.details.technologies.slice(0, 3).join(', ');
    return stack ? when + ' · ' + stack : when;
  }

  dated(iso: string): string {
    return new Date(iso).toLocaleDateString('en-NZ', { month: 'short', year: 'numeric' });
  }
}
