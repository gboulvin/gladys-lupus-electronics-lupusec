// -----------------------------------------------------------------------------
// Device type: ALARM PANEL (one per integration).
//   - "Armed (away)" and "Armed (home)": switches, the user arms / disarms;
//   - "Siren": read-only, on while the panel sounds an alarm.
// -----------------------------------------------------------------------------

import { DEVICE_FEATURE_CATEGORIES, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';
import { ALARM_MODES } from '../lupusec.js';

export const PANEL_TYPE = 'panel';
// The panel gives no serial: one integration drives one panel, area 1.
const PANEL_ID = 'area-1';

export const PANEL_FEATURES = { ARM_AWAY: 'arm-away', ARM_HOME: 'arm-home', SIREN: 'siren' };

export const panelIds = (gladys) => gladys.externalIds(PANEL_TYPE, PANEL_ID);

export function buildPanelDevice(gladys) {
  const ids = panelIds(gladys);
  const common = { min: 0, max: 1, has_feedback: true, keep_history: true };
  return {
    name: 'LUPUSEC alarm panel',
    external_id: ids.device,
    features: [
      {
        ...common,
        name: 'Armed (away)',
        external_id: ids.feature(PANEL_FEATURES.ARM_AWAY),
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        read_only: false,
      },
      {
        ...common,
        name: 'Armed (home)',
        external_id: ids.feature(PANEL_FEATURES.ARM_HOME),
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        read_only: false,
      },
      {
        ...common,
        name: 'Siren',
        external_id: ids.feature(PANEL_FEATURES.SIREN),
        category: DEVICE_FEATURE_CATEGORIES.SIREN,
        type: DEVICE_FEATURE_TYPES.SIREN.BINARY,
        read_only: true,
        has_feedback: false,
      },
    ],
  };
}

export function panelStates(gladys, snapshot) {
  const ids = panelIds(gladys);
  return [
    {
      device_feature_external_id: ids.feature(PANEL_FEATURES.ARM_AWAY),
      state: snapshot.mode === ALARM_MODES.ARMED_AWAY ? 1 : 0,
    },
    {
      device_feature_external_id: ids.feature(PANEL_FEATURES.ARM_HOME),
      state: snapshot.mode === ALARM_MODES.ARMED_HOME ? 1 : 0,
    },
    {
      device_feature_external_id: ids.feature(PANEL_FEATURES.SIREN),
      state: snapshot.alarm ? 1 : 0,
    },
  ];
}

/**
 * Mode to apply when the user flips one of the two switches, or `null` when
 * there is nothing to do (switching "away" off while in "home" mode).
 */
export function modeForCommand(gladys, featureExternalId, value, currentMode) {
  const ids = panelIds(gladys);
  const targets = {
    [ids.feature(PANEL_FEATURES.ARM_AWAY)]: ALARM_MODES.ARMED_AWAY,
    [ids.feature(PANEL_FEATURES.ARM_HOME)]: ALARM_MODES.ARMED_HOME,
  };
  const target = targets[featureExternalId];
  if (!target) throw new Error(`No command handler for ${featureExternalId}`);
  if (value === 1) return target;
  return currentMode === target ? ALARM_MODES.DISARMED : null;
}
