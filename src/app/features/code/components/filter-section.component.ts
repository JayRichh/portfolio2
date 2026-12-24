import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { techCategories } from '@data/techCategories';
import { TechFacet, universalRelaxation } from '@data/techUtils';

const ALWAYS_SHOWN = 9;

@Component({
  selector: 'app-filter-section',
  template: `
    <div class="bar" (keydown.escape)="close()">
      <div class="row" role="group" aria-label="Filter by technology">
        <button type="button" class="chip" [attr.aria-pressed]="selected().length === 0" (click)="cleared.emit()">
          All <span class="count">{{ total() }}</span>
        </button>
        @for (facet of shown(); track facet.name) {
          <button
            type="button"
            class="chip"
            [attr.aria-pressed]="isSelected(facet.name)"
            [disabled]="facet.count === 0 && !isSelected(facet.name)"
            (click)="toggleInRow(facet)"
          >
            {{ facet.name }} <span class="count">{{ facet.count }}</span>
          </button>
        }
        <button #more type="button" class="chip more" [attr.aria-expanded]="open()" aria-controls="all-tech" (click)="open.set(!open())">
          {{ open() ? 'Fewer' : 'More' }}
          <svg aria-hidden="true" [class.up]="open()" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>
      </div>

      <div id="all-tech" class="panel" [hidden]="!open()">
        @for (group of groups(); track group.name) {
          <div class="group" role="group" [attr.aria-label]="group.name">
            <span class="group-name" aria-hidden="true">{{ group.name }}</span>
            <div class="group-chips">
              @for (facet of group.facets; track facet.name) {
                <button
                  type="button"
                  class="chip"
                  [attr.aria-pressed]="isSelected(facet.name)"
                  [disabled]="facet.count === 0 && !isSelected(facet.name)"
                  (click)="toggled.emit(facet.name)"
                >
                  {{ facet.name }} <span class="count">{{ facet.count }}</span>
                </button>
              }
            </div>
          </div>
        }
      </div>
    </div>

    <div class="status">
      <p aria-live="polite">
        @if (selected().length) { {{ matching() }} of {{ total() }} projects use {{ selected().join(' and ') }} }
        @else { {{ total() }} projects }
      </p>
      <div class="order" role="group" aria-label="Order">
        <button type="button" [attr.aria-pressed]="!newestFirst()" (click)="newestFirstChange.emit(false)">Featured</button>
        <button type="button" [attr.aria-pressed]="newestFirst()" (click)="newestFirstChange.emit(true)">Newest</button>
      </div>
    </div>
  `,
  styles: [`
    /* No box of its own, so the bar can stick for the length of the page and not just this component. */
    :host { display: contents; }

    .bar {
      position: sticky;
      top: 4rem;
      z-index: 20;
      margin: 0 -1rem;
      padding: 0.6rem 1rem;
      background: hsl(var(--background));
      border-bottom: 1px solid hsl(var(--border));
    }

    .row {
      display: flex;
      gap: 0.5rem;
      margin: 0 -1rem;
      padding: 0.2rem 1rem;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .row::-webkit-scrollbar { display: none; }

    .chip {
      display: inline-flex;
      flex: none;
      align-items: center;
      gap: 0.45rem;
      min-height: 2.75rem;
      padding: 0 0.9rem;
      border: 1px solid hsl(var(--border));
      border-radius: 999px;
      background: hsl(var(--card));
      color: hsl(var(--foreground));
      font-size: 0.9375rem;
      font-weight: 500;
      white-space: nowrap;
      transition: background-color 0.2s ease-out, border-color 0.2s ease-out;
    }
    .chip:hover:not(:disabled) { border-color: hsl(var(--primary)); }
    .chip[aria-pressed='true'] {
      border-color: hsl(var(--primary));
      background: hsl(var(--primary));
      color: hsl(var(--primary-foreground));
    }
    .chip:disabled { opacity: 0.45; cursor: not-allowed; }

    .count {
      color: hsl(var(--muted-foreground));
      font-size: 0.875rem;
      font-variant-numeric: tabular-nums;
    }
    .chip[aria-pressed='true'] .count { color: inherit; }

    .more { background: transparent; }
    .more svg { transition: transform 0.2s ease-out; }
    .more .up { transform: rotate(180deg); }

    .panel {
      display: grid;
      gap: 1rem;
      max-height: 55vh;
      padding: 1rem 0 0.5rem;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .panel[hidden] { display: none; }
    .group { display: grid; gap: 0.5rem; }
    .group-name { color: hsl(var(--muted-foreground)); font-size: 0.9375rem; }
    .group-chips { display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.2rem; }

    .status {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem 1.5rem;
      padding: 1rem 0 1.25rem;
    }
    .status p { margin: 0; color: hsl(var(--muted-foreground)); }

    .order {
      display: flex;
      padding: 0.2rem;
      border-radius: 999px;
      background: hsl(var(--muted));
    }
    .order button {
      min-height: 2.5rem;
      padding: 0 1rem;
      border-radius: 999px;
      color: hsl(var(--muted-foreground));
      font-size: 0.9375rem;
      font-weight: 500;
    }
    .order button[aria-pressed='true'] {
      background: hsl(var(--background));
      color: hsl(var(--foreground));
      box-shadow: 0 1px 3px rgb(0 0 0 / 0.14);
    }

    @media (min-width: 768px) {
      .row { flex-wrap: wrap; overflow: visible; }
      .chip { min-height: 2.5rem; }
      .group { grid-template-columns: 10rem 1fr; align-items: baseline; }
    }

    @media (prefers-reduced-motion: reduce) {
      .chip, .more svg { transition: none; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FilterSectionComponent {
  /** Every technology in use, most used first. */
  readonly facets = input.required<readonly TechFacet[]>();
  readonly selected = input.required<readonly string[]>();
  readonly matching = input.required<number>();
  readonly total = input.required<number>();
  readonly newestFirst = input.required<boolean>();

  readonly toggled = output<string>();
  readonly cleared = output<void>();
  readonly newestFirstChange = output<boolean>();

  readonly open = signal(false);
  private readonly more = viewChild.required<ElementRef<HTMLButtonElement>>('more');

  /** The most used, plus anything picked from the full list, so an active filter is never out of sight. */
  readonly shown = computed(() => this.facets().filter((f, i) => i < ALWAYS_SHOWN || this.isSelected(f.name)));

  readonly groups = computed(() => {
    const used = new Set<string>();
    return Object.entries(techCategories).map(([name, techs]) => {
      const names = new Set(techs.map(universalRelaxation));
      const facets = this.facets().filter(f => names.has(f.name) && !used.has(f.name));
      facets.forEach(f => used.add(f.name));
      return { name, facets };
    }).filter(g => g.facets.length);
  });

  close(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.more().nativeElement.focus();
  }

  toggleInRow(facet: TechFacet): void {
    // Unpicking an extra pill removes it from the row, so give keyboard focus somewhere to go.
    if (this.facets().indexOf(facet) >= ALWAYS_SHOWN) this.more().nativeElement.focus();
    this.toggled.emit(facet.name);
  }

  isSelected(tech: string): boolean {
    return this.selected().includes(tech);
  }
}
