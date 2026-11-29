import { Component, Input, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';

import { Project } from '@data/projectData';
import { fieldFor } from '@shared/utils/field';
import { isLogoImage } from '@shared/utils/image';

/**
 * Case study opener: the project name at display size on its field, the facts beside it,
 * and the lead screenshot hanging off the bottom edge of the field.
 */
@Component({
    selector: 'app-project-hero',
    imports: [],
    template: `
    @if (project) {
      <header class="project-hero" [attr.data-field]="field">
        <div class="wrap hero-inner">
          <div class="hero-copy">
            <h1 class="hero-title">
              <span class="hero-name">{{ name }}</span>
              @if (subtitle) {
                <span class="sr-only">: </span>
                <span class="hero-sub">{{ subtitle }}</span>
              }
            </h1>
            <p class="hero-tagline">{{ project.description }}</p>
          </div>

          <dl class="hero-facts">
            <div>
              <dt>Updated</dt>
              <dd>{{ formatDate(project.updatedAt) }}</dd>
            </div>
            <div>
              <dt>Stack</dt>
              <dd>{{ stack }}</dd>
            </div>
            @if (project.liveUrl || project.repoUrl) {
              <div>
                <dt>Links</dt>
                <dd class="hero-links">
                  @if (project.liveUrl) {
                    <a [href]="project.liveUrl" target="_blank" rel="noopener noreferrer">Live</a>
                  }
                  @if (project.repoUrl) {
                    <a [href]="project.repoUrl" target="_blank" rel="noopener noreferrer">Repository</a>
                  }
                </dd>
              </div>
            }
          </dl>
        </div>

        <div class="wrap">
          <button type="button" class="hero-media" [class.is-logo]="isLogo" (click)="imageClick.emit()" [attr.aria-label]="'Open the lead image for ' + project.title">
            <img [src]="project.imgUrl" [alt]="project.title + ' screenshot'" width="1600" height="900" loading="eager" decoding="async" />
          </button>
        </div>
      </header>
    }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: block; }
    .project-hero {
      position: relative;
      isolation: isolate;
      color: oklch(var(--on-block));
    }
    .project-hero::before {
      content: '';
      position: absolute;
      inset: 0 0 clamp(3rem, 12vw, 11rem) 0;
      z-index: -1;
      background: oklch(var(--block));
    }
    .hero-inner {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 2rem var(--gap);
      padding-block: clamp(1.5rem, 5vw, 4.5rem) clamp(2rem, 5vw, 4rem);
    }
    .hero-title {
      margin: 0;
      display: grid;
      gap: clamp(0.75rem, 1.5vw, 1.25rem);
    }
    .hero-name {
      font-size: clamp(3.25rem, 1rem + 10vw, 10rem);
      font-weight: 800;
      font-stretch: 84%;
      line-height: 0.88;
      letter-spacing: -0.02em;
      overflow-wrap: anywhere;
    }
    .hero-sub {
      max-width: 24ch;
      font-size: var(--step-3);
      font-weight: 600;
      font-stretch: 90%;
      line-height: 1.05;
      letter-spacing: -0.025em;
    }
    .hero-tagline {
      margin: clamp(1rem, 2vw, 1.75rem) 0 0;
      max-width: 44ch;
      font-family: var(--font-prose);
      font-size: clamp(1.0625rem, 0.95rem + 0.5vw, 1.375rem);
      line-height: 1.5;
    }
    .hero-facts {
      display: grid;
      align-content: end;
      gap: 0;
      margin: 0;
      font-size: var(--step-0);
    }
    .hero-facts > div {
      display: grid;
      grid-template-columns: 6rem minmax(0, 1fr);
      gap: 1rem;
      padding-block: 0.7rem;
      border-top: 1px solid oklch(var(--on-block) / 0.45);
    }
    .hero-facts dt { font-weight: 700; }
    .hero-facts dd { margin: 0; }
    .hero-links {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1.25rem;
    }
    .hero-links a {
      color: inherit;
      font-weight: 600;
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 0.3em;
    }
    .hero-links a:hover { text-decoration-thickness: 4px; }
    .hero-links a:focus-visible,
    .hero-media:focus-visible {
      outline-color: oklch(var(--on-block));
      box-shadow: 0 0 0 3px oklch(var(--block));
    }
    .hero-media {
      display: block;
      width: 100%;
      padding: 0;
      border: 0;
      aspect-ratio: 16 / 9;
      overflow: hidden;
      background: oklch(var(--muted));
      cursor: zoom-in;
    }
    .hero-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: left top;
      transition: transform var(--t-slow) var(--ease-out);
    }
    .hero-media.is-logo { aspect-ratio: 16 / 7; }
    .hero-media.is-logo img {
      object-fit: contain;
      object-position: center;
      padding: 6%;
    }
    .hero-media:hover img { transform: scale(1.02); }
    @media (min-width: 1024px) {
      .hero-inner {
        grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
      }
    }
  `]
})
export class ProjectHeroComponent {
  @Input() project: Project | null = null;
  @Output() imageClick = new EventEmitter<void>();

  get field(): string {
    return this.project ? fieldFor(this.project.slug) : 'sea';
  }

  get isLogo(): boolean {
    return !!this.project && isLogoImage(this.project.imgUrl);
  }

  /** "WHEKO - Co-op New Zealand RPG" reads as a name and a line under it. */
  get name(): string {
    return this.parts[0];
  }

  get subtitle(): string {
    return this.parts[1];
  }

  get stack(): string {
    return this.project ? this.project.details.technologies.slice(0, 4).join(', ') : '';
  }

  private get parts(): [string, string] {
    const full = this.project?.details.title ?? '';
    const at = full.indexOf(' - ');
    return at < 0 ? [full, ''] : [full.slice(0, at), full.slice(at + 3)];
  }

  formatDate(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('en-NZ', { month: 'short', year: 'numeric' });
  }
}
