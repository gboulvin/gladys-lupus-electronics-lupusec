// -----------------------------------------------------------------------------
// Local client of the Lupus Electronics LUPUSEC panel (XT1 / XT2 / XT3 family).
//
// The panel serves a small JSON web API on the LAN, protected by HTTP basic
// authentication (the credentials of its web interface):
//   GET  /action/panelCondGet   -> { updates: { mode_a1, alarm_ex, ... } }
//   GET  /action/deviceListGet  -> { senrows: [ { sid, name, type, status, ... } ] }
//   GET  /action/tokenGet       -> { result: 1, message: "<csrf token>" }
//   POST /action/panelCondPost  (header X-Token, form: area, mode)
// The endpoints and the mode numbers are the ones the community `lupupy`
// library uses (the library behind the Home Assistant integration).
//
// The HTTP transport is injectable so the tests never touch the network.
// -----------------------------------------------------------------------------

import http from 'node:http';
import https from 'node:https';

export const ALARM_MODES = {
  DISARMED: 'disarmed',
  ARMED_AWAY: 'armed_away',
  ARMED_HOME: 'armed_home',
};

// Numbers the panel expects in `panelCondPost`.
const MODE_NUMBERS = {
  [ALARM_MODES.DISARMED]: 0,
  [ALARM_MODES.ARMED_AWAY]: 1,
  [ALARM_MODES.ARMED_HOME]: 2,
};

export const SENSOR_KINDS = { DOOR: 'door', MOTION: 'motion' };

// `type` values of the device list: contacts (door/window) and motion
// detectors. Other types (smoke, water, sirens...) are ignored for now.
const DOOR_TYPES = new Set([4, 33]);
const MOTION_TYPES = new Set([9, 54]);

const REQUEST_TIMEOUT_MS = 8000;

/**
 * Real transport: one HTTP(S) request, resolved as { status, body }.
 * The panel ships a self-signed certificate: `allowSelfSigned` accepts it.
 */
export function nodeTransport({ protocol, host, port, allowSelfSigned }) {
  const lib = protocol === 'https' ? https : http;
  return (method, path, { headers = {}, body } = {}) =>
    new Promise((resolve, reject) => {
      const request = lib.request(
        {
          host,
          port,
          path,
          method,
          headers,
          timeout: REQUEST_TIMEOUT_MS,
          rejectUnauthorized: !allowSelfSigned,
        },
        (response) => {
          const chunks = [];
          response.on('data', (chunk) => chunks.push(chunk));
          response.on('end', () =>
            resolve({ status: response.statusCode, body: Buffer.concat(chunks).toString('utf8') }),
          );
        },
      );
      request.on('timeout', () => request.destroy(new Error('The panel did not answer in time')));
      request.on('error', reject);
      request.end(body);
    });
}

/** Alarm mode (our vocabulary) from the text or number the panel reports. */
export function parseMode(raw) {
  const value = String(raw ?? '')
    .trim()
    .toLowerCase();
  if (value === 'arm' || value === '1') return ALARM_MODES.ARMED_AWAY;
  if (value.startsWith('home') || value === '2' || value === '3') return ALARM_MODES.ARMED_HOME;
  return ALARM_MODES.DISARMED;
}

/** Sensor kind ('door' | 'motion') from a device list row, undefined if unsupported. */
export function sensorKind(row) {
  const type = Number(row.type);
  if (DOOR_TYPES.has(type)) return SENSOR_KINDS.DOOR;
  if (MOTION_TYPES.has(type)) return SENSOR_KINDS.MOTION;
  return undefined;
}

// Is the sensor currently "active" (door open, motion seen)? The panel words
// it as text ("Door Open", "Door Close", "Motion", "Normal"...).
function isActive(row, kind) {
  const status = String(row.status ?? row.status_ex ?? '').toLowerCase();
  if (kind === SENSOR_KINDS.DOOR) return status.includes('open') && !status.includes('close');
  return status.includes('motion') || status.includes('alarm') || status.includes('detect');
}

/**
 * Create a client. `transport(method, path, { headers, body })` resolves
 * { status, body }; `config` carries host, username and password.
 */
export function createClient(config, transport) {
  const auth = `Basic ${Buffer.from(`${config.username}:${config.password}`).toString('base64')}`;

  async function request(method, path, options = {}) {
    const { status, body } = await transport(method, path, {
      ...options,
      headers: { Authorization: auth, ...options.headers },
    });
    if (status === 401 || status === 403) {
      throw new Error('The panel refused the credentials (HTTP ' + status + ')');
    }
    if (status < 200 || status >= 300) {
      throw new Error(`The panel answered HTTP ${status}`);
    }
    try {
      return JSON.parse(body);
    } catch {
      throw new Error('The panel answer is not valid JSON');
    }
  }

  return {
    /** Current state of the panel and of its sensors. */
    async getSnapshot() {
      const [panel, list] = await Promise.all([
        request('GET', '/action/panelCondGet'),
        request('GET', '/action/deviceListGet'),
      ]);
      const updates = panel.updates ?? panel;
      const sensors = (list.senrows ?? [])
        .map((row) => ({ row, kind: sensorKind(row) }))
        .filter(({ row, kind }) => kind !== undefined && Boolean(row.sid))
        .map(({ row, kind }) => ({
          id: String(row.sid),
          name: String(row.name || row.sid),
          kind,
          active: isActive(row, kind),
        }));
      return {
        mode: parseMode(updates.mode_a1),
        alarm: Number(updates.alarm_ex) === 1,
        sensors,
      };
    },

    /** Arm or disarm the panel (area 1). */
    async setMode(mode) {
      if (!(mode in MODE_NUMBERS)) throw new Error(`Unknown alarm mode: ${mode}`);
      const { message: token } = await request('GET', '/action/tokenGet');
      await request('POST', '/action/panelCondPost', {
        headers: { 'X-Token': String(token), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `area=1&mode=${MODE_NUMBERS[mode]}`,
      });
    },
  };
}
