import { Component, Input, EventEmitter, Output, ChangeDetectionStrategy } from '@angular/core';


@Component({
    selector: 'app-project-gallery',
    imports: [],
    template: `
    @if (images?.length) {
      <section class="gallery" id="gallery">
        <h2 class="section-title">Gallery</h2>
        <div class="gallery-mosaic">
          @for (image of images; track image; let i = $index) {
            <button
              type="button"
              class="gallery-tile"
              [class.tall]="(i + 1) % 4 === 0"
              [class.wide]="(i + 1) % 5 === 0"
              (click)="imageClick.emit(i)"
              [attr.aria-label]="'Open gallery image ' + (i + 1)"
              >
              <img [src]="image" [alt]="'Gallery image ' + (i + 1)" width="800" height="500" loading="lazy" decoding="async" />
            </button>
          }
        </div>
      </section>
    }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    :host { display: block; }
    .gallery { padding-bottom: var(--section); }
    .section-title {
      margin: 0 0 clamp(1.5rem, 3vw, 2.5rem);
      padding-top: 1rem;
      border-top: 2px solid oklch(var(--foreground));
      font-size: var(--step-3);
      font-weight: 800;
      font-stretch: 85%;
      letter-spacing: -0.03em;
    }
    .gallery-mosaic {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      grid-auto-rows: 160px;
      gap: 0.75rem;
    }
    @media (min-width: 640px) {
      .gallery-mosaic { grid-template-columns: repeat(3, 1fr); grid-auto-rows: 180px; }
    }
    @media (min-width: 1024px) {
      .gallery-mosaic { grid-template-columns: repeat(4, 1fr); grid-auto-rows: 200px; }
    }
    .gallery-tile {
      position: relative;
      padding: 0;
      margin: 0;
      border: none;
      overflow: hidden;
      cursor: zoom-in;
      background: oklch(var(--muted));
    }
    .gallery-tile.tall { grid-row: span 2; }
    .gallery-tile.wide { grid-column: span 2; }
    .gallery-tile img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: left top;
      display: block;
      transition: transform 400ms cubic-bezier(0.4, 0, 0.2, 1);
    }
    .gallery-tile:hover img { transform: scale(1.05); }
  `]
})
export class ProjectGalleryComponent {
  @Input() images: readonly string[] = [];
  @Output() imageClick = new EventEmitter<number>();
}
