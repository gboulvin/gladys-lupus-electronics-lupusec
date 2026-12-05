import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_TRIGGER_KEYS, TRIGGERS, createMonitor, diffSnapshots } from '../src/monitor.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { configured, fakePanel } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declarationOf = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

function setup(panelOptions) {
  const gladys = createFakeGladys();
  const panel = fakePanel(panelOptions);
  const config = normalizeConfig(configured);
  const changes = [];
  const monitor = createMonitor(gladys, {
    getConfig: () => config,
    makeClient: () => panel.client,
    onChange: () => changes.push(1),
  });
  return { gladys, panel, monitor, changes };
}

test('the first read publishes states and fires no event', async () => {
  const { gladys, monitor } = setup();
  await monitor.refresh();
  assert.equal(gladys.fake.states.length, 5);
  assert.deepEqual(gladys.fake.sceneEvents, []);
});

test('transitions fire one event each, with data the manifest declares', async () => {
  const { gladys, panel, monitor } = setup();
  await monitor.refresh();
  panel.mode = 'Arm';
  panel.alarm = 1;
  panel.sensors[0].status = 'Door Open';
  panel.sensors[1].status = 'Motion';
  await monitor.refresh();
  const keys = gladys.fake.sceneEvents.map((e) => e.key).sort();
  assert.deepEqual(keys, [...SCENE_TRIGGER_KEYS].sort());
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = declarationOf('scene_triggers', key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} is not declared`);
      assert.ok(value === null || typeof value !== 'object');
    }
  }
  // Still active on the next read: no new event.
  await monitor.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 4);
});

test('diffSnapshots ignores a sensor first seen active and a deactivation', () => {
  const gladys = createFakeGladys();
  const base = { mode: 'disarmed', alarm: false, sensors: [] };
  const sensor = { id: 'x', name: 'x', kind: 'door', active: true };
  assert.deepEqual(diffSnapshots(gladys, base, { ...base, sensors: [sensor] }), []);
  assert.deepEqual(
    diffSnapshots(
      gladys,
      { ...base, sensors: [sensor] },
      { ...base, sensors: [{ ...sensor, active: false }] },
    ),
    [],
  );
});

test('set_alarm_mode arms the panel without firing alarm_mode_changed', async () => {
  const { gladys, panel, monitor } = setup();
  await monitor.refresh();
  const outputs = await SCENE_ACTIONS.set_alarm_mode(gladys, {
    fields: { mode: 'armed_away' },
    monitor,
  });
  assert.deepEqual(outputs, { mode: 'armed_away' });
  assert.equal(panel.posts[0].body, 'area=1&mode=1');
  panel.mode = 'Arm';
  await monitor.refresh();
  assert.deepEqual(gladys.fake.sceneEvents, [], 'a command is not an event');
  const declared = keysOf(declarationOf('scene_actions', 'set_alarm_mode').outputs);
  assert.ok(Object.keys(outputs).every((key) => declared.includes(key)));
});

test('set_alarm_mode rejects an unknown mode', async () => {
  const { gladys, monitor } = setup();
  await assert.rejects(
    SCENE_ACTIONS.set_alarm_mode(gladys, { fields: { mode: 'x' }, monitor }),
    /Unknown alarm mode/,
  );
});

test('refresh_status returns the declared outputs', async () => {
  const { gladys, panel, monitor } = setup();
  panel.sensors[0].status = 'Door Open';
  const outputs = await SCENE_ACTIONS.refresh_status(gladys, { monitor });
  assert.deepEqual(outputs, { mode: 'disarmed', open_sensors: 1 });
  const declared = keysOf(declarationOf('scene_actions', 'refresh_status').outputs);
  assert.ok(Object.keys(outputs).every((key) => declared.includes(key)));
});

test('an unconfigured integration fails with a clear message', async () => {
  const gladys = createFakeGladys();
  const monitor = createMonitor(gladys, { getConfig: () => normalizeConfig() });
  await assert.rejects(monitor.refresh(), /not configured/);
});

test('start reads the panel, reports the connection and stops cleanly', async () => {
  const { gladys, monitor } = setup();
  const stop = monitor.start();
  await stop.ready;
  stop();
  assert.equal(
    gladys.fake.connectionStatus?.connected ?? gladys.fake.connectionStatuses.at(-1).connected,
    true,
  );
});

test('start reports an unreachable panel', async () => {
  const gladys = createFakeGladys();
  const monitor = createMonitor(gladys, {
    getConfig: () => normalizeConfig(configured),
    makeClient: () => ({
      getSnapshot: async () => {
        throw new Error('down');
      },
    }),
  });
  const stop = monitor.start();
  await stop.ready;
  stop();
  assert.equal(gladys.fake.connectionStatuses.at(-1).connected, false);
});

test('every trigger key is a declared manifest trigger and vice versa', () => {
  assert.deepEqual(
    [...keysOf(manifest.scene_triggers)].sort(),
    [...Object.values(TRIGGERS)].sort(),
  );
});
