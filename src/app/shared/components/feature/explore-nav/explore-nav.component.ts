import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SafeHtml } from '@angular/platform-browser';

export interface ExploreNavLink {
  readonly label: string;
  readonly route: string;
  readonly icon: string | SafeHtml;
  readonly variant: 'primary' | 'secondary' | 'tertiary';
  readonly onClick?: (event: Event) => void;
}

@Component({
    selector: 'app-explore-nav',
    imports: [CommonModule, RouterModule],
    templateUrl: './explore-nav.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './explore-nav.component.scss'
})
export class ExploreNavComponent {
  @Input() links: ExploreNavLink[] = [];

  handleClick(event: Event, link: ExploreNavLink): void {
    if (link.onClick) {
      link.onClick(event);
    }
  }
}
