import { Component, Input, Output, EventEmitter, signal, afterNextRender, HostListener, ChangeDetectionStrategy } from '@angular/core';

import { trigger, transition, style, animate } from '@angular/animations';
import { TechBadgeComponent } from './tech-badge.component';
import { techCategories } from '@data/techCategories';

@Component({
    selector: 'app-filter-section',
    imports: [TechBadgeComponent],
    template: `
    @if (mounted()) {
      <div class="filter-bar">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="relative" #dropdownContainer>
            <button
              type="button"
              class="filter-btn"
              [attr.aria-expanded]="isDropdownOpen"
              (click)="toggleDropdown()"
              >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
              </svg>
              <span>Filter by technology</span>
              @if (selectedTech.length > 0) {
                <span
                  class="filter-count"
                  >
                  {{ selectedTech.length }}
                </span>
              }
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                [class.rotate-180]="isDropdownOpen"
                class="transition-transform"
                >
                <path d="m6 9 6 6 6-6"/>
              </svg>
            </button>
            @if (isDropdownOpen) {
              <div
                @slideDown
                class="filter-panel"
                >
                <div class="space-y-4">
                  @for (category of categoryKeys; track category) {
                    <div class="space-y-2">
                      <h3 class="text-sm font-bold text-foreground">
                        {{ category }}
                      </h3>
                      <div class="flex flex-wrap gap-2">
                        @for (tech of techCategories[category]; track tech) {
                          <app-tech-badge
                            [tech]="tech"
                            [isActive]="isSelected(tech)"
                            [isClickable]="true"
                            (badgeClick)="onToggleTech($event)"
                            />
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
          <button
            type="button"
            class="filter-btn"
            [class.is-on]="sortByRecent"
            [attr.aria-pressed]="sortByRecent"
            (click)="onToggleSort()"
            >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m3 16 4 4 4-4"/>
              <path d="M7 20V4"/>
              <path d="m21 8-4-4-4 4"/>
              <path d="M17 4v16"/>
            </svg>
            <span>{{ sortByRecent ? 'Clear sort' : 'Sort by newest' }}</span>
          </button>
        </div>
        @if (selectedTech.length > 0) {
          <div class="mt-4 flex flex-wrap gap-2" @fadeIn>
            <span class="text-sm font-semibold">Active filters:</span>
            @for (tech of selectedTech; track tech) {
              <app-tech-badge
                [tech]="tech"
                [isActive]="true"
                [isClickable]="true"
                (badgeClick)="onToggleTech($event)"
                />
            }
          </div>
        }
      </div>
    }
    `,
    styles: [`
    :host {
      display: block;
    }

    .rotate-180 {
      transform: rotate(180deg);
    }

    .filter-bar {
      position: sticky;
      top: var(--header-h);
      z-index: 20;
      margin-bottom: clamp(2rem, 4vw, 3rem);
      padding-block: 0.9rem;
      background: oklch(var(--background));
      border-top: 2px solid oklch(var(--foreground));
      border-bottom: 1px solid oklch(var(--foreground) / 0.25);
    }

    .filter-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      min-height: 2.75rem;
      padding: 0.5rem 0.9rem;
      font-size: var(--step-0);
      font-weight: 600;
      color: oklch(var(--foreground));
      background: transparent;
      border: 2px solid oklch(var(--foreground));
      cursor: pointer;
      transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out);
    }

    .filter-btn:hover {
      background: oklch(var(--sun));
      color: oklch(var(--on-sun));
    }

    .filter-btn.is-on {
      background: oklch(var(--foreground));
      color: oklch(var(--background));
    }

    .filter-count {
      display: inline-grid;
      place-items: center;
      min-width: 1.4rem;
      height: 1.4rem;
      padding-inline: 0.3rem;
      font-size: var(--step--1);
      font-variant-numeric: tabular-nums;
      background: oklch(var(--flame));
      color: oklch(var(--on-flame));
    }

    .filter-panel {
      position: absolute;
      left: 0;
      z-index: 10;
      width: min(calc(100vw - 2 * var(--gutter)), 56rem);
      max-height: min(70vh, 34rem);
      margin-top: 0.5rem;
      padding: 1.25rem;
      overflow-y: auto;
      background: oklch(var(--card));
      border: 2px solid oklch(var(--foreground));
    }
  `],
    changeDetection: ChangeDetectionStrategy.Eager,
    animations: [
        trigger('slideDown', [
            transition(':enter', [
                style({ opacity: 0, transform: 'translateY(-10px)' }),
                animate('200ms cubic-bezier(0.4, 0, 0.2, 1)', style({ opacity: 1, transform: 'translateY(0)' }))
            ]),
            transition(':leave', [
                animate('150ms cubic-bezier(0.4, 0, 0.2, 1)', style({ opacity: 0, transform: 'translateY(-10px)' }))
            ])
        ]),
        trigger('fadeIn', [
            transition(':enter', [
                style({ opacity: 0 }),
                animate('200ms cubic-bezier(0.4, 0, 0.2, 1)', style({ opacity: 1 }))
            ])
        ])
    ]
})
export class FilterSectionComponent {
  @Input() selectedTech: string[] = [];
  @Input() isDropdownOpen = false;
  @Input() sortByRecent = false;
  @Output() toggleTech = new EventEmitter<string>();
  @Output() dropdownOpenChange = new EventEmitter<boolean>();
  @Output() sortChange = new EventEmitter<boolean>();

  readonly mounted = signal(false);
  readonly techCategories = techCategories;
  readonly categoryKeys = Object.keys(techCategories);

  constructor() {
    afterNextRender(() => {
      this.mounted.set(true);
    });
  }

  @HostListener('document:mousedown', ['$event'])
  onClickOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (this.isDropdownOpen && !target.closest('app-filter-section')) {
      this.dropdownOpenChange.emit(false);
    }
  }

  toggleDropdown(): void {
    this.dropdownOpenChange.emit(!this.isDropdownOpen);
  }

  isSelected(tech: string): boolean {
    return this.selectedTech.includes(tech);
  }

  onToggleTech(tech: string): void {
    this.toggleTech.emit(tech);
  }

  onToggleSort(): void {
    this.sortChange.emit(!this.sortByRecent);
  }

}
