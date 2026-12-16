import assert from 'node:assert/strict';
import { test } from 'node:test';
import profile from '../game.profile.json' with { type: 'json' };

const season = () => import('../seasonal/calendar.mjs');

test('seasonal decoration clears when the lobby transitions to an active round', async () => {
  const { decorateSeason } = await import('../seasonal/decorate.mjs');
  const container = { dataset: {} };
  const context = { config: hu, now: new Date('2026-08-20T12:00Z') };
  decorateSeason(container, { ...context, surface: 'lobby' });
  assert.equal(container.dataset.seasonalTheme, 'hungary-august-20');
  decorateSeason(container, { ...context, surface: 'playing' });
  assert.equal(Object.hasOwn(container.dataset, 'seasonalTheme'), false);
});
const hu = { enabled: true, region: 'HU', timeZone: 'Europe/Budapest' };
const theme = async (date, config = hu, surface = 'lobby') =>
  (await season()).seasonalTheme({ config, surface, now: new Date(date) })?.id;

test('exported profile is off by default, including on Halloween', async () => {
  assert.equal(profile.seasonal?.enabled, false);
  assert.equal(await theme('2026-10-31T12:00Z', profile.seasonal), undefined);
});
test('Hungary day starts and ends at Budapest midnight, and does not apply abroad', async () => {
  assert.equal(await theme('2026-08-19T21:59:59Z'), undefined);
  assert.equal(await theme('2026-08-19T22:00:00Z'), 'hungary-august-20');
  assert.equal(await theme('2026-08-20T22:00:00Z'), undefined);
  assert.equal(await theme('2026-08-20T12:00Z', { ...hu, region: 'US' }), undefined);
});
test('only landing, lobby and TV waiting receive decorations', async () => {
  for (const surface of ['landing', 'lobby', 'tv-waiting']) {
    assert.equal(await theme('2026-10-31T12:00Z', hu, surface), 'halloween');
  }
  for (const surface of ['countdown', 'playing', 'results', undefined, 'tv-playing']) {
    const { seasonalTheme } = await season();
    assert.equal(seasonalTheme({ config: hu, surface, now: new Date('2026-10-31T12:00Z') }), null);
  }
});
test('Western Easter follows its movable date across years', async () => {
  for (const date of ['2026-04-04T12:00Z', '2026-04-06T12:00Z', '2027-03-28T12:00Z']) {
    assert.equal(await theme(date), 'easter');
  }
  assert.equal(await theme('2026-04-07T12:00Z'), undefined);
});
test('Christmas and New Year share a year-spanning window', async () => {
  assert.equal(await theme('2026-12-24T12:00Z'), 'year-end');
  assert.equal(await theme('2027-01-01T12:00Z'), 'year-end');
  assert.equal(await theme('2027-01-02T12:00Z'), undefined);
});
test('bad inputs fail closed', async () => {
  assert.equal(await theme('2026-10-31T12:00Z', { ...hu, timeZone: 'invalid' }), undefined);
  assert.equal(await theme('2026-10-31T12:00Z', { ...hu, region: undefined }), undefined);
  assert.equal(await theme('invalid'), undefined);
});
