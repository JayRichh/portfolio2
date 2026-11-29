import { Component, Input, ChangeDetectionStrategy } from '@angular/core';


type ButtonVariant = 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';

@Component({
    selector: 'button[appButton], a[appButton]',
    imports: [],
    template: '<ng-content></ng-content>',
    styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      white-space: nowrap;
      border-radius: 0.5rem;
      font-size: 0.875rem;
      font-weight: 500;
      transition: all 0.15s;
      cursor: pointer;
      border: 1px solid transparent;

      &:disabled {
        pointer-events: none;
        opacity: 0.5;
      }

      &.default {
        background: oklch(var(--primary));
        color: oklch(var(--primary-foreground));
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);

        &:hover {
          background: oklch(var(--primary) / 0.9);
        }
      }

      &.destructive {
        background: oklch(var(--destructive));
        color: oklch(var(--destructive-foreground));

        &:hover {
          background: oklch(var(--destructive) / 0.9);
        }
      }

      &.outline {
        border-color: oklch(var(--border));
        background: oklch(var(--background));

        &:hover {
          background: oklch(var(--accent));
          color: oklch(var(--accent-foreground));
        }
      }

      &.secondary {
        background: oklch(var(--secondary));
        color: oklch(var(--secondary-foreground));

        &:hover {
          background: oklch(var(--secondary) / 0.8);
        }
      }

      &.ghost {
        &:hover {
          background: oklch(var(--accent));
          color: oklch(var(--accent-foreground));
        }
      }

      &.link {
        color: oklch(var(--primary));
        text-decoration: underline;

        &:hover {
          text-decoration: none;
        }
      }

      &.size-default {
        height: 2.5rem;
        padding: 0.5rem 1rem;
      }

      &.size-sm {
        height: 2.25rem;
        padding: 0.5rem 0.75rem;
      }

      &.size-lg {
        height: 2.75rem;
        padding: 0.5rem 2rem;
      }

      &.size-icon {
        height: 2.5rem;
        width: 2.5rem;
        padding: 0;
      }
    }
  `],
    changeDetection: ChangeDetectionStrategy.Eager,
    host: {
        '[class]': 'classes'
    }
})
export class ButtonComponent {
  @Input() variant: ButtonVariant = 'default';
  @Input() size: ButtonSize = 'default';

  get classes(): string {
    return `${this.variant} size-${this.size}`;
  }
}
