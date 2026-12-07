/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../utils/Class');
var Mesh3D = require('./Mesh3D');
var Vector3 = require('../../math/Vector3');

var TEMP_POINT = new Vector3();

/**
 * @classdesc
 * A Terrain3D is the ground of a World3D, as hills and valleys: a grid of
 * heights, drawn as one mesh, in one draw call.
 *
 * You don't create one directly. Call `World3D.addTerrain`, with the heights
 * as rows of numbers, or as the key of a texture which holds a heightmap.
 *
 * It is a Mesh3D, so it can be textured, tinted and lit as any other. Its
 * texture covers it once: call `setTextureRepeat` to repeat it. Its
 * `getHeightAt` method gives the height of the ground at any position, to
 * stand a player, a car or a tree on it.
 *
 * @class Terrain3D
 * @extends Phaser.GameObjects.Mesh3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.World3D} world - The World3D this terrain belongs to.
 * @param {Phaser.GameObjects.Geometry3D} geometry - The geometry this terrain draws, from `Geometry3D.Terrain`.
 * @param {number} [x=0] - The x position of the middle of this terrain.
 * @param {number} [y=0] - The y position of the lowest this terrain can be.
 * @param {number} [z=0] - The z position of the middle of this terrain.
 */
var Terrain3D = new Class({

    Extends: Mesh3D,

    initialize:

    function Terrain3D (world, geometry, x, y, z)
    {
        Mesh3D.call(this, world, geometry, x, y, z);

        this.type = 'Terrain3D';

        /**
         * The heights of this terrain, a row at a time, from 0 to 1. A height of 1 is the `height` of the mesh.
         *
         * @name Phaser.GameObjects.Terrain3D#heights
         * @type {Float32Array}
         * @readonly
         * @since 4.3.0
         */
        this.heights = null;

        /**
         * The number of heights in a row, which runs along the x axis.
         *
         * @name Phaser.GameObjects.Terrain3D#columns
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.columns = 0;

        /**
         * The number of rows of heights, which run along the z axis.
         *
         * @name Phaser.GameObjects.Terrain3D#rows
         * @type {number}
         * @readonly
         * @since 4.3.0
         */
        this.rows = 0;
    },

    /**
     * Gets the height of the ground of this terrain under a position in the
     * world: the y position of something which stands on it there.
     *
     * It is the height of the triangle which is drawn there, so nothing sinks
     * into the ground or floats over it. A position which is off the terrain
     * gives the height of the nearest edge of it. The terrain can be moved
     * and scaled, but this doesn't allow for one which has been tilted.
     *
     * @method Phaser.GameObjects.Terrain3D#getHeightAt
     * @since 4.3.0
     *
     * @param {number} x - The x position, in the world.
     * @param {number} z - The z position, in the world.
     *
     * @return {number} The y position of the ground there, in the world.
     */
    getHeightAt: function (x, z)
    {
        var heights = this.heights;
        var columns = this.columns;
        var rows = this.rows;

        if (!heights || !this.world)
        {
            return 0;
        }

        var point = this.getLocalPoint(x, 0, z, TEMP_POINT);

        var localX = point.x;
        var localZ = point.z;

        //  Where it is on the grid, in cells.
        var gridX = Math.max(0, Math.min(columns - 1, (localX / (this._width || 1) + 0.5) * (columns - 1)));
        var gridZ = Math.max(0, Math.min(rows - 1, (localZ / (this._depth || 1) + 0.5) * (rows - 1)));

        var cellX = Math.min(columns - 2, Math.floor(gridX));
        var cellZ = Math.min(rows - 2, Math.floor(gridZ));

        var fx = gridX - cellX;
        var fz = gridZ - cellZ;

        var index = cellZ * columns + cellX;

        var h00 = heights[index];
        var h10 = heights[index + 1];
        var h01 = heights[index + columns];
        var h11 = heights[index + columns + 1];

        var height;

        //  A cell is two triangles, which meet along the line from its first corner to its last.
        if (fz >= fx)
        {
            height = h00 + (h01 - h00) * fz + (h11 - h01) * fx;
        }
        else
        {
            height = h00 + (h10 - h00) * fx + (h11 - h10) * fz;
        }

        return this.getWorldPoint(localX, height * this._height, localZ, TEMP_POINT).y;
    },

    /**
     * Copies the heights and the look of another terrain to this one.
     *
     * @method Phaser.GameObjects.Terrain3D#copy
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Terrain3D} source - The terrain to copy.
     */
    copy: function (source)
    {
        this.heights = source.heights;
        this.columns = source.columns;
        this.rows = source.rows;

        Mesh3D.prototype.copy.call(this, source);
    },

    /**
     * Removes this terrain from its world, and destroys it, and its geometry, if no other mesh draws that.
     *
     * @method Phaser.GameObjects.Terrain3D#destroy
     * @since 4.3.0
     */
    destroy: function ()
    {
        var world = this.world;
        var geometry = this.geometry;

        Mesh3D.prototype.destroy.call(this);

        this.heights = null;

        if (world && geometry && world.geometries)
        {
            var meshes = world.meshes;

            for (var i = 0; i < meshes.length; i++)
            {
                if (meshes[i].geometry === geometry)
                {
                    return;
                }
            }

            var key = 'terrain' + geometry.id;

            if (world.geometries[key] === geometry)
            {
                delete world.geometries[key];

                geometry.destroy();
            }
        }
    }

});

module.exports = Terrain3D;
