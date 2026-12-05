// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration (Lupus Electronics LUPUSEC).
//
// SDK wiring only: the panel logic lives in src/ (lupusec.js, monitor.js,
// devices/). Handlers are registered BEFORE connect().
//
// Environment variables provided by the Gladys supervisor (read by the SDK):
// GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN, GLADYS_INTEGRATION_SELECTOR.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, modeForCommand } from './src/devices/index.js';
import { createMonitor } from './src/monitor.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

const monitor = createMonitor(gladys, {
  getConfig: () => config,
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
gladys.on('connected', async () => {
  config = normalizeConfig(await gladys.getConfig());
  // The monitor reports the connection status after each read of the panel.
  restartMonitor();
});

gladys.on('disconnected', () => stopMonitor());

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  stopMonitor();
});

logger.info('Starting the Lupus Electronics LUPUSEC integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
