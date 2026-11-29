import { Component, ChangeDetectionStrategy } from '@angular/core';

import { RouterModule } from '@angular/router';
import { projectData } from '@data/projectData';
import { SurveyMapComponent } from '../survey-map/survey-map.component';

// The two projects in progress. Their copy comes from projectData, not from this file.
const CURRENT = ['wheko', 'kete'];

@Component({
    selector: 'app-hero-quadrant',
    imports: [RouterModule, SurveyMapComponent],
    templateUrl: './hero-quadrant.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './hero-quadrant.component.scss'
})
export class HeroQuadrantComponent {
  readonly current = CURRENT
    .map(slug => projectData.find(p => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => !!p);
}
