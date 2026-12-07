/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

require('./polyfills/requestVideoFrame');

var CONST = require('./const');

export const Actions = require('./actions');
export const Animations = require('./animations');
export const BlendModes = require('./renderer/BlendModes');
export const Cache = require('./cache');
export const Cameras = require('./cameras');
export const Core = require('./core');
export const Class = require('./utils/Class');
export const Curves = require('./curves');
export const Data = require('./data');
export const Display = require('./display');
export const DOM = require('./dom');
export const Events = require('./events');
export const Filters = require('./filters');
export const Game = require('./core/Game');
export const GameObjects = require('./gameobjects');
export const Geom = require('./geom');
export const Input = require('./input');
export const Loader = require('./loader');
export const Math = require('./math');
export const Physics = require('./physics');
export const Plugins = require('./plugins');
export const Renderer = require('./renderer');
export const Scale = require('./scale');
export const ScaleModes = require('./renderer/ScaleModes');
export const Scene = require('./scene/Scene');
export const Scenes = require('./scene');
export const Structs = require('./structs');
export const Sound = require('./sound');
export const Textures = require('./textures');
export const Tilemaps = require('./tilemaps');
export const Time = require('./time');
export const TintModes = require('./renderer/TintModes');
export const Tweens = require('./tweens');
export const Utils = require('./utils');

//  Merge in the optional 3D Game Objects, which need WebGL.

if (typeof WEBGL_RENDERER)
{
    require('./utils/object/Extend')(true, GameObjects, require('./gameobjects/world3d'));
}

export const VERSION = CONST.VERSION;
export const LOG_VERSION = CONST.LOG_VERSION;
export const AUTO = CONST.AUTO;
export const CANVAS = CONST.CANVAS;
export const WEBGL = CONST.WEBGL;
export const HEADLESS = CONST.HEADLESS;
export const FOREVER = CONST.FOREVER;
export const NONE = CONST.NONE;
export const LEFT = CONST.LEFT;
export const RIGHT = CONST.RIGHT;
export const UP = CONST.UP;
export const DOWN = CONST.DOWN;

export default {
    Actions, Animations, BlendModes, Cache, Cameras, Core, Class, Curves, Data,
    Display, DOM, Events, Filters, Game, GameObjects, Geom, Input, Loader,
    Math, Physics, Plugins, Renderer, Scale, ScaleModes, Scene, Scenes,
    Structs, Sound, Textures, Tilemaps, Time, TintModes, Tweens, Utils,
    VERSION, LOG_VERSION, AUTO, CANVAS, WEBGL, HEADLESS, FOREVER, NONE, LEFT, RIGHT, UP, DOWN
};
