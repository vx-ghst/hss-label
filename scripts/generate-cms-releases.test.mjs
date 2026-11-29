import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { generateCmsReleases, loadCmsReleases } from './generate-cms-releases.mjs';

function release(overrides = {}) {
  return {
    id: 'single-test',
    slug: 'single-test',
    status: 'published',
    title: 'Sortie test',
    type: 'single',
    date: '2026-11-27',
    artistIds: ['artist-test'],
    ...overrides,
  };
}

async function fixture(t) {
  const folder = await mkdtemp(join(tmpdir(), 'hss-cms-releases-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const options = {
    contentDirectory: join(folder, 'releases'),
    artistDirectory: join(folder, 'artists'),
    publicDirectory: join(folder, 'public'),
  };
  await mkdir(options.artistDirectory);
  await writeFile(
    join(options.artistDirectory, 'artist-test.json'),
    JSON.stringify({
      fr: {
        id: 'artist-test',
        slug: 'artist-test',
        status: 'published',
        name: 'Artiste',
        shortBio: 'Présentation',
        biography: 'Biographie',
        image: '/media/photo.webp',
        featured: true,
        sortOrder: 0,
      },
    }),
  );
  const write = async (name, value) => {
    await mkdir(options.contentDirectory, { recursive: true });
    await writeFile(
      join(options.contentDirectory, name),
      typeof value === 'string' ? value : JSON.stringify(value),
      'utf8',
    );
  };
  return { folder, options, write };
}

test('un dossier absent ou vide donne un catalogue public vide', async (t) => {
  const { options } = await fixture(t);
  assert.deepEqual(await loadCmsReleases(options), { publishedReleases: [] });
  await mkdir(options.contentDirectory);
  assert.deepEqual(await loadCmsReleases(options), { publishedReleases: [] });
});

test('génère une sortie bilingue et un extrait local, sans inclure les brouillons', async (t) => {
  const { options, write, folder } = await fixture(t);
  const fr = release({
    description: 'Présentation française',
    releaseState: 'upcoming',
    embedPresave: true,
    presaveUrl: 'https://too.fm/une-sortie',
    previews: [{ file: '/media/extrait%20test.mp3' }],
  });
  await mkdir(join(options.publicDirectory, 'media'), { recursive: true });
  await writeFile(join(options.publicDirectory, 'media', 'extrait test.mp3'), 'fixture');
  await write('a.json', { fr, en: { ...fr, description: 'English description' } });
  await write('b.json', { fr: release({ id: 'secret', slug: 'secret', status: 'draft' }) });
  const outputFile = join(folder, 'generated.ts');
  const { publishedReleases } = await generateCmsReleases({ ...options, outputFile });
  assert.equal(publishedReleases.length, 1);
  const [entry] = publishedReleases;
  assert.deepEqual(entry.artistIds, ['artist-test']);
  assert.deepEqual(entry.translations, {
    fr: { description: fr.description },
    en: { description: 'English description' },
  });
  assert.deepEqual(entry.previews, [{ file: '/media/extrait%20test.mp3', title: '' }]);
  assert.equal(entry.releaseState, 'upcoming');
  assert.equal(entry.presaveUrl, fr.presaveUrl);
  assert.equal(entry.image, '');
  assert.equal(entry.spotifyUrl, '');
  assert.doesNotMatch(await readFile(outputFile, 'utf8'), /secret/);
});

test('conserve les champs hérités et normalise les liens de la sortie disponible', async (t) => {
  const { options, write } = await fixture(t);
  const spotifyId = '4zKj7Q8J3R9lj8MqWmSqCa';
  const fr = release({
    type: 'mixtape',
    releaseState: 'available',
    listenUrl: 'https://too.fm/une-sortie',
    spotifyUrl: 'https://open.spotify.com/intl-fr/album/' + spotifyId + '?si=track',
    appleMusicUrl: 'https://embed.music.apple.com/be/album/un-titre/123456?i=98765&itsct=track',
    links: [{ url: 'https://example.org', label: 'Archive' }],
  });
  await write('a.json', { fr });
  const {
    publishedReleases: [entry],
  } = await loadCmsReleases(options);
  assert.equal(entry.spotifyUrl, 'https://open.spotify.com/album/' + spotifyId);
  assert.equal(entry.appleMusicUrl, 'https://music.apple.com/be/album/un-titre/123456?i=98765');
  assert.deepEqual(entry.links, fr.links);
  assert.equal(entry.featured, true);
  assert.equal(entry.sortOrder, 0);
  assert.deepEqual(entry.previews, []);
});

test('signale les JSON, dates, états, ressources et références invalides', async (t) => {
  const { options, write } = await fixture(t);
  await write('a.json', '{ invalide');
  await assert.rejects(loadCmsReleases(options), /a\.json.*JSON invalide/);
  for (const [changes, message] of [
    [{ id: 'Bad Id' }, /fr\.id/],
    [{ date: '2026-02-31' }, /fr\.date/],
    [{ status: 'live' }, /fr\.status/],
    [{ releaseState: 'draft' }, /fr\.releaseState/],
    [{ artistIds: ['absent'] }, /artiste inconnu "absent"/],
    [{ artistIds: ['artist-test', 'artist-test'] }, /artiste dupliqué/],
    [{ presaveUrl: 'https://too.fm.example.org/une-sortie' }, /fr\.presaveUrl/],
    [{ spotifyUrl: 'https://open.spotify.com/playlist/4zKj7Q8J3R9lj8MqWmSqCa' }, /fr\.spotifyUrl/],
    [
      { appleMusicUrl: 'https://music.apple.com@autre.example/be/album/123456' },
      /fr\.appleMusicUrl/,
    ],
    [{ previews: [{ file: 'https://example.org/full.mp3' }] }, /MP3 local/],
    [{ previews: [{ file: '/media/manquant.mp3' }] }, /introuvable dans public/],
  ]) {
    await write('a.json', { fr: release(changes) });
    await assert.rejects(loadCmsReleases(options), message);
  }
});

test('refuse les identifiants et slugs dupliqués et les champs communs divergents', async (t) => {
  const { options, write } = await fixture(t);
  const fr = release({ releaseState: 'available' });
  await write('a.json', { fr, en: { ...fr, releaseState: 'upcoming' } });
  await assert.rejects(loadCmsReleases(options), /champ dupliqué "releaseState"/);
  await write('a.json', { fr });
  await write('b.json', { fr: { ...fr, slug: 'autre-slug' } });
  await assert.rejects(loadCmsReleases(options), /identifiant dupliqué/);
  await write('b.json', { fr: { ...fr, id: 'autre-id' } });
  await assert.rejects(loadCmsReleases(options), /slug dupliqué/);
});
