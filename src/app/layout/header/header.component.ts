import { Component, signal, computed, OnInit, HostListener, inject, DestroyRef, ChangeDetectionStrategy, ElementRef, viewChild, DOCUMENT } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { ThemeSelectorComponent } from '@shared/components/ui/theme-selector/theme-selector.component';

interface NavLink {
  readonly label: string;
  readonly path: string;
}

@Component({
    selector: 'app-header',
    imports: [RouterModule, ThemeSelectorComponent],
    templateUrl: './header.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly menuToggle = viewChild<ElementRef<HTMLButtonElement>>('menuToggle');

  readonly mobileMenuOpen = signal(false);
  readonly currentRoute = signal<string>('');
  readonly scrollY = signal(0);
  readonly viewportHeight = signal(0);

  readonly isHomePage = computed(() => this.currentRoute() === '/');
  readonly shouldShowHeader = computed(() => {
    if (!this.isHomePage()) {
      return true;
    }
    return this.scrollY() > this.viewportHeight();
  });

  readonly navLinks: readonly NavLink[] = [
    { label: 'Home', path: '/' },
    { label: 'About', path: '/about' },
    { label: 'Code', path: '/code' },
    { label: 'Work', path: '/work' },
    { label: 'Mixes', path: '/mixes' },
    { label: 'Contact', path: '/contact' },
  ];

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrollY.set(window.scrollY);
  }

  @HostListener('window:resize')
  onResize(): void {
    this.viewportHeight.set(window.innerHeight);
  }

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      this.scrollY.set(window.scrollY);
      this.viewportHeight.set(window.innerHeight);
    }

    this.currentRoute.set(this.router.url);

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((event: NavigationEnd) => {
      this.currentRoute.set(event.url);
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.mobileMenuOpen()) return;
    this.closeMobileMenu();
    this.menuToggle()?.nativeElement.focus();
  }

  toggleMobileMenu(): void {
    if (this.mobileMenuOpen()) {
      this.closeMobileMenu();
      return;
    }
    this.mobileMenuOpen.set(true);
    this.document.documentElement.style.overflow = 'hidden';
    setTimeout(() => this.document.querySelector<HTMLElement>('#mobile-menu a')?.focus());
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
    this.document.documentElement.style.overflow = '';
  }
}
