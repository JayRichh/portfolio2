---
name: Jayden Richardson portfolio
description: A survey sheet of the work. Flat colour fields, big sentence-case type, one grid.
colors:
  paper: "oklch(0.985 0.003 230)"
  ink: "oklch(0.21 0.025 255)"
  sea: "oklch(0.48 0.16 252)"
  sun: "oklch(0.87 0.16 95)"
  flame: "oklch(0.68 0.19 38)"
  bush: "oklch(0.4 0.08 160)"
  shallows: "oklch(0.72 0.1 232)"
  ridge: "oklch(0.3 0.06 165)"
  muted: "oklch(0.955 0.005 240)"
  muted-text: "oklch(0.46 0.02 255)"
  paper-dark: "oklch(0.17 0.02 255)"
  ink-dark: "oklch(0.95 0.006 230)"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Bricolage Display Fallback, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 0.9rem + 6.6vw, 7rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "Bricolage Grotesque, Bricolage Display Fallback, system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 1.4rem + 2vw, 3rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Bricolage Grotesque, Bricolage Text Fallback, -apple-system, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  prose:
    fontFamily: "Literata, Literata Fallback, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "normal"
rounded:
  none: "0"
  legacy: "2px"
spacing:
  gutter: "clamp(1rem, 4vw, 4rem)"
  gap: "clamp(1rem, 2vw, 2rem)"
  section: "clamp(4rem, 9vw, 9rem)"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "0.7rem 1.25rem"
    height: "3rem"
  button-primary-hover:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.7rem 1.25rem"
  tech-badge:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.3rem 0.6rem"
---

# Design system

## Overview

The site reads like a survey sheet of my work. Flat colour fields own whole regions, type does the talking, and every page sits on one 12 column grid. The direction takes its principles from the public Thoughtworks brand guidelines: bold sentence-case headlines, a restrained base with a few flat colours used large, geometric shapes and one clear grid. The colours, typefaces, shapes and words here are my own. Nothing is copied from that brand and the site claims no link to it.

Tokens live in `src/styles/_themes.scss`. Shared primitives (`.wrap`, `.grid-12`, `.field`, `.btn`, `.link-arrow`, `.prose`) live in `src/styles/_global.scss`.

## Colors

All colours are OKLCH triples, so alpha works everywhere: `oklch(var(--sea) / 0.5)`.

| Token | OKLCH | Text on it | Use |
| --- | --- | --- | --- |
| `--paper` | 0.985 0.003 230 | ink | Page ground (light) |
| `--ink` | 0.21 0.025 255 | paper | Text, rules, primary buttons |
| `--sea` | 0.48 0.16 252 | paper | Field. Links and focus in light mode |
| `--sun` | 0.87 0.16 95 | ink | Field. Hover, highlight, selection |
| `--flame` | 0.68 0.19 38 | ink | Field. Markers, bullets, counts |
| `--bush` | 0.4 0.08 160 | paper | Field |
| `--shallows` / `--ridge` | 0.72 0.1 232 / 0.3 0.06 165 | n/a | Survey map bands only |

- **Fields.** Sea, sun, flame and bush are used as large flat blocks, never as small decoration. Put `data-field="sea"` and the class `field` on a region; it sets `--block` and `--on-block` for everything inside.
- **One field per project.** `fieldFor(slug)` in `src/app/shared/utils/field.ts` gives a project the same field on every page.
- **Dark mode** swaps paper and ink (0.17 0.02 255 and 0.95 0.006 230). The four fields keep their values.
- No gradients, no glass, no tints of a field behind text.

## Typography

| Role | Face | Size | Weight | Notes |
| --- | --- | --- | --- | --- |
| Page title | Bricolage Grotesque | 3.25 to 11rem (Projects, case study), 5 to 26rem (Work, 404) | 800 | One per page, set per page |
| Display | Bricolage Grotesque | `--step-5` 2.75 to 7rem, landing h1 2.5 to 6.25rem | 800 | `font-stretch` 82 to 85%, tracking -0.02 to -0.03em |
| Heading | Bricolage Grotesque | `--step-3`, `--step-4` | 800 | Sentence case, balanced wrap |
| Sub heading | Bricolage Grotesque | `--step-2` 1.375 to 1.875rem | 700 | |
| Interface | Bricolage Grotesque | `--step-0` 1rem, badges 0.875rem | 400 to 600 | Nav, buttons, labels, meta lines |
| Prose | Literata | 1.0625rem, ledes 1.0625 to 1.375rem or `--step-2` | 400 | Paragraphs, max 68ch |
| Code and data | System monospace | `--step--1` 0.8125rem | 400 | The survey board only |

Both faces are OFL and are served from `public/fonts` (Latin and Latin Extended). `src/styles/_fonts.scss` also declares three metric-matched fallbacks (Bricolage Display Fallback, Bricolage Text Fallback, Literata Fallback) so the font swap does not move the layout. Headlines are sentence case. A heading never gets a small label above it. Size contrast carries the hierarchy: a page title is at least four times the body size.

## Layout

- **Grid.** 12 columns, gap `--gap`, side gutter `--gutter`, max width `--wrap` (105rem). `.wrap` centres content; fields and lead images run past it to the page edge.
- **Splits.** Two-part layouts use 7/5, 8/4 or 3/9 columns, never 6/6.
- **Rhythm.** Sections are separated by `--section`. A 2px ink rule opens a section; 1px rules at 25% ink separate rows.
- **First viewport.** Landing and Work openers fill `100svh` under a fixed 4rem header.

| Width | Behaviour |
| --- | --- |
| Under 640px | One column. Fields and images go full width. |
| 640 to 1023px | Project index in two columns. Heroes stay stacked. |
| 1024px and up | 12 column splits. Project index rhythm: one entry 8 wide beside a portrait crop, then three across. |

## Elevation & Depth

There is none. No shadows and no blur. Layers are shown by overlap: an image hangs off the bottom of a field, or a field runs under half an image.

## Shapes

Square corners everywhere (`--radius` is 2px only so older pages lose their rounding). One shape device: the square tile with a quarter-circle bite. It appears in the survey map and as the single rounded corner on the feature images in Recent work. Images are cropped hard, anchored top left, never letterboxed. Logos are the exception: shown whole on `--muted`.

## Components

- **Button** (`.btn`, `.btn-ghost`). Ink block, 3rem tall, square. Hover turns it sun. Inside a field it inverts to the field's text colour.
- **Field panel.** A full-width block in one field with a display title, one meta line, a prose line and one button.
- **Project entry.** Cropped screenshot with a 6px ink rule under it, title, one line of year and stack, description. The title link covers the entry. No border, no card.
- **Tech badge.** 1px outline box. A filter badge is a button and fills ink when on.
- **Case study.** Field opener with the name at display size, a facts list (updated, stack, links), the lead image hanging off the field, then Overview, Key features, Challenges, Learnings, Gallery and a Next project field.
- **Survey map** (`survey-map.component.ts`). Canvas 2D. A coast drawn as marching squares with quarter-circle corners, revealed tile by tile by four agents that each own a quarter. A board lists each agent as surveying or done. It is a sketch of how WHEKO is built and says so. Lazy loaded with `@defer`, fixed-size box, paused off screen.
- **Motion.** One easing, `--ease-out` (0.16, 1, 0.3, 1), at 150, 320 or 640ms. The survey map is the only authored animation. Under `prefers-reduced-motion` the map is drawn finished in one frame and all transitions are off.
- **Focus.** 3px ink outline with a paper gap. Inside a field the outline takes the field's text colour.

## Do's and Don'ts

### Do:

- Give a field a whole region: a hero, a panel, the block behind an image.
- Write headings as plain sentences in the first person where I am speaking.
- Use real screenshots from `public/images` and crop them to the grid.
- Take every project fact from `projectData.ts` or `workProjects.ts`.

### Don't:

- Add rounded cards, drop shadows, gradients or blurred glass.
- Put a small uppercase label above a heading, or number sections for decoration.
- Use a field colour for body text on paper, or tint a field.
- Add a second animated piece. The map is the one.
- Invent numbers, clients, quotes or results.
