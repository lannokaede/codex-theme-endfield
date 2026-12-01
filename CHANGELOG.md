# Changelog

## 1.1.1

- Updated conversation background placement for Windows client 26.1120.6357.0, where toolbar groups also advertise the main focus area.

## Earlier updates

- Fixed shortcut startup on ChatGPT 26.924 by activating the registered Windows app identity before attaching to its loopback debugging endpoint.
- Adapted the enhancement layer to the 26.924.2738.0 shell and composer tokens; background decorations follow the visible conversation area.
- Added a visual theme launcher, a hidden desktop shortcut entry point and an integrity check for the installed launcher files.
- Fixed composer surface and border alignment after the 26.915 client update; square and rounded modes now use consistent corners.
- Detached the enhancement host from the launch terminal, with startup confirmation, error logs and automatic exit when ChatGPT quits.
- Added a transparent Endfield SVG icon, a 1024px PNG and a multi-resolution ICO used by installed shortcuts. Regenerate with `node scripts/build-icon.mjs` (requires Chrome).

- Replaced the invented geometric watermark with the ENDFIELD INDUSTRIES vector emblem, preserving theme color and subtle opacity.

- Added an experimental direct preload patch mode (`direct:doctor`, `direct:status`, `direct:apply`, `direct:restore`) with an exact-version gate, SHA-256 backup, atomic replacement and restore safety checks. This mode is continuously maintained as ChatGPT internals change.
- Reworked the visual layer around DSH's paper/ink design: conversation-scoped geometric watermark, neutral contours, square controls and restrained signal accents.
- Removed the persistent EF edge tab and prevented theme painting in auxiliary windows; replaced the promotional preview with a chat layout.

- Fixed desktop shortcut failures appearing as a momentary PowerShell flash: shortcut launches are now hidden and show a persistent explanation when ChatGPT must be fully closed first.
- Fixed the installed enhancement host layout so its runtime modules resolve correctly, and made `enhanced:doctor` reject incomplete installations.

## 1.1.0

- Added an optional Windows launcher and loopback-only CDP injection host.
- Added Endfield contour rendering, industrial control feedback, `ENDFIELD` watermark, startup loader, task status plates, and Shadow DOM settings.
- Added strict turn-event adapters for renderer messages, custom notifications, and WebSocket frames; paused contour rendering on scroll, hidden pages, and reduced motion.
- Made the Windows interactive enhancement layer the sole published mode and renamed user-facing client copy to ChatGPT.
- Added configuration, event-edge, storage, CDP, and isolated Chromium fixture tests.
