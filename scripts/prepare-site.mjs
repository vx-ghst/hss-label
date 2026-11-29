import { copyFile, mkdir, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { marked } from 'marked';
import { generateCmsArtists } from './generate-cms-artists.mjs';
import { generateCmsAsbl } from './generate-cms-asbl.mjs';
import { generateCmsReleases } from './generate-cms-releases.mjs';
import { generateCmsSettings } from './generate-cms-settings.mjs';
import { generateCmsShows } from './generate-cms-shows.mjs';
import { generateCmsVideos } from './generate-cms-videos.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const mediaUrlPrefix = '/media/';
// Site-owned assets that are served even without CMS content.
const publicSiteMedia = [
  'atlas.webp',
  'barlow-OFL.txt',
  'barlow.woff2',
  'contre.webp',
  'coupe.webp',
  'hss.svg',
  'ligne.webp',
  'nuit.webp',
  'salle.webp',
];
const productionBranch = 'main';
const noindex = '<meta name="robots" content="noindex, nofollow" />';

export function prepareIndex(template, env = process.env) {
  if (!template.includes(noindex)) {
    throw new Error('La directive robots de sécurité est absente de src/index.html.');
  }
  const publicIndexing =
    env.CF_PAGES === '1' &&
    env.CF_PAGES_BRANCH === productionBranch &&
    env.HSS_ENABLE_INDEXING === '1';
  const index = publicIndexing ? template.replace(noindex, '') : template;
  const settings = [];
  const days = env.HSS_CONSENT_DAYS;
  if (/^[1-9]\d{0,2}$/.test(days) && Number(days) <= 365) {
    settings.push(`<meta name="hss-consent-days" content="${days}" />`);
  }
  if (env.HSS_ANALYTICS_PRIVACY_APPROVED === '1') {
    const ga4Id = env.HSS_GA4_MEASUREMENT_ID;
    const metaId = env.HSS_META_PIXEL_ID;
    if (/^G-[A-Z0-9]{10}$/.test(ga4Id)) {
      settings.push(`<meta name="hss-ga4-measurement-id" content="${ga4Id}" />`);
    }
    if (/^\d{1,32}$/.test(metaId)) {
      settings.push(`<meta name="hss-meta-pixel-id" content="${metaId}" />`);
    }
  }
  return settings.length
    ? index.replace('</head>', `  ${settings.join('\n    ')}\n  </head>`)
    : index;
}

export function collectMedia({ artists, videos, releases, asbl, settings }) {
  const media = new Set();

  function include(url) {
    if (!url?.startsWith(mediaUrlPrefix)) return;
    const segments = url.split(/[?#]/, 1)[0].slice(mediaUrlPrefix.length).split('/');
    const invalidSegment = /[/\\:\x00-\x1f\x7f]/;
    const names = segments.map(decodeURIComponent);
    if (names.some((name) => !name || name === '.' || name === '..' || invalidSegment.test(name))) {
      throw new Error('Chemin de média Sveltia invalide : ' + url);
    }
    media.add(names.join('/'));
  }

  function includeMarkdown(source) {
    if (!source) return;
    marked.walkTokens(marked.lexer(source), (token) => {
      if (token.type === 'image' || token.type === 'link') include(token.href);
    });
  }

  for (const artist of artists) {
    include(artist.image);
    for (const photo of artist.gallery ?? []) include(photo.image);
    includeMarkdown(artist.biography);
    for (const translation of Object.values(artist.translations)) {
      includeMarkdown(translation.biography);
    }
  }
  for (const video of videos) include(video.thumbnail);
  for (const release of releases) {
    include(release.image);
    if (release.releaseState === 'upcoming') {
      for (const preview of release.previews) include(preview.file);
    }
  }
  include(settings?.site.logo);
  if (asbl) {
    include(asbl.image);
    for (const translation of [asbl, ...Object.values(asbl.translations)]) {
      includeMarkdown(translation.presentation);
      includeMarkdown(translation.missions);
      for (const activity of translation.activities) {
        include(activity.image);
        includeMarkdown(activity.description);
      }
      for (const member of translation.team ?? []) includeMarkdown(member.description);
    }
  }
  return media;
}

export async function stageMedia(project, media) {
  const stagingRoot = resolve(project, '.angular/hss-build');
  const output = join(stagingRoot, 'media');
  const source = resolve(project, 'public/media');
  const files = [];
  if (media.size) {
    const sourceRoot = await realpath(source);
    for (const name of media) {
      const file = await realpath(resolve(source, name));
      const locator = relative(sourceRoot, file);
      if (isAbsolute(locator) || locator === '..' || locator.startsWith('..' + sep)) {
        throw new Error('Média hors du dossier public/media : ' + name);
      }
      if (!(await stat(file)).isFile()) throw new Error('Média Sveltia invalide : ' + name);
      files.push({ file, name });
    }
  }

  // Rebuild the allowlist from scratch so removed and unpublished files cannot linger.
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  for (const { file, name } of files) {
    const destination = join(output, name);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(file, destination);
  }
}

async function prepareSite() {
  const template = await readFile(join(root, 'src/index.html'), 'utf8');
  const index = prepareIndex(template);
  const { publishedArtists } = await generateCmsArtists();
  const { publishedVideos } = await generateCmsVideos();
  const { settings } = await generateCmsSettings();
  const { content: asbl } = await generateCmsAsbl();
  const { publishedReleases } = await generateCmsReleases();
  const { publishedShows } = await generateCmsShows();
  const media = collectMedia({
    artists: publishedArtists,
    videos: publishedVideos,
    releases: publishedReleases,
    asbl,
    settings,
  });
  await stageMedia(root, new Set([...publicSiteMedia, ...media]));
  await writeFile(join(root, '.angular/hss-build/index.html'), index, 'utf8');
  console.log(
    '[CMS] ' +
      `${publishedArtists.length} artiste(s), ${publishedVideos.length} vidéo(s), ` +
      `${publishedReleases.length} sortie(s), ${publishedShows.length} événement(s) ` +
      `et ${media.size} média(s) Sveltia dans le site public.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  prepareSite().catch((error) => {
    console.error('[CMS]', error.message);
    process.exitCode = 1;
  });
}
