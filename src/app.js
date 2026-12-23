// -----------------------------------------------------------------------------
// SDK wiring of the LUPUSEC integration: every handler, registered on the
// given client BEFORE connect(). Kept out of index.js so the tests can run it
// against the SDK's fake Gladys.
// -----------------------------------------------------------------------------

import { logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './config.js';
import { buildDiscoveredDevices, modeForCommand } from './devices/index.js';
import { createMonitor } from './monitor.js';
import { SCENE_ACTIONS } from './scenes.js';
import { WIDGETS, refreshWidgets } from './widgets.js';

/**
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {{ makeClient?: Function }} [options] panel client factory, injectable for the tests
 * @returns {{ stop: () => void }} stops the panel monitor (shutdown)
 */
export function registerHandlers(gladys, { makeClient } = {}) {
  // Current configuration (hot-reloaded via onConfigUpdated).
  let config = normalizeConfig();

  const monitor = createMonitor(gladys, {
    getConfig: () => config,
    makeClient,
    onChange: () => refreshWidgets(gladys),
  });
  let stopMonitor = () => {};

  // --- Discovery: read the panel, publish it and its sensors -------------------
  gladys.onScanRequest(async () => {
    logger.info('onScanRequest -> reading the panel');
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, await monitor.read()));
  });

  // --- Command: arm / disarm from the two panel switches -----------------------
  gladys.onSetValue(async (_device, feature, value) => {
    logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
    const mode = modeForCommand(gladys, feature.external_id, value, monitor.snapshot?.mode);
    if (mode) await monitor.setMode(mode);
  });

  // --- Scene actions -----------------------------------------------------------
  // Scene TRIGGERS need no handler: the monitor fires them (src/monitor.js).
  for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
    gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, monitor }));
  }

  // --- Dashboard widgets -------------------------------------------------------
  for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
    gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, monitor }));
    if (typeof widget.action === 'function') {
      gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
        widget.action(gladys, { actionKey, params, settings, monitor }),
      );
    }
  }

  // --- Manifest action: test the connection ------------------------------------
  gladys.onAction('test_connection', async () => {
    const snapshot = await monitor.read();
    return {
      en: `Connected: ${snapshot.sensors.length} sensor(s) found.`,
      fr: `Connecté : ${snapshot.sensors.length} capteur(s) trouvé(s).`,
      de: `Verbunden: ${snapshot.sensors.length} Sensor(en) gefunden.`,
      es: `Conectado: ${snapshot.sensors.length} sensor(es) encontrado(s).`,
    };
  });

  function restartMonitor() {
    stopMonitor();
    stopMonitor = monitor.start();
  }

  // --- Configuration updated by the user ---------------------------------------
  gladys.onConfigUpdated(async (newConfig) => {
    logger.info('onConfigUpdated -> new configuration received');
    config = normalizeConfig(newConfig);
    restartMonitor();
  });

  // --- Connection lifecycle ----------------------------------------------------
  // Nobody awaits this listener: an error escaping it would stop the container.
  // When Gladys refuses the read, the SDK still holds the configuration it read
  // just before emitting 'connected'.
  const onConnected = async () => {
    config = normalizeConfig(await gladys.getConfig().catch(() => gladys.config));
    // The monitor reports the connection status after each read of the panel.
    restartMonitor();
  };
  gladys.on('connected', () =>
    onConnected().catch((err) => logger.error(`Start failed: ${err.message}`)),
  );

  gladys.on('disconnected', () => stopMonitor());

  return { stop: () => stopMonitor() };
}
