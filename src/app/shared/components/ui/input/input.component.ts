import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'input[appInput]',
  standalone: true,
  template: '',
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    :host {
      display: flex;
      height: 2.5rem;
      width: 100%;
      border-radius: 0.5rem;
      border: 1px solid oklch(var(--border));
      background: oklch(var(--background));
      padding: 0.5rem 0.75rem;
      font-size: 0.875rem;
      transition: all 0.15s;

      &:focus {
        outline: none;
        border-color: oklch(var(--primary));
        box-shadow: 0 0 0 3px oklch(var(--primary) / 0.1);
      }

      &:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }

      &::placeholder {
        color: oklch(var(--muted-foreground));
      }
    }
  `]
})
export class InputComponent {}
