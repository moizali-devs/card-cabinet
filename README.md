# Card cabinet

![A walnut card cabinet under the painted words Moiz Ali. Drawers open and close, one long drawer fills with cards, a bundle jams, a tray catches a red card and a magnifying glass reads an answer.](docs/images/scroll.webp)

**A walnut cabinet with seventy drawers. Scroll, and the filing does itself.**

This is a portfolio concept built with Three.js. The page opens on an old library card cabinet in window light. As you scroll, drawers slide out, cards change places, one drawer jams and gets fixed. One red card travels through the whole story and turns out to be the contact card.

It is an alternate design, not my official portfolio.

## The scroll, beat by beat

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/1-cabinet.jpg" alt="The words Moiz Ali painted large on a plaster wall above a walnut card cabinet, with a red card showing in one open drawer"><br><b>1. The cabinet.</b> The name is painted on the wall. The red card waits in an open drawer.</td>
    <td width="50%" valign="top"><img src="docs/images/2-filing.jpg" alt="Several drawers open at once while white cards and the red card change drawers, beside a card reading 136 live n8n workflows"><br><b>2. The filing.</b> Drawers open in waves and cards swap places.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/3-june.jpg" alt="One very long, nearly empty drawer pulled out over the floor, with a short row of cards and a guide card marked 29,184"><br><b>3. June.</b> The long drawer holds a short row: 29,184 companies.</td>
    <td valign="top"><img src="docs/images/4-november.jpg" alt="The same long drawer full of cards from end to end, with a second guide card marked 393,836"><br><b>4. November.</b> The same drawer, full: 393,836 companies.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/5-jam.jpg" alt="Grey light. A thick bundle tied with string and tagged 19 GB is stuck in a drawer, beside a card reading Down 2 h 45 min"><br><b>5. The jam.</b> A 19 GB bundle blocks a drawer. The light goes grey and the machine stops.</td>
    <td valign="top"><img src="docs/images/6-retry.jpg" alt="The red card held above a brass tray, beside a card where two of three retries are crossed out"><br><b>6. The retry.</b> The red card misses its drawer twice. The brass tray catches it each time.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/7-devlens.jpg" alt="A brass magnifying glass over a typed card, enlarging the words 1257 to 1486"><br><b>7. DevLens.</b> A question about a codebase, and the lines that answer it.</td>
    <td valign="top"><img src="docs/images/8-contact.jpg" alt="The red card close up with contact details, in front of the blurred cabinet, beside the contact links"><br><b>8. Contact.</b> The red card comes to you.</td>
  </tr>
</table>

The card in beat 7 shows a real answer. [DevLens](https://lens.moiz-ali.dev) is a final-year team project, still in progress. On 26 December 2026 its live demo was asked "Where does yt-dlp decide the output file name?" and answered with `YoutubeDL.prepare_outtmpl` in `yt_dlp/YoutubeDL.py`, lines 1257 to 1486.

### On a phone

Tall screens get their own camera path, and their own places for the cards that come towards you.

![Six phone screens side by side: the cabinet, the filing, the full long drawer, the jam, the magnifying glass and the red contact card](docs/images/phones.webp)

## Quick start

You need Node 20.19 or newer in the 20 line, or 22.12 and up.

```sh
npm ci
npm run dev
```

For the production build:

```sh
npm run build
npm run preview    # http://127.0.0.1:5194
```

## How it works

### The whole film is a function of scroll

Nothing is simulated or played back. [`src/timeline.js`](src/timeline.js) turns one number, the scroll position, into how far each drawer is open, where every card is, the camera and the light. The same position always gives the same picture, so scrolling back runs the story in reverse. `npm run check` scrolls to the end and back and compares five stops pixel for pixel, with the idle motion frozen.

The cabinet has its own clock inside that. It runs through the filing, stops dead during the jam, and picks up again afterwards. A loose card leaves only while its drawer is open and lands only while the next one is.

A short damped follow evens out the steps of a mouse wheel.

### Seventy drawers, one buffer

The fronts, bodies, brass, labels and cards inside are five instanced meshes that share a single buffer of drawer positions. Moving a drawer means writing one matrix, and all five parts follow.

The drawer openings also go into a 10 x 7 pixel texture. The cabinet shaders read the nine drawers around each point and work out how much an open one shades its neighbours. That soft contact shade is calculated, not baked, so it stays right while everything moves.

### One card is 500 companies

The long drawer is a chart. It shows a company database I built growing between June and November 2026.

| | Cards | Cards x 500 | Real count |
| --- | --- | --- | --- |
| June 2026 | 58 | 29,000 | 29,184 |
| November 2026 | 788 | 394,000 | 393,836 |

All 788 cards are one draw call. The vertex shader drops each one into place as the fill passes it.

### The glass really magnifies

For each pixel of the lens, the shader follows the line of sight to the card behind it, pulls that point towards the centre of the glass, and reads the card's print there. The pull weakens near the rim, which bends the text, and the three colours split very slightly at the edge.

### Wood, light and print

- **Wood.** Two grey grain maps cover every board. The colour is added in the shader, and each board gets its own offset and tone, with the grain running along its length.
- **Window light.** The sun is one directional light with a soft window and leaf pattern multiplied into it. The shadow area follows the camera and moves in whole shadow-map pixels, so edges do not crawl.
- **Print.** Every card and label is typed onto a canvas at load. Each letter sits a hair off the line, from a fixed seed, so it looks the same every time.
- **Camera.** A last pass adds focus blur, a film curve and a little grain.

## Project structure

```text
index.html            the text of all seven sections, readable without the scene
src/
  main.js             start-up, render loop, fallbacks
  spec.js             sizes, drawer addresses, every printed fact
  timeline.js         drawer motion, card flights, camera, light, caption timing
  cabinet.js          the carcass and the seventy drawers
  actors.js           every moving card, including the red one
  props.js            long drawer, bundle, brass tray, magnifying glass, reading slope
  room.js             wall, floor and the painted name
  print.js            typing and lettering, drawn on canvas
  shade.js            the shared light, contact shade, wood and brass shaders
  geo.js              geometry builders
  stage.js            renderer, sun, reflections, final camera pass
  scroll.js           damped scroll
  captions.js         caption fades
  util.js             easing, seeded random numbers, camera splines
  style.css           type, layout, still version
public/tex/           wood, plaster and window textures
public/stills/        photographs for the still version
public/licenses/      licences for the fonts and Three.js
tools/                checks, performance, pictures, textures
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run check` | Compares frames scrolling down and up, desktop and phone, and tests the still versions, including losing the graphics mid-visit |
| `npm run perf` | Frame pacing over a full scroll, and the cost of single frames |
| `npm run stills` | Takes the photographs for the still version |
| `npm run media` | Takes the pictures in this README (needs ffmpeg) |

Run `npm run build` before any of these. They open the build in Chromium, which you can install with `npx playwright-core install chromium`. To use your own browser, set `CHROMIUM_PATH`.

The textures are in the repo. [`tools/textures.py`](tools/textures.py) is the script that made them from the original scans.

## Performance

Measured in Chromium on Windows, on a desktop with an AMD RX 9070 XT and a 60 Hz screen, over a 7 second scroll down and a 7 second scroll up. Three runs at each size.

| Viewport | Drawn at | Median frame | Slowest frame, per run | Frames over 20 ms, per run |
| --- | --- | --- | --- | --- |
| 1440 x 900 | 2520 x 1575 | 16.7 ms | 18, 117 and 133 ms | 0, 1 and 1 of about 835 |
| 390 x 844 | 682 x 1477 | 16.7 ms | 17, 133 and 150 ms | 0, 1 and 2 of about 835 |

16.7 ms is the limit of a 60 Hz screen. One frame on its own takes about 1 to 2.5 ms on that card, for about 340,000 triangles in 42 draw calls, shadows included.

The single long frames came at different places in the scroll, and two of the six runs had none. The machine was busy with other work and short of memory during the test, which is the likely cause but not a proven one.

**What this does not show.** That is a fast desktop graphics card. The phone row is a phone-sized window on the same machine. Ordinary laptops, real phones, Safari and Firefox are untested.

The page has one safeguard. Before it appears, it times a few frames behind a pale cover. If they are slow it lowers the resolution, and if they are very slow it also shrinks the shadow map. Resolution never goes above 1.75 times the CSS size. Add `?full` to the address to switch the safeguard off.

## Accessibility and fallbacks

- **Reduced motion** gets a still page: a photograph of each section with the same words and normal scrolling.
- **No WebGL 2** gets the same still page. Add `?still` to the address to see it.
- **Graphics lost mid-visit** switches to the still page too, at the section you were reading.
- **No JavaScript** gets it too, because the still page is the plain HTML.
- The text is real HTML, the canvas is hidden from screen readers, and links show a clear focus ring.

One limit: in the animated version only the caption on screen is exposed, so a screen reader meets the text as the page scrolls. The still page has it all at once.

## Credits

Design and code by [Moiz Ali](https://github.com/moizali-devs), built with Claude Code.

- [Three.js](https://threejs.org), MIT
- Wood scans from [Poly Haven](https://polyhaven.com), CC0: [walnut_veneer_02](https://polyhaven.com/a/walnut_veneer_02), [smoked_walnut_veneer](https://polyhaven.com/a/smoked_walnut_veneer) and [white_maple_veneer](https://polyhaven.com/a/white_maple_veneer)
- [Besley](https://github.com/indestructible-type/Besley) by The Besley Project Authors, SIL Open Font License 1.1
- [Libre Franklin](https://github.com/googlefonts/Libre-Franklin) by The Libre Franklin Project Authors, SIL Open Font License 1.1
- [Courier Prime](https://github.com/quoteunquoteapps/CourierPrime) by The Courier Prime Project Authors, SIL Open Font License 1.1

The plaster, the window light, the paper, the print and all the geometry were made for this project in code.

## Licence

The code is [MIT](LICENSE). The three fonts keep their own licence, the SIL Open Font License 1.1. The licence texts for the fonts and Three.js are in [`public/licenses`](public/licenses) and ship with the build.
