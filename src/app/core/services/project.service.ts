import { Injectable, signal, computed, inject } from '@angular/core';
import { projectData } from '../../data/projectData';
import { filterProjectsByTech, sortProjectsByDate, techFacets, universalRelaxation } from '../../data/techUtils';
import { BrowserPlatformService } from './browser-platform.service';

const CACHE_KEY = 'project-page-state';
const CACHE_VERSION = 1;

interface ProjectPageCache {
  selectedTech: string[];
  sortByRecent: boolean;
  version: number;
}

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private readonly platform = inject(BrowserPlatformService);

  readonly selectedTech = signal<string[]>([]);
  readonly sortByRecent = signal<boolean>(false);

  readonly filteredProjects = computed(() => {
    const projects = filterProjectsByTech(projectData, this.selectedTech());
    return this.sortByRecent() ? sortProjectsByDate(projects) : projects;
  });

  readonly facets = computed(() => techFacets(projectData, this.selectedTech()));

  setSelectedTech(tech: string[]): void {
    this.selectedTech.set(tech);
    this.saveState();
  }

  toggleTech(tech: string): void {
    const current = this.selectedTech();
    this.setSelectedTech(current.includes(tech) ? current.filter(t => t !== tech) : [...current, tech]);
  }

  setSortByRecent(value: boolean): void {
    this.sortByRecent.set(value);
    this.saveState();
  }

  /** Restores the filters from earlier in this visit, so Back from a project returns to the same list. */
  loadState(): void {
    const cached = this.platform.session.get(CACHE_KEY);
    if (!cached) return;
    try {
      const data: ProjectPageCache = JSON.parse(cached);
      if (data.version !== CACHE_VERSION) return;
      this.selectedTech.set([...new Set(data.selectedTech.map(universalRelaxation))]);
      this.sortByRecent.set(data.sortByRecent);
    } catch {
      this.platform.session.remove(CACHE_KEY);
    }
  }

  private saveState(): void {
    const cache: ProjectPageCache = {
      selectedTech: this.selectedTech(),
      sortByRecent: this.sortByRecent(),
      version: CACHE_VERSION
    };
    this.platform.session.set(CACHE_KEY, JSON.stringify(cache));
  }
}
