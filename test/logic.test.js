import test from 'node:test';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  NIGHTS,
  night,
  eligibility,
  hardestOpen,
  sunset,
  checkClaim,
  checkJoin,
  ics,
} from '../public/logic.js';
test('30 Ramadan nights and 6 Eid nights, with Eid day left out', () => {
  assert.equal(NIGHTS.length, 36);
  assert.equal(night('E1'), undefined);
  assert.equal(night('F1').date, '2027-02-08');
  assert.equal(night('F30').date, '2027-03-09');
  assert.equal(night('E2').date, '2027-03-11');
});
test('Islamabad sunset is plausible', () => {
  const m = sunset('2027-02-08');
  assert.ok(m > 17 * 60 + 40 && m < 17 * 60 + 55, String(m));
  assert.ok(sunset('2027-03-09') > m);
});
test('90 day rule at its edges', () => {
  assert.equal(eligibility('F1', '2026-11-10').ok, true);
  const r = eligibility('F1', '2026-11-11');
  assert.equal(r.ok, false);
  assert.equal(r.ready, '2027-02-09');
  assert.ok(r.next.every((id) => night(id).date >= r.ready));
  assert.equal(eligibility('F1', '').ok, true);
});
test('giving just before Ramadan blocks every night', () => {
  const r = eligibility('F1', '2027-02-05');
  assert.equal(r.ok, false);
  assert.deepEqual(r.next, []);
});
test('hardest open night moves on once taken', () => {
  const a = hardestOpen({});
  assert.equal(a.drop, Math.max(...NIGHTS.filter((n) => !n.eid && n.n < 30).map((n) => n.drop)));
  assert.notEqual(hardestOpen({ [a.id]: { goal: 5, donors: [] } }).id, a.id);
});
test('bad input is refused', () => {
  assert.ok(checkClaim({ night: 'E1', masjid: 'Abc', area: 'G-9', goal: 30 }).error);
  assert.ok(checkClaim({ night: 'F1', masjid: 'Abc', area: 'G-9', goal: 999 }).error);
  assert.ok(checkJoin({ night: 'F1', name: '  ' }, '2026-12-14').error);
  assert.ok(checkJoin({ night: 'F1', name: 'Ali', last: '2026-02-31' }, '2026-12-14').error);
  assert.ok(checkJoin({ night: 'F1', name: 'Ali', last: '2026-12-01' }, '2026-12-14').error);
  assert.equal(checkJoin({ night: 'F1', name: '<b>Ali', group: 'Z' }, '2026-12-14').value.group, '');
  assert.ok(!('last' in checkJoin({ night: 'F20', name: 'Ali', last: '2026-10-01' }, '2026-12-14').value));
});
test('reminder starts an hour after sunset, in UTC', () => {
  const t = night('F1'),
    s = ics(t, { masjid: 'A, B', area: 'G-9' }, 'x');
  const m = t.sunset + 60 - 300;
  assert.ok(
    s.includes(
      `DTSTART:20270208T${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}00Z`,
    ),
  );
  assert.ok(s.includes('A\\, B'));
});
test('claim, join, fill and leave through the API', async () => {
  const file = path.join(os.tmpdir(), `tn-${process.pid}`, 'n.json');
  process.env.TN_FILE = file;
  const { default: api } = await import('../api/[action].js');
  const call = (action, body, method = 'POST') =>
    new Promise((r) => {
      const res = {
        setHeader() {},
        end(s) {
          r({ code: this.statusCode, body: JSON.parse(s) });
        },
      };
      api({ method, query: { action }, body }, res);
    });
  try {
    assert.equal((await call('join', { night: 'F1', name: 'Ali' })).code, 404);
    const won = await call('claim', { night: 'F1', masjid: 'Test Masjid', area: 'G-9', goal: 5 });
    assert.equal(won.code, 200);
    assert.ok(won.body.key);
    assert.ok(!JSON.stringify(won.body.nights).includes(won.body.key), 'the key never shows publicly');
    assert.equal((await call('release', { night: 'F1', key: 'wrong' })).code, 409);
    assert.equal((await call('release', { night: 'F1', key: won.body.key })).code, 200);
    const again = await call('claim', { night: 'F1', masjid: 'Test Masjid', area: 'G-9', goal: 5 });
    assert.equal(again.code, 200);
    assert.equal((await call('claim', { night: 'F1', masjid: 'Other', area: 'G-9', goal: 5 })).code, 409);
    const first = await call('join', { night: 'F1', name: 'Ali', group: 'O-' });
    assert.equal(first.code, 200);
    assert.deepEqual(first.body.nights.F1.donors, [{ name: 'Ali', group: 'O-' }]);
    assert.equal((await call('release', { night: 'F1', key: again.body.key })).code, 409);
    for (let i = 0; i < 4; i++) await call('join', { night: 'F1', name: 'P' + i });
    assert.equal((await call('join', { night: 'F1', name: 'Late' })).code, 409);
    assert.equal((await call('leave', { night: 'F1', id: 'wrong' })).code, 404);
    assert.equal((await call('leave', { night: 'F1', id: first.body.id })).body.F1.donors.length, 4);
  } finally {
    rmSync(path.dirname(file), { recursive: true, force: true });
  }
});
