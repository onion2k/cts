# Crack the Safe 2

Run `npm ci` and `npm run dev` with Node 22.12 or newer. The game needs a WebGL 2 browser. Use `npm run build` to produce the static site in `dist/` and `npm run preview` to serve the build locally. The build uses relative asset paths so it can run in a subdirectory.

Scroll, swipe vertically, drag or use the arrow keys. Listen for the ticks to rise in pitch and feel the dial resist as you approach a number. When ↩ appears, reverse to set the number and continue towards the next one. For a star, ease a little further and reverse on ★, within half a mark of centre. Pausing alone never sets a number. Easy accepts three numbers from either direction. Medium requires four alternating approaches. Expert requires five with a tighter capture window. Follow the turn cues. After overshooting, reverse past the number and approach again. Retry repeats the same combination. New safe generates a fresh one. If the browser blocks audio on scroll, click or tap the game to enable sound.

Open the difficulty menu to toggle Stethoscope without resetting progress. It enables sound, quiets the background and removes the glow and visual proximity hints. Listen for a ringing tick as you approach in the required direction, then reverse. A higher chime marks a perfect turn. Muting exits Stethoscope. Devices with vibration support also offer a vibration toggle in this menu. A stronger pulse signals the centre and a double pulse confirms a star.

On Expert, passing a target by six marks in the required direction releases the previous number. Recover it and continue with the same combination. There is no penalty on the first number.

Use the palette button to choose Victorian, Blueprint, X-ray or Modern. Switching themes keeps the combination, difficulty and progress. The selection is saved in local storage when available.

- `themes.js` manages the theme picker, blueprint markings and modern door.
- `mechanism.js` animates the Victorian escapement and the hinged dial, tumblers and bolts.
- `sound.js` synthesizes the machinery, pressure releases and lock events.
- `ticks.js` generates the dial sound and limits rapid repeats.
- `main.js` handles input, Web Audio and rendering.
- `combination.js` defines the levels, capture windows and direction rules.
- `train.js` calculates tooth profiles, placements, rotation ratios and phases for both gear trains. Run `npm test` to check the gear geometry and game rules.
- `workshop.js` builds the glass gauges, pipework, cast plates and steam. The needles respond to the dial and proximity to a number.
- `safe.js` builds the animated dial and mechanical assemblies.
- `ornament.js` builds the pierced centre plate, curved spokes and rolling bearing cage.
- `lighting.js` generates the surface map and caches the skylight shadow pass between turns. The highest detail setting also uses a camera depth pass for contact shadows.
- `metal.js` contains the custom GLSL shader, geometry batching and texture helpers.
- `style.css` handles the overlay, responsive layout and door transition.

The app starts at reduced detail on devices reporting four or fewer logical cores or at most 2 GB of memory. Sustained slow frames reduce the pixel budget and hide secondary gears and disable the shadow pass. The Victorian balance runs at a lower cadence while idle. Other themes stop rendering while idle. Reduced motion stops idle animation and skips the tumbler and bolt sequence. Two small vent canvases keep the steam moving at up to 30 FPS independently of scene quality. They pause when the tab is hidden or the safe opens and stay still with reduced motion enabled.

## Offline play and records

The production build generates a scoped service worker and precaches the HTML, game bundle, styles, fonts, manifest and icons. Serve `dist/` over HTTPS or localhost. After the first online load, open Help to check for “Ready for offline play”. Install from the browser menu where supported. New builds activate after all old game tabs close. Development mode does not register a worker.

The corner icon toggles fullscreen on supported browsers. The chart icon opens records stored under `cts2.records.v1` in local storage. There is no account or server. Clearing site data removes records and offline files.

The clock starts on the first dial movement and stops on the final capture. Menus and hidden tabs pause timing. Travel includes both directions and excludes automatic snapping. An overshoot means travelling through a target in a valid direction and out of the capture window. Precision is the average absolute error in marks before snapping, using the final capture of each number. Records combine themes and Stethoscope settings within each difficulty. Streaks count consecutive completed safes with no overshoots.
