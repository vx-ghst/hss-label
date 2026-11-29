import { Component, inject } from '@angular/core';
import { beats } from '../core/content';
import { LanguageService } from '../core/language.service';
import { resolveBeatStarsUrl } from '../core/section-visibility';

@Component({
  template: `
    <article class="page">
      <p class="eyebrow">HighSchool Surgery · {{ copy().instrumentals }}</p>
      <h1>{{ copy().beats }}</h1>
      <p class="intro">{{ copy().beatsIntro }}</p>
      <ul class="beat-list">
        @for (beat of beats; track beat.title) {
          <li>
            <strong>{{ beat.title }}</strong
            ><span
              >{{ beat.bpm }} BPM ·
              {{
                beat.style === 'Hip-hop instrumental' ? copy().instrumentalHipHop : beat.style
              }}</span
            >
          </li>
        }
      </ul>
      <section class="page-block">
        <h2>{{ copy().licenses }}</h2>
        <p>{{ copy().licensingDetails }}</p>
        @if (beatStarsUrl; as url) {
          <a class="button" [href]="url" target="_blank" rel="noopener noreferrer"
            >{{ copy().openBeatStars }} <span aria-hidden="true">↗</span></a
          >
        }
      </section>
    </article>
  `,
})
export class BeatsPage {
  protected readonly beats = beats;
  protected readonly copy = inject(LanguageService).copy;
  protected readonly beatStarsUrl = resolveBeatStarsUrl();
}
