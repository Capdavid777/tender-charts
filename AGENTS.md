# Project architecture

- Apply shared data-table presentation in global CSS, excluding calendar grids, so stored HTML reports, rich-text editing and dashboard tables use consistent borders and headings.
- Table header descendants inherit their header surface foreground; sortable headers use the shared tableHeader Button variant without duplicate cell padding, so light-mode controls retain contrast and align with static headings.- Month figures shared by more than one screen (actual/forecast split, out-of-service impact, rate floor, target form conversion) live as pure functions in src/lib with tests in src/test, so screens and the printable Executive Pack cannot drift apart.
- The Executive Pack is a standalone route printed with the browser; print styles in src/index.css force the light palette, so no PDF library is bundled.
- Serve the brand logo from the precached public root (`/rs-logo.png`) through the shared `RSLogo` component rather than a bundled asset import, so the installed desktop app can load it offline and every screen keeps the same 'RS' text fallback.
