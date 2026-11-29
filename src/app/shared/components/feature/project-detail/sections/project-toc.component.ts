import { Component, Input, OnInit, OnDestroy, signal, inject, ChangeDetectionStrategy } from '@angular/core';

import { BrowserPlatformService } from '@core/services/browser-platform.service';

export interface TocItem {
  readonly id: string;
  readonly label: string;
}

@Component({
    selector: 'app-project-toc',
    imports: [],
    template: `
    @if (items?.length) {
      <nav class="toc" aria-label="Project sections">
        <span class="toc-label">On this page</span>
        <ol class="toc-list">
          @for (item of items; track item) {
            <li>
              <a
                [href]="'#' + item.id"
                class="toc-link"
                [class.active]="active() === item.id"
                (click)="onClick($event, item.id)"
                >
                {{ item.label }}
              </a>
            </li>
          }
        </ol>
      </nav>
    }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: block; }
    .toc {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .toc-label {
      font-size: var(--step-0);
      font-weight: 700;
    }
    .toc-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      border-top: 2px solid oklch(var(--foreground));
    }
    .toc-link {
      display: block;
      padding: 0.55rem 0;
      font-size: var(--step-0);
      color: oklch(var(--foreground));
      text-decoration: none;
      border-bottom: 1px solid oklch(var(--foreground) / 0.25);
      transition: background var(--t-fast) var(--ease-out), box-shadow var(--t-fast) var(--ease-out);
    }
    .toc-link:hover { box-shadow: inset 0.3rem 0 0 oklch(var(--sun)); }
    .toc-link.active {
      padding-left: 0.6rem;
      font-weight: 700;
      background: oklch(var(--sun));
      color: oklch(var(--on-sun));
    }
  `]
})
export class ProjectTocComponent implements OnInit, OnDestroy {
  @Input() items: readonly TocItem[] = [];

  private readonly platform = inject(BrowserPlatformService);
  private observer?: IntersectionObserver;

  readonly active = signal<string>('');

  ngOnInit(): void {
    if (!this.platform.isBrowser || typeof IntersectionObserver === 'undefined') return;
    queueMicrotask(() => this.observe());
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  onClick(event: Event, id: string): void {
    if (!this.platform.isBrowser) return;
    const target = this.platform.document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this.active.set(id);
  }

  private observe(): void {
    const doc = this.platform.document;
    const targets = this.items
      .map(i => doc.getElementById(i.id))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;
    this.observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible?.target instanceof HTMLElement) {
          this.active.set(visible.target.id);
        }
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0 }
    );
    targets.forEach(t => this.observer!.observe(t));
  }
}
