import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isConfigured, normalizeConfig, parseHost } from '../src/config.js';

test('normalizeConfig applies the defaults and trims text', () => {
  const config = normalizeConfig({ host: ' 192.168.1.20 ', username: 'admin', password: 'pw' });
  assert.equal(config.host, '192.168.1.20');
  assert.equal(config.poll_frequency, 30);
  assert.equal(config.use_https, false);
  assert.equal(config.allow_self_signed, true);
  assert.equal(isConfigured(config), true);
});

test('the refresh interval is clamped', () => {
  assert.equal(normalizeConfig({ poll_frequency: 1 }).poll_frequency, 10);
  assert.equal(normalizeConfig({ poll_frequency: '99999' }).poll_frequency, 3600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 30);
});

test('an empty config is not configured', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
});

test('parseHost handles ports, schemes and invalid input', () => {
  assert.deepEqual(parseHost(normalizeConfig({ host: '10.0.0.2' })), {
    protocol: 'http',
    host: '10.0.0.2',
    port: 80,
  });
  assert.deepEqual(
    parseHost(normalizeConfig({ host: 'http://panel.lan:8080/', use_https: true })),
    {
      protocol: 'https',
      host: 'panel.lan',
      port: 8080,
    },
  );
  assert.equal(parseHost(normalizeConfig({ host: 'x', use_https: true })).port, 443);
  assert.throws(() => parseHost(normalizeConfig({ host: 'a b/c' })), /Invalid host/);
});
