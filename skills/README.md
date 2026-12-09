# Phaser 4 Agent Skills

Skills for AI coding agents, such as Claude Code, Cursor and Codex, working on Phaser 4 games. Each folder holds a `SKILL.md` in the [Agent Skills](https://agentskills.io) format: a short description, which tells the agent when to load it, and the rules, traps and exact API names for one part of Phaser.

Each skill's frontmatter has a `metadata.phaser-version`, which is the version of Phaser it was checked against. They are all checked against **Phaser 4.3.0**.

## Using them

- **Any agent:** `npx skills add phaser.io` installs them for Claude Code, Cursor, Codex or any agent the [skills CLI](https://github.com/vercel-labs/skills) supports. Add `--skill tweens` to install one skill. To get the skills of one Phaser release, add its version to the address, as in `npx skills add https://phaser.io/skills/v4.3.0`.
- **Claude Code plugin:** `claude plugin marketplace add phaserjs/skills`, then `claude plugin install phaser@phaserjs`.
- **npm:** the skills ship in the Phaser package, so after `npm install phaser` they're in `node_modules/phaser/skills/`. Copy the folders you want into your project's `.claude/skills/` folder, or point your agent at that folder.

phaser.io serves them from the files `npm run skills-site` builds from this folder, and the [phaserjs/skills](https://github.com/phaserjs/skills) repo is a copy of it. Both are updated at each Phaser release.

Start with [phaser4-core](phaser4-core/SKILL.md). It has the rules every piece of Phaser 4 code needs, and says which skill to load for each task.

## The skills

### Start here

| Skill | Covers |
| --- | --- |
| [phaser4-core](phaser4-core/SKILL.md) | The rules for all Phaser 4 code, the v3 APIs which are gone, and which skill to load for each task |
| [v3-to-v4-migration](v3-to-v4-migration/SKILL.md) | Porting a Phaser 3 game: every removed or renamed API and its v4 replacement |
| [v4-new-features](v4-new-features/SKILL.md) | What's new in Phaser 4.0 to 4.3, and which skill covers each feature |

### Setting up

| Skill | Covers |
| --- | --- |
| [game-setup-and-config](game-setup-and-config/SKILL.md) | The Game Config, choosing a renderer, the WebGL to Canvas fallback, FPS limits, plugins and booting |
| [scale-and-responsive](scale-and-responsive/SKILL.md) | The Scale Manager: fitting the screen, resizing, fullscreen and pixel art scaling |
| [scenes](scenes/SKILL.md) | Scene lifecycle, switching and running Scenes in parallel, passing data and cleaning up |
| [loading-assets](loading-assets/SKILL.md) | The Loader: file types, packs, progress bars, CORS, retries and aborting |

### Game Objects

| Skill | Covers |
| --- | --- |
| [sprites-and-images](sprites-and-images/SKILL.md) | Sprites, Images, textures and frames, and custom Game Object classes |
| [text-and-bitmaptext](text-and-bitmaptext/SKILL.md) | Text, web fonts and BitmapText |
| [graphics-and-shapes](graphics-and-shapes/SKILL.md) | Graphics and Shapes: SDF drawing, gradients, line joins and clean alpha |
| [game-object-components](game-object-components/SKILL.md) | The shared components: tint modes, alpha, blend modes, depth, origin, and which Game Object has which |
| [groups-and-containers](groups-and-containers/SKILL.md) | Groups, Containers and Layers: pools, composite objects and render order |
| [render-textures](render-textures/SKILL.md) | DynamicTexture and RenderTexture: drawing to a texture, snapshots and trails |
| [particles](particles/SKILL.md) | Particle emitters: bursts, trails, explosions and emit zones |

### Motion and time

| Skill | Covers |
| --- | --- |
| [animations](animations/SKILL.md) | Sprite animations from sheets, atlases and Aseprite |
| [tweens](tweens/SKILL.md) | Tweens, chains, easing and staggering |
| [time-and-timers](time-and-timers/SKILL.md) | Timer events, Timelines, time scale and delta time |
| [curves-and-paths](curves-and-paths/SKILL.md) | Curves, Paths and PathFollowers |
| [cameras](cameras/SKILL.md) | Cameras: following, zoom, effects, HUDs and minimaps |

### Input, physics and worlds

| Skill | Covers |
| --- | --- |
| [input-keyboard-mouse-touch](input-keyboard-mouse-touch/SKILL.md) | Keyboard, mouse and touch input, dragging, pointer lock and gamepads |
| [physics-arcade](physics-arcade/SKILL.md) | Arcade Physics: bodies, collision, overlap, platformers and bullets |
| [physics-matter](physics-matter/SKILL.md) | Matter Physics: rigid bodies, shapes, constraints and collision events |
| [tilemaps](tilemaps/SKILL.md) | Tilemaps from Tiled and from data, tile collision, and TilemapGPULayer |
| [audio-and-sound](audio-and-sound/SKILL.md) | Sound: effects, music, audio sprites, and unlocking audio on mobile |

### Rendering

| Skill | Covers |
| --- | --- |
| [filters-and-postfx](filters-and-postfx/SKILL.md) | Filters on Game Objects and Cameras: glow, blur, shadow, and the rest of the list |
| [masks-and-stencils](masks-and-stencils/SKILL.md) | Masking: the Mask filter, Stencil, StencilReference, and the Canvas GeometryMask |
| [lighting](lighting/SKILL.md) | Lights, normal maps, cone lights, self-shadowing and PointLight |
| [custom-rendering](custom-rendering/SKILL.md) | The Shader Game Object, custom filters and render nodes |
| [world3d](world3d/SKILL.md) | World3D: a 3D world in a Game Object, with models built from shapes, 3D lights, a 3D camera, terrain and decals |

### Utilities

| Skill | Covers |
| --- | --- |
| [actions-and-utilities](actions-and-utilities/SKILL.md) | `Phaser.Actions` on many objects at once, and the array, object and string utils |
| [geometry-and-math](geometry-and-math/SKILL.md) | Vectors, geometry, intersections, angles, interpolation and seeded random |
| [data-manager](data-manager/SKILL.md) | The Data Manager and the registry: storing state and listening for changes |
| [events-system](events-system/SKILL.md) | Event emitters, custom events, event constants and removing listeners |

### Shipping

| Skill | Covers |
| --- | --- |
| [building-and-publishing](building-and-publishing/SKILL.md) | A production build that works once hosted, testing the build, and putting the game online, on phaser.io first |

## Checking them

`tests/skills/Skills.test.js` checks every skill against `src/`: its frontmatter, its links, and that every factory, loader method and event name it uses exists. `tests/skills/SkillsSite.test.js` checks the files built for phaser.io. Run them with `npx vitest run tests/skills`.
