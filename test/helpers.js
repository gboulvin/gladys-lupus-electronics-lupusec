// Shared fixtures: a fake panel answering the LUPUSEC JSON API in memory.
import { createClient } from '../src/lupusec.js';

export function fakePanel({ mode = 'Disarm', alarm = 0, sensors } = {}) {
  const state = {
    mode,
    alarm,
    sensors: sensors ?? [
      { sid: 'RF:01', name: 'Front door', type: 4, status: 'Door Close' },
      { sid: 'RF:02', name: 'Hall motion', type: 9, status: 'Normal' },
      { sid: 'RF:03', name: 'Smoke', type: 11, status: 'Normal' },
    ],
    posts: [],
    calls: [],
  };
  const transport = async (method, path, { headers = {}, body } = {}) => {
    state.calls.push({ method, path, headers });
    if (path === '/action/panelCondGet') {
      return {
        status: 200,
        body: JSON.stringify({ updates: { mode_a1: state.mode, alarm_ex: state.alarm } }),
      };
    }
    if (path === '/action/deviceListGet') {
      return { status: 200, body: JSON.stringify({ senrows: state.sensors }) };
    }
    if (path === '/action/tokenGet') {
      return { status: 200, body: JSON.stringify({ result: 1, message: 'tok' }) };
    }
    if (path === '/action/panelCondPost') {
      state.posts.push({ token: headers['X-Token'], body });
      return { status: 200, body: JSON.stringify({ result: 1 }) };
    }
    return { status: 404, body: '' };
  };
  state.transport = transport;
  state.client = createClient({ username: 'admin', password: 'pw' }, transport);
  return state;
}

export const configured = {
  host: '10.0.0.2',
  username: 'admin',
  password: 'pw',
  poll_frequency: 30,
};
