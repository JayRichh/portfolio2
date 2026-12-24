import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Project } from '@data/projectData';
import { universalRelaxation } from '@data/techUtils';
import { CARD_SIZES, cardSrcset, LEAD_CARD_SIZES, toWebp } from '@shared/utils/webp';

const TECH_SHOWN = 4;

@Component({
  selector: 'app-project-card',
  imports: [RouterModule, DatePipe],
  template: `
    <article class="card">
      <div class="art">
        @if (failed()) {
          <span class="no-art">Image unavailable</span>
        } @else {
          <img
            [attr.loading]="priority() ? 'eager' : 'lazy'"
            [attr.fetchpriority]="lead() ? 'high' : null"
            [attr.sizes]="lead() ? leadSizes : cardSizes"
            [attr.srcset]="srcset()"
            [src]="src()"
            [class.contain]="project().imgFit === 'contain'"
            alt=""
            width="640"
            height="360"
            decoding="async"
            (error)="failed.set(true)"
          />
        }
      </div>

      <div class="body">
        <h2><a class="title" [routerLink]="['/code', project().slug]">{{ project().title }}</a></h2>
        <p class="text">{{ project().description }}</p>
        <ul class="tech" aria-label="Built with">
          @for (tech of techs(); track tech.name) {
            <li [class.match]="tech.match">{{ tech.name }}</li>
          }
          @if (more() > 0) { <li>+{{ more() }}</li> }
        </ul>
        <div class="foot">
          <time [attr.datetime]="project().updatedAt">{{ project().updatedAt | date: 'MMM y' }}</time>
          @if (project().liveUrl) {
            <a [href]="project().liveUrl" target="_blank" rel="noopener noreferrer" [attr.aria-label]="'Live site: ' + project().title">Live site</a>
          }
          @if (project().repoUrl) {
            <a [href]="project().repoUrl" target="_blank" rel="noopener noreferrer" [attr.aria-label]="'Code: ' + project().title">Code</a>
          }
        </div>
      </div>
    </article>
  `,
  styles: [`
    :host { display: block; min-width: 0; }

    .card {
      position: relative;
      display: grid;
      grid-template-columns: 6.5rem minmax(0, 1fr);
      height: 100%;
      overflow: hidden;
      border: 1px solid hsl(var(--border));
      border-radius: var(--radius);
      background: hsl(var(--card));
      transition: border-color 0.2s ease-out, box-shadow 0.2s ease-out;
    }
    .card:hover { border-color: hsl(var(--primary) / 0.6); box-shadow: 0 6px 18px rgb(0 0 0 / 0.08); }
    .card:has(.title:focus-visible) { outline: 2px solid hsl(var(--ring)); outline-offset: 3px; }

    .art { position: relative; overflow: hidden; background: hsl(var(--muted)); }
    .art img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
    .art .contain { object-fit: contain; object-position: center; padding: 8%; background: #fff; }
    .no-art {
      display: grid;
      height: 100%;
      place-items: center;
      padding: 0.5rem;
      color: hsl(var(--muted-foreground));
      font-size: 0.875rem;
      text-align: center;
    }

    .body { display: flex; flex-direction: column; min-width: 0; padding: 0.85rem 1rem 0.35rem; }

    h2 { margin: 0; font-size: 1.125rem; font-weight: 600; line-height: 1.3; }
    /* The title link covers the card, so the whole card is one target with one name. */
    .title::after { content: ''; position: absolute; inset: 0; }
    .title:focus-visible { box-shadow: none; }
    .card:hover .title { color: hsl(var(--primary-text)); }

    .text {
      display: -webkit-box;
      margin: 0.3rem 0 0;
      overflow: hidden;
      color: hsl(var(--muted-foreground));
      line-height: 1.5;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
    }

    .tech {
      display: none;
      flex-wrap: wrap;
      gap: 0.15rem 0.9rem;
      margin: 0.75rem 0 0;
      padding: 0;
      list-style: none;
      font-size: 0.9375rem;
      font-weight: 500;
    }
    .tech .match { color: hsl(var(--primary-text)); font-weight: 700; }

    .foot {
      display: flex;
      align-items: center;
      gap: 0 1.25rem;
      min-height: 2.75rem;
      margin-top: auto;
      font-size: 0.9375rem;
    }
    .foot time { margin-right: auto; color: hsl(var(--muted-foreground)); }
    .foot a {
      position: relative;
      z-index: 1;
      display: inline-flex;
      align-items: center;
      min-height: 2.75rem;
      font-weight: 600;
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 0.25em;
    }
    .foot a:hover { color: hsl(var(--primary-text)); text-decoration-thickness: 2px; }

    @media (min-width: 640px) {
      .card { grid-template-columns: none; grid-template-rows: auto 1fr; }
      .art { aspect-ratio: 16 / 9; }
      .body { padding: 1.1rem 1.25rem 0.5rem; }
      h2 { font-size: 1.25rem; }
      .tech { display: flex; }
      .foot { padding-top: 0.4rem; }
    }

    /* The first project takes two columns. */
    :host(.lead) .card { grid-template-columns: none; }
    :host(.lead) .art { aspect-ratio: 16 / 9; }
    :host(.lead) .tech { display: flex; }
    @media (min-width: 640px) {
      :host(.lead) { grid-column: span 2; }
      :host(.lead) .card { grid-template: 1fr / minmax(0, 1.45fr) minmax(0, 1fr); }
      :host(.lead) .art { aspect-ratio: auto; min-height: 19rem; }
      :host(.lead) .art img { position: absolute; inset: 0; object-position: center; }
      :host(.lead) .body { padding: 1.75rem 1.75rem 0.9rem; }
      :host(.lead) h2 { font-size: clamp(1.75rem, 3vw, 2.5rem); font-weight: 700; letter-spacing: -0.02em; line-height: 1.1; }
      :host(.lead) .text { margin-top: 0.75rem; font-size: 1.0625rem; -webkit-line-clamp: 5; line-clamp: 5; }
    }

    @media (prefers-reduced-motion: reduce) { .card { transition: none; } }
  `],
  host: { '[class.lead]': 'lead()' },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectCardComponent {
  readonly project = input.required<Project>();
  readonly selected = input<readonly string[]>([]);
  readonly priority = input(false);
  readonly lead = input(false);

  readonly failed = signal(false);
  readonly cardSizes = CARD_SIZES;
  readonly leadSizes = LEAD_CARD_SIZES;
  readonly src = computed(() => toWebp(this.project().imgUrl));
  readonly srcset = computed(() => cardSrcset(this.project().imgUrl));

  /** Filtered technologies come first, so a match is always visible on the card. */
  readonly techs = computed(() => this.project().details.technologies
    .map(name => ({ name, match: this.selected().includes(universalRelaxation(name)) }))
    .sort((a, b) => Number(b.match) - Number(a.match))
    .slice(0, TECH_SHOWN));
  readonly more = computed(() => this.project().details.technologies.length - this.techs().length);
}
