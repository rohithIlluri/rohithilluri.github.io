# rohithilluri.github.io

My portfolio. One field of particles reshapes itself into each project as you scroll. No libraries and no build step.

```
npx serve site     # or any static server; ES modules need http://, not file://
npm ci && npm test
```

| File | What it does |
|---|---|
| `site/js/field.js` | WebGL2 particle physics (transform feedback) and rendering |
| `site/js/glsl.js` | Ray-traced black hole, bloom, section edges and shock refraction |
| `site/js/shapes.js` | Generators for each form: black hole, bowl, candles, cube, and so on |
| `site/js/forge.js` | Worker that builds those forms off the main thread |
| `site/js/main.js` | Scenes, scroll, type, menu. Edit `WORLDS` and `MUSES` to restage |
| `site/js/net.js` | The neural network that trains in the page |
| `site/js/demos.js` | Crave browser, live market, registry terminal, music player |
| `site/js/data.js` | Crave's demo listings and the agent-registry catalogue |
| `site/js/sound.js` | Generative soundtrack in plain WebAudio |

To add a project: add a `<section class="world" data-world="x">`, its two colours in `style.css`, a form in `shapes.js` and a line in `WORLDS`.

Add `?particles=60000` to the URL to force a particle count. Pushing to `master` runs the tests and deploys `site/`.

Fonts: Anybody and Schibsted Grotesk, both under the SIL Open Font License.
