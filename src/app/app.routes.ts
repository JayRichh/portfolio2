import { Routes } from '@angular/router';
import { RouteMeta } from './core/models/page-metadata.model';

const homeMeta: RouteMeta = {
  meta: {
    description: 'Full stack web developer specializing in Angular, React, TypeScript, and modern web technologies. View my projects and experience.',
    ogTitle: 'Jayden Richardson - Full Stack Developer',
    ogDescription: 'Experienced full stack developer building modern web applications with Angular, React, and Node.js',
    canonical: '/'
  }
};

const aboutMeta: RouteMeta = {
  meta: {
    title: 'About',
    description: 'Learn about my journey as a full stack developer, tech stack expertise, and professional experience in modern web development.',
    ogTitle: 'About Jayden Richardson',
    ogDescription: 'Full stack developer with expertise in Angular, React, Node.js, and cloud technologies',
    canonical: '/about'
  },
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'About', url: '/about' }
  ],
  schema: 'profile'
};

const codeMeta: RouteMeta = {
  meta: {
    title: 'Projects',
    description: 'Web development projects showcasing Angular, React, TypeScript, and various modern web technologies.',
    ogTitle: 'Code Projects - Jayden Richardson',
    ogDescription: 'Browse my web development project portfolio',
    canonical: '/code'
  },
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'Projects', url: '/code' }
  ]
};

const workMeta: RouteMeta = {
  meta: {
    title: 'Work Experience',
    description: 'Work history and client projects across industries and technologies, including enterprise applications built with Vue, React, Angular and .NET.',
    ogTitle: 'Work Experience - Jayden Richardson',
    ogDescription: 'View my professional work history and project contributions',
    canonical: '/work'
  },
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'Work', url: '/work' }
  ]
};

const contactMeta: RouteMeta = {
  meta: {
    title: 'Get In Touch',
    description: "Have a project in mind or want to discuss opportunities? I'd love to hear from you.",
    ogTitle: 'Get In Touch - Jayden Richardson',
    ogDescription: "Have a project in mind or want to discuss opportunities? I'd love to hear from you.",
    canonical: '/contact'
  },
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'Contact', url: '/contact' }
  ]
};

const notFoundMeta: RouteMeta = {
  meta: {
    title: 'Page Not Found',
    description: 'The page you are looking for does not exist or may have been moved.',
    noindex: true
  }
};

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/pages/home-page/home-page.component').then(m => m.HomePageComponent),
    data: homeMeta
  },
  {
    path: 'about',
    loadComponent: () => import('./features/about/pages/about-page/about-page.component').then(m => m.AboutPageComponent),
    data: aboutMeta
  },
  {
    path: 'code',
    loadComponent: () => import('./features/code/pages/code-page/code-page.component').then(m => m.CodePageComponent),
    data: codeMeta
  },
  {
    path: 'code/:slug',
    loadComponent: () => import('./features/code/pages/project-detail-page/project-detail-page.component').then(m => m.ProjectDetailPageComponent)
  },
  {
    path: 'work',
    loadComponent: () => import('./features/work/pages/work-page/work-page.component').then(m => m.WorkPageComponent),
    data: workMeta
  },
  {
    path: 'contact',
    loadComponent: () => import('./features/contact/pages/contact-page/contact-page.component').then(m => m.ContactPageComponent),
    data: contactMeta
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found.component').then(m => m.NotFoundComponent),
    data: notFoundMeta
  }
];
