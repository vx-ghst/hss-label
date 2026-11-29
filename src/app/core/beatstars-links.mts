const proPagePattern = /^https:\/\/([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.beatstars\.com\/?$/i;

export function parseBeatStarsProPage(value: string): string | undefined {
  const account = proPagePattern.exec(value)?.[1].toLowerCase();
  if (!account || account === 'www' || account === 'player') return undefined;
  return `https://${account}.beatstars.com`;
}

export function beatStarsPlayerUrl(storeId: string): string | undefined {
  if (!/^[1-9]\d*$/.test(storeId)) return undefined;
  return `https://player.beatstars.com/?storeId=${storeId}`;
}
