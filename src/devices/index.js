// -----------------------------------------------------------------------------
// Device catalog: the panel, plus one device per supported sensor the panel
// reports. Everything is built from a snapshot read on the panel.
// -----------------------------------------------------------------------------

import { buildPanelDevice, modeForCommand, panelStates } from './panel.js';
import { buildSensorDevice, sensorStates } from './sensors.js';

/** Discovery payload for Gladys. */
export function buildDiscoveredDevices(gladys, snapshot) {
  return [buildPanelDevice(gladys), ...snapshot.sensors.map((s) => buildSensorDevice(gladys, s))];
}

/** Every state to publish for a snapshot (deduplicated by the monitor). */
export function statesFromSnapshot(gladys, snapshot) {
  return [...panelStates(gladys, snapshot), ...sensorStates(gladys, snapshot)];
}

export { modeForCommand };
