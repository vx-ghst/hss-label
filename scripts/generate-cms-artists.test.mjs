import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { generateCmsArtists, loadCmsArtists } from './generate-cms-artists.mjs';

const temporaryDirectories = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true })),
  );
});

test('utilise le fallback uniquement lorsqu’aucun fichier CMS n’existe', async () => {
  const missingDirectory = join(tmpdir(), `hss-artists-absent-${Date.now()}`);
  assert.deepEqual(await loadCmsArtists(missingDirectory), {
    cmsFilesExist: false,
    publishedArtists: [],
  });

  const directory = await createTemporaryDirectory();
  assert.deepEqual(await loadCmsArtists(directory), {
    cmsFilesExist: false,
    publishedArtists: [],
  });
});

test('charge la structure single_file et exclut les brouillons du module public', async () => {
  const directory = await createTemporaryDirectory();
  await writeArtist(
    directory,
    'published.json',
    artistFile({ id: 'published', slug: 'publie', status: 'published' }),
  );
  await writeArtist(
    directory,
    'draft.json',
    artistFile({ id: 'draft', slug: 'brouillon', status: 'draft' }),
  );

  const result = await loadCmsArtists(directory);

  assert.equal(result.cmsFilesExist, true);
  assert.deepEqual(
    result.publishedArtists.map(({ slug }) => slug),
    ['publie'],
  );
  assert.equal(result.publishedArtists[0].translations.fr.shortBio, 'Bio courte FR');
  assert.equal(result.publishedArtists[0].translations.en.shortBio, 'Short bio EN');
  assert.deepEqual(result.publishedArtists[0].gallery, []);
});

test('génère les images dans l’ordre éditorial avec leurs textes localisés et exclut la galerie des brouillons', async () => {
  const { directory, publicDirectory } = await galleryFixture();
  const entry = artistFile();
  entry.fr.gallery = [
    { image: '/media/Portrait 1.png', alt: 'Portrait en studio', caption: 'Liège' },
    { image: '/media/Plan large.webp', alt: 'Vue de la scène' },
  ];
  entry.en.gallery = [
    { image: '/media/Portrait%201.png', alt: 'Studio portrait' },
    { image: '/media/Plan large.webp', caption: 'On stage' },
  ];
  const draft = artistFile({ id: 'draft', slug: 'draft', status: 'draft' });
  draft.fr.gallery = [{ image: '/media/Portrait 1.png', alt: 'Réservé au brouillon' }];
  await writeArtist(directory, 'published.json', entry);
  await writeArtist(directory, 'draft.json', draft);
  const outputFile = join(publicDirectory, 'artists.generated.ts');
  const {
    publishedArtists: [artist],
  } = await generateCmsArtists({
    contentDirectory: directory,
    publicDirectory,
    outputFile,
  });

  assert.equal(artist.image, '/media/test.webp');
  assert.deepEqual(artist.gallery, [
    {
      image: '/media/Portrait%201.png',
      alt: 'Portrait en studio',
      caption: 'Liège',
      translations: { en: { alt: 'Studio portrait', caption: '' } },
    },
    {
      image: '/media/Plan%20large.webp',
      alt: 'Vue de la scène',
      caption: '',
      translations: { en: { alt: '', caption: 'On stage' } },
    },
  ]);
  assert.doesNotMatch(await readFile(outputFile, 'utf8'), /Réservé au brouillon/);
});

test('accepte une galerie française seule et refuse un ordre différent en anglais', async () => {
  const { directory, publicDirectory } = await galleryFixture();
  const entry = artistFile();
  entry.fr.gallery = [
    { image: '/media/Portrait 1.png', alt: 'Portrait' },
    { image: '/media/Plan large.webp', alt: 'Plan large' },
  ];
  await writeArtist(directory, 'artist.json', entry);
  const original = await loadCmsArtists(directory, publicDirectory);
  assert.deepEqual(
    original.publishedArtists[0].gallery.map((photo) => photo.translations),
    [{}, {}],
  );
  entry.en.gallery = [...entry.fr.gallery].reverse();
  await writeArtist(directory, 'artist.json', entry);
  await assert.rejects(loadCmsArtists(directory, publicDirectory), /même ordre en fr et en/);
});

test('valide format, chemin, présence du fichier et texte alternatif', async () => {
  const { directory, publicDirectory } = await galleryFixture();
  const entry = artistFile();
  for (const [value, message] of [
    ['pas une liste', /fr\.gallery doit être une liste/],
    [[{ image: 'https://example.org/image.jpg', alt: 'Portrait' }], /image locale/],
    [[{ image: '/media/%2e%2e/image.jpg', alt: 'Portrait' }], /image locale/],
    [[{ image: '/media/photo%2fautre.jpg', alt: 'Portrait' }], /image locale/],
    [[{ image: '/media/file.mp3', alt: 'Portrait' }], /image locale/],
    [[{ image: '/media/missing.jpg', alt: 'Portrait' }], /introuvable dans public/],
    [[{ image: '/media/Portrait 1.png', alt: ' ' }], /doit décrire la photo en français/],
  ]) {
    entry.fr.gallery = value;
    await writeArtist(directory, 'artist.json', entry);
    await assert.rejects(loadCmsArtists(directory, publicDirectory), message);
  }
});

test('ne réactive pas le fallback lorsque tous les artistes CMS sont en brouillon', async () => {
  const directory = await createTemporaryDirectory();
  await writeArtist(directory, 'draft.json', artistFile({ status: 'draft' }));

  const result = await loadCmsArtists(directory);

  assert.equal(result.cmsFilesExist, true);
  assert.deepEqual(result.publishedArtists, []);
});

test('signale les slugs dupliqués avec les fichiers concernés', async () => {
  const directory = await createTemporaryDirectory();
  await writeArtist(directory, 'first.json', artistFile({ id: 'first', slug: 'duplicate' }));
  await writeArtist(directory, 'second.json', artistFile({ id: 'second', slug: 'duplicate' }));

  await assert.rejects(() => loadCmsArtists(directory), /slug dupliqué "duplicate".*first\.json/);
});

test('signale un JSON invalide et un champ requis manquant', async () => {
  const directory = await createTemporaryDirectory();
  await writeFile(join(directory, 'invalid.json'), '{ invalid', 'utf8');
  await assert.rejects(() => loadCmsArtists(directory), /invalid\.json : JSON invalide/);

  await rm(join(directory, 'invalid.json'));
  const entry = artistFile();
  delete entry.fr.biography;
  delete entry.en.biography;
  await writeArtist(directory, 'missing.json', entry);
  await assert.rejects(() => loadCmsArtists(directory), /fr\.biography est requis/);
});

async function createTemporaryDirectory() {
  const directory = await mkdtemp(join(tmpdir(), 'hss-artists-'));
  temporaryDirectories.push(directory);
  await mkdir(directory, { recursive: true });
  return directory;
}

async function writeArtist(directory, filename, value) {
  await writeFile(join(directory, filename), JSON.stringify(value), 'utf8');
}

async function galleryFixture() {
  const directory = await createTemporaryDirectory();
  const publicDirectory = join(directory, 'public');
  await mkdir(join(publicDirectory, 'media'), { recursive: true });
  for (const file of ['Portrait 1.png', 'Plan large.webp']) {
    await writeFile(join(publicDirectory, 'media', file), 'fixture');
  }
  return { directory, publicDirectory };
}

function artistFile(overrides = {}) {
  const shared = {
    id: overrides.id ?? 'artist-id',
    slug: overrides.slug ?? 'artiste-test',
    status: overrides.status ?? 'published',
    name: 'Artiste Test',
    image: '/media/test.webp',
    featured: overrides.featured ?? true,
    sortOrder: overrides.sortOrder ?? 10,
    links: [{ label: 'Site', url: 'https://example.com' }],
  };

  return {
    fr: { ...shared, shortBio: 'Bio courte FR', biography: 'Biographie FR' },
    en: { ...shared, shortBio: 'Short bio EN', biography: 'Biography EN' },
  };
}
