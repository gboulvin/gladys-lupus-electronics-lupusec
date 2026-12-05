// -----------------------------------------------------------------------------
// Integration configuration.
//
// The configuration is filled in by the user in Gladys, from the `config_schema`
// declared in `gladys-assistant-integration.json`. The SDK fetches it
// (`gladys.getConfig()`) and notifies every change (`gladys.onConfigUpdated()`).
//
// This module provides the defaults and normalizes the received object, so the
// rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  use_https: false,
  // The panel ships a self-signed certificate: refusing it would make HTTPS
  // unusable on a stock panel. The traffic never leaves the home network.
  allow_self_signed: true,
  // Seconds between two reads of the panel.
  poll_frequency: 30,
};

export const MIN_POLL_SECONDS = 10;
export const MAX_POLL_SECONDS = 3600;

const toBoolean = (value, fallback) => (typeof value === 'boolean' ? value : fallback);

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    host: String(raw.host ?? '').trim(),
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    use_https: toBoolean(raw.use_https, DEFAULT_CONFIG.use_https),
    allow_self_signed: toBoolean(raw.allow_self_signed, DEFAULT_CONFIG.allow_self_signed),
    poll_frequency: Math.min(
      MAX_POLL_SECONDS,
      Math.max(MIN_POLL_SECONDS, Number.isFinite(poll) ? poll : DEFAULT_CONFIG.poll_frequency),
    ),
  };
}

/** Is there enough configuration to reach the panel? */
export function isConfigured(config) {
  return config.host !== '' && config.username !== '' && config.password !== '';
}

/** Split `host` or `host:port` (the port defaults to 80 / 443). */
export function parseHost(config) {
  const protocol = config.use_https ? 'https' : 'http';
  const match = config.host.match(/^(?:https?:\/\/)?([^/:]+)(?::(\d{1,5}))?\/?$/);
  if (!match) throw new Error('Invalid host: expected an IP address or a name, e.g. 192.168.1.20');
  return {
    protocol,
    host: match[1],
    port: match[2] ? Number(match[2]) : config.use_https ? 443 : 80,
  };
}
