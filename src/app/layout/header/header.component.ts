import { Component, signal, OnInit, HostListener, inject, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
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

  readonly mobileMenuOpen = signal(false);
  readonly scrolled = signal(false);

  readonly navLinks: readonly NavLink[] = [
    { label: 'About', path: '/about' },
    { label: 'Projects', path: '/code' },
    { label: 'Work', path: '/work' },
    { label: 'Contact', path: '/contact' },
  ];

  @HostListener('window:scroll')
  onScroll(): void {
    const next = window.scrollY > 8;
    if (next !== this.scrolled()) this.scrolled.set(next);
  }

  @HostListener('window:resize')
  onResize(): void {
    if (this.mobileMenuOpen() && window.innerWidth >= 768) this.closeMobileMenu();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMobileMenu();
  }

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      this.scrolled.set(window.scrollY > 8);
    }

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => this.closeMobileMenu());
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.set(!this.mobileMenuOpen());
  }

  closeMobileMenu(): void {
    if (this.mobileMenuOpen()) this.mobileMenuOpen.set(false);
  }
}
