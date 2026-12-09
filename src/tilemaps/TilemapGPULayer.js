/**
 * @author       Benjamin D. Richards <benjamindrichards@gmail.com>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var DefaultTilemapGPULayerNodes = require('../renderer/webgl/renderNodes/defaults/DefaultTilemapGPULayerNodes');
var Class = require('../utils/Class');
var MATH_CONST = require('../math/const');
var TilemapLayerBase = require('./TilemapLayerBase');
var TilemapGPULayerRender = require('./TilemapGPULayerRender');

/**
 * @classdesc
 * A TilemapGPULayer is a special kind of Game Object that renders LayerData from a Tilemap.
 * Unlike the more flexible TilemapLayer, this object uses a single Tileset
 * and is optimized for speed and quality over flexibility.
 * Use it for high-performance rendering of tilemaps which don't update
 * their contents. It still supports tile animation, flip and rotation.
 *
 * This layer is designed to be used with the WebGL renderer only.
 *
 * Performance of this layer is excellent. If you do not need to
 * manipulate the tiles in the layer, and the layer is of the supported type,
 * this is the best option for rendering tilemaps.
 * It is almost entirely GPU-bound, so it will free up CPU resources
 * for other game code (the CPU usually does much more work than the GPU in games).
 * It has a fixed cost per pixel on screen, whether there is anything in that
 * tile or not.
 * In general, it suffers no performance loss when many tiles are visible.
 *
 * Create a TilemapGPULayer by adding the `gpu` flag to a call to
 * `Tilemap.createLayer()`. This will return a TilemapGPULayer instance.
 *
 * This layer has the following abilities and restrictions:
 *
 * - Use a single tileset, with a single texture image.
 * - Maximum tilemap size of 4096x4096 tiles.
 * - Maximum of 2^23 (8388608) unique tile IDs.
 * - Tiles may be flipped.
 * - Tiles may be rotated in multiples of 90 degrees. Other angles are rounded to the nearest 90 degrees.
 *   Non-square tiles that are rotated by 90 or 270 degrees are stretched to fit their cell.
 * - Tiles may be animated.
 * - Animation data limit of 8388608 entries (each animation or each frame of animation uses one entry).
 * - Orthographic tilemaps only.
 *
 * The layer renders via a special shader.
 * This uses a texture containing the layer tile data, and a second texture
 * containing any tile animations. The shader then renders the tiles
 * as a single quad. Because it doesn't have to compute individual tiles
 * on the CPU, this is much faster than a TilemapLayer.
 * However, because it treats tiles as a single orthographic grid,
 * it is not suitable for use with isometric or hexagonal tilemaps,
 * or other types of tilemap that require different rendering methods.
 *
 * If the tileset image uses NEAREST minfiltering, the shader will render
 * sharp edged pixels. Otherwise, it assumes LINEAR filtering.
 * The shader will automatically render smooth borders between tiles
 * in LINEAR mode, with no seams or bleeding, for perfect results.
 * A regular TilemapLayer cannot render smooth borders like this,
 * creating sharp seams between tiles.
 * The smooth borders of flipped or rotated tiles may blend with
 * the wrong neighboring tile.
 *
 * The layer can be edited, but it will not update automatically.
 * Regenerate the layer tile data texture by calling `generateLayerDataTexture`.
 *
 * @class TilemapGPULayer
 * @extends Phaser.Tilemaps.TilemapLayerBase
 * @memberof Phaser.Tilemaps
 * @constructor
 * @since 4.0.0
 *
 * @param {Phaser.Scene} scene - The Scene to which this TilemapGPULayer belongs.
 * @param {Phaser.Tilemaps.Tilemap} tilemap - The Tilemap this layer is a part of.
 * @param {number} layerIndex - The index of the LayerData associated with this layer.
 * @param {(string|Phaser.Tilemaps.Tileset)} tileset - The tileset used to render the tiles in this layer. Can be a string or a Tileset object.
 * @param {number} [x] - The world x position where the top left of this layer will be placed.
 * @param {number} [y] - The world y position where the top left of this layer will be placed.
 */
var TilemapGPULayer = new Class({
    Extends: TilemapLayerBase,

    Mixins: [
        TilemapGPULayerRender
    ],

    initialize: function TilemapGPULayer (scene, tilemap, layerIndex, tileset, x, y)
    {
        TilemapLayerBase.call(this, 'TilemapGPULayer', scene, tilemap, layerIndex, x, y);

        /**
         * The `Tileset` associated with this layer.
         *
         * Unlike a `TilemapLayer`, this object can only have one tileset,
         * because the renderer is optimized for a single texture.
         *
         * @name Phaser.Tilemaps.TilemapGPULayer#tileset
         * @type {Phaser.Tilemaps.Tileset}
         * @since 3.50.0
         */
        this.tileset = null;

        /**
         * A texture containing the tile data for this game object.
         * Each texel describes a single tile in the layer.
         *
         * Each texel is stored as a 32-bit value, encoded thus:
         *
         * - 1 bit: Horizontal flip flag.
         * - 1 bit: Vertical flip flag.
         * - 1 bit: Animation flag.
         * - 1 bit: Empty tile flag.
         * - 3 bits: Unused.
         * - 1 bit: Swap axes flag.
         * - 24 bits: Tile index.
         *
         * Tile rotation is encoded using the flip and swap axes flags.
         *
         * @name Phaser.Tilemaps.TilemapGPULayer#layerDataTexture
         * @type {Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper}
         * @since 4.0.0
         */
        this.layerDataTexture = null;

        /**
         * Does the layer data contain any tiles rotated by 90 or 270 degrees?
         * These tiles set the swap axes flag in the layer data, and the shader
         * only includes the code to handle it when this is `true`, so layers
         * without them don't pay any cost for it.
         *
         * This is set by `generateLayerDataTexture`.
         *
         * @name Phaser.Tilemaps.TilemapGPULayer#_hasSwappedAxes
         * @type {boolean}
         * @private
         * @since 4.3.0
         */
        this._hasSwappedAxes = false;

        this.setTileset(tileset);

        this.initRenderNodes(this._defaultRenderNodesMap);
    },

    /**
     * The default render nodes for this Game Object.
     *
     * @name Phaser.Tilemaps.TilemapGPULayer#_defaultRenderNodesMap
     * @type {Map<string, string>}
     * @private
     * @webglOnly
     * @readonly
     * @since 4.0.0
     */
    _defaultRenderNodesMap: {
        get: function ()
        {
            return DefaultTilemapGPULayerNodes;
        }
    },

    /**
     * Populates data structures to render this tilemap layer.
     *
     * @method Phaser.Tilemaps.TilemapGPULayer#setTileset
     * @private
     * @since 4.0.0
     *
     * @param {(string|Phaser.Tilemaps.Tileset)} tileset - The tileset used to render this layer. Can be a string or a Tileset object.
     */
    setTileset: function (tileset)
    {
        if (typeof tileset === 'string')
        {
            tileset = this.tilemap.getTileset(tileset);
        }

        this.tileset = tileset;

        // Convert layer into a data texture.
        this.generateLayerDataTexture();
    },

    /**
     * Generates the layer data texture for this Game Object.
     *
     * The layer data texture is a WebGL texture in which each texel encodes
     * the tile index, flip and rotation flags, and animation flag for a single tile in the
     * layer. It is consumed by the GPU shader to render the entire tilemap as
     * a single quad.
     *
     * This method is called automatically by `setTileset`. You should call it
     * manually after editing tile data in the layer, since the GPU texture
     * does not update automatically when tiles change.
     *
     * @method Phaser.Tilemaps.TilemapGPULayer#generateLayerDataTexture
     * @since 4.0.0
     */
    generateLayerDataTexture: function ()
    {
        var layer = this.layer;
        var tileset = this.tileset;
        var firstgid = tileset.firstgid;
        var renderer = this.scene.renderer;

        // Get or initialize the animation data texture in the Tileset.
        var indexToAnimMap = tileset.getAnimationDataIndexMap(renderer);

        // Generate the layer map.
        var u32 = new Uint32Array(layer.width * layer.height);
        var hasSwappedAxes = false;
        for (var y = 0; y < layer.height; y++)
        {
            for (var x = 0; x < layer.width; x++)
            {
                var tile = layer.data[y][x];

                //  Empty tiles are null if the map was created with insertNull
                if (tile === null)
                {
                    // Set the fourth bit to 1 to indicate an empty tile.
                    u32[y * layer.width + x] = 0x10000000;

                    continue;
                }

                var index = tile.index - firstgid;

                var flipX = tile.flipX;
                var flipY = tile.flipY;
                var swapAxes = false;
                var animated = false;

                //  Only rotations in multiples of 90 degrees can be rendered,
                //  so the rotation is rounded to the nearest quarter turn.
                var quarterTurns = Math.round(tile.rotation / MATH_CONST.PI_OVER_2) % 4;

                if (quarterTurns < 0)
                {
                    quarterTurns += 4;
                }

                //  A half turn is the same as flipping on both axes, and a quarter turn
                //  is the same as swapping the axes and then flipping on one of them,
                //  so every rotation can be encoded with the flip flags and a swap flag.
                if (quarterTurns === 1)
                {
                    flipY = !flipY;
                    swapAxes = true;
                }
                else if (quarterTurns === 2)
                {
                    flipX = !flipX;
                    flipY = !flipY;
                }
                else if (quarterTurns === 3)
                {
                    flipX = !flipX;
                    swapAxes = true;
                }

                if (indexToAnimMap.has(index))
                {
                    // This tile is part of an animation.
                    index = indexToAnimMap.get(index);
                    animated = true;
                }

                // Set flip flags.
                if (flipX)
                {
                    index |= 0x80000000;
                }
                if (flipY)
                {
                    index |= 0x40000000;
                }
                if (animated)
                {
                    index |= 0x20000000;
                }
                if (tile.index === -1)
                {
                    // Set the fourth bit to 1 to indicate an empty tile.
                    index = 0x10000000;
                }
                else if (swapAxes)
                {
                    index |= 0x01000000;
                    hasSwappedAxes = true;
                }

                u32[y * layer.width + x] = index;
            }
        }

        this._hasSwappedAxes = hasSwappedAxes;

        //  Create or update the tile data texture. The old one is deleted through the renderer,
        //  which takes it off the list of textures it makes again after a lost WebGL context is restored.
        if (this.layerDataTexture)
        {
            renderer.deleteTexture(this.layerDataTexture);
        }

        var u8 = new Uint8Array(u32.buffer);
        this.layerDataTexture = renderer.createUint8ArrayTexture(u8, layer.width, layer.height, false, true);
    },

    /**
     * Destroys this TilemapGPULayer and removes its link to the associated LayerData.
     *
     * Its layer data texture is deleted. So is the animation data texture of its
     * Tileset, unless another layer of the Tilemap uses the Tileset. The Tileset
     * makes it again if a layer draws it after this.
     *
     * @method Phaser.Tilemaps.TilemapGPULayer#destroy
     * @since 4.3.0
     *
     * @param {boolean} [removeFromTilemap=true] - Remove this layer from the parent Tilemap?
     */
    destroy: function (removeFromTilemap)
    {
        var tilemap = this.tilemap;
        var tileset = this.tileset;

        //  If there is no Tilemap, this layer has already been destroyed.
        if (tilemap)
        {
            var layers = tilemap.layers;
            var shared = false;

            for (var i = 0; i < layers.length; i++)
            {
                var tilemapLayer = layers[i].tilemapLayer;

                if (tilemapLayer && tilemapLayer !== this && tilemapLayer.tileset === tileset)
                {
                    shared = true;
                }
            }

            if (!shared)
            {
                tileset.destroy();
            }
        }

        TilemapLayerBase.prototype.destroy.call(this, removeFromTilemap);
    },

    /**
     * Internal destroy handler, called as part of the destroy process.
     * It deletes the layer data texture.
     *
     * @method Phaser.Tilemaps.TilemapGPULayer#preDestroy
     * @protected
     * @since 4.3.0
     */
    preDestroy: function ()
    {
        this.scene.renderer.deleteTexture(this.layerDataTexture);

        this.layerDataTexture = null;
    }
});

module.exports = TilemapGPULayer;
