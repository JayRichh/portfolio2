import { Component, inject, computed, ChangeDetectionStrategy } from '@angular/core';

import { ThemeService } from '@core/services/theme.service';

/** Light and dark toggle. The site has one palette; see DESIGN.md. */
@Component({
    selector: 'app-theme-selector',
    imports: [],
    templateUrl: './theme-selector.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./theme-selector.component.scss']
})
export class ThemeSelectorComponent {
  private readonly themeService = inject(ThemeService);

  readonly mode = this.themeService.mode;
  readonly label = computed(() => (this.mode() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'));

  toggle(): void {
    this.themeService.toggleMode();
  }
}
