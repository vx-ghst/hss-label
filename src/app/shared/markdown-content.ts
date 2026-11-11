import { Component, computed, inject, input, SecurityContext } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { marked } from 'marked';

@Component({
  selector: 'hss-markdown-content',
  template: `<div class="artist-biography" [innerHTML]="renderedContent()"></div>`,
})
export class MarkdownContent {
  readonly content = input('');

  private readonly sanitizer = inject(DomSanitizer);

  protected readonly renderedContent = computed(() => {
    const content = this.content().trim();
    if (!content) {
      return '';
    }

    const html = marked.parse(content, {
      async: false,
      breaks: true,
      gfm: true,
    });

    return this.sanitizer.sanitize(SecurityContext.HTML, html) ?? '';
  });
}
