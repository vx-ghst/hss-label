import { TestBed } from '@angular/core/testing';
import { MarkdownContent } from './markdown-content';

describe('MarkdownContent', () => {
  it('renders the supported Markdown elements', async () => {
    await TestBed.configureTestingModule({ imports: [MarkdownContent] }).compileComponents();
    const fixture = TestBed.createComponent(MarkdownContent);
    fixture.componentRef.setInput(
      'content',
      '**Gras** et *italique*\n\nPremier paragraphe.\nDeuxième ligne.\n\n- Un\n- Deux\n\n[Site](https://example.com)',
    );
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('strong')?.textContent).toBe('Gras');
    expect(element.querySelector('em')?.textContent).toBe('italique');
    expect(element.querySelectorAll('p')).toHaveLength(3);
    expect(element.querySelectorAll('li')).toHaveLength(2);
    expect(element.querySelector('br')).not.toBeNull();
    expect(element.querySelector('a')?.getAttribute('href')).toBe('https://example.com');
  });

  it('sanitizes dangerous HTML and JavaScript URLs', async () => {
    await TestBed.configureTestingModule({ imports: [MarkdownContent] }).compileComponents();
    const fixture = TestBed.createComponent(MarkdownContent);
    fixture.componentRef.setInput(
      'content',
      '<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">\n\n[Danger](javascript:alert(1))',
    );
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('script')).toBeNull();
    expect(element.innerHTML).not.toContain('onerror');
    expect(element.querySelector('a')?.getAttribute('href')).not.toBe('javascript:alert(1)');
  });

  it('renders no content when the biography is empty', async () => {
    await TestBed.configureTestingModule({ imports: [MarkdownContent] }).compileComponents();
    const fixture = TestBed.createComponent(MarkdownContent);
    fixture.componentRef.setInput('content', '   ');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toBe('');
  });
});
