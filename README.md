# Crack the Safe 2

Run `npm ci` and `npm run dev` with Node 22.12 or newer. The game needs a WebGL 2 browser. Use `npm run build` to produce the static site in `dist/` and `npm run preview` to serve the build locally. The build uses relative asset paths so it can run in a subdirectory.

Scroll, swipe vertically, drag or use the arrow keys. Watch the orange pointer brighten, then pause on the strongest glow to capture a number. The safe opens after three numbers. Replay generates a fresh combination. If the browser blocks audio on scroll, click or tap the game to enable sound.

- `main.js` handles input, combination generation, Web Audio and rendering. Adjust the capture tolerance and delay in `draw()`.
- `safe.js` builds the animated dial and mechanical assemblies.
- `metal.js` contains the custom GLSL shader, geometry batching and texture helpers.
- `style.css` handles the overlay, responsive layout and door transition.

The app starts at reduced detail on devices reporting four or fewer logical cores or at most 2 GB of memory. Sustained slow frames reduce the pixel budget and hide secondary gears. Rendering stops while the mechanism and light are idle.
