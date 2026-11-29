import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { generateCmsShows, loadCmsShows } from './generate-cms-shows.mjs';

const artistIds = ['artist-one', 'artist-two', 'artist-three'];

function show(overrides = {}) {
  return {
    id: 'radio',
    slug: 'passage-radio',
    title: 'Passage radio',
    status: 'published',
    startsAt: '2026-12-14T18:00:00+01:00',
    venue: 'N/A',
    city: 'Liège',
    country: 'Belgique',
    artistIds,
    eventStatus: 'announced',
    ...overrides,
  };
}

async function fixture(t) {
  const folder = await mkdtemp(join(tmpdir(), 'hss-cms-shows-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const options = {
    contentDirectory: join(folder, 'shows'),
    artistDirectory: join(folder, 'artists'),
    outputFile: join(folder, 'generated.ts'),
  };
  await mkdir(options.artistDirectory);
  for (const id of artistIds) {
    await writeFile(
      join(options.artistDirectory, `${id}.json`),
      JSON.stringify({
        fr: {
          id,
          slug: id,
          status: 'published',
          name: id,
          shortBio: 'Présentation',
          biography: 'Biographie',
          image: '/media/photo.webp',
          featured: true,
          sortOrder: 0,
        },
      }),
    );
  }
  const write = async (value, name = 'radio.json') => {
    await mkdir(options.contentDirectory, { recursive: true });
    await writeFile(
      join(options.contentDirectory, name),
      typeof value === 'string' ? value : JSON.stringify(value),
    );
  };
  return { options, write };
}

test('génère les événements publiés, les relations multiples et le titre anglais', async (t) => {
  const { options, write } = await fixture(t);
  const fr = show({
    endsAt: '2026-12-14T18:00:00Z',
    ticketUrl: 'https://example.com/tickets?event=radio',
    eventStatus: 'sold_out',
  });
  await write({ fr, en: { ...fr, title: 'Radio appearance' } });
  await write({ fr: show({ id: 'secret', slug: 'secret', status: 'draft' }) }, 'draft.json');
  const { publishedShows } = await generateCmsShows(options);
  assert.equal(publishedShows.length, 1);
  assert.deepEqual(publishedShows[0], {
    ...fr,
    venue: '',
    translations: { en: { title: 'Radio appearance' } },
  });
  const source = await readFile(options.outputFile, 'utf8');
  assert.match(source, /cmsPublishedShows: readonly Show\[\]/);
  assert.doesNotMatch(source, /secret|N\/A/);
});

test('accepte le français seul et une traduction partielle ou vide', async (t) => {
  const { options, write } = await fixture(t);
  const fr = show({ eventStatus: 'cancelled', venue: 'Studio', ticketUrl: '' });
  await write({ fr });
  const {
    publishedShows: [french],
  } = await loadCmsShows(options);
  assert.equal(french.endsAt, undefined);
  assert.equal(french.ticketUrl, undefined);
  assert.equal(french.eventStatus, 'cancelled');
  assert.equal(french.venue, 'Studio');
  assert.deepEqual(french.translations, {});

  await write({ fr, en: { title: '' } });
  assert.deepEqual((await loadCmsShows(options)).publishedShows[0], french);
  await write({ fr, en: { title: 'On the radio' } });
  assert.deepEqual((await loadCmsShows(options)).publishedShows[0].translations, {
    en: { title: 'On the radio' },
  });
});

test('un dossier absent ou vide donne un catalogue public vide', async (t) => {
  const { options } = await fixture(t);
  assert.deepEqual(await loadCmsShows(options), { publishedShows: [] });
  await mkdir(options.contentDirectory);
  assert.deepEqual(await loadCmsShows(options), { publishedShows: [] });
});

test('les erreurs JSON et de structure indiquent le fichier et le champ', async (t) => {
  const { options, write } = await fixture(t);
  await write('{');
  await assert.rejects(loadCmsShows(options), /radio\.json.*JSON invalide/);
  await write({ en: {} });
  await assert.rejects(loadCmsShows(options), /radio\.json.*fr doit être un objet/);
  await write({ fr: show(), en: [] });
  await assert.rejects(loadCmsShows(options), /radio\.json.*en doit être un objet/);
});

test('refuse les incohérences entre les champs non traduisibles', async (t) => {
  const { options, write } = await fixture(t);
  const fr = show();
  for (const [field, value] of Object.entries({
    status: 'draft',
    startsAt: '2026-12-15T18:00:00+01:00',
    artistIds: [artistIds[0]],
    city: 'Namur',
  })) {
    await write({ fr, en: { title: 'Radio appearance', [field]: value } });
    await assert.rejects(
      loadCmsShows(options),
      new RegExp(`radio\\.json.*champ dupliqué "${field}"`),
    );
  }
});

test('exige des identifiants et des slugs uniques, y compris pour les brouillons', async (t) => {
  const { options, write } = await fixture(t);
  await write({ fr: show() }, 'a.json');
  await write({ fr: show({ slug: 'other', status: 'draft' }) }, 'b.json');
  await assert.rejects(loadCmsShows(options), /b\.json.*id dupliqué "radio".*a\.json/);
  await write({ fr: show({ id: 'other' }) }, 'b.json');
  await assert.rejects(loadCmsShows(options), /b\.json.*slug dupliqué "passage-radio".*a\.json/);
});

for (const [field, value, message] of [
  ['id', 'Radio Live', 'identifiant'],
  ['status', 'live', 'draft ou published'],
  ['eventStatus', 'complet', 'announced, sold_out ou cancelled'],
  ['startsAt', '2026-12-14T18:00:00', 'fuseau explicite'],
  ['startsAt', '2027-02-29T18:00:00+01:00', 'date ISO valide'],
  ['startsAt', '2026-12-14T24:00:00+01:00', 'date ISO valide'],
  ['endsAt', '2026-12-14T17:00:00Z', 'doit être après'],
  ['endsAt', '2026-12-14T18:30:00', 'fuseau explicite'],
  ['artistIds', [], 'au moins un'],
  ['artistIds', 'artist-one', 'au moins un'],
  ['artistIds', ['artist-one', 'artist-one'], 'artiste dupliqué'],
  ['artistIds', ['artist-unknown'], 'artiste inconnu'],
  ['ticketUrl', 'http://example.com/tickets', 'URL HTTPS valide'],
  ['ticketUrl', 'https://user@example.com/tickets', 'URL HTTPS valide'],
  ['ticketUrl', 'https://', 'URL HTTPS valide'],
]) {
  test(`refuse fr.${field} invalide (${JSON.stringify(value)})`, async (t) => {
    const { options, write } = await fixture(t);
    await write({ fr: show({ [field]: value }) });
    await assert.rejects(
      loadCmsShows(options),
      new RegExp(`radio\\.json.*fr\\.${field}.*${message}`),
    );
  });
}
