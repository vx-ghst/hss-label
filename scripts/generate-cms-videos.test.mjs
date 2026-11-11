import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { extractYouTubeId, loadCmsVideos } from './generate-cms-videos.mjs';

const temporaryDirectories = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true })),
  );
});

test('accepte les URL YouTube classiques, courtes et Shorts', () => {
  const id = 'dQw4w9WgXcQ';
  assert.equal(extractYouTubeId(`https://www.youtube.com/watch?v=${id}&t=10`), id);
  assert.equal(extractYouTubeId(`https://youtu.be/${id}?si=test`), id);
  assert.equal(extractYouTubeId(`https://www.youtube.com/shorts/${id}`), id);
  assert.equal(extractYouTubeId(`https://m.youtube.com/watch?v=${id}`), id);
});

test('refuse les domaines, protocoles et identifiants YouTube invalides', () => {
  assert.equal(extractYouTubeId('https://example.com/watch?v=dQw4w9WgXcQ'), undefined);
  assert.equal(extractYouTubeId('http://youtu.be/dQw4w9WgXcQ'), undefined);
  assert.equal(extractYouTubeId('https://youtube.com/watch?v=short'), undefined);
  assert.equal(extractYouTubeId('javascript:alert(1)'), undefined);
});

test('charge single_file, conserve les artistes multiples et exclut les brouillons', async () => {
  const directory = await createTemporaryDirectory();
  await writeVideo(directory, 'published.json', videoFile());
  await writeVideo(
    directory,
    'draft.json',
    videoFile({ id: 'draft', slug: 'draft', status: 'draft' }),
  );

  const result = await loadCmsVideos(directory);

  assert.equal(result.cmsFilesExist, true);
  assert.equal(result.publishedVideos.length, 1);
  assert.deepEqual(result.publishedVideos[0].artistIds, ['artist-one', 'artist-two']);
  assert.equal(result.publishedVideos[0].youtubeId, 'dQw4w9WgXcQ');
  assert.equal(result.publishedVideos[0].translations.en.description, 'English description');
});

test('utilise la miniature YouTube lorsque la miniature personnalisée est absente', async () => {
  const directory = await createTemporaryDirectory();
  await writeVideo(directory, 'video.json', videoFile({ thumbnail: '' }));

  const result = await loadCmsVideos(directory);

  assert.equal(
    result.publishedVideos[0].thumbnail,
    'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
  );
});

test('ne réactive pas le fallback si les fichiers CMS ne contiennent que des brouillons', async () => {
  const directory = await createTemporaryDirectory();
  await writeVideo(directory, 'draft.json', videoFile({ status: 'draft' }));

  assert.deepEqual(await loadCmsVideos(directory), {
    cmsFilesExist: true,
    publishedVideos: [],
  });
});

test('signale les URL invalides et les champs requis manquants', async () => {
  const directory = await createTemporaryDirectory();
  await writeVideo(directory, 'invalid-url.json', videoFile({ url: 'https://vimeo.com/123' }));
  await assert.rejects(() => loadCmsVideos(directory), /URL YouTube HTTPS valide/);

  await rm(join(directory, 'invalid-url.json'));
  const missingArtists = videoFile();
  missingArtists.fr.artistIds = [];
  missingArtists.en.artistIds = [];
  await writeVideo(directory, 'missing-artists.json', missingArtists);
  await assert.rejects(() => loadCmsVideos(directory), /au moins un artiste/);
});

test('indique l’absence de contenu CMS pour permettre le fallback', async () => {
  const directory = await createTemporaryDirectory();
  assert.deepEqual(await loadCmsVideos(directory), {
    cmsFilesExist: false,
    publishedVideos: [],
  });
});

async function createTemporaryDirectory() {
  const directory = await mkdtemp(join(tmpdir(), 'hss-videos-'));
  temporaryDirectories.push(directory);
  await mkdir(directory, { recursive: true });
  return directory;
}

async function writeVideo(directory, filename, value) {
  await writeFile(join(directory, filename), JSON.stringify(value), 'utf8');
}

function videoFile(overrides = {}) {
  const shared = {
    id: overrides.id ?? 'video-id',
    slug: overrides.slug ?? 'video-test',
    status: overrides.status ?? 'published',
    title: 'Vidéo test',
    url: overrides.url ?? 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    thumbnail: overrides.thumbnail ?? '/media/custom.webp',
    date: '2026-11-01',
    artistIds: ['artist-one', 'artist-two'],
    featured: overrides.featured ?? true,
    sortOrder: overrides.sortOrder ?? 10,
  };

  return {
    fr: { ...shared, description: 'Description française' },
    en: { ...shared, description: 'English description' },
  };
}
