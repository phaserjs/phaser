/**
 * @author       Benjamin D. Richards <benjamindrichards@gmail.com>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../../utils/Class');

/**
 * @classdesc
 * Wrapper for a WebGL buffer, containing all the information that was used
 * to create it. This can be a VertexBuffer or IndexBuffer.
 *
 * A WebGLBuffer should never be exposed outside the WebGLRenderer, so the
 * WebGLRenderer can handle context loss and other events without other
 * systems having to be aware of it. Always use WebGLBufferWrapper instead.
 *
 * @class WebGLBufferWrapper
 * @memberof Phaser.Renderer.WebGL.Wrappers
 * @constructor
 * @since 3.80.0
 *
 * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - The WebGLRenderer instance that owns this wrapper.
 * @param {ArrayBuffer} dataBuffer - An ArrayBuffer of data to store. The buffer will be permanently associated with this data.
 * @param {GLenum} bufferType - The type of the buffer being created.
 * @param {GLenum} bufferUsage - The usage of the buffer being created. gl.DYNAMIC_DRAW, gl.STATIC_DRAW or gl.STREAM_DRAW.
 */
var WebGLBufferWrapper = new Class({

    initialize:

    function WebGLBufferWrapper (renderer, dataBuffer, bufferType, bufferUsage)
    {
        /**
         * The WebGLRenderer instance that owns this wrapper.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#renderer
         * @type {Phaser.Renderer.WebGL.WebGLRenderer}
         * @since 4.0.0
         */
        this.renderer = renderer;

        /**
         * The WebGLBuffer being wrapped by this class.
         *
         * This property could change at any time.
         * Therefore, you should never store a reference to this value.
         * It should only be passed directly to the WebGL API for drawing.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#webGLBuffer
         * @type {?WebGLBuffer}
         * @default null
         * @since 3.80.0
         */
        this.webGLBuffer = null;

        /**
         * The data associated with the buffer.
         *
         * Note that this will be used to recreate the buffer if the WebGL context is lost.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#dataBuffer
         * @type {ArrayBuffer}
         * @since 4.0.0
         */
        this.dataBuffer = dataBuffer;

        /**
         * A Float32Array view of the dataBuffer.
         *
         * This will be `null` if the byte length of the dataBuffer
         * is not divisible by Float32Array.BYTES_PER_ELEMENT (4).
         * Such a buffer is only suited for use with 16-bit indices.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#viewF32
         * @type {Float32Array | null}
         * @since 4.0.0
         */
        this.viewF32 = null;

        /**
         * A Uint8Array view of the dataBuffer.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#viewU8
         * @type {Uint8Array}
         * @since 4.0.0
         */
        this.viewU8 = new Uint8Array(dataBuffer);

        /**
         * A Uint16Array view of the dataBuffer.
         *
         * This will be `null` if the byte length of the dataBuffer
         * is not divisible by Uint16Array.BYTES_PER_ELEMENT (2).
         * Such a buffer is only suited for use with byte data.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#viewU16
         * @type {Uint16Array | null}
         * @since 4.0.0
         */
        this.viewU16 = null;

        /**
         * A Uint32Array view of the dataBuffer.
         *
         * This will be `null` if the byte length of the dataBuffer
         * is not divisible by Uint32Array.BYTES_PER_ELEMENT (4).
         * Such a buffer is only suited for use with 16-bit indices.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#viewU32
         * @type {Uint32Array | null}
         * @since 4.0.0
         */
        this.viewU32 = null;

        /**
         * The type of the buffer.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#bufferType
         * @type {GLenum}
         * @since 3.80.0
         */
        this.bufferType = bufferType;

        /**
         * The usage of the buffer. gl.DYNAMIC_DRAW, gl.STATIC_DRAW or gl.STREAM_DRAW.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#bufferUsage
         * @type {GLenum}
         * @since 3.80.0
         */
        this.bufferUsage = bufferUsage;

        /**
         * The size in bytes of the data store currently allocated on the GPU.
         *
         * This can be smaller than `dataBuffer.byteLength` after a partial
         * update of a dynamic buffer, which respecifies the store at the
         * uploaded size. Any later update that needs the full store
         * restores it first.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#_gpuByteLength
         * @type {number}
         * @private
         * @since 4.3.0
         */
        this._gpuByteLength = 0;

        /**
         * The state object used to bind this buffer.
         * It is kept, so that a new one isn't created for every bind.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#_bindState
         * @type {object}
         * @private
         * @since 4.3.0
         */
        this._bindState = { bindings: {} };

        /**
         * The state object used to unbind this buffer.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#_unbindState
         * @type {object}
         * @private
         * @since 4.3.0
         */
        this._unbindState = { bindings: {} };

        if (bufferType === renderer.gl.ELEMENT_ARRAY_BUFFER)
        {
            this._bindState.bindings.elementArrayBuffer = this;
            this._unbindState.bindings.elementArrayBuffer = null;
        }
        else
        {
            this._bindState.bindings.arrayBuffer = this;
            this._unbindState.bindings.arrayBuffer = null;
        }

        /**
         * The view of the start of the data buffer most recently sent to the GPU
         * by `update`. A batch often sends the same number of bytes many times
         * in a row, so the view is kept and used again.
         *
         * @name Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#_updateView
         * @type {?Uint8Array}
         * @private
         * @since 4.3.0
         */
        this._updateView = null;

        this.createViews();

        this.createResource();
    },

    /**
     * Creates a WebGLBuffer for this WebGLBufferWrapper.
     *
     * This is called automatically by the constructor. It may also be
     * called again if the WebGLBuffer needs re-creating.
     *
     * @method Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#createResource
     * @since 3.80.0
     */
    createResource: function ()
    {
        var gl = this.renderer.gl;

        var bufferType = this.bufferType;
        var webGLBuffer = gl.createBuffer();

        this.webGLBuffer = webGLBuffer;

        this.bind();
        gl.bufferData(bufferType, this.dataBuffer, this.bufferUsage);
        this._gpuByteLength = this.dataBuffer.byteLength;
        this.bind(true);
    },

    /**
     * Binds this WebGLBufferWrapper to the current WebGLRenderingContext.
     * It uses the bufferType of this wrapper to determine which binding point to use.
     *
     * The buffer isn't bound again if the WebGL state of the renderer records it
     * as bound already, unless `force` is set. The binding of an element array
     * buffer is part of the Vertex Array Object which is bound, so a new VAO needs
     * its index buffer bound with `force`, as the record can't tell the VAOs apart.
     *
     * @method Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#bind
     * @since 4.0.0
     * @param {boolean} [unbind=false] - Whether to unbind the buffer instead.
     * @param {boolean} [force=false] - Whether to bind the buffer even if it is recorded as bound already. This parameter was added in 4.3.0.
     */
    bind: function (unbind, force)
    {
        var gl = this.renderer.gl;
        var bufferType = this.bufferType;
        var state = unbind ? this._unbindState : this._bindState;

        if (bufferType === gl.ARRAY_BUFFER)
        {
            this.renderer.glWrapper.updateBindingsArrayBuffer(state, force);
        }
        else if (bufferType === gl.ELEMENT_ARRAY_BUFFER)
        {
            this.renderer.glWrapper.updateBindingsElementArrayBuffer(state, force);
        }
    },

    /**
     * Updates the data in this WebGLBufferWrapper.
     * The dataBuffer must contain the new data to be uploaded to the GPU.
     * The specified range of data is uploaded from the local dataBuffer to the WebGLBuffer on the GPU.
     *
     * If the buffer is not `STATIC_DRAW` and `bytes` is given with no offset,
     * the GPU data store is respecified at exactly `bytes` in size with
     * `bufferData`, rather than partially overwritten with `bufferSubData`.
     * This lets the driver discard the previous contents instead of copying
     * or synchronizing on a buffer still in use by earlier draw calls,
     * which matters when a batch is flushed many times per frame.
     *
     * @method Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#update
     * @since 4.0.0
     * @param {number} [bytes] - The number of bytes to update in the buffer. If not specified, the entire buffer will be updated.
     * @param {number} [offset=0] - The offset into the buffer to start updating data at.
     */
    update: function (bytes, offset)
    {
        var gl = this.renderer.gl;

        this.bind();

        if (offset === undefined)
        {
            offset = 0;
        }

        if (bytes !== undefined && offset === 0 && this.bufferUsage !== gl.STATIC_DRAW)
        {
            var view = this._updateView;

            if (!view || view.byteLength !== bytes || view.buffer !== this.dataBuffer)
            {
                view = this.viewU8.subarray(0, bytes);

                this._updateView = view;
            }

            gl.bufferData(this.bufferType, view, this.bufferUsage);
            this._gpuByteLength = bytes;
        }
        else if (this._gpuByteLength !== this.dataBuffer.byteLength)
        {
            gl.bufferData(this.bufferType, this.dataBuffer, this.bufferUsage);
            this._gpuByteLength = this.dataBuffer.byteLength;
        }
        else if (bytes === undefined)
        {
            gl.bufferSubData(
                this.bufferType,
                offset,
                this.dataBuffer
            );
        }
        else
        {
            gl.bufferSubData(
                this.bufferType,
                offset,
                this.viewU8.subarray(offset, offset + bytes)
            );
        }
    },

    /**
     * Resizes the dataBuffer of this WebGLBufferWrapper.
     * This will recreate `dataBuffer` and the views into it.
     * All data will be lost.
     * All views into `dataBuffer` will be destroyed and recreated.
     *
     * @method Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#resize
     * @since 4.0.0
     * @param {number} bytes - The new size of the buffer in bytes.
     */
    resize: function (bytes)
    {
        var gl = this.renderer.gl;

        this.dataBuffer = new ArrayBuffer(bytes);

        this.createViews();

        this.bind();
        gl.bufferData(this.bufferType, this.dataBuffer, this.bufferUsage);
        this._gpuByteLength = bytes;
    },

    /**
     * Creates the views into the dataBuffer.
     * This is called internally.
     *
     * @method Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#createViews
     * @since 4.0.0
     * @private
     */
    createViews: function ()
    {
        var dataBuffer = this.dataBuffer;

        this.viewF32 = null;
        if (dataBuffer.byteLength % Float32Array.BYTES_PER_ELEMENT === 0)
        {
            this.viewF32 = new Float32Array(dataBuffer);
        }

        this.viewU8 = new Uint8Array(dataBuffer);

        this.viewU16 = null;
        if (dataBuffer.byteLength % Uint16Array.BYTES_PER_ELEMENT === 0)
        {
            this.viewU16 = new Uint16Array(dataBuffer);
        }

        this.viewU32 = null;
        if (dataBuffer.byteLength % Uint32Array.BYTES_PER_ELEMENT === 0)
        {
            this.viewU32 = new Uint32Array(dataBuffer);
        }
    },

    /**
     * Destroys this WebGLBufferWrapper, deleting the underlying WebGLBuffer from the GL context and releasing all references to the dataBuffer and its typed array views.
     *
     * @method Phaser.Renderer.WebGL.Wrappers.WebGLBufferWrapper#destroy
     * @since 3.80.0
     */
    destroy: function ()
    {
        this.renderer.gl.deleteBuffer(this.webGLBuffer);
        this.webGLBuffer = null;
        this.dataBuffer = null;
        this.viewF32 = null;
        this.viewU8 = null;
        this.viewU16 = null;
        this.viewU32 = null;
        this._updateView = null;
        this._bindState = null;
        this._unbindState = null;
        this.renderer = null;
    }
});

module.exports = WebGLBufferWrapper;
