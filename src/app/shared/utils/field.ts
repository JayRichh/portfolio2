import { projectData } from '@data/projectData';

/** The four flat colour fields. See DESIGN.md, "Colour". */
export const FIELDS = ['sea', 'sun', 'flame', 'bush'] as const;
export type Field = (typeof FIELDS)[number];

/** A project keeps one field everywhere it appears. The field follows its position in projectData. */
export function fieldFor(slug: string): Field {
  const index = projectData.findIndex(p => p.slug === slug);
  return FIELDS[(index < 0 ? 0 : index) % FIELDS.length];
}

export function fieldAt(index: number): Field {
  return FIELDS[((index % FIELDS.length) + FIELDS.length) % FIELDS.length];
}
