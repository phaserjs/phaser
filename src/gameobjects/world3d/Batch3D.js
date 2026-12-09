/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../utils/Class');
var WebGLVertexBufferLayoutWrapper = require('../../renderer/webgl/wrappers/WebGLVertexBufferLayoutWrapper');

//  The number of 4 byte values in an instance, and so the number of bytes.
var INSTANCE_SIZE = 22;
var INSTANCE_BYTES = INSTANCE_SIZE * 4;

/**
 * @classdesc
 * A Batch3D holds the meshes of a World3D which can be drawn in one draw call:
 * those with the same geometry, the same texture image and the same way of
 * being drawn. Each mesh is an instance in its instance buffer.
 *
 * It is created and used by the World3D. You don't need to use it yourself.
 *
 * @class Batch3D
 * @memberof Phaser.GameObjects
 * @constructor
 * @private
 * @since 4.3.0
 *
 * @param {Phaser.GameObjects.World3D} world - The World3D this batch belongs to.
 * @param {string} key - The key of this batch in its world.
 * @param {Phaser.GameObjects.Mesh3D} mesh - The first mesh of this batch, which it takes its settings from.
 */
var Batch3D = new Class({

    initialize:

    function Batch3D (world, key, mesh)
    {
        var renderer = world.renderer;
        var gl = renderer.gl;

        /**
         * The World3D this batch belongs to.
         *
         * @name Phaser.GameObjects.Batch3D#world
         * @private
         * @type {Phaser.GameObjects.World3D}
         * @since 4.3.0
         */
        this.world = world;

        /**
         * The key of this batch in its world.
         *
         * @name Phaser.GameObjects.Batch3D#key
         * @private
         * @type {string}
         * @since 4.3.0
         */
        this.key = key;

        /**
         * The geometry every mesh in this batch draws.
         *
         * @name Phaser.GameObjects.Batch3D#geometry
         * @private
         * @type {Phaser.GameObjects.Geometry3D}
         * @since 4.3.0
         */
        this.geometry = mesh.geometry;

        /**
         * The texture image every mesh in this batch shows a part of.
         *
         * @name Phaser.GameObjects.Batch3D#source
         * @private
         * @type {Phaser.Textures.TextureSource}
         * @since 4.3.0
         */
        this.source = mesh.frame.source;

        /**
         * The kind of mesh in this batch: 0 for a mesh, 1 for an upright
         * billboard, or 2 for a billboard which faces the camera fully.
         *
         * @name Phaser.GameObjects.Batch3D#type
         * @private
         * @type {number}
         * @since 4.3.0
         */
        this.type = mesh.getBatchType();

        /**
         * Is this batch drawn in the transparent pass?
         *
         * @name Phaser.GameObjects.Batch3D#transparent
         * @private
         * @type {boolean}
         * @since 4.3.0
         */
        this.transparent = mesh.isTransparent();

        /**
         * Are both sides of the meshes in this batch drawn?
         *
         * @name Phaser.GameObjects.Batch3D#doubleSided
         * @private
         * @type {boolean}
         * @since 4.3.0
         */
        this.doubleSided = mesh.doubleSided;

        /**
         * Do the meshes in this batch cast shadows?
         *
         * @name Phaser.GameObjects.Batch3D#castShadow
         * @private
         * @type {boolean}
         * @since 4.3.0
         */
        this.castShadow = mesh.castShadow;

        /**
         * The blend mode of the meshes in this batch.
         *
         * @name Phaser.GameObjects.Batch3D#blendMode
         * @private
         * @type {Phaser.BlendModes}
         * @since 4.3.0
         */
        this.blendMode = mesh.blendMode;

        /**
         * Do the meshes in this batch glow?
         *
         * @name Phaser.GameObjects.Batch3D#glow
         * @private
         * @type {boolean}
         * @since 4.3.0
         */
        this.glow = (mesh.glow > 0);

        /**
         * Are the meshes in this batch decals, which are drawn on top of the surfaces they lie on?
         *
         * @name Phaser.GameObjects.Batch3D#decal
         * @private
         * @type {boolean}
         * @since 4.3.0
         */
        this.decal = mesh.decal;

        /**
         * The normal map of the texture of this batch, if it has one.
         *
         * @name Phaser.GameObjects.Batch3D#normalSource
         * @private
         * @type {?Phaser.Textures.TextureSource}
         * @since 4.3.0
         */
        this.normalSource = mesh.frame.texture.dataSource[mesh.frame.sourceIndex] || null;

        /**
         * Is this batch one cell of the culling grid of the world? If so, it
         * isn't drawn when that cell is out of sight.
         *
         * @name Phaser.GameObjects.Batch3D#cull
         * @private
         * @type {boolean}
         * @since 4.3.0
         */
        this.cull = false;

        /**
         * The middle of the cell of this batch, as `x, y, z` values.
         *
         * @name Phaser.GameObjects.Batch3D#center
         * @private
         * @type {number[]}
         * @since 4.3.0
         */
        this.center = [ 0, 0, 0 ];

        /**
         * How far a mesh of this batch reaches from the middle of its cell, at the most.
         *
         * @name Phaser.GameObjects.Batch3D#radius
         * @private
         * @type {number}
         * @since 4.3.0
         */
        this.radius = 0;

        /**
         * Was this batch out of sight of the camera when the world was last drawn?
         *
         * @name Phaser.GameObjects.Batch3D#culled
         * @private
         * @type {boolean}
         * @since 4.3.0
         */
        this.culled = false;

        /**
         * The meshes in this batch, in the order of their instances.
         *
         * @name Phaser.GameObjects.Batch3D#meshes
         * @private
         * @type {Phaser.GameObjects.Mesh3D[]}
         * @since 4.3.0
         */
        this.meshes = [];

        /**
         * The number of instances the instance buffer has room for.
         *
         * @name Phaser.GameObjects.Batch3D#capacity
         * @private
         * @type {number}
         * @since 4.3.0
         */
        this.capacity = 16;

        /**
         * The instance buffer, and its layout.
         *
         * @name Phaser.GameObjects.Batch3D#layout
         * @private
         * @type {Phaser.Renderer.WebGL.Wrappers.WebGLVertexBufferLayoutWrapper}
         * @since 4.3.0
         */
        this.layout = new WebGLVertexBufferLayoutWrapper(
            renderer,
            {
                usage: gl.DYNAMIC_DRAW,
                count: this.capacity,
                instanceDivisor: 1,
                layout: [
                    { name: 'inRow0', size: 4, type: gl.FLOAT, normalized: false },
                    { name: 'inRow1', size: 4, type: gl.FLOAT, normalized: false },
                    { name: 'inRow2', size: 4, type: gl.FLOAT, normalized: false },
                    { name: 'inFrame', size: 4, type: gl.FLOAT, normalized: false },
                    { name: 'inRepeatScroll', size: 4, type: gl.FLOAT, normalized: false },
                    { name: 'inTint', size: 4, type: gl.UNSIGNED_BYTE, normalized: true },
                    { name: 'inFlags', size: 4, type: gl.UNSIGNED_BYTE, normalized: true }
                ]
            }
        );

        /**
         * The first instance which has changed since the buffer was last sent to the GPU.
         *
         * @name Phaser.GameObjects.Batch3D#dirtyStart
         * @private
         * @type {number}
         * @since 4.3.0
         */
        this.dirtyStart = Infinity;

        /**
         * The last instance which has changed since the buffer was last sent to the GPU.
         *
         * @name Phaser.GameObjects.Batch3D#dirtyEnd
         * @private
         * @type {number}
         * @since 4.3.0
         */
        this.dirtyEnd = -1;

        /**
         * The Vertex Array Objects of this batch, one for each shader program it has been drawn with.
         *
         * @name Phaser.GameObjects.Batch3D#vaos
         * @private
         * @type {Object.<number, Phaser.Renderer.WebGL.Wrappers.WebGLVAOWrapper>}
         * @since 4.3.0
         */
        this.vaos = {};

        this.geometry.createBuffers(renderer);
    },

    /**
     * Adds a mesh to this batch, as its last instance.
     *
     * @method Phaser.GameObjects.Batch3D#add
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Mesh3D} mesh - The mesh to add.
     */
    add: function (mesh)
    {
        var meshes = this.meshes;

        if (meshes.length === this.capacity)
        {
            //  Double the buffer, and keep what it holds.
            var buffer = this.layout.buffer;
            var old = buffer.viewU32;

            this.capacity *= 2;

            buffer.resize(this.capacity * INSTANCE_BYTES);

            buffer.viewU32.set(old);

            this.dirtyStart = 0;
            this.dirtyEnd = meshes.length - 1;
        }

        mesh.batch = this;
        mesh.batchIndex = meshes.length;

        meshes.push(mesh);
    },

    /**
     * Removes a mesh from this batch. The last instance takes its place.
     *
     * @method Phaser.GameObjects.Batch3D#remove
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Mesh3D} mesh - The mesh to remove.
     */
    remove: function (mesh)
    {
        var meshes = this.meshes;
        var index = mesh.batchIndex;
        var last = meshes.pop();

        if (last !== mesh)
        {
            var u32 = this.layout.buffer.viewU32;
            var from = last.batchIndex * INSTANCE_SIZE;

            u32.copyWithin(index * INSTANCE_SIZE, from, from + INSTANCE_SIZE);

            meshes[index] = last;

            last.batchIndex = index;

            this.setDirty(index);
        }

        mesh.batch = null;
        mesh.batchIndex = -1;
    },

    /**
     * Writes a mesh to its instance in the buffer.
     *
     * @method Phaser.GameObjects.Batch3D#write
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.GameObjects.Mesh3D} mesh - The mesh to write.
     */
    write: function (mesh)
    {
        var buffer = this.layout.buffer;

        mesh.writeInstance(buffer.viewF32, buffer.viewU32, mesh.batchIndex * INSTANCE_SIZE);

        this.setDirty(mesh.batchIndex);
    },

    /**
     * Marks an instance as changed, so it is sent to the GPU before the batch is next drawn.
     *
     * @method Phaser.GameObjects.Batch3D#setDirty
     * @private
     * @since 4.3.0
     *
     * @param {number} index - The index of the instance.
     */
    setDirty: function (index)
    {
        if (index < this.dirtyStart) { this.dirtyStart = index; }
        if (index > this.dirtyEnd) { this.dirtyEnd = index; }
    },

    /**
     * Sends the instances which have changed to the GPU.
     *
     * @method Phaser.GameObjects.Batch3D#upload
     * @private
     * @since 4.3.0
     */
    upload: function ()
    {
        var start = this.dirtyStart;
        var end = Math.min(this.dirtyEnd, this.meshes.length - 1);

        if (end >= start)
        {
            var buffer = this.layout.buffer;
            var gl = this.world.renderer.gl;

            buffer.bind();

            gl.bufferSubData(
                gl.ARRAY_BUFFER,
                start * INSTANCE_BYTES,
                buffer.viewU8.subarray(start * INSTANCE_BYTES, (end + 1) * INSTANCE_BYTES)
            );
        }

        this.dirtyStart = Infinity;
        this.dirtyEnd = -1;
    },

    /**
     * Gets the Vertex Array Object which draws this batch with a shader program.
     *
     * @method Phaser.GameObjects.Batch3D#getVAO
     * @private
     * @since 4.3.0
     *
     * @param {Phaser.Renderer.WebGL.Wrappers.WebGLProgramWrapper} program - The shader program.
     * @param {number} id - The ID of the shader program in the world: the number of lights it draws.
     *
     * @return {Phaser.Renderer.WebGL.Wrappers.WebGLVAOWrapper} The Vertex Array Object.
     */
    getVAO: function (program, id)
    {
        var vao = this.vaos[id];

        if (!vao)
        {
            var geometry = this.geometry;

            vao = this.world.renderer.createVAO(program, geometry.indexBuffer, [ geometry.vertexBufferLayout, this.layout ]);

            this.vaos[id] = vao;
        }

        return vao;
    },

    /**
     * Destroys this batch, and its buffer.
     *
     * @method Phaser.GameObjects.Batch3D#destroy
     * @private
     * @since 4.3.0
     */
    destroy: function ()
    {
        var renderer = this.world.renderer;

        //  Make sure none of the Vertex Array Objects is still bound.
        renderer.glWrapper.updateVAO({ vao: null });

        for (var id in this.vaos)
        {
            var vao = this.vaos[id];
            var index = renderer.glVAOWrappers.indexOf(vao);

            //  The renderer has no method to delete one, so take it off its list here,
            //  or it would be created again when a lost WebGL context is restored.
            if (index !== -1)
            {
                renderer.glVAOWrappers.splice(index, 1);
            }

            vao.destroy();
        }

        renderer.deleteBuffer(this.layout.buffer);

        this.vaos = null;
        this.layout = null;
        this.meshes = null;
        this.geometry = null;
        this.source = null;
        this.normalSource = null;
        this.world = null;
    }

});

Batch3D.INSTANCE_SIZE = INSTANCE_SIZE;
Batch3D.INSTANCE_BYTES = INSTANCE_BYTES;

module.exports = Batch3D;
