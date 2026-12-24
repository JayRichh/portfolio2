import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-tech-badge',
  template: `{{ tech() }}`,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      padding: 0.3rem 0.75rem;
      border-radius: 999px;
      background: hsl(var(--muted));
      color: hsl(var(--foreground));
      font-size: 0.9375rem;
      font-weight: 500;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TechBadgeComponent {
  readonly tech = input.required<string>();
}
