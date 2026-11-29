import { Component, Input, signal, ChangeDetectionStrategy } from '@angular/core';

import { RouterModule } from '@angular/router';
import { Project } from '@data/projectData';
import { CODE_CONSTANTS } from '../constants/code.constants';
import { fieldAt } from '@shared/utils/field';
import { isLogoImage } from '@shared/utils/image';

/**
 * One project in the index: a cropped screenshot, a title, one line of facts and the description.
 * The title link is stretched over the whole entry; Live and Code sit above it.
 */
@Component({
    selector: 'app-project-card',
    imports: [RouterModule],
    template: `
    <article class="card" [attr.data-field]="field">
      <div class="card-frame" [class.is-logo]="isLogo">
        @if (!imageError()) {
          <img
            [src]="project.imgUrl"
            alt=""
            (error)="imageError.set(true)"
            width="640"
            height="480"
            [attr.loading]="index < 3 ? 'eager' : 'lazy'"
            decoding="async"
            />
        } @else {
          <span class="card-missing">Image unavailable</span>
        }
      </div>

      <h3 class="card-title">
        <a [routerLink]="['/code', project.slug]" class="card-link">{{ project.title }}</a>
      </h3>
      <p class="card-meta">{{ meta }}</p>
      <p class="card-text">{{ project.description }}</p>

      @if (project.liveUrl || project.repoUrl) {
        <p class="card-actions">
          @if (project.liveUrl) {
            <a [href]="project.liveUrl" target="_blank" rel="noopener noreferrer" [attr.aria-label]="project.title + ', live site'">Live</a>
          }
          @if (project.repoUrl) {
            <a [href]="project.repoUrl" target="_blank" rel="noopener noreferrer" [attr.aria-label]="project.title + ', source code'">Code</a>
          }
        </p>
      }
    </article>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host {
      display: block;
      min-width: 0;
    }
    .card {
      position: relative;
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .card-frame {
      position: relative;
      aspect-ratio: var(--ratio, 4 / 3);
      overflow: hidden;
      background: oklch(var(--muted));
      border-bottom: 6px solid oklch(var(--foreground));
      transition: border-color var(--t-fast) var(--ease-out);
    }
    .card-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: left top;
      transition: transform var(--t-slow) var(--ease-out);
    }
    .card-frame.is-logo img {
      object-fit: contain;
      object-position: center;
      padding: 14%;
    }
    .card:hover .card-frame { border-color: oklch(var(--block)); }
    .card:hover .card-frame img { transform: scale(1.03); }
    .card-missing {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      color: oklch(var(--muted-foreground));
    }
    .card-title {
      margin: 1rem 0 0;
      font-size: var(--title, var(--step-2));
      font-weight: 800;
      font-stretch: 88%;
      letter-spacing: -0.025em;
      line-height: 1.05;
    }
    .card-link {
      color: inherit;
      text-decoration: none;
    }
    .card-link::after {
      content: '';
      position: absolute;
      inset: 0;
    }
    .card-link:focus-visible {
      outline: none;
      box-shadow: none;
    }
    .card-link:focus-visible::after {
      outline: 3px solid oklch(var(--foreground));
      outline-offset: 4px;
    }
    .card:hover .card-link {
      text-decoration: underline;
      text-decoration-thickness: 0.08em;
      text-underline-offset: 0.14em;
    }
    .card-meta {
      margin: 0.5rem 0 0;
      font-size: var(--step-0);
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .card-text {
      margin: 0.5rem 0 0;
      max-width: 52ch;
      font-family: var(--font-prose);
      font-size: 1rem;
      line-height: 1.55;
      color: oklch(var(--muted-foreground));
    }
    .card-actions {
      position: relative;
      z-index: 1;
      display: flex;
      gap: 1.25rem;
      margin: auto 0 0;
      padding-top: 0.75rem;
      font-size: var(--step-0);
      font-weight: 600;
    }
    .card-actions a {
      display: inline-block;
      padding-block: 0.35rem;
      color: inherit;
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 0.3em;
    }
    .card-actions a:hover { text-decoration-thickness: 4px; }
  `]
})
export class ProjectCardComponent {
  @Input() project!: Project;
  @Input() index = 0;

  readonly imageError = signal(false);

  get field(): string {
    return fieldAt(this.index);
  }

  get isLogo(): boolean {
    return isLogoImage(this.project.imgUrl);
  }

  get meta(): string {
    const year = this.project.updatedAt.slice(0, 4);
    const stack = this.project.details.technologies.slice(0, CODE_CONSTANTS.DISPLAY.CARD_TECH_LIMIT).join(', ');
    return stack ? year + ' · ' + stack : year;
  }
}
