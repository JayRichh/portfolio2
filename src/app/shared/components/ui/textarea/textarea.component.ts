import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'textarea[appTextarea]',
  standalone: true,
  template: '',
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    :host {
      display: flex;
      min-height: 60px;
      width: 100%;
      border-radius: 0.5rem;
      border: 1px solid hsl(var(--border));
      background: hsl(var(--background));
      padding: 0.5rem 0.75rem;
      font-size: 1rem;
      transition: all 0.15s;
      resize: vertical;

      &:focus {
        outline: 2px solid hsl(var(--ring));
        outline-offset: 2px;
        border-color: hsl(var(--primary));
      }

      &:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }

      &::placeholder {
        color: hsl(var(--muted-foreground));
      }
    }
  `]
})
export class TextareaComponent {}
