import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';

/** A technology label. A button when it filters, plain text in a box when it only labels. */
@Component({
    selector: 'app-tech-badge',
    imports: [],
    template: `
    @if (isClickable) {
      <button
        type="button"
        class="badge"
        [class.active]="isActive"
        [attr.aria-pressed]="isActive"
        (click)="handleClick($event)"
        >
        {{ tech }}
      </button>
    } @else {
      <span class="badge">{{ tech }}</span>
    }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: inline-flex; }
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 0.3rem 0.6rem;
      font: inherit;
      font-size: 0.875rem;
      font-weight: 500;
      line-height: 1.25;
      color: inherit;
      background: transparent;
      border: 1px solid color-mix(in oklab, currentColor 40%, transparent);
    }
    button.badge {
      min-height: 2.25rem;
      cursor: pointer;
      transition: background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out), border-color var(--t-fast) var(--ease-out);
    }
    button.badge:hover {
      background: oklch(var(--sun));
      border-color: oklch(var(--sun));
      color: oklch(var(--on-sun));
    }
    button.badge.active {
      background: oklch(var(--foreground));
      border-color: oklch(var(--foreground));
      color: oklch(var(--background));
    }
  `]
})
export class TechBadgeComponent {
  @Input() tech!: string;
  @Input() isActive = false;
  @Input() isClickable = false;
  @Output() badgeClick = new EventEmitter<string>();

  handleClick(event: Event): void {
    event.stopPropagation();
    if (this.isClickable) {
      this.badgeClick.emit(this.tech);
    }
  }
}
