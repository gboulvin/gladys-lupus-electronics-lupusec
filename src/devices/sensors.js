// -----------------------------------------------------------------------------
// Device types: DOOR / WINDOW CONTACT and MOTION DETECTOR.
// They are discovered from the panel's device list; the external id is built
// from the sensor id the panel gives (`sid`, e.g. "RF:6e2403"), never its name.
// -----------------------------------------------------------------------------

import { DEVICE_FEATURE_CATEGORIES, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';
import { SENSOR_KINDS } from '../lupusec.js';

export const SENSOR_STATE_FEATURE = 'state';

const CATEGORY_BY_KIND = {
  [SENSOR_KINDS.DOOR]: DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR,
  [SENSOR_KINDS.MOTION]: DEVICE_FEATURE_CATEGORIES.MOTION_SENSOR,
};

const FEATURE_NAME_BY_KIND = { [SENSOR_KINDS.DOOR]: 'Opening', [SENSOR_KINDS.MOTION]: 'Motion' };

export const sensorIds = (gladys, sensor) => gladys.externalIds(sensor.kind, sensor.id);

export function buildSensorDevice(gladys, sensor) {
  const ids = sensorIds(gladys, sensor);
  return {
    name: sensor.name,
    external_id: ids.device,
    features: [
      {
        name: FEATURE_NAME_BY_KIND[sensor.kind],
        external_id: ids.feature(SENSOR_STATE_FEATURE),
        category: CATEGORY_BY_KIND[sensor.kind],
        type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
        // 1 = open / motion detected.
        min: 0,
        max: 1,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ],
  };
}

export function sensorStates(gladys, snapshot) {
  return snapshot.sensors.map((sensor) => ({
    device_feature_external_id: sensorIds(gladys, sensor).feature(SENSOR_STATE_FEATURE),
    state: sensor.active ? 1 : 0,
  }));
}
