import { Component, DestroyRef, OnDestroy, OnInit, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ActivatedRoute, NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs';
import { projectData, Project } from '@data/projectData';
import { ProjectDetailViewComponent } from '@shared/components/feature/project-detail/project-detail-view.component';
import { MetaService } from '@core/services/meta.service';
import { JsonLdService } from '@core/services/json-ld.service';
import { SITE_URL } from '@core/site-url';
import { fieldFor } from '@shared/utils/field';
import { NotFoundComponent } from '../../../not-found/not-found.component';

@Component({
    selector: 'app-project-detail-page',
    imports: [RouterModule, ProjectDetailViewComponent, NotFoundComponent],
    template: `
    @if (project(); as p) {
      <article class="case" [attr.data-field]="field()">
        <div class="case-crumbs field">
          <nav class="wrap crumbs" aria-label="Breadcrumb">
            <a routerLink="/">Home</a>
            <span aria-hidden="true">/</span>
            <a routerLink="/code">Projects</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{{ p.title }}</span>
          </nav>
        </div>

        <app-project-detail-view [project]="p" mode="page" />

        @if (next(); as n) {
          <a [routerLink]="['/code', n.slug]" class="next field" [attr.data-field]="nextField()">
            <span class="wrap next-inner">
              <span class="next-label">Next project</span>
              <span class="next-title">
                {{ n.title }}
                <svg class="next-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7"/></svg>
              </span>
              <span class="next-text">{{ n.description }}</span>
            </span>
          </a>
        }
      </article>
    } @else {
      <app-not-found />
    }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: block; }
    .case {
      min-height: 100vh;
      padding-top: var(--header-h);
      background: oklch(var(--background));
    }
    .crumbs {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      padding-top: clamp(1rem, 2vw, 1.75rem);
      font-size: var(--step-0);
    }
    .crumbs a {
      color: inherit;
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 0.3em;
    }
    .crumbs a:hover { text-decoration-thickness: 3px; }
    .crumbs [aria-current] { font-weight: 700; }

    .next {
      display: block;
      text-decoration: none;
    }
    .next-inner {
      display: grid;
      gap: 0.75rem;
      padding-block: clamp(3rem, 8vw, 7rem);
    }
    .next-label {
      font-size: var(--step-1);
      font-weight: 600;
    }
    .next-title {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.25em;
      font-family: var(--font-display);
      font-size: var(--step-5);
      font-weight: 800;
      font-stretch: 84%;
      line-height: 0.92;
      letter-spacing: -0.02em;
    }
    .next-arrow {
      width: 0.7em;
      height: 0.7em;
      flex: none;
      transition: transform var(--t-mid) var(--ease-out);
    }
    .next:hover .next-arrow { transform: translateX(0.2em); }
    .next-text {
      max-width: 44ch;
      font-family: var(--font-prose);
      font-size: var(--step-1);
      line-height: 1.5;
    }
    .next:focus-visible {
      outline-offset: -6px;
    }
  `]
})
export class ProjectDetailPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly metaService = inject(MetaService);
  private readonly jsonLd = inject(JsonLdService);

  readonly project = signal<Project | null>(null);
  readonly field = computed(() => fieldFor(this.project()?.slug ?? ''));

  /** The project after this one in projectData, wrapping at the end. */
  readonly next = computed<Project | null>(() => {
    const current = this.project();
    if (!current) return null;
    const index = projectData.findIndex(p => p.slug === current.slug);
    return projectData[(index + 1) % projectData.length] ?? null;
  });
  readonly nextField = computed(() => fieldFor(this.next()?.slug ?? ''));

  ngOnInit(): void {
    this.load(this.route.snapshot.paramMap.get('slug'));
    // The route is reused when moving from one project to the next. The title strategy
    // resets the metadata synchronously right after NavigationEnd, so the project loads
    // one microtask later and its title and description win.
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => queueMicrotask(() => this.load(this.route.snapshot.paramMap.get('slug'))));
  }

  private load(slug: string | null): void {
    const found = projectData.find(p => p.slug === slug) ?? null;
    this.project.set(found);

    if (found) {
      const canonical = `/code/${found.slug}`;
      this.metaService.updatePageMetadata({
        title: found.title,
        description: found.description,
        ogTitle: `${found.title} | Jayden Richardson`,
        ogDescription: found.description,
        ogImage: found.imgUrl.startsWith('http') ? found.imgUrl : `${SITE_URL}${found.imgUrl}`,
        ogType: 'article',
        canonical
      });
      this.jsonLd.setBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Projects', url: '/code' },
        { name: found.title, url: canonical }
      ]);
      this.jsonLd.setCreativeWork(found, canonical);
    } else {
      this.jsonLd.clear('ld-creativework');
      this.metaService.updatePageMetadata({
        title: 'Project Not Found',
        description: 'The project you are looking for does not exist or may have been moved.',
        noindex: true
      });
    }
  }

  ngOnDestroy(): void {
    this.jsonLd.clear('ld-creativework');
  }
}
