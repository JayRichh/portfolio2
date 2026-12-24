import { Component, Input, ChangeDetectionStrategy } from '@angular/core';


@Component({
    selector: 'app-skeleton-loader',
    imports: [],
    template: `
    <div class="skeleton" [style.width]="width" [style.height]="height" [class.skeleton-circle]="circle">
      <div class="skeleton-shimmer"></div>
    </div>
  `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    .skeleton {
      position: relative;
      overflow: hidden;
      background: hsl(var(--muted) / 0.3);
      border-radius: 0.5rem;

      &.skeleton-circle {
        border-radius: 50%;
      }
    }

    .skeleton-shimmer {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(
        90deg,
        transparent 0%,
        hsl(var(--muted) / 0.5) 50%,
        transparent 100%
      );
      animation: shimmer 1.5s infinite;
    }

    @keyframes shimmer {
      0% {
        transform: translateX(-100%);
      }
      100% {
        transform: translateX(100%);
      }
    }
  `]
})
export class SkeletonLoaderComponent {
  @Input() width: string = '100%';
  @Input() height: string = '100px';
  @Input() circle: boolean = false;
}
