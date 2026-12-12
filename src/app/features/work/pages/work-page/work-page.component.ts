import { Component, OnInit, OnDestroy, signal, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { projectsData } from '@data/workProjects';
import { projectData } from '@data/projectData';
import { HeroSectionComponent } from '../../components/hero-section.component';
import { TechBadgeComponent } from '@features/code/components/tech-badge.component';
import { ScrollIndicatorComponent } from '@features/about/components/scroll-indicator/scroll-indicator.component';
import { ExploreNavComponent, ExploreNavLink } from '@shared/components/feature/explore-nav/explore-nav.component';
import { toWebp } from '@shared/utils/webp';

@Component({
    selector: 'app-work-page',
    imports: [CommonModule, RouterModule, HeroSectionComponent, TechBadgeComponent, ScrollIndicatorComponent, ExploreNavComponent],
    templateUrl: './work-page.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './work-page.component.scss'
})
export class WorkPageComponent implements OnInit, OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);
  readonly projects = projectsData;
  readonly toWebp = toWebp;
  readonly updated = new Map(projectData.map((p) => [p.title, new Date(p.updatedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })]));
  readonly scrollProgress = signal(0);

  readonly navLinks: ExploreNavLink[] = [
    {
      label: 'About Me',
      route: '/about',
      icon: this.sanitizer.bypassSecurityTrustHtml('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'),
      variant: 'primary'
    },
    {
      label: 'Projects',
      route: '/code',
      icon: this.sanitizer.bypassSecurityTrustHtml('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>'),
      variant: 'secondary'
    },
    {
      label: 'Get In Touch',
      route: '/contact',
      icon: this.sanitizer.bypassSecurityTrustHtml('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'),
      variant: 'tertiary'
    }
  ];

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', this.onScroll, { passive: true });
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.onScroll);
    }
  }

  private readonly onScroll = (): void => {
    const scrolled = window.scrollY;
    const viewportHeight = window.innerHeight;
    const documentHeight = document.documentElement.scrollHeight;

    const progress = Math.min(
      (scrolled / (documentHeight - viewportHeight)) * 100,
      100
    );

    this.scrollProgress.set(progress);
  };

  getProjectTitleClass(title: string): string {
    const colorMap: Record<string, string> = {
      'AmpSize': 'text-amber-700 dark:text-amber-400',
      'Checkpoint': 'text-indigo-600 dark:text-indigo-400',
      'SteamShare': 'text-blue-600 dark:text-blue-400',
      'CSS Battle': 'text-purple-600 dark:text-purple-400',
      'Golf2Go': 'text-emerald-700 dark:text-emerald-400',
      'Encompass Tours': 'text-teal-700 dark:text-teal-400',
      'Riddlit': 'text-emerald-700 dark:text-emerald-400',
      'Trekk': 'text-green-700 dark:text-green-400',
      'Elite Garage Screens': 'text-blue-600 dark:text-blue-400',
      'Next.js Template': 'text-violet-600 dark:text-violet-400',
      'POE2 Tools': 'text-red-700 dark:text-red-400'
    };

    return colorMap[title] || '';
  }

  getProjectBackgroundClass(title: string): string {
    const bgMap: Record<string, string> = {
      'Checkpoint': 'bg-indigo',
      'SteamShare': 'bg-blue',
      'CSS Battle': 'bg-purple',
      'Golf2Go': 'bg-emerald',
      'Encompass Tours': 'bg-teal',
      'Riddlit': 'bg-emerald-alt',
      'Trekk': 'bg-green',
      'Elite Garage Screens': 'bg-sky',
      'Next.js Template': 'bg-violet',
      'POE2 Tools': 'bg-red'
    };

    return bgMap[title] || '';
  }
}
