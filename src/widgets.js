// -----------------------------------------------------------------------------
// Dashboard widget `alarm_status`: the alarm state, live tiles bound to the
// panel features, the sensors currently active, and arm / disarm buttons.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { ALARM_MODES } from './lupusec.js';
import { PANEL_FEATURES, panelIds } from './devices/panel.js';

const logger = createLogger({ name: 'widgets' });

export const ALARM_STATUS_WIDGET = 'alarm_status';

const MODE_LABELS = {
  [ALARM_MODES.DISARMED]: {
    en: 'Disarmed',
    fr: 'Désarmée',
    de: 'Unscharf',
    es: 'Desarmada',
  },
  [ALARM_MODES.ARMED_AWAY]: {
    en: 'Armed (away)',
    fr: 'Armée (absence)',
    de: 'Scharf (abwesend)',
    es: 'Armada (ausente)',
  },
  [ALARM_MODES.ARMED_HOME]: {
    en: 'Armed (home)',
    fr: 'Armée (présence)',
    de: 'Scharf (anwesend)',
    es: 'Armada (en casa)',
  },
};

const MODE_COLORS = {
  [ALARM_MODES.DISARMED]: WIDGET_COLORS.NEUTRAL,
  [ALARM_MODES.ARMED_AWAY]: WIDGET_COLORS.SUCCESS,
  [ALARM_MODES.ARMED_HOME]: WIDGET_COLORS.INFO,
};

// `button` actions: one key per button, no user input.
const BUTTONS = [
  {
    key: 'arm_away',
    mode: ALARM_MODES.ARMED_AWAY,
    label: {
      en: 'Arm (away)',
      fr: 'Armer (absence)',
      de: 'Scharf (abwesend)',
      es: 'Armar (ausente)',
    },
    icon: 'lock',
    style: 'primary',
  },
  {
    key: 'arm_home',
    mode: ALARM_MODES.ARMED_HOME,
    label: {
      en: 'Arm (home)',
      fr: 'Armer (présence)',
      de: 'Scharf (anwesend)',
      es: 'Armar (en casa)',
    },
    icon: 'home',
    style: 'secondary',
  },
  {
    key: 'disarm',
    mode: ALARM_MODES.DISARMED,
    label: { en: 'Disarm', fr: 'Désarmer', de: 'Unscharf', es: 'Desarmar' },
    icon: 'unlock',
    style: 'danger',
  },
];

export const WIDGETS = {
  [ALARM_STATUS_WIDGET]: {
    async get(gladys, { monitor }) {
      logger.debug(`onWidgetGet <- ${ALARM_STATUS_WIDGET}`);
      const ids = panelIds(gladys);
      const snapshot = monitor.snapshot;
      const components = [
        // Live tiles: they follow the published states, no TTL involved.
        {
          type: 'value',
          label: { en: 'Away', fr: 'Absence', de: 'Abwesend', es: 'Ausente' },
          icon: 'lock',
          device_feature: ids.feature(PANEL_FEATURES.ARM_AWAY),
        },
        {
          type: 'value',
          label: { en: 'Home', fr: 'Présence', de: 'Anwesend', es: 'En casa' },
          icon: 'home',
          device_feature: ids.feature(PANEL_FEATURES.ARM_HOME),
        },
        {
          type: 'value',
          label: { en: 'Siren', fr: 'Sirène', de: 'Sirene', es: 'Sirena' },
          icon: 'bell',
          device_feature: ids.feature(PANEL_FEATURES.SIREN),
        },
      ];
      if (snapshot) {
        const active = snapshot.sensors.filter((s) => s.active);
        components.push({
          type: 'status',
          items: [
            {
              label: { en: 'Alarm', fr: 'Alarme', de: 'Alarm', es: 'Alarma' },
              icon: 'shield',
              value: MODE_LABELS[snapshot.mode],
              color: snapshot.alarm ? WIDGET_COLORS.DANGER : MODE_COLORS[snapshot.mode],
            },
            {
              label: {
                en: 'Open or active',
                fr: 'Ouverts ou actifs',
                de: 'Offen oder aktiv',
                es: 'Abiertos o activos',
              },
              icon: 'activity',
              value:
                active.length === 0
                  ? '0'
                  : active
                      .map((s) => s.name)
                      .join(', ')
                      .slice(0, 40),
              color: active.length === 0 ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.WARNING,
            },
          ],
        });
      }
      for (const button of BUTTONS) {
        components.push({
          type: 'button',
          label: button.label,
          icon: button.icon,
          style: button.style,
          action: { key: button.key, confirm: true },
        });
      }
      return { ttl_seconds: 30, components };
    },

    async action(_gladys, { actionKey, monitor }) {
      logger.info(`onWidgetAction <- ${ALARM_STATUS_WIDGET}.${actionKey}`);
      const button = BUTTONS.find((b) => b.key === actionKey);
      if (!button) {
        // Throwing acks the action as failed: the message reaches the user.
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      await monitor.setMode(button.mode);
      return MODE_LABELS[button.mode];
    },
  },
};

/** Ask the core to re-pull every widget now. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
