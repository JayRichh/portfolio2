import { Component, Input, Output, EventEmitter, HostListener, OnChanges, OnDestroy, SimpleChanges, inject, ChangeDetectionStrategy, ElementRef, viewChild } from '@angular/core';

import { trigger, transition, style, animate } from '@angular/animations';
import { Project } from '@data/projectData';
import { ProjectDetailViewComponent } from '@shared/components/feature/project-detail/project-detail-view.component';
import { BrowserPlatformService } from '@core/services/browser-platform.service';
import { lockBodyScroll, unlockBodyScroll, trapTab } from '@shared/utils/overlay';

@Component({
    selector: 'app-project-modal',
    imports: [ProjectDetailViewComponent],
    template: `
    @if (isOpen && project) {
      <div
        @fadeIn
        class="fixed inset-0 z-[100] overflow-y-auto bg-black/50 backdrop-blur-sm"
        (click)="onBackdropClick($event)"
        >
        <div class="min-h-screen flex items-start justify-center p-4 sm:p-8" (click)="onBackdropClick($event)">
          <div
            #dialog
            @slideUp
            role="dialog"
            aria-modal="true"
            [attr.aria-label]="project.details.title"
            class="relative w-full max-w-7xl my-8 rounded-lg bg-card text-card-foreground shadow-2xl"
            (click)="$event.stopPropagation()"
            (keydown)="onDialogKeydown($event)"
            >
            <div class="pointer-events-none sticky top-0 z-10 flex h-0 justify-end">
              <button
                #closeButton
                type="button"
                class="pointer-events-auto mr-4 mt-4 rounded-lg bg-background/80 p-2.5 text-foreground transition-all hover:bg-background"
                (click)="close()"
                aria-label="Close dialog"
                >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 6 6 18"/>
                  <path d="m6 6 12 12"/>
                </svg>
              </button>
            </div>
            <app-project-detail-view [project]="project" mode="modal" />
          </div>
        </div>
      </div>
    }
    `,
    styles: [`:host { display: contents; }`],
    changeDetection: ChangeDetectionStrategy.Eager,
    animations: [
        trigger('fadeIn', [
            transition(':enter', [style({ opacity: 0 }), animate('200ms cubic-bezier(0.4, 0, 0.2, 1)', style({ opacity: 1 }))]),
            transition(':leave', [animate('150ms cubic-bezier(0.4, 0, 0.2, 1)', style({ opacity: 0 }))])
        ]),
        trigger('slideUp', [
            transition(':enter', [style({ opacity: 0, transform: 'translateY(20px)' }), animate('300ms cubic-bezier(0.4, 0, 0.2, 1)', style({ opacity: 1, transform: 'translateY(0)' }))])
        ])
    ]
})
export class ProjectModalComponent implements OnChanges, OnDestroy {
  @Input() project: Project | null = null;
  @Input() isOpen = false;
  @Output() closeEvent = new EventEmitter<void>();

  private readonly platform = inject(BrowserPlatformService);
  private readonly dialog = viewChild<ElementRef<HTMLElement>>('dialog');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private locked = false;
  private returnFocus: HTMLElement | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']) {
      if (this.isOpen) this.open();
      else this.release();
    }
  }

  ngOnDestroy(): void {
    this.release();
  }

  @HostListener('window:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (this.isOpen && !event.defaultPrevented) this.close();
  }

  onDialogKeydown(event: KeyboardEvent): void {
    const dialog = this.dialog()?.nativeElement;
    if (dialog) trapTab(event, dialog);
  }

  close(): void {
    this.release();
    this.closeEvent.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close();
  }

  private open(): void {
    if (!this.platform.isBrowser || this.locked) return;
    this.locked = true;
    const doc = this.platform.document;
    this.returnFocus = doc.activeElement instanceof HTMLElement ? doc.activeElement : null;
    lockBodyScroll(doc);
    setTimeout(() => this.closeButton()?.nativeElement.focus({ preventScroll: true }));
  }

  private release(): void {
    if (!this.locked) return;
    this.locked = false;
    unlockBodyScroll(this.platform.document);
    const target = this.returnFocus;
    this.returnFocus = null;
    this.platform.raf(() => target?.focus({ preventScroll: true }));
  }
}
