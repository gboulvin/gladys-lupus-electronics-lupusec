import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { registerHandlers } from '../src/app.js';
import { configured, fakePanel } from './helpers.js';

test('a Gladys error right after the connection does not escape the listener', async () => {
  const panel = fakePanel();
  const gladys = createFakeGladys({ config: configured });
  const app = registerHandlers(gladys, { makeClient: () => panel.client });
  const read = gladys.getConfig.bind(gladys);
  let reads = 0;
  gladys.getConfig = async () => {
    reads += 1;
    if (reads > 1) throw new Error('GET /config failed (503)');
    return read();
  };
  try {
    await gladys.connect();
    assert.equal(reads, 2);
    // The configuration the SDK read on connection was used: the panel is polled.
    await new Promise((resolve) => setImmediate(resolve));
    assert.ok(panel.calls.length > 0);
  } finally {
    app.stop();
  }
});
