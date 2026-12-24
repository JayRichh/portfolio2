import { afterNextRender, ChangeDetectionStrategy, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { projectData } from '@data/projectData';
import { JsonLdService } from '@core/services/json-ld.service';
import { ProjectService } from '@core/services/project.service';
import { FilterSectionComponent } from '../../components/filter-section.component';
import { ProjectGridComponent } from '../../components/project-grid.component';

@Component({
  selector: 'app-code-page',
  imports: [FilterSectionComponent, ProjectGridComponent],
  template: `
    <div class="page">
      <header>
        <h1>Projects</h1>
        <p>Web apps, tools and a game, built with Angular, React, Vue, Next.js, .NET and Unreal Engine.</p>
        <nav aria-label="Code elsewhere">
          <a href="https://github.com/JayRichh" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="https://codepen.io/jayrichh" target="_blank" rel="noopener noreferrer">CodePen</a>
        </nav>
      </header>

      <app-filter-section
        [facets]="service.facets()"
        [selected]="service.selectedTech()"
        [matching]="service.filteredProjects().length"
        [total]="total"
        [newestFirst]="service.sortByRecent()"
        (toggled)="service.toggleTech($event)"
        (cleared)="service.setSelectedTech([])"
        (newestFirstChange)="service.setSortByRecent($event)"
      />

      <app-project-grid
        [projects]="service.filteredProjects()"
        [selected]="service.selectedTech()"
        (cleared)="service.setSelectedTech([])"
      />
    </div>
  `,
  styles: [`
    :host { display: block; }

    .page {
      max-width: 96rem;
      min-height: 100vh;
      margin: 0 auto;
      padding: 7rem 1rem 5rem;
    }

    header {
      display: grid;
      gap: 0.5rem 3rem;
      margin-bottom: 1.25rem;
    }
    h1 {
      margin: 0;
      font-size: clamp(2.5rem, 6vw, 4rem);
      font-weight: 700;
      line-height: 1.02;
      letter-spacing: -0.03em;
    }
    header p { max-width: 60ch; margin: 0; color: hsl(var(--muted-foreground)); font-size: 1.0625rem; line-height: 1.55; }
    nav { display: flex; gap: 1.5rem; }
    nav a {
      display: inline-flex;
      align-items: center;
      min-height: 2.75rem;
      font-weight: 600;
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 0.25em;
    }
    nav a:hover { color: hsl(var(--primary-text)); }

    @media (min-width: 640px) { .page { padding-inline: 1.5rem; } }
    @media (min-width: 768px) {
      header { grid-template-columns: 1fr auto; align-items: end; }
      h1 { grid-column: 1 / -1; }
    }
    @media (min-width: 1024px) { .page { padding-inline: 2rem; } }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CodePageComponent implements OnInit, OnDestroy {
  readonly service = inject(ProjectService);
  readonly total = projectData.length;
  private readonly jsonLd = inject(JsonLdService);

  constructor() {
    // On a full page load the first render must match the prerendered page, so restore filters after it.
    if (inject(Router).navigated) this.service.loadState();
    else afterNextRender(() => this.service.loadState());
  }

  ngOnInit(): void {
    this.jsonLd.setItemList(projectData);
  }

  ngOnDestroy(): void {
    this.jsonLd.clear('ld-itemlist');
  }
}
