# Vitro guide

[Play Vitro](https://vitro.mundus.workers.dev/) · [Back to the README](../README.md)

## Light shows

Click the show name to browse 24 presets across Original, Ambient and Vivid. Use **←** and **→** to switch shows, the speed slider to adjust the pace and **Space** to pause or resume.

To make a loop, set the lights and open **Show name → Build a loop → Add frame**. Repeat for up to 12 frames. **Play loop** fades between frames. Click a thumbnail to edit a frame or its × to remove it.

## Lights

Choose **Lights → Whole wall** to change all the backlights. Pick a swatch or enter a hex color.

Choose **Lights → Brush** to paint individual blocks. Adjust the last block with the color picker or intensity slider. **Off brush** turns off each light you touch. Pick another color to turn the brush back on. The grid button lets you reach blocks behind the controls.

Vitro saves your lights and loops in local browser storage when available. Resizing the wall keeps the center fixed and can reveal or hide lights around the edges.

## Music

Try **Music → After Hours**, drop an audio file on the wall or choose **Audio input** for a microphone, line-in or audio interface. Allow microphone access to select a device and check its level. Where supported, **Tab or system audio** can listen to another app. Enable audio in the sharing prompt. Vitro immediately stops the video track and processes audio locally.

**Pulse** follows the beat and **Equalizer** maps frequencies to columns. **Move reflections to music** is on by default. Each bass hit briefly brightens the reflection and nudges it across the glass. Turn it off to keep only the backlights in sync. Vitro remembers your choice in this browser. The square button disconnects the source.

## Wall controls

Drag to tilt, double-click or double-tap to face the wall straight on, and scroll to change block size from 15% to 210%. Drag a panel by its heading to move it.

Use the sliders icon to adjust glass depth, ripples, reflections, glow and pointer parallax. For a sunlit window, try 70% daylight with the lamps dimmed.

The camera saves a PNG. **F** toggles fullscreen. **H** hides or restores controls. Tap the wall to bring them back.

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

Push to `main` in `ColeMundus/vitro` to deploy to [Vitro](https://vitro.mundus.workers.dev/). Cloudflare Workers Builds runs `npx wrangler deploy`, which uses the build command in `wrangler.jsonc`. Preview builds are off.

To deploy your own copy, install Wrangler, sign in and choose a Worker name in `wrangler.jsonc`. Run `npm ci` and `wrangler deploy` from the repository root. Wrangler runs the build and publishes `dist/worker/index.html` to workers.dev.


## Environment credits

The two embedded environment textures are logarithmically encoded derivatives of the CC0 HDRIs [Modern Buildings 2](https://polyhaven.com/a/modern_buildings_2) and [Autumn Forest 04](https://polyhaven.com/a/autumn_forest_04) from Poly Haven. The shader decodes each color channel as (2^(14 × encoded) − 1) / 24. The app makes no requests to Poly Haven at runtime.
