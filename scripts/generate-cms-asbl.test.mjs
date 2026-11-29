import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { generateCmsAsbl, loadCmsAsbl } from './generate-cms-asbl.mjs';

const temporaryDirectories = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true })),
  );
});

test('utilise le fallback Angular lorsque le fichier CMS est absent', async () => {
  const directory = await createTemporaryDirectory();
  assert.deepEqual(await loadCmsAsbl(join(directory, 'missing.json')), {
    cmsFileExists: false,
    content: undefined,
  });
});

test('charge single_file, les traductions et plusieurs activités', async () => {
  const result = await loadCmsAsbl(await writeAsbl(asblFile()));

  assert.equal(result.cmsFileExists, true);
  assert.equal(result.content.title, 'L’ASBL');
  assert.equal(result.content.activities.length, 2);
  assert.equal(result.content.translations.en.title, 'The nonprofit');
  assert.equal(result.content.translations.en.activities[1].title, 'Coaching');
  assert.equal(result.content.externalLinks[0].url, 'https://example.com');
  assert.deepEqual(result.content.team, []);
  assert.deepEqual(result.content.translations.fr.team, []);
  assert.deepEqual(result.content.translations.en.team, []);
});

test('génère l’équipe dans l’ordre éditorial avec ses rôles et descriptions FR/EN', async () => {
  const value = asblFile();
  const ids = ['artiste-b', 'artiste-a'];
  value.fr.team = ids.map((artistId) => teamMember(artistId));
  value.en.team = ids.map((artistId) => ({
    artistId,
    role: 'Rap coach',
    description: `**English profile** for ${artistId}.`,
  }));
  const contentFile = await writeAsbl(value);
  const outputFile = join(await createTemporaryDirectory(), 'cms-asbl.generated.ts');
  const { content } = await generateCmsAsbl({ contentFile, outputFile });

  assert.deepEqual(content.team, value.fr.team);
  assert.deepEqual(content.translations.fr.team, value.fr.team);
  assert.deepEqual(content.translations.en.team, value.en.team);
  const generated = await readFile(outputFile, 'utf8');
  assert.ok(generated.includes(JSON.stringify(content, null, 2)));
});

test('accepte une équipe lorsque seule la locale FR est activée', async () => {
  const value = asblFile();
  delete value.en;
  value.fr.team = [teamMember('artiste-a')];

  const { content } = await loadCmsAsbl(await writeAsbl(value));
  assert.deepEqual(content.team, value.fr.team);
  assert.equal(content.translations.en, undefined);
});

test('valide la liste, les champs requis et les identifiants uniques des membres', async () => {
  const invalidTeams = [
    [null, /fr\.team doit être une liste/],
    [[false], /fr\.team\[0\] doit être un objet/],
    [[teamMember(' ')], /fr\.team\[0\]\.artistId est requis/],
    [[{ ...teamMember('artiste-a'), role: 1 }], /fr\.team\[0\]\.role est requis/],
    [[{ ...teamMember('artiste-a'), description: '' }], /fr\.team\[0\]\.description est requis/],
    [[teamMember('artiste-a'), teamMember('artiste-a')], /fr\.team\[1\]\.artistId est en double/],
  ];

  for (const [team, error] of invalidTeams) {
    const value = asblFile();
    value.fr.team = team;
    const file = await writeAsbl(value);
    await assert.rejects(() => loadCmsAsbl(file), error);
  }
});

test('refuse des identifiants ou un ordre différents entre FR et EN', async () => {
  const value = asblFile();
  value.fr.team = ['artiste-a', 'artiste-b'].map(teamMember);

  for (const ids of [[], ['artiste-a', 'artiste-c'], ['artiste-b', 'artiste-a']]) {
    value.en.team = ids.map(teamMember);
    const file = await writeAsbl(value);
    await assert.rejects(() => loadCmsAsbl(file), /les identifiants et l’ordre de team/);
  }
});

test('vérifie que l’ancienne activité Équipe ne figure plus dans les contenus FR/EN', async () => {
  const { content } = await loadCmsAsbl();
  const oldTitles = ['L’équipe Highschool Surgery', 'The Highschool Surgery team'];

  for (const locale of Object.values(content?.translations ?? {})) {
    assert.ok(locale.activities.every(({ title }) => !oldTitles.includes(title)));
  }
});

test('accepte les champs facultatifs absents et une liste d’activités vide', async () => {
  const value = asblFile();
  for (const locale of ['fr', 'en']) {
    delete value[locale].image;
    delete value[locale].presentation;
    delete value[locale].missions;
    delete value[locale].activities;
    delete value[locale].email;
    delete value[locale].phone;
    delete value[locale].externalLinks;
  }

  const result = await loadCmsAsbl(await writeAsbl(value));
  assert.equal(result.content.image, '');
  assert.equal(result.content.presentation, '');
  assert.deepEqual(result.content.activities, []);
  assert.deepEqual(result.content.externalLinks, []);
});

test('signale un champ requis ou un type invalide', async () => {
  const missing = asblFile();
  delete missing.fr.title;
  const missingFile = await writeAsbl(missing);
  await assert.rejects(() => loadCmsAsbl(missingFile), /fr\.title est requis/);

  const invalid = asblFile();
  invalid.fr.activities = 'atelier';
  const invalidFile = await writeAsbl(invalid);
  await assert.rejects(() => loadCmsAsbl(invalidFile), /fr\.activities doit être une liste/);
});

test('valide les liens HTTPS, l’email et le téléphone', async () => {
  const invalidLink = asblFile();
  invalidLink.fr.externalLinks[0].url = 'javascript:alert(1)';
  const invalidLinkFile = await writeAsbl(invalidLink);
  await assert.rejects(() => loadCmsAsbl(invalidLinkFile), /doit être une URL HTTPS/);

  const invalidEmail = asblFile();
  invalidEmail.fr.email = 'invalid';
  const invalidEmailFile = await writeAsbl(invalidEmail);
  await assert.rejects(() => loadCmsAsbl(invalidEmailFile), /adresse email valide/);

  const invalidPhone = asblFile();
  invalidPhone.fr.phone = 'call-me';
  const invalidPhoneFile = await writeAsbl(invalidPhone);
  await assert.rejects(() => loadCmsAsbl(invalidPhoneFile), /numéro de téléphone valide/);
});

test('refuse des coordonnées dupliquées incohérentes entre FR et EN', async () => {
  const value = asblFile();
  value.en.email = 'other@example.com';
  const file = await writeAsbl(value);

  await assert.rejects(() => loadCmsAsbl(file), /champ dupliqué "email" diffère/);
});

async function createTemporaryDirectory() {
  const directory = await mkdtemp(join(tmpdir(), 'hss-asbl-'));
  temporaryDirectories.push(directory);
  return directory;
}

async function writeAsbl(value) {
  const directory = await createTemporaryDirectory();
  const file = join(directory, 'asbl.json');
  await writeFile(file, JSON.stringify(value), 'utf8');
  return file;
}

function asblFile() {
  return {
    fr: locale({ title: 'L’ASBL', activityTitle: 'Ateliers' }),
    en: locale({ title: 'The nonprofit', activityTitle: 'Workshops' }),
  };
}

function teamMember(artistId) {
  return { artistId, role: 'Coaching rap', description: `**Profil FR** de ${artistId}.` };
}

function locale({ title, activityTitle }) {
  return {
    title,
    eyebrow: 'HighSchool Surgery',
    introduction: 'Une introduction.',
    image: '/media/asbl.webp',
    presentation: '**Présentation** sécurisée.',
    missions: '- Mission une\n- Mission deux',
    activities: [
      { title: activityTitle, description: 'Description **Markdown**.', image: '' },
      { title: 'Coaching', description: 'Description du coaching.', image: '/media/coaching.webp' },
    ],
    email: 'contact@example.com',
    phone: '+32 4 000 00 00',
    externalLinks: [{ label: 'Site', url: 'https://example.com' }],
  };
}
