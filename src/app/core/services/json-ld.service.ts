import { Injectable, inject, DOCUMENT } from '@angular/core';

import { Project } from '../../data/projectData';
import { JsonLdBreadcrumbItem } from '../models/page-metadata.model';

import { SITE_URL as BASE_URL } from '../site-url';
const SOCIAL_LINKS = [
  'https://github.com/JayRichh',
  'https://codepen.io/jayrichh',
  'https://www.linkedin.com/in/jayrichdev/'
];

@Injectable({ providedIn: 'root' })
export class JsonLdService {
  private readonly doc = inject(DOCUMENT);

  setPerson(): void {
    this.write('ld-person', { '@context': 'https://schema.org', ...this.person() });
  }

  setProfilePage(): void {
    this.write('ld-profilepage', {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: `${BASE_URL}/about`,
      mainEntity: this.person()
    });
  }

  private person(): object {
    return {
      '@type': 'Person',
      '@id': `${BASE_URL}/#person`,
      name: 'Jayden Richardson',
      url: BASE_URL,
      jobTitle: 'Full Stack Web Developer',
      description: 'Full stack developer in New Zealand building enterprise applications with Vue, React, Angular and .NET.',
      knowsAbout: ['Vue', 'React', 'Angular', '.NET', 'TypeScript', 'Node.js'],
      address: { '@type': 'PostalAddress', addressCountry: 'NZ' },
      email: 'web@jayrich.dev',
      sameAs: SOCIAL_LINKS,
      image: `${BASE_URL}/og-image.png`
    };
  }

  setWebSite(): void {
    this.write('ld-website', {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Jayden Richardson Portfolio',
      url: BASE_URL,
      author: { '@type': 'Person', name: 'Jayden Richardson' }
    });
  }

  setBreadcrumb(items: readonly JsonLdBreadcrumbItem[]): void {
    if (items.length === 0) {
      this.clear('ld-breadcrumb');
      return;
    }
    this.write('ld-breadcrumb', {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
        item: `${BASE_URL}${item.url}`
      }))
    });
  }

  setItemList(projects: readonly Project[]): void {
    this.write('ld-itemlist', {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: projects.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.title,
        url: `${BASE_URL}/code/${p.slug}`
      }))
    });
  }

  setCreativeWork(project: Project, url: string): void {
    this.write('ld-creativework', {
      '@context': 'https://schema.org',
      '@type': project.repoUrl ? 'SoftwareSourceCode' : 'CreativeWork',
      ...(project.repoUrl && { codeRepository: project.repoUrl }),
      name: project.title,
      description: project.description,
      url: `${BASE_URL}${url}`,
      image: project.imgUrl.startsWith('http') ? project.imgUrl : `${BASE_URL}${project.imgUrl}`,
      author: { '@type': 'Person', name: 'Jayden Richardson' },
      dateModified: project.updatedAt,
      keywords: project.details.technologies
    });
  }

  clear(id: string): void {
    const existing = this.doc.getElementById(id);
    if (existing) existing.remove();
  }

  private write(id: string, data: object): void {
    const head = this.doc.head;
    let script = this.doc.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = this.doc.createElement('script');
      script.id = id;
      script.type = 'application/ld+json';
      head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);
  }
}
