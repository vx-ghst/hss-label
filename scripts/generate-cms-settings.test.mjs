import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { loadCmsSettings } from './generate-cms-settings.mjs';

const temporaryDirectories = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true })),
  );
});

test('utilise les réglages Angular lorsque le fichier CMS est absent', async () => {
  const directory = await createTemporaryDirectory();
  assert.deepEqual(await loadCmsSettings(join(directory, 'missing.json')), {
    cmsFileExists: false,
    settings: undefined,
  });
});

test('charge la structure single_file et conserve les traductions FR/EN', async () => {
  const file = await writeSettings(settingsFile());
  const result = await loadCmsSettings(file);

  assert.equal(result.cmsFileExists, true);
  assert.equal(result.settings.site.city, 'Liège');
  assert.equal(result.settings.sections.releases.menuLabel, 'Sorties');
  assert.equal(result.settings.translations.en.city, 'Liège, Belgium');
  assert.equal(result.settings.translations.en.sections.releases.menuLabel, 'Releases');
  assert.equal(result.settings.secondaryMenu.asbl.label, 'Association');
  assert.equal(result.settings.merch.shopifyUrl, 'https://shop.hss-label.be');
  assert.equal(result.settings.beatStars.url, 'https://hss-label.beatstars.com');
});

test('accepte les champs facultatifs absents', async () => {
  const value = settingsFile();
  for (const locale of ['fr', 'en']) {
    delete value[locale].logo;
    delete value[locale].socialLinks;
    delete value[locale].merch.shopifyUrl;
    delete value[locale].beatStars;
  }
  const result = await loadCmsSettings(await writeSettings(value));

  assert.equal(result.settings.site.logo, '');
  assert.deepEqual(result.settings.site.socialLinks, []);
  assert.equal(result.settings.merch.shopifyUrl, '');
  assert.deepEqual(result.settings.beatStars, { url: '', playerId: '' });
});

test('signale les champs requis manquants et les types invalides', async () => {
  const missing = settingsFile();
  delete missing.fr.sections.videos.menuLabel;
  const missingFile = await writeSettings(missing);
  await assert.rejects(
    () => loadCmsSettings(missingFile),
    /fr\.sections\.videos\.menuLabel est requis/,
  );

  const invalid = settingsFile();
  invalid.fr.sections.artists.enabled = 'yes';
  const invalidFile = await writeSettings(invalid);
  await assert.rejects(
    () => loadCmsSettings(invalidFile),
    /fr\.sections\.artists\.enabled doit être un booléen/,
  );
});

test('refuse une valeur dupliquée différente entre les locales', async () => {
  const value = settingsFile();
  value.en.sections.shows.enabled = false;
  const file = await writeSettings(value);

  await assert.rejects(
    () => loadCmsSettings(file),
    /champ dupliqué "sections\.shows\.enabled" diffère/,
  );
});

async function createTemporaryDirectory() {
  const directory = await mkdtemp(join(tmpdir(), 'hss-settings-'));
  temporaryDirectories.push(directory);
  return directory;
}

async function writeSettings(value) {
  const directory = await createTemporaryDirectory();
  const file = join(directory, 'site.json');
  await writeFile(file, JSON.stringify(value), 'utf8');
  return file;
}

function settingsFile() {
  const duplicated = {
    name: 'HighSchool Surgery',
    shortName: 'HSS LABEL',
    logo: '/media/hss.svg',
    socialLinks: [{ label: 'Instagram', url: 'https://instagram.com/hss' }],
  };

  return {
    fr: locale({
      ...duplicated,
      city: 'Liège',
      releaseLabel: 'Sorties',
      asblLabel: 'Association',
      merchLabel: 'Boutique',
    }),
    en: locale({
      ...duplicated,
      city: 'Liège, Belgium',
      releaseLabel: 'Releases',
      asblLabel: 'Nonprofit',
      merchLabel: 'Shop',
    }),
  };
}

function locale({ name, shortName, city, logo, socialLinks, releaseLabel, asblLabel, merchLabel }) {
  return {
    name,
    shortName,
    city,
    logo,
    socialLinks,
    sections: {
      home: section('Home', 'Accueil', { showInMenu: false, hideWhenEmpty: false }),
      releases: section(releaseLabel, releaseLabel),
      videos: section('Videos', 'Vidéos'),
      artists: section('Artists', 'Artistes'),
      shows: section('Shows', 'Concerts'),
      beats: section('BeatStars', 'Instrumentales'),
    },
    secondaryMenu: {
      asbl: { enabled: true, label: asblLabel },
      beats: { enabled: true, label: 'Beats' },
    },
    merch: {
      enabled: true,
      label: merchLabel,
      shopifyUrl: 'https://shop.hss-label.be',
      openInNewTab: true,
    },
    beatStars: {
      url: 'https://hss-label.beatstars.com',
      playerId: 'hss-player-1',
    },
  };
}

function section(menuLabel, navigationLabel, overrides = {}) {
  return {
    enabled: true,
    hideWhenEmpty: true,
    showInMenu: true,
    menuLabel,
    navigationLabel,
    ...overrides,
  };
}
