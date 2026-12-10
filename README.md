# Phaser - HTML5 Game Framework

![Phaser Banner](changelog/v4/assets/phaser4-logo.png "Phaser Banner")

[![Discord](https://img.shields.io/discord/244245946873937922?style=for-the-badge)](https://discord.gg/phaser)
![JSDelivr](https://img.shields.io/jsdelivr/npm/hm/phaser?style=for-the-badge)
![GitHub](https://img.shields.io/github/downloads/phaserjs/phaser/total?style=for-the-badge)

Phaser is a fast, free, and fun open source HTML5 game framework that offers WebGL and Canvas rendering across desktop and mobile web browsers and has been actively developed for over 13 years.

Games can be built for the web, or as YouTube Playables, Discord Activities, Reddit games, Twitch Overlays or compiled to iOS, Android, Steam and native apps using 3rd party tools. You can use JavaScript or TypeScript for development. Phaser supports over 40 different front-end frameworks including React and Vue.

Phaser is commercially developed and maintained by **Phaser Studio Inc** along with our fantastic open source community. As a result of rapid support, and a developer friendly API, Phaser is currently one of the [most starred](https://github.com/collections/javascript-game-engines) game frameworks on GitHub.

Interested in learning more? Click the image below to watch our intro video.

[![YouTube](https://i.ytimg.com/vi/XLhi9IW0rxg/maxresdefault.jpg)](https://www.youtube.com/watch?v=XLhi9IW0rxg)

---

## Installing Phaser from NPM

Install via [npm](https://www.npmjs.com/package/phaser):

```bash
npm install phaser
```

Then import it in your project:

```js
import Phaser from 'phaser';
```

## Using Phaser from a CDN

[Phaser is on jsDelivr](https://www.jsdelivr.com/package/npm/phaser) which is a "super-fast CDN for developers". Include _either_ of the following in your html:

```html
<script src="//cdn.jsdelivr.net/npm/phaser@4.3.0/dist/phaser.js"></script>
<script src="//cdn.jsdelivr.net/npm/phaser@4.3.0/dist/phaser.min.js"></script>
```

It is also available from Cloudflare's [cdnjs](https://cdnjs.com/libraries/phaser):

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/phaser/4.3.0/phaser.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/phaser/4.3.0/phaser.min.js"></script>
```

## AI-Assisted Game Development

Phaser has been part of the training data for every major frontier LLM. Models from Anthropic, OpenAI, Google, and others understand the Phaser API deeply and can generate game code, debug rendering issues, set up physics, and build scene structures out of the box. Tools like Claude Code, Cursor, Codex, Antigravity, and GitHub Copilot can scaffold entire Phaser games and implement features from natural language descriptions.

### Phaser Agent Skills

Your agent has read a lot more Phaser 3 than Phaser 4, and it shows: ask it for a game and you can easily get v3 code that won't run on v4. So we wrote the Phaser agent skills. There are 33 of them, one for each part of Phaser, from Scenes and Tweens to Tilemaps and World3D, and each one has the rules, the traps and the exact API names your agent needs to write proper Phaser 4 code. Install them with one command:

```bash
npx skills add phaser.io
```

That works with Claude Code, Cursor, Codex and any other agent the [skills CLI](https://github.com/vercel-labs/skills) supports. Add `--skill tweens` to install just one of them, or pin the skills of a release with `npx skills add https://phaser.io/skills/v4.3.0`.

There's a Claude Code plugin too, from the [phaserjs/skills](https://github.com/phaserjs/skills) repo:

```bash
claude plugin marketplace add phaserjs/skills
claude plugin install phaser@phaserjs
```

And they ship in the npm package, so once Phaser is installed you'll find them in `node_modules/phaser/skills/`.

Every skill is checked against the version of Phaser it ships with, which for this release is 4.3.0. Start with [phaser4-core](skills/phaser4-core/SKILL.md). It has the rules all Phaser 4 code needs, and tells your agent which skill to load for each task. The [skills index](skills/README.md) lists them all. You'll also find the install command at the top of every source file in Phaser, and in the console banner, so your agent will spot it even if you don't :)

### The Docs, for Your Agent

The Phaser docs on phaser.io have their own MCP server, so your agent can look things up as it works. Add it to Claude Code with:

```bash
claude mcp add --transport http phaser-docs https://phaser.io/oss/docs/mcp
```

It gives your agent three tools: search the docs, read any page, and list the pages of a version. It's public and read-only. Every page of the docs can also be read as Markdown, by adding `.md` to its address, and each page has a menu to copy it, or open it in Claude or ChatGPT. [phaser.io/llms.txt](https://phaser.io/llms.txt) lists the lot.

## How Big is Phaser?

Don't be alarmed if you look at `phaser.js` and see a file over 9 MB. Over 83% of that is inline documentation - JSDoc comments, type annotations, and detailed method descriptions that power the TypeScript definitions and API docs. It's there for your IDE, not for your players.

The minified build, `phaser.min.js`, strips all of that out and comes in at **401 KB** with standard gzip web server compression. This is the full version, with every feature included, but is still smaller than most texture images. You can reduce it further still by tweaking the build settings to exclude features your game doesn't need.

World3D is 29 KB of that. If your game doesn't need 3D, build from `src/phaser-no-3d.js`, which is the full version without it.

| Build | Raw Size | Compressed (gzip) |
| ----- | -------- | ------------------ |
| `phaser.js` (with docs) | 9.12 MB | - |
| `phaser.min.js` (full) | 1.49 MB | 401 KB |
| `phaser-arcade-physics.min.js` | 1.38 MB | 369 KB |

### Why Phaser?

- **Battle-tested** - Over a decade of active development. Tens of thousands of games shipped. A huge community of developers who've seen it all.
- **Truly cross-platform** - One codebase runs on desktop browsers, mobile browsers, and can be wrapped for native app stores, Steam, YouTube Playables, Discord Activities, and more.
- **Developer-friendly API** - Scene-based architecture, a comprehensive loader, built-in physics (Arcade and Matter.js), animation system, input handling, cameras, tilemaps, particles, tweens, and much more - all with clear, consistent APIs.
- **Framework agnostic** - Works with React, Vue, Angular, Svelte, or plain JavaScript and TypeScript. Use whatever tools you prefer.
- **Massive ecosystem** - Over 2,700 code examples and more than 300 tutorials. Extensive API documentation. Active Discord and forums. First-class TypeScript definitions.
- **AI-ready** - Phaser's API is well understood by every major frontier LLM. This repository includes a comprehensive set of [AI agent skills](skills/) that give coding agents deep knowledge of every Phaser subsystem, and `npx skills add phaser.io` installs them, making it the ideal framework for AI-assisted game development.

## What's New in Phaser 4.3

Phaser 4.3, codename Arrakis, has 32 new features, 34 changes and 175 bug fixes. The [4.3 Change Log](changelog/v4/4.3/CHANGELOG-v4.3.0.md) has every detail, with the numbers behind them. Here are the highlights.

### World3D

`World3D` is a new Game Object which draws a small 3D world right inside your game, in the style of the 32-bit consoles and the first person shooters of the 1990s. Create one with `this.add.world3D(x, y, width, height)`, then fill it with boxes, spheres, cylinders, walls and billboards, or meshes made from your own vertices. It has point lights, fog, a sky, reflections and shadows, GPU particles for sparks, smoke and rain, ray casting so you can pick things with the pointer, and orbit and free-flying camera controls. It can even turn a Tilemap layer into a 3D level.

It's WebGL only, and it isn't trying to be a full 3D engine. Think of it as 32-bit console 3D, dropped into your game as just another Game Object. There are 60 World3D examples to play with, 26 of them using Crashcat for physics, and 36 tutorials on phaser.io.

### SDF Graphics and Shapes

Under WebGL, Graphics and Shape Game Objects are now drawn with signed distance fields (SDF). A circle, an arc, a rounded rectangle or a line is one quad, and the shader works out which pixels are inside the shape, where before it was cut into triangles every time it was drawn. So they're rounder and smoother, at every size. Stroked paths get proper joins, `miter`, `bevel` or `round`, with a miter limit, the same as Canvas has always had. And you can fill or stroke with linear and radial gradients of as many colors as you like.

They're a lot lighter on memory, too. A Graphics object now keeps the triangles of its filled paths until the points change, so 1000 filled paths of 64 points make 0.2 MB of garbage a frame, rather than 24.5 MB.

### Bug Fixes

For 4.3 we opened every issue on GitHub and closed every single one of them. Some were bugs, some had already been fixed, and a few weren't bugs at all, but each one got a proper answer. That's 136 issues closed since 4.2.1 came out in July, and as of this release there isn't one left open.

The change log has 175 fixes in all, from crashes and memory leaks to the camera, physics, input, tweens and tilemaps. Thank you to everyone who reported a bug, sent a fix or helped track one down. There are 90 of you named in the change log :)

### Breaking Changes

A few of the changes alter how existing games behave. The ones you're most likely to notice are:

- Graphics and Shapes look different, as above, and the joins of stroked paths now come to a point, as they always have in Canvas.
- Matter's resting thresholds now match Matter's own, and compound bodies rotate more realistically.
- Camera follow lerp is now the same at any frame rate. Before, the camera tracked twice as fast on a 120Hz display as on a 60Hz one.
- A Timeline now waits for the Tweens it started to finish before it completes.
- `TweenChain.remove` is now `TweenChain.removeTween`.

So it's worth reading the [Breaking Changes](changelog/v4/4.3/CHANGELOG-v4.3.0.md#breaking-changes) before you upgrade.

## What's New in Phaser 4

Phaser 4 is built on a brand-new WebGL renderer. The v3 pipelines were replaced with a node-based renderer that manages WebGL state properly, survives a lost context, and is faster. If you've made games with Phaser 3, most of the API will feel familiar, but under the hood it all changed. The [v4.0 Change Log](changelog/v4/4.0/CHANGELOG-v4.0.0.md) and the [Migration Guide](changelog/v4/4.0/MIGRATION-GUIDE.md) have the full picture.

- **Render Nodes** - Each node does one job, which makes the renderer much easier to extend with your own rendering. Quads use index buffers, which cuts vertex uploads by a third, and nothing reaches the GPU until it has to.
- **Filters** - FX and Masks from v3 are now one Filter system, which works on any Game Object or Camera. There are lots built in, from Blur, Glow and Bloom to ImageLight, GradientMap, Quantize and Blend, which brings all 27 Canvas blend modes to WebGL.
- **SpriteGPULayer** - Draws a million or more sprites in a single draw call, up to 100x faster, with their animations run on the GPU.
- **TilemapGPULayer** - Draws a whole tilemap layer as one quad, up to 4096 x 4096 tiles, with no seams between them.
- **Tint** - Six tint modes, set with `setTintMode()`, and BitmapText tinting that finally works.
- **New Game Objects** - Gradient, Noise (cellular and simplex noise, on the GPU), CaptureFrame and Stamp.
- **Lighting** - `sprite.setLighting(true)` is all it takes, with self-shadows, a `z` height for every light, and support for most Game Objects.
- **Shader and TileSprite** - A cleaner, config-based `Shader`, GLSL loaded with standard `#pragma` directives, and a `TileSprite` which takes atlas frames and rotates its tiles.

---

## Phaser TypeScript Definitions

Full TypeScript definitions can be found inside the [types folder](https://github.com/phaserjs/phaser/tree/master/types). They are also referenced in the `types` entry in `package.json`, meaning modern editors such as VSCode will detect them automatically.

Depending on your project, you may need to add the following to your `tsconfig.json` file:

```json
"lib": ["es6", "dom", "dom.iterable", "scripthost"],
"typeRoots": ["./node_modules/phaser/types"],
"types": ["Phaser"]
```

## Documentation

The docs live on phaser.io now. There's the [Phaser guide](https://phaser.io/oss/docs), which walks you through the concepts, and the [API Documentation](https://phaser.io/oss/docs/api-documentation), which covers every namespace, class, event and Game Object, for every version from 3.88.2 to 4.3.0. Use the search box at the top of any page to find what you need.

docs.phaser.io redirects to the same pages on phaser.io, so any links you have to it still work.

## Getting Started

We recommend the following to begin your journey:

* [What is Phaser?](https://phaser.io/oss/docs/phaser/getting-started/what-is-phaser) (useful if you are completely new to Phaser)
* [Making your first Phaser Game](https://phaser.io/oss/docs/phaser/getting-started/making-your-first-phaser-game)
* Download our Free 500 page book [Phaser by Example](https://phaser.io/news/2024/04/phaser-by-example-book).

## Tutorials

There are over 300 Phaser 4 tutorials on [phaser.io](https://phaser.io/tutorials), and every one of them comes with a working version you can play, with all of its code. You can copy any of them as Markdown and hand it to your coding agent, too.

* [Game Mechanics](https://phaser.io/tutorials/game-mechanics) has 269 tutorials, each taking one mechanic and showing you how it works, from wall jumps and dodge rolls to boss patterns, fog of war and match-3. Plenty are ones you'll know from the games that made them famous, like Galaga's diving formations and the tunnels in Dig Dug.
* [World3D](https://phaser.io/tutorials/world3d) has 36 tutorials. They start you off with a single cube, then add lights, shadows and particles, and finish with a first-person dungeon you can actually walk around.
* [Guides](https://phaser.io/tutorials/guides) has 12 longer reads. Some dig into how Phaser 4 works under the hood, such as the renderer, shaders and filters, Scenes and the Loader. Others build something small with you, step by step, like a high-score table, tanks, a quick-draw duel and a shoot-em-up.

### Interphase 1

Back in 2015 Ilija Melentijevic and I wrote a book called [Interphase](https://phaser.io/tutorials/interphase/1). We made 8 games for it, and showed how Ilija drew each one and how I coded it, with 4 tutorials on top. The whole thing has now been rewritten for Phaser 4.3, and it's free to read. You can even play every game right on its page :)

## Source Code Examples

There are 2,760 Phaser 4.3 examples on [phaser.io](https://phaser.io/oss/examples), covering every part of Phaser. Each one runs right there in the page, with its code under it. Have a play, edit the code and run it again, then copy it into your game or hand it to your coding agent.

Every one of them is also in the [examples repo](https://github.com/phaserjs/examples), with all of its assets.

## Phaser Sandbox

The Phaser Sandbox is a fully-configured online editor, fully updated for Phaser 4, ready to go direct in your desktop browser. It's loaded with the latest version of Phaser and packed full of handy features. [Sign in to phaser.io](https://phaser.io/login), with Google, GitHub or Microsoft, to create and save your own sandbox entries. Or view one [just like this](https://phaser.io/sandbox/XyqPcjNr).

## Phaser Plugins

Super community member RexRainbow has been publishing Phaser content for years, compiling an impressive catalogue of plugins that all Phaser developers should be aware of.

You'll find [Phaser Plugins](https://rexrainbow.github.io/phaser3-rex-notes/docs/site/index.html#list-of-my-plugins) that extend the framework with features such as UI controls, text input boxes, Firebase support, Finite State Machines and lots more. His set of [Phaser Notes](https://rexrainbow.github.io/phaser3-rex-notes/docs/site/index.html) are also invaluable reading.

## Migrating from Phaser 3

Phaser 4 keeps most of the public API you know, but there are important breaking changes - the renderer, tint system, FX/Masks, Shader API, lighting, and several removed classes (Point, Mesh, BitmapMask) all need attention. We've written a detailed [Migration Guide](changelog/v4/4.0/MIGRATION-GUIDE.md) with a checklist to walk you through it.

We've also included a dedicated [v3 to v4 migration skill](skills/v3-to-v4-migration/SKILL.md) in this repository. Point your AI coding agent at it and tell it to migrate your Phaser 3 game - it understands every breaking change and knows the exact v4 replacements.

## Change Log

We meticulously keep track of new features, updates and bug fixes in our change logs. Each version of Phaser has its own change log:

* [v4.3.0 Change Log](changelog/v4/4.3/CHANGELOG-v4.3.0.md)
* [v4.2.1 Change Log](changelog/v4/4.2.1/CHANGELOG-v4.2.1.md)
* [v4.2.0 Change Log](changelog/v4/4.2/CHANGELOG-v4.2.0.md)
* [v4.1.0 Change Log](changelog/v4/4.1/CHANGELOG-v4.1.0.md)
* [v4.0.0 Change Log](changelog/v4/4.0/CHANGELOG-v4.0.0.md)
* [All Phaser Change Logs](CHANGELOG.md)

You can also read the change log of every release on [phaser.io](https://phaser.io/download/release/v4.3.0/changelog), right back to Phaser 0.5.

## Have fun!

Grab the source and join the fun!

Phaser wouldn't have been possible without the fantastic support of the community. Thank you to everyone who supports our work, who shares our belief in the future of HTML5 gaming, and Phaser's role in that.

Happy coding everyone!

Cheers,

[Rich](mailto:rich@phaser.io) and the whole team at Phaser Studio

![boogie](changelog/v4/assets/space-dance.gif)

**Visit** the [Phaser website](https://phaser.io)<br />
**Play** some [amazing games](https://phaser.io/games)<br />
**Learn** By browsing our [Docs](https://phaser.io/oss/docs), [Tutorials](https://phaser.io/tutorials) or [Support Forum](https://phaser.discourse.group/)<br />
**AI Skills** Give your AI agent our [Phaser Skills](skills/) with `npx skills add phaser.io`<br />
**Code Examples?** We've over 2,700 [Examples](https://phaser.io/oss/examples) to learn from<br />
**Read** the [Phaser World](https://phaser.world) Newsletter<br />
**Be Social:** Join us on [Discord](https://discord.com/invite/phaser) and [Reddit](https://www.reddit.com/r/phaser/) or follow us on [Twitter](https://twitter.com/phaser_)<br />

Powered by coffee, anime, pixels and love.

The Phaser logo and characters are &copy; 2011 - 2026 Phaser Studio Inc.

All rights reserved.

"Above all, video games are meant to be just one thing: fun. Fun for everyone." - Satoru Iwata
