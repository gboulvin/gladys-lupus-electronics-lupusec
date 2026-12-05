import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  buildDiscoveredDevices,
  modeForCommand,
  statesFromSnapshot,
} from '../src/devices/index.js';
import { ALARM_MODES } from '../src/lupusec.js';
import { fakePanel } from './helpers.js';

const snapshotOf = (panel) => panel.client.getSnapshot();

test('Gladys accepts the discovery payload: panel + one device per sensor', async () => {
  const gladys = createFakeGladys();
  const snapshot = await snapshotOf(fakePanel());
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, snapshot));
  assert.equal(gladys.fake.discoveredDevices.length, 3);
});

test('every feature carries the columns Gladys needs to create it', async () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, await snapshotOf(fakePanel()))) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('external ids come from the sensor id, not its name', async () => {
  const gladys = createFakeGladys();
  const panel = fakePanel();
  const before = buildDiscoveredDevices(gladys, await snapshotOf(panel));
  panel.sensors[0].name = 'Renamed';
  const after = buildDiscoveredDevices(gladys, await snapshotOf(panel));
  assert.deepEqual(
    before.map((d) => d.external_id),
    after.map((d) => d.external_id),
  );
});

test('the states follow the panel and the sensors', async () => {
  const gladys = createFakeGladys();
  const panel = fakePanel({ mode: 'Home1', alarm: 1 });
  panel.sensors[1].status = 'Motion';
  const states = statesFromSnapshot(gladys, await snapshotOf(panel));
  const byFeature = Object.fromEntries(
    states.map((s) => [s.device_feature_external_id.split(':').pop(), s.state]),
  );
  assert.equal(byFeature['arm-away'], 0);
  assert.equal(byFeature['arm-home'], 1);
  assert.equal(byFeature.siren, 1);
  await gladys.publishChangedStates(states);
  assert.equal(gladys.fake.states.length, states.length);
});

test('modeForCommand maps the switches to modes', () => {
  const gladys = createFakeGladys();
  const feature = (key) => gladys.externalIds('panel', 'area-1').feature(key);
  assert.equal(modeForCommand(gladys, feature('arm-away'), 1, 'disarmed'), ALARM_MODES.ARMED_AWAY);
  assert.equal(modeForCommand(gladys, feature('arm-home'), 1, 'disarmed'), ALARM_MODES.ARMED_HOME);
  assert.equal(modeForCommand(gladys, feature('arm-away'), 0, 'armed_away'), ALARM_MODES.DISARMED);
  assert.equal(modeForCommand(gladys, feature('arm-away'), 0, 'armed_home'), null);
  assert.throws(
    () => modeForCommand(gladys, feature('siren'), 1, 'disarmed'),
    /No command handler/,
  );
});
