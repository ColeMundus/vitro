# Vitro

[**Play Vitro in your browser**](https://vitro.mundus.workers.dev/)

Vitro is an interactive glass brick wall built with Three.js and WebGL 2. Each brick has its own simulated backlight. Paint the lights, sequence them into a loop, or let the wall react to music.

[![Vitro displaying a wall of rippled glass bricks lit by the Spectrum preset](docs/vitro.jpg)](https://vitro.mundus.workers.dev/)

## Play

- Click the show name to browse the 24 presets in Original, Ambient and Vivid. The left and right arrow keys switch between shows. Change speed with the slider. Space pauses or resumes the animation and audio.
- Click Lights → Whole wall to change every lamp. Each of the 18 color swatches applies immediately. You can also enter a six-digit hex color.
- Scroll up over the wall to zoom in or down to zoom out. The Block size slider follows the zoom from 15% to 210%.
- Drag horizontally or vertically to tilt the wall. Double-click or double-tap to return both angles to 0°, the starting view.
- For a single light, open Lights → Brush. Drag across blocks, then use the color picker or Intensity to adjust the last one. Off brush sets the brush intensity to zero. Selecting another swatch turns it back up. Click the grid icon to paint any block, even those behind the controls. Drag a panel by its heading to move it.
- To build a loop, set the lights, click the show name, open Build a loop and choose Add frame. Change the lights and repeat for up to 12 frames. Play loop fades between frames. Click a thumbnail to load those lights for editing. The small × removes that frame.
- Frames, painted colors and your latest wall are kept in browser storage when the browser allows it. Keep the same file path and browser to access them. Changing the window size or block size can reveal or hide lights at the edges. The center stays anchored.
- Music → After Hours plays the included track. Drop an audio file on the wall or use Open audio file to play your own music. Pulse follows bass and different frequency bands. Equalizer lights columns by frequency. The square button disconnects the current audio source.
- Choose Music → Audio input and allow microphone access to select a microphone, line-in or audio interface and check the input level. On supported browsers, choose Tab or system audio and enable audio in the sharing prompt. Vitro stops the video track immediately and processes audio locally.
- Use the sliders icon to change view angle, glass depth, daylight, block size, brightness, surface ripples, reflections, glow or pointer parallax. For a sunlit window, try 70% Daylight with the lamps turned down. The camera saves a PNG without controls. F toggles fullscreen. H hides or restores controls. Tap the wall to bring them back.

## Build from source

Use Node.js 22 or newer. Run these commands from the repository root.

    npm ci
    npm run build

Open `dist/Vitro.html` in a WebGL 2 browser. The standalone build bundles the shaders, textures, dependencies and demo track so it works offline. For live audio capture, use the hosted app or serve the build on localhost.

To regenerate the demo track from the original composition, install Python with NumPy and FFmpeg and run the following commands.

    python3 afterhours.py
    ffmpeg -i demo.wav -b:a 160k -y demo.mp3

## Renderer

The view uses a perspective projection calculated in a Three.js fullscreen shader. The same projection determines the light under the pointer. Each pixel traces refraction across a pair of molded glass panes with an air gap and samples a simulated backlight. The shader approximates the rolled edges, fused seam, diffusion and internal reflections in the cavity. It samples two embedded HDR environments for reflections and outdoor light. The per-lamp transfer factors and static reflections are cached separately from live linear RGB intensity. Software WebGL renderers reuse cached reflected directions for pointer motion. The Web Audio analyser maps 16 logarithmic bands to the lamps.

- app.js handles the editor, loop storage, camera and controls.
- shows.js defines lamp colors over time. audio.js reads audio data locally.
- renderer.js sets up the Three.js render targets. mold.glsl generates the wave pattern, optics.glsl calculates the transfer factors and light.glsl renders the animated image.
- build.mjs bundles the standalone file and includes the third-party license notices.

## Cloudflare Workers

To deploy your own copy, install Wrangler, sign in and choose a Worker name in `wrangler.jsonc`. Run `npm ci` and `wrangler deploy` from the repository root. Wrangler runs the build and publishes `dist/worker/index.html` to workers.dev.


## Environment credits

The two embedded environment textures are logarithmically encoded derivatives of the CC0 HDRIs [Modern Buildings 2](https://polyhaven.com/a/modern_buildings_2) and [Autumn Forest 04](https://polyhaven.com/a/autumn_forest_04) from Poly Haven. The shader decodes each color channel as (2^(14 × encoded) − 1) / 24. The app makes no requests to Poly Haven at runtime.
