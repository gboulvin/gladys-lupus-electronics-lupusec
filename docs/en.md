# Lupus Electronics LUPUSEC

LUPUSEC alarm: arm, disarm, door and motion sensors, siren

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Lupus Electronics LUPUSEC** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Panel address**: IP address (or name) of the LUPUSEC panel, with an optional port. Give the panel a fixed IP in your router.
- **Use HTTPS** and **Accept the self-signed certificate**: only if the web interface of the panel is served over HTTPS.
- **Username** and **Password**: those of the panel web interface.
- **Refresh interval**: how often the panel is read (30 s by default, 10 s minimum).

The **Test the connection** button checks the address and login. Everything stays on your home network (local access only): no cloud account is needed.

## Usage

Open the Discovery tab to add the devices: the **alarm panel** (switches _Armed (away)_ and _Armed (home)_, and a read-only _Siren_), plus every **door/window contact** and **motion detector** the panel reports. Other sensor types are ignored for now.

Turning _Armed (away)_ or _Armed (home)_ on arms the panel; turning the active one off disarms it. The states are refreshed at the configured interval.

The API endpoints follow the community `lupupy` library used by Home Assistant; they were not checked on every panel model. Please report any model that behaves differently.

## Scenes and dashboards

**Triggers**: _Alarm mode changed_ (filter by new mode), _Alarm triggered_, _Door or window opened_ and _Motion detected_ (filter by sensor). One event is fired per transition, detected at each refresh.

**Actions**: _Arm or disarm the alarm_ (mode: disarmed, armed away, armed home; output `mode`) and _Refresh the alarm status_ (outputs `mode`, `open_sensors`). An action does not fire _Alarm mode changed_, so a scene cannot loop on itself.

**Widget** _Alarm_: live state tiles, the active sensors, and arm / disarm buttons (with confirmation).

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-lupus-electronics-lupusec/issues).
