import { Component, PLATFORM_ID, TransferState } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Show } from './show.model';
import { getUpcomingShows, SHOWS_REFERENCE_TIME, ShowsService } from './shows';

const show = (title: string, startsAt: string): Show => ({
  id: title,
  slug: 'test-event',
  status: 'published',
  title,
  startsAt,
  city: 'Liège',
  country: 'Belgique',
  venue: 'Studio Nord',
  artistIds: ['dr-reikai'],
  eventStatus: 'announced',
  translations: {},
});

const radioTitle = 'Passage Radio à Radio Prima';
const radioStart = Date.parse('2026-12-14T18:00:00+01:00');

@Component({ template: '' })
class RenderHost {}

describe('getUpcomingShows', () => {
  it('exclut les événements passés et ceux qui commencent exactement à la date de référence', () => {
    const referenceTime = Date.parse('2027-01-16T21:00:00+01:00');
    const source = [
      show('Passé', '2027-01-16T20:59:59+01:00'),
      show('À la limite', '2027-01-16T21:00:00+01:00'),
      show('À venir', '2027-01-16T21:00:01+01:00'),
    ];

    expect(getUpcomingShows(source, referenceTime).map(({ title }) => title)).toEqual(['À venir']);
  });

  it('classe les événements à venir dans l’ordre chronologique sans modifier la source', () => {
    const source = [
      show('Troisième', '2027-04-01T20:00:00+02:00'),
      show('Premier', '2027-02-01T20:00:00+01:00'),
      show('Deuxième', '2027-03-01T20:00:00+01:00'),
    ];
    const originalOrder = source.map(({ title }) => title);

    const result = getUpcomingShows(source, Date.parse('2027-01-01T00:00:00+01:00'));

    expect(result.map(({ title }) => title)).toEqual(['Premier', 'Deuxième', 'Troisième']);
    expect(source.map(({ title }) => title)).toEqual(originalOrder);
  });

  it('compare correctement des dates qui utilisent des fuseaux horaires différents', () => {
    const referenceTime = Date.parse('2027-01-16T20:00:00Z');
    const source = [
      show('Même instant', '2027-01-16T21:00:00+01:00'),
      show('Une minute après', '2027-01-16T15:01:00-05:00'),
      show('Une minute avant', '2027-01-16T20:59:00+01:00'),
    ];

    expect(getUpcomingShows(source, referenceTime).map(({ title }) => title)).toEqual([
      'Une minute après',
    ]);
  });
});

describe('ShowsService', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('réutilise dans le navigateur la date de référence transmise par le prérendu', () => {
    const prerenderTime = Date.parse('2026-11-29T22:00:00+01:00');
    vi.spyOn(Date, 'now').mockReturnValue(radioStart);
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
    });
    const transferState = TestBed.inject(TransferState);
    transferState.set(SHOWS_REFERENCE_TIME, prerenderTime);

    const service = TestBed.inject(ShowsService);

    expect(service.upcomingShows().map(({ title }) => title)).toContain(radioTitle);
    TestBed.createComponent(RenderHost).detectChanges();
    expect(service.upcomingShows().map(({ title }) => title)).not.toContain(radioTitle);
  });

  it('enregistre côté serveur la date utilisée pour filtrer les événements', () => {
    const prerenderTime = Date.parse('2026-11-29T22:00:00+01:00');
    vi.spyOn(Date, 'now').mockReturnValue(prerenderTime);
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
    });
    const transferState = TestBed.inject(TransferState);

    const service = TestBed.inject(ShowsService);

    expect(transferState.get(SHOWS_REFERENCE_TIME, 0)).toBe(prerenderTime);
    expect(service.upcomingShows().map(({ title }) => title)).toContain(radioTitle);
  });

  it('retire l’événement dès son début après le premier rendu', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(radioStart - 1000);
    const service = TestBed.inject(ShowsService);
    TestBed.createComponent(RenderHost).detectChanges();

    vi.advanceTimersByTime(999);
    expect(service.upcomingShows().map(({ title }) => title)).toContain(radioTitle);
    vi.advanceTimersByTime(1);
    expect(service.upcomingShows().map(({ title }) => title)).not.toContain(radioTitle);
  });
});
