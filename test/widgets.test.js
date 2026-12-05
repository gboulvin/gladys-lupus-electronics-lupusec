import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { createMonitor } from '../src/monitor.js';
import { normalizeConfig } from '../src/config.js';
import { ALARM_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { configured, fakePanel } from './helpers.js';

const widget = WIDGETS[ALARM_STATUS_WIDGET];

function setup() {
  const gladys = createFakeGladys();
  const panel = fakePanel();
  const monitor = createMonitor(gladys, {
    getConfig: () => normalizeConfig(configured),
    makeClient: () => panel.client,
  });
  return { gladys, panel, monitor };
}

const getContent = (gladys, monitor) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', monitor });

test('the content is valid before and after the first read', async () => {
  const { gladys, monitor } = setup();
  assert.deepEqual(validateWidgetContent(await getContent(gladys, monitor)), []);
  await monitor.refresh();
  const content = await getContent(gladys, monitor);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'status'));
});

test('the active sensors and an alarm show up in the status rows', async () => {
  const { gladys, panel, monitor } = setup();
  panel.alarm = 1;
  panel.sensors[0].status = 'Door Open';
  await monitor.refresh();
  const status = (await getContent(gladys, monitor)).components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');
  assert.equal(status.items[1].value, 'Front door');
});

test('the live tiles reference features the integration publishes', async () => {
  const { gladys, panel, monitor } = setup();
  const ids = new Set(
    buildDiscoveredDevices(gladys, await panel.client.getSnapshot()).flatMap((d) =>
      d.features.map((f) => f.external_id),
    ),
  );
  const tiles = (await getContent(gladys, monitor)).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature), tile.device_feature);
});

test('every button action is handled and answers a toast of 200 characters at most', async () => {
  const { gladys, panel, monitor } = setup();
  const buttons = (await getContent(gladys, monitor)).components.filter((c) => c.type === 'button');
  assert.equal(buttons.length, 3);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params,
      monitor,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
  assert.deepEqual(
    panel.posts.map((p) => p.body),
    ['area=1&mode=1', 'area=1&mode=2', 'area=1&mode=0'],
  );
});

test('an unknown widget action fails, so the user sees the error', async () => {
  const { gladys, monitor } = setup();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, monitor }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
