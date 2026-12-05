import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALARM_MODES, createClient, parseMode, sensorKind } from '../src/lupusec.js';
import { fakePanel } from './helpers.js';

test('parseMode understands the panel wording', () => {
  assert.equal(parseMode('Disarm'), ALARM_MODES.DISARMED);
  assert.equal(parseMode('Arm'), ALARM_MODES.ARMED_AWAY);
  assert.equal(parseMode('Home1'), ALARM_MODES.ARMED_HOME);
  assert.equal(parseMode(undefined), ALARM_MODES.DISARMED);
});

test('getSnapshot keeps doors and motion detectors only', async () => {
  const panel = fakePanel({ mode: 'Arm', alarm: 1 });
  panel.sensors[0].status = 'Door Open';
  const snapshot = await panel.client.getSnapshot();
  assert.equal(snapshot.mode, ALARM_MODES.ARMED_AWAY);
  assert.equal(snapshot.alarm, true);
  assert.deepEqual(
    snapshot.sensors.map((s) => [s.id, s.kind, s.active]),
    [
      ['RF:01', 'door', true],
      ['RF:02', 'motion', false],
    ],
  );
  assert.equal(sensorKind({ type: 11 }), undefined);
});

test('requests carry the basic authentication', async () => {
  const panel = fakePanel();
  await panel.client.getSnapshot();
  const expected = `Basic ${Buffer.from('admin:pw').toString('base64')}`;
  assert.ok(panel.calls.every((c) => c.headers.Authorization === expected));
});

test('setMode fetches a token and posts the mode number', async () => {
  const panel = fakePanel();
  await panel.client.setMode(ALARM_MODES.ARMED_HOME);
  assert.deepEqual(panel.posts, [{ token: 'tok', body: 'area=1&mode=2' }]);
  await assert.rejects(panel.client.setMode('nope'), /Unknown alarm mode/);
});

test('refused credentials, server errors and bad JSON are reported', async () => {
  const make = (status, body = '{}') =>
    createClient({ username: 'a', password: 'b' }, async () => ({ status, body }));
  await assert.rejects(make(401).getSnapshot(), /refused the credentials/);
  await assert.rejects(make(500).getSnapshot(), /HTTP 500/);
  await assert.rejects(make(200, '<html>').getSnapshot(), /not valid JSON/);
});
