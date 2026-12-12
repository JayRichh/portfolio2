import { Injectable, inject, DOCUMENT } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';


export interface PageMetadata {
  title?: string;
  description?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  canonical?: string;
  noindex?: boolean;
}

import { SITE_URL as BASE_URL } from '../site-url';
const DEFAULT_TITLE = 'Jayden Richardson | Full Stack Web Developer';
const DEFAULT_DESCRIPTION = 'Full Stack Web Developer building enterprise applications with Vue, React, Angular and .NET. Explore my portfolio of interactive web applications, development tools, and technical resources.';
const DEFAULT_IMAGE = `${BASE_URL}/og-image.png`;
const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, follow';

@Injectable({ providedIn: 'root' })
export class MetaService {
  private readonly meta = inject(Meta);
  private readonly titleService = inject(Title);
  private readonly doc = inject(DOCUMENT);

  updatePageMetadata(metadata: PageMetadata): void {
    const title = metadata.title
      ? `${metadata.title} | Jayden Richardson`
      : DEFAULT_TITLE;
    const description = metadata.description ?? DEFAULT_DESCRIPTION;
    const canonicalPath = metadata.canonical ?? '/';
    const canonicalUrl = `${BASE_URL}${canonicalPath}`;
    const ogTitle = metadata.ogTitle ?? title;
    const ogDescription = metadata.ogDescription ?? description;
    const ogImage = metadata.ogImage ?? DEFAULT_IMAGE;
    const ogType = metadata.ogType ?? 'website';
    const twitterTitle = metadata.twitterTitle ?? ogTitle;
    const twitterDescription = metadata.twitterDescription ?? ogDescription;
    const twitterImage = metadata.twitterImage ?? ogImage;

    this.titleService.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });

    this.meta.updateTag({ property: 'og:title', content: ogTitle });
    this.meta.updateTag({ property: 'og:description', content: ogDescription });
    this.meta.updateTag({ property: 'og:image', content: ogImage });
    this.meta.updateTag({ property: 'og:image:alt', content: ogTitle });
    this.meta.updateTag({ property: 'og:url', content: canonicalUrl });
    this.meta.updateTag({ property: 'og:type', content: ogType });

    if (ogImage === DEFAULT_IMAGE) {
      this.meta.updateTag({ property: 'og:image:width', content: '1200' });
      this.meta.updateTag({ property: 'og:image:height', content: '630' });
      this.meta.updateTag({ property: 'og:image:type', content: 'image/png' });
    } else {
      this.meta.removeTag("property='og:image:width'");
      this.meta.removeTag("property='og:image:height'");
      this.meta.removeTag("property='og:image:type'");
    }

    this.meta.updateTag({ name: 'twitter:title', content: twitterTitle });
    this.meta.updateTag({ name: 'twitter:description', content: twitterDescription });
    this.meta.updateTag({ name: 'twitter:image', content: twitterImage });

    const robots = metadata.noindex ? NOINDEX_ROBOTS : INDEX_ROBOTS;
    this.meta.updateTag({ name: 'robots', content: robots });
    this.meta.updateTag({ name: 'googlebot', content: robots });

    if (metadata.noindex) {
      this.removeCanonical();
    } else {
      this.setCanonical(canonicalUrl);
    }
  }

  setDefaultMetadata(): void {
    this.updatePageMetadata({});
  }

  private setCanonical(url: string): void {
    const head = this.doc.head;
    let link = head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private removeCanonical(): void {
    const link = this.doc.head.querySelector('link[rel="canonical"]');
    if (link) link.remove();
  }
}
