---
name: versailles-web-playtest
description: Implement and playtest the Versailles 1919 browser sandbox, including map routes, keyboard and touch movement, source links, and the five-day game loop.
---

# Versailles Web Playtest

Use the static browser entry point `index.html`; keep the shipped game runnable from disk without a build or network dependency. Keep walking animation separate from arrival and rule commits. Avoid granting a dossier or opening an encounter before arrival.

- Test one focused mechanic first, then play all five days in an actual browser. Use installed Playwright or the available browser controller. Verify no unexpected console errors or missing local assets.
- For movement changes, test a cross-wing route, rapid input during the walk, WASD/arrows, and the map with reduced motion. Test touch navigation at 390 px.
- For rules changes, verify locked dossiers, actual stat changes, cap enforcement, restarting, and the historical record at the ending. Click a talk option in the same run to check that paperwork remains separate from the meeting budget.
- Capture map, dossier, and ending states via screenshots if the visual treatment changes. Record results and unresolved issues in the handoff. Use metrics from actual play sessions instead of estimating retention from market reports.
