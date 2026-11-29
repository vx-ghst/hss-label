import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { localizeArtistGallery } from '../core/localized-content';
import { ArtistGallery } from './artist-gallery';

const photos = localizeArtistGallery(
  {
    gallery: [
      {
        image: '/media/studio.webp',
        alt: 'Portrait en studio',
        caption: 'Liège',
        translations: { en: { alt: 'Studio portrait', caption: '' } },
      },
      { image: '/media/concert.webp', alt: 'Scène', caption: '', translations: {} },
    ],
  },
  'en',
);

it('traduit chaque texte indépendamment et conserve le français en repli', () => {
  expect(photos[0].alt).toEqual({ text: 'Studio portrait', lang: 'en' });
  expect(photos[0].caption).toEqual({ text: 'Liège', lang: 'fr' });
  expect(photos[1].alt).toEqual({ text: 'Scène', lang: 'fr' });
});

it('masque la galerie vide et ouvre une photo seule sans commandes de déplacement', () => {
  const fixture = TestBed.createComponent(ArtistGallery);
  fixture.componentRef.setInput('photos', []);
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  expect(root.querySelector('section, dialog')).toBeNull();

  fixture.componentRef.setInput('photos', [photos[0]]);
  fixture.detectChanges();
  expect(root.querySelector('.gallery-controls, [tabindex="0"]')).toBeNull();
  const dialog = root.querySelector('dialog')!;
  simulateDialog(dialog);
  const opener = root.querySelector<HTMLButtonElement>('.photo-button')!;
  expect(opener.querySelector('img')?.getAttribute('loading')).toBe('lazy');
  expect(opener.querySelector('img')?.getAttribute('alt')).toBe('Studio portrait');
  opener.click();
  fixture.detectChanges();
  expect(dialog.open).toBe(true);
  expect(dialog.querySelector('img')?.getAttribute('lang')).toBe('en');
  expect(dialog.querySelector('figcaption')?.getAttribute('lang')).toBe('fr');
  expect(dialog.querySelector('.viewer-controls')).toBeNull();
  expect(document.activeElement).toBe(dialog.querySelector('.viewer-close'));
  dialog.querySelector<HTMLButtonElement>('.viewer-close')!.click();
  fixture.detectChanges();
  expect(dialog.open).toBe(false);
  expect(document.activeElement).toBe(opener);
});

it('déplace la galerie et rend le focus lorsque la visionneuse reçoit la fermeture native', () => {
  const fixture = TestBed.createComponent(ArtistGallery);
  fixture.componentRef.setInput('photos', photos);
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  const track = root.querySelector<HTMLElement>('.gallery-track')!;
  Object.assign(track, { scrollTo: vi.fn() });
  track.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  fixture.detectChanges();
  expect(root.querySelector('.gallery-controls span')?.textContent).toBe('Photo 2 sur 2');
  root.querySelector<HTMLButtonElement>('.gallery-controls button')!.click();
  fixture.detectChanges();
  expect(root.querySelector('.gallery-controls span')?.textContent).toBe('Photo 1 sur 2');

  const opener = root.querySelector<HTMLButtonElement>('.photo-button')!;
  const dialog = root.querySelector('dialog')!;
  simulateDialog(dialog);
  opener.click();
  fixture.detectChanges();
  dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  fixture.detectChanges();
  expect(dialog.querySelector('img')?.alt).toBe('Scène');
  expect(dialog.querySelector('.viewer-controls span')?.textContent).toBe('Photo 2 sur 2');
  dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
  fixture.detectChanges();
  expect(dialog.open).toBe(false);
  expect(document.activeElement).toBe(opener);
});

function simulateDialog(element: HTMLDialogElement): void {
  Object.assign(element, {
    showModal: () => {
      element.open = true;
    },
    close: () => {
      element.open = false;
      element.dispatchEvent(new Event('close'));
    },
  });
}
