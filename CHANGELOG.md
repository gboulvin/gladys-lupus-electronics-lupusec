# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- An error of Gladys right after the connection (restart, too many requests) no longer stops the integration.

## [1.1.0] - 2026-12-05

### Added

- Local client of the LUPUSEC panel (HTTP/HTTPS, basic authentication), polled at a configurable interval.
- Alarm panel device (arm away, arm home, siren state) and one device per door/window contact and motion detector.
- Scene triggers: alarm mode changed, alarm triggered, door or window opened, motion detected.
- Scene actions: arm or disarm the alarm, refresh the alarm status.
- Dashboard widget "Alarm" with live state, active sensors and arm / disarm buttons.
- "Test the connection" button, cover image, and documentation in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The demonstration devices, weather example and sample scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-lupus-electronics-lupusec/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-lupus-electronics-lupusec/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-lupus-electronics-lupusec/releases/tag/v1.1.0
