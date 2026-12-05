// -----------------------------------------------------------------------------
// The monitor owns the link with the panel: it reads it on a timer, publishes
// the states that changed, and fires the scene triggers on TRANSITIONS only.
//
// Commands (device command, scene action, widget button) go through
// `setMode`, which records the new mode WITHOUT firing `alarm_mode_changed`:
// an event must never be the consequence of a received action, or a scene
// bound to it would loop through the integration.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured, parseHost } from './config.js';
import { createClient, nodeTransport } from './lupusec.js';
import { statesFromSnapshot } from './devices/index.js';
import { sensorIds } from './devices/sensors.js';

const logger = createLogger({ name: 'monitor' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const TRIGGERS = {
  ALARM_MODE_CHANGED: 'alarm_mode_changed',
  ALARM_TRIGGERED: 'alarm_triggered',
  DOOR_OPENED: 'door_opened',
  MOTION_DETECTED: 'motion_detected',
};
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

/**
 * Events that happened between two snapshots (pure function).
 * @returns {{ key: string, data: object }[]}
 */
export function diffSnapshots(gladys, previous, next) {
  const events = [];
  if (previous.mode !== next.mode) {
    events.push({
      key: TRIGGERS.ALARM_MODE_CHANGED,
      data: { mode: next.mode, previous_mode: previous.mode },
    });
  }
  if (!previous.alarm && next.alarm) {
    events.push({ key: TRIGGERS.ALARM_TRIGGERED, data: { mode: next.mode } });
  }
  const before = new Map(previous.sensors.map((s) => [s.id, s]));
  for (const sensor of next.sensors) {
    const old = before.get(sensor.id);
    // A sensor first seen already active is not a new event.
    if (!old || old.active || !sensor.active) continue;
    events.push({
      key: sensor.kind === 'door' ? TRIGGERS.DOOR_OPENED : TRIGGERS.MOTION_DETECTED,
      data: { device: sensorIds(gladys, sensor).device, name: sensor.name },
    });
  }
  return events;
}

export function createMonitor(
  gladys,
  { getConfig, makeClient = defaultClientFactory, onChange = () => {} },
) {
  let last; // last snapshot
  let client;
  let clientKey;

  function currentClient() {
    const config = getConfig();
    if (!isConfigured(config)) {
      throw new Error('The integration is not configured: fill in the panel address and login.');
    }
    const key = JSON.stringify([
      config.host,
      config.username,
      config.password,
      config.use_https,
      config.allow_self_signed,
    ]);
    if (key !== clientKey) {
      client = makeClient(config);
      clientKey = key;
      last = undefined;
    }
    return client;
  }

  async function publish(snapshot) {
    await gladys.publishChangedStates(statesFromSnapshot(gladys, snapshot));
  }

  return {
    get snapshot() {
      return last;
    },

    /** Read the panel; publish the states; fire the transitions. */
    async refresh() {
      const snapshot = await currentClient().getSnapshot();
      const previous = last;
      last = snapshot;
      await publish(snapshot);
      if (JSON.stringify(previous) !== JSON.stringify(snapshot)) onChange();
      if (previous) {
        for (const { key, data } of diffSnapshots(gladys, previous, snapshot)) {
          await gladys.publishSceneEvent(key, data).catch((err) => {
            logger.error(`Scene event ${key} failed`, err);
          });
        }
      }
      return snapshot;
    },

    /** Read the panel without publishing anything (discovery). */
    async read() {
      return currentClient().getSnapshot();
    },

    /** Arm / disarm, then reflect the confirmed mode without firing an event. */
    async setMode(mode) {
      const panel = currentClient();
      await panel.setMode(mode);
      const base = last ?? (await panel.getSnapshot());
      last = { ...base, mode, alarm: mode === 'disarmed' ? false : base.alarm };
      await publish(last);
      onChange();
    },

    /** Start the timer; returns the cleanup function. */
    start() {
      let stopped = false;
      let timer;
      const tick = async () => {
        try {
          if (isConfigured(getConfig())) {
            await this.refresh();
            await gladys.setConnectionStatus(true);
          } else {
            await gladys.setConnectionStatus(false, {
              en: 'Fill in the panel address and login in the configuration.',
              fr: "Renseignez l'adresse et l'identifiant de la centrale dans la configuration.",
              de: 'Adresse und Zugangsdaten der Zentrale in der Konfiguration eintragen.',
              es: 'Indique la dirección y el acceso de la central en la configuración.',
            });
          }
        } catch (err) {
          logger.error(`Panel read failed: ${err.message}`);
          await gladys
            .setConnectionStatus(false, {
              en: 'The panel cannot be reached: check the address and login.',
              fr: 'La centrale est injoignable : vérifiez l’adresse et l’identifiant.',
              de: 'Die Zentrale ist nicht erreichbar: Adresse und Zugangsdaten prüfen.',
              es: 'No se puede acceder a la central: compruebe la dirección y el acceso.',
            })
            .catch(() => {});
        }
        if (!stopped) timer = setTimeout(tick, getConfig().poll_frequency * 1000);
      };
      const first = tick();
      const stop = () => {
        stopped = true;
        clearTimeout(timer);
      };
      // The first read, awaitable by the tests.
      stop.ready = first;
      return stop;
    },
  };
}

function defaultClientFactory(config) {
  const { protocol, host, port } = parseHost(config);
  return createClient(
    config,
    nodeTransport({ protocol, host, port, allowSelfSigned: config.allow_self_signed }),
  );
}
