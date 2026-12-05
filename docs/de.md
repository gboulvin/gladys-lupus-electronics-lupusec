# Lupus Electronics LUPUSEC

LUPUSEC-Alarmanlage: scharf/unscharf, Tür- und Bewegungsmelder, Sirene

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Lupus Electronics LUPUSEC** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und füllen Sie aus:

- **Adresse der Zentrale**: IP-Adresse (oder Name) der LUPUSEC-Zentrale, optional mit Port. Geben Sie ihr im Router eine feste IP.
- **HTTPS verwenden** und **Selbstsigniertes Zertifikat akzeptieren**: nur, wenn die Weboberfläche der Zentrale per HTTPS läuft.
- **Benutzername** und **Passwort**: die der Weboberfläche der Zentrale.
- **Aktualisierungsintervall**: wie oft die Zentrale gelesen wird (standardmäßig 30 s, mindestens 10 s).

Die Schaltfläche **Verbindung testen** prüft Adresse und Zugangsdaten. Alles bleibt in Ihrem Heimnetz (nur lokaler Zugriff): Es ist kein Cloud-Konto nötig.

## Verwendung

Öffnen Sie den Tab Erkennung, um die Geräte hinzuzufügen: die **Alarmzentrale** (Schalter _Scharf (abwesend)_ und _Scharf (anwesend)_ sowie eine schreibgeschützte _Sirene_) und alle **Tür-/Fensterkontakte** und **Bewegungsmelder**, die die Zentrale meldet. Andere Sensortypen werden vorerst ignoriert.

Wenn Sie _Scharf (abwesend)_ oder _Scharf (anwesend)_ einschalten, wird die Zentrale scharf geschaltet; das Ausschalten des aktiven Schalters schaltet sie unscharf. Die Zustände werden im konfigurierten Intervall aktualisiert.

Die API-Endpunkte folgen der Community-Bibliothek `lupupy`, die Home Assistant nutzt; sie wurden nicht an jedem Zentralenmodell geprüft. Melden Sie Modelle, die sich anders verhalten.

## Szenen und Dashboards

**Auslöser**: _Alarmmodus geändert_ (Filter nach neuem Modus), _Alarm ausgelöst_, _Tür oder Fenster geöffnet_ und _Bewegung erkannt_ (Filter nach Sensor). Pro Übergang wird ein Ereignis ausgelöst, erkannt bei jeder Aktualisierung.

**Aktionen**: _Alarm scharf oder unscharf schalten_ (Modus: unscharf, scharf abwesend, scharf anwesend; Ausgabe `mode`) und _Alarmstatus aktualisieren_ (Ausgaben `mode`, `open_sensors`). Eine Aktion löst _Alarmmodus geändert_ nicht aus, sodass eine Szene sich nicht selbst in einer Schleife auslösen kann.

**Widget** _Alarm_: Live-Statuskacheln, aktive Sensoren und Schaltflächen scharf / unscharf (mit Bestätigung).

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-lupus-electronics-lupusec/issues).
