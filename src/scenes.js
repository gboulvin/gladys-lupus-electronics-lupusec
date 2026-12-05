// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest `key`;
// index.js registers each with `gladys.onSceneAction`.
//
//   - set_alarm_mode: arm (away / home) or disarm the panel;
//   - refresh_status: read the panel now.
//
// An action never fires a scene event as its consequence (see monitor.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { ALARM_MODES } from './lupusec.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_alarm_mode(_gladys, { fields, monitor }) {
    const mode = fields.mode;
    if (!Object.values(ALARM_MODES).includes(mode)) {
      throw new Error(`Unknown alarm mode: ${mode}`);
    }
    logger.info(`Scene action set_alarm_mode <- ${mode}`);
    await monitor.setMode(mode);
    return { mode };
  },

  async refresh_status(_gladys, { monitor }) {
    logger.info('Scene action refresh_status');
    const snapshot = await monitor.refresh();
    return { mode: snapshot.mode, open_sensors: snapshot.sensors.filter((s) => s.active).length };
  },
};
