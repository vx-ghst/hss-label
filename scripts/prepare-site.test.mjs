import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { collectMedia, prepareIndex, stageMedia } from './prepare-site.mjs';

const emptySite = { artists: [], videos: [], releases: [] };

test('seul un build Pages sur main avec une autorisation explicite retire noindex', () => {
  const template = '<head><meta name="robots" content="noindex, nofollow" /></head>';
  const production = { CF_PAGES: '1', CF_PAGES_BRANCH: 'main', HSS_ENABLE_INDEXING: '1' };
  for (const settings of [
    {},
    { ...production, CF_PAGES_BRANCH: 'feature/preview' },
    { ...production, CF_PAGES: undefined },
    { ...production, HSS_ENABLE_INDEXING: undefined },
  ]) {
    assert.equal(prepareIndex(template, settings), template);
  }
  assert.equal(prepareIndex(template, production), '<head></head>');
  assert.throws(() => prepareIndex('<head></head>', {}), /robots/);
});

test('expose uniquement les identifiants valides après validation explicite de la politique', () => {
  const template = '<head><meta name="robots" content="noindex, nofollow" /></head>';
  const ids = { HSS_GA4_MEASUREMENT_ID: 'G-TEST123456', HSS_META_PIXEL_ID: '1234567890' };
  const approved = { HSS_ANALYTICS_PRIVACY_APPROVED: '1' };

  assert.equal(prepareIndex(template, ids), template);
  assert.equal(prepareIndex(template, approved), template);
  assert.equal(
    prepareIndex(template, { ...approved, HSS_GA4_MEASUREMENT_ID: '"><script>' }),
    template,
  );
  assert.equal(prepareIndex(template, { ...approved, HSS_META_PIXEL_ID: '123x' }), template);
  assert.equal(prepareIndex(template, { HSS_CONSENT_DAYS: '366' }), template);
  const gaOnly = prepareIndex(template, {
    ...approved,
    HSS_GA4_MEASUREMENT_ID: ids.HSS_GA4_MEASUREMENT_ID,
  });
  assert.match(gaOnly, /name="hss-ga4-measurement-id" content="G-TEST123456"/);
  assert.doesNotMatch(gaOnly, /hss-meta-pixel-id/);
  const both = prepareIndex(template, { ...approved, ...ids, HSS_CONSENT_DAYS: '90' });
  assert.match(both, /name="hss-meta-pixel-id" content="1234567890"/);
  assert.match(both, /name="hss-consent-days" content="90"/);
  assert.doesNotMatch(both, /<script|https:\/\//);
});

test('sélectionne les médias, y compris les galeries, les images traduites et les liens Markdown', () => {
  const resources = collectMedia({
    artists: [
      {
        image: '/media/uploads/portrait.webp',
        gallery: [{ image: '/media/uploads/photo%20de%20scène.jpg' }],
        biography: '![Photo](/media/uploads/bio.jpg)',
        translations: { en: { biography: '[booklet](/media/uploads/booklet.pdf#page=1)' } },
      },
    ],
    videos: [
      { thumbnail: '/media/uploads/video.jpg' },
      { thumbnail: 'https://i.ytimg.com/photo.jpg' },
    ],
    releases: [
      {
        image: '/media/uploads/cover.webp',
        releaseState: 'available',
        previews: [{ file: '/media/uploads/old.mp3' }],
      },
    ],
    settings: { site: { logo: '/media/uploads/logo.svg' } },
    asbl: {
      image: '/media/asbl.jpg',
      activities: [{ image: '/media/uploads/ateliers.webp' }],
      translations: { en: { activities: [{ image: '/media/uploads/workshops.webp' }] } },
    },
  });
  assert.deepEqual([...resources].sort(), [
    'asbl.jpg',
    'uploads/ateliers.webp',
    'uploads/bio.jpg',
    'uploads/booklet.pdf',
    'uploads/cover.webp',
    'uploads/logo.svg',
    'uploads/photo de scène.jpg',
    'uploads/portrait.webp',
    'uploads/video.jpg',
    'uploads/workshops.webp',
  ]);
  assert.throws(
    () =>
      collectMedia({ ...emptySite, videos: [{ thumbnail: '/media/uploads/%2e%2e/private.jpg' }] }),
    /Chemin de média Sveltia invalide/,
  );
});

test('conserve les fichiers sources et retire du staging un extrait dépublié', async (t) => {
  const repo = await mkdtemp(join(tmpdir(), 'hss-public-media-'));
  t.after(() => rm(repo, { recursive: true, force: true }));
  const source = join(repo, 'public/media');
  const stage = join(repo, '.angular/hss-build/media');
  await mkdir(join(source, 'uploads'), { recursive: true });
  await writeFile(join(source, 'uploads/draft.mp3'), 'unpublished');
  await writeFile(join(source, 'preview.mp3'), 'public preview');
  const release = {
    releaseState: 'upcoming',
    previews: [{ file: '/media/preview.mp3' }],
  };
  await stageMedia(repo, collectMedia({ ...emptySite, releases: [release] }));
  assert.deepEqual(await readdir(stage), ['preview.mp3']);
  assert.equal(await readFile(join(stage, 'preview.mp3'), 'utf8'), 'public preview');

  await stageMedia(repo, collectMedia(emptySite));
  assert.deepEqual(await readdir(stage), []);
  await access(join(source, 'preview.mp3'));
  await access(join(source, 'uploads/draft.mp3'));
});
