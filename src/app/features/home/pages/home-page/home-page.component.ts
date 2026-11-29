import { Component, OnInit, OnDestroy, signal, inject, ChangeDetectionStrategy } from '@angular/core';
import { Location } from '@angular/common';
import { HeroQuadrantComponent } from '../../components/hero-quadrant/hero-quadrant.component';
import { FrameworkShowcaseComponent } from '../../components/framework-showcase/framework-showcase.component';
import { ContactFormComponent } from '@shared/components/feature/contact-form/contact-form.component';
import { ProjectModalComponent } from '../../components/project-modal/project-modal.component';
import { QuestLogComponent } from '../../components/quest-log/quest-log.component';
import { projectData, Project } from '@data/projectData';
import { BrowserPlatformService } from '@core/services/browser-platform.service';

@Component({
    selector: 'app-home-page',
    imports: [
    HeroQuadrantComponent,
    FrameworkShowcaseComponent,
    ContactFormComponent,
    ProjectModalComponent,
    QuestLogComponent
],
    template: `
    <div class="home-page">
      <app-hero-quadrant />
      <app-quest-log />
      <app-framework-showcase (projectClick)="openProject($event)" />
      <section class="contact" aria-labelledby="contact-title">
        <div class="wrap contact-grid">
          <div class="contact-head">
            <h2 id="contact-title" class="contact-title">Get in touch</h2>
            <p class="contact-text">
              Have a project in mind or want to discuss opportunities? I'd love to hear from you.
            </p>
          </div>
          <div class="contact-body">
            <app-contact-form />
          </div>
        </div>
      </section>

      <app-project-modal
        [project]="selectedProject()"
        [isOpen]="isModalOpen()"
        (closeEvent)="closeModal()"
      />
    </div>
  `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    .home-page {
      width: 100%;
      background: oklch(var(--background));
    }

    .contact {
      padding-block: var(--section);
      border-top: 2px solid oklch(var(--foreground));
    }

    .contact-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 2rem var(--gap);
    }

    .contact-title {
      margin: 0 0 1rem;
      font-size: var(--step-4);
      font-weight: 800;
      font-stretch: 85%;
      letter-spacing: -0.03em;
    }

    .contact-text {
      margin: 0;
      max-width: 34ch;
      font-family: var(--font-prose);
      font-size: var(--step-1);
      line-height: 1.5;
      color: oklch(var(--muted-foreground));
    }

    @media (min-width: 1024px) {
      .contact-grid {
        grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
      }
    }
  `]
})
export class HomePageComponent implements OnInit, OnDestroy {
  private readonly location = inject(Location);
  private readonly platform = inject(BrowserPlatformService);

  readonly selectedProject = signal<Project | null>(null);
  readonly isModalOpen = signal(false);

  private readonly hashHandler = () => this.checkHash();

  ngOnInit(): void {
    if (!this.platform.isBrowser) return;
    this.checkHash();
    window.addEventListener('hashchange', this.hashHandler);
  }

  ngOnDestroy(): void {
    if (!this.platform.isBrowser) return;
    window.removeEventListener('hashchange', this.hashHandler);
  }

  private checkHash(): void {
    const hash = window.location.hash;
    if (hash.startsWith('#project-')) {
      const slug = hash.substring(9);
      const project = projectData.find(p => p.slug === slug);
      if (project) {
        this.selectedProject.set(project);
        this.isModalOpen.set(true);
      }
    }
  }

  openProject(project: Project): void {
    this.selectedProject.set(project);
    this.isModalOpen.set(true);
    const hash = `#project-${project.slug}`;
    this.location.go(this.location.path().split('#')[0] + hash);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.selectedProject.set(null);
    this.location.go(this.location.path().split('#')[0]);
  }
}
