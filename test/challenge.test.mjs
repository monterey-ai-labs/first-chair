// Run with node --test test/challenge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clock, difference, raceLink, readRace, tenths} from '../challenge.js';

const {courses} = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url)));
const runs = courses.map(c => Object.freeze({name: c.n}));

test('every run and both kinds of gear make a unique link, independent of menu order', () => {
  const sorted = [...runs].reverse();
  const links = new Set();
  for (const course of runs) for (const sled of [true, false]) {
    const link = raceLink(course, sled, 476);
    const url = new URL(link);
    assert.equal(url.origin, 'https://opentoken2.vercel.app');
    assert.equal(url.search, '');
    assert.equal(url.hash, '');
    const [, trail, gear, time] = /^\/ski\/([a-z0-9-]+)-(skis|sled)-([1-9]\d*)$/.exec(url.pathname);
    const oldLink = '#race=' + [trail, gear, time].join('.');
    assert.deepEqual(readRace(oldLink, sorted), {course, sled, ticks: 476});
    links.add(link);
  }
  assert.equal(links.size, 2 * courses.length);
  assert.ok(links.has('https://opentoken2.vercel.app/ski/gunbarrel-skis-476'));
});

test('a link can supply only a known course, skis or sled and a positive target in tenths', () => {
  for (const hash of [
    '', '#race=missing-trail.skis.1', '#race=gunbarrel.bike.5', '#race=gunbarrel.skis.0',
    '#race=gunbarrel.skis.01', '#race=gunbarrel.sled.-1', '#race=gunbarrel.sled.1e7',
    '#race=gunbarrel.skis.1.2', '#race=gunbarrel.skis.1000000', '#race=gunbarrel.skis.145&player=someone',
    '#race=gunbarrel.skis.123#more', '#race=gunbarrel%2eskis.5', '#race=gunbarrel.skis.1?time=3',
  ]) assert.equal(readRace(hash, runs), null, hash);
  for (const n of [NaN, Infinity, 0, -1, 1.5, 1e6]) assert.equal(raceLink(runs[0], true, n), null);
});

test('finish comparison uses the same tenths and minute boundaries as the clock', () => {
  assert.equal(clock(tenths(59.98)), '1:00.0');
  assert.equal(clock(tenths(64.22)), '1:04.2');
  assert.equal(difference(tenths(23.741), 237), 'Tied at 23.7 s');
  assert.equal(difference(235, 237), '0.2 s faster');
  assert.equal(difference(248, 237), '1.1 s slower');
});
