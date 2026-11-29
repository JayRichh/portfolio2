import { Component, signal, OnInit, OnDestroy, inject, ChangeDetectionStrategy } from '@angular/core';

import { projectData } from '@data/projectData';
import { JsonLdService } from '@core/services/json-ld.service';
import { ProjectService } from '../../../../core/services/project.service';
import { FilterSectionComponent } from '../../components/filter-section.component';
import { ProjectGridComponent } from '../../components/project-grid.component';
import { CODE_CONSTANTS } from '../../constants/code.constants';

@Component({
    selector: 'app-code-page',
    imports: [
    FilterSectionComponent,
    ProjectGridComponent
],
    template: `
    <div class="projects">
      <header class="wrap projects-head">
        <h1 class="projects-title">Projects</h1>
        <div class="projects-intro">
          <p class="projects-lede">
            {{ projectCount }} projects across Angular, React, Vue, Next.js and .NET. Filter by stack or sort by date.
          </p>
          <p class="projects-links">
            <a [href]="CODE_CONSTANTS.EXTERNAL_LINKS.GITHUB" target="_blank" rel="noopener noreferrer" class="link-arrow">GitHub</a>
            <a [href]="CODE_CONSTANTS.EXTERNAL_LINKS.CODEPEN" target="_blank" rel="noopener noreferrer" class="link-arrow">CodePen</a>
          </p>
        </div>
      </header>

      <div class="wrap projects-body">
        <app-filter-section
          [selectedTech]="selectedTech()"
          [isDropdownOpen]="isDropdownOpen()"
          [sortByRecent]="sortByRecent()"
          (toggleTech)="toggleTechFilter($event)"
          (dropdownOpenChange)="setDropdownOpen($event)"
          (sortChange)="setSortByRecent($event)"
        />

        <app-project-grid [filteredProjects]="filteredProjects()" />
      </div>
    </div>
  `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: block; }
    .projects {
      min-height: 100vh;
      padding-top: var(--header-h);
      padding-bottom: var(--section);
      background: oklch(var(--background));
    }
    .projects-head {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 1.5rem var(--gap);
      padding-block: clamp(2.5rem, 8vw, 7rem) clamp(2rem, 5vw, 4rem);
    }
    .projects-title {
      margin: 0;
      font-size: clamp(3.5rem, 1rem + 11vw, 11rem);
      font-weight: 800;
      font-stretch: 82%;
      line-height: 0.88;
      letter-spacing: -0.03em;
    }
    .projects-lede {
      margin: 0;
      max-width: 34ch;
      font-family: var(--font-prose);
      font-size: var(--step-1);
      line-height: 1.5;
    }
    .projects-links {
      display: flex;
      gap: 1.5rem;
      margin: 1.25rem 0 0;
    }
    @media (min-width: 1024px) {
      .projects-head {
        grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
        align-items: end;
      }
    }
  `]
})
export class CodePageComponent implements OnInit, OnDestroy {
  readonly CODE_CONSTANTS = CODE_CONSTANTS;
  readonly projectCount = projectData.length;

  readonly projectService = inject(ProjectService);
  private readonly jsonLd = inject(JsonLdService);

  readonly selectedTech = this.projectService.selectedTech;
  readonly isDropdownOpen = signal(false);
  readonly sortByRecent = this.projectService.sortByRecent;

  readonly filteredProjects = this.projectService.filteredProjects;

  ngOnInit(): void {
    this.jsonLd.setItemList(projectData);
    this.projectService.loadState();
  }

  ngOnDestroy(): void {
    this.jsonLd.clear('ld-itemlist');
  }

  toggleTechFilter(tech: string): void {
    const current = this.selectedTech();
    if (current.includes(tech)) {
      this.projectService.setSelectedTech(current.filter(t => t !== tech));
    } else {
      this.projectService.setSelectedTech([...current, tech]);
    }
  }

  setDropdownOpen(isOpen: boolean): void {
    this.isDropdownOpen.set(isOpen);
  }

  setSortByRecent(sort: boolean): void {
    this.projectService.setSortByRecent(sort);
  }
}
