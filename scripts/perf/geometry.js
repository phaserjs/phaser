/**
 * Phaser performance harness: geometry tracker.
 *
 * Two builds can draw exactly the same triangles while sending different data to WebGL,
 * for example when one of them shares vertices between triangles and the other doesn't.
 * The WebGL call stream can't prove those builds are equivalent, so this tracker follows
 * the buffers, vertex arrays and attribute pointers of the mock context, and expands every
 * `drawElements` and `drawArrays` call into the plain list of vertices it draws.
 *
 * Uniforms get the same treatment. A build that skips a uniform call because the value
 * hasn't changed draws the same thing as one that sends it again, so the tracker keeps
 * the uniform values of every program, as the 32-bit floats WebGL stores, and hashes
 * the values of the current program at each draw call.
 *
 * The hash of those vertices and uniforms, together with every other call that isn't a
 * buffer upload, is the same for two builds only if they draw the same thing in the same
 * order.
 *
 * It has to be installed before Phaser creates its buffers, so `node-env.js` does it when
 * the context is made. It copies every buffer upload, so it isn't used when timing.
 */

var ARRAY_BUFFER = 0x8892;
var UNSIGNED_SHORT = 0x1403;
var UNSIGNED_INT = 0x1405;

var typeBytes = {
    0x1400: 1, // BYTE
    0x1401: 1, // UNSIGNED_BYTE
    0x1402: 2, // SHORT
    0x1403: 2, // UNSIGNED_SHORT
    0x1404: 4, // INT
    0x1405: 4, // UNSIGNED_INT
    0x1406: 4  // FLOAT
};

function toBytes (data)
{
    if (ArrayBuffer.isView(data))
    {
        return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    }

    return new Uint8Array(data);
}

/**
 * Installs the tracker on a mock WebGL context.
 *
 * Returns an object with:
 *
 * `start()` - begin hashing. Call it just before the frame to be checked.
 * `stop()` - returns `{ hash, draws, vertices, uploadBytes }` for the calls since `start`.
 * `bindVertexArray(vao)` - the mock's vertex array extension calls this.
 */
function track (gl, describe)
{
    var defaultVAO = { attributes: [], elements: null };
    var vao = defaultVAO;
    var arrayBuffer = null;
    var program = null;

    var active = false;
    var hash = 0;
    var draws = 0;
    var vertices = 0;
    var uploadBytes = 0;
    var uniformCalls = 0;

    var addByte = function (value)
    {
        hash ^= value;
        hash = Math.imul(hash, 16777619);
    };

    var log = process.env.GEOMETRY_LOG ? [] : null;

    var addText = function (text)
    {
        if (log) { log.push(text); }

        for (var i = 0; i < text.length; i++) { addByte(text.charCodeAt(i) & 0xff); }
    };

    var hashText = function (text)
    {
        var h = 2166136261;

        for (var i = 0; i < text.length; i++)
        {
            h ^= text.charCodeAt(i) & 0xff;
            h = Math.imul(h, 16777619);
        }

        return h | 0;
    };

    var describeValue = function (value, isFloat)
    {
        if (typeof value === 'number') { return String(isFloat ? Math.fround(value) : value); }

        if (value && typeof value.length === 'number')
        {
            var parts = [];

            for (var i = 0; i < value.length; i++) { parts.push(describeValue(value[i], isFloat)); }

            return '[' + parts.join(',') + ']';
        }

        return String(value);
    };

    //  Keeps the value of each uniform of the current program.
    //  `state.hash` combines them all, and is kept up to date as they change.
    var setUniform = function (key, args)
    {
        var location = args[0];

        if (!program || !location) { return; }

        if (active) { uniformCalls++; }

        var state = program.uniformState || (program.uniformState = { values: {}, hash: 0 });
        var id = describe(location);
        var isFloat = (key.indexOf('f') !== -1);
        var text = id;

        for (var i = 1; i < args.length; i++) { text += ',' + describeValue(args[i], isFloat); }

        var value = hashText(text);
        var old = state.values[id];

        if (old !== undefined) { state.hash ^= old; }

        state.values[id] = value;
        state.hash ^= value;
    };

    //  Two draw calls in a row, with the same program, the same uniform values and no
    //  other call between them, draw the same thing as one call with all of the vertices.
    //  So a draw call is only added to the hash when something has changed since the last one,
    //  and a build that splits its batches in different places still matches.
    var lastDraw = null;

    var addDraw = function (name, mode)
    {
        var key = name + '(' + mode + ',' + (program ? program.id + ',' + (program.uniformState ? program.uniformState.hash : 0) : 0) + ')';

        if (key !== lastDraw)
        {
            addText(key);

            lastDraw = key;
        }

        draws++;
    };

    var boundBuffer = function (target)
    {
        return (target === ARRAY_BUFFER) ? arrayBuffer : vao.elements;
    };

    var addVertex = function (index)
    {
        var attributes = vao.attributes;

        for (var a = 0; a < attributes.length; a++)
        {
            var attribute = attributes[a];

            if (!attribute || !attribute.enabled || !attribute.buffer || !attribute.buffer.data) { continue; }

            var data = attribute.buffer.data;
            var length = attribute.size * typeBytes[attribute.type];
            var start = attribute.offset + index * (attribute.stride || length);

            addByte(a);

            for (var b = 0; b < length; b++) { addByte(data[start + b]); }
        }

        vertices++;
    };

    var wrapped = {

        bindBuffer: function (target, buffer)
        {
            if (target === ARRAY_BUFFER)
            {
                arrayBuffer = buffer;
            }
            else
            {
                vao.elements = buffer;
            }
        },

        bufferData: function (target, data)
        {
            var buffer = boundBuffer(target);

            if (!buffer) { return; }

            buffer.data = (typeof data === 'number') ? new Uint8Array(data) : toBytes(data).slice();

            if (active) { uploadBytes += buffer.data.length; }
        },

        bufferSubData: function (target, offset, data)
        {
            var buffer = boundBuffer(target);

            if (!buffer || !buffer.data) { return; }

            var bytes = toBytes(data);

            buffer.data.set(bytes, offset);

            if (active) { uploadBytes += bytes.length; }
        },

        vertexAttribPointer: function (index, size, type, normalized, stride, offset)
        {
            var attribute = vao.attributes[index] || (vao.attributes[index] = { enabled: false });

            attribute.buffer = arrayBuffer;
            attribute.size = size;
            attribute.type = type;
            attribute.normalized = normalized;
            attribute.stride = stride;
            attribute.offset = offset;
        },

        enableVertexAttribArray: function (index)
        {
            var attribute = vao.attributes[index] || (vao.attributes[index] = {});

            attribute.enabled = true;
        },

        disableVertexAttribArray: function (index)
        {
            var attribute = vao.attributes[index] || (vao.attributes[index] = {});

            attribute.enabled = false;
        },

        useProgram: function (value)
        {
            program = value;
        },

        drawElements: function (mode, count, type, offset)
        {
            if (!active) { return; }

            var elements = vao.elements;

            addDraw('drawElements', mode);

            if (!elements || !elements.data) { return; }

            var data = elements.data;
            var view = new DataView(data.buffer, data.byteOffset, data.byteLength);
            var size = (type === UNSIGNED_INT) ? 4 : ((type === UNSIGNED_SHORT) ? 2 : 1);

            for (var i = 0; i < count; i++)
            {
                var at = offset + i * size;
                var index = (size === 4) ? view.getUint32(at, true) : ((size === 2) ? view.getUint16(at, true) : data[at]);

                addVertex(index);
            }
        },

        drawArrays: function (mode, first, count)
        {
            if (!active) { return; }

            addDraw('drawArrays', mode);

            for (var i = 0; i < count; i++) { addVertex(first + i); }
        }
    };

    //  Every other call is hashed as text, exactly as the call recorder does.
    var name;

    var wrapOther = function (key)
    {
        var fn = gl[key];

        if (typeof fn !== 'function' || wrapped[key] || key === 'getExtension' || key === 'getParameter' || key.indexOf('uniform') === 0) { return; }

        gl[key] = function ()
        {
            if (active)
            {
                var args = [];

                for (var i = 0; i < arguments.length; i++) { args.push(describe(arguments[i])); }

                addText(key + '(' + args.join(',') + ')');

                lastDraw = null;
            }

            return fn.apply(gl, arguments);
        };
    };

    for (name in gl) { wrapOther(name); }

    for (name in wrapped) { gl[name] = wrapped[name]; }

    gl._onUniform = setUniform;

    return {

        bindVertexArray: function (value)
        {
            if (value && !value.attributes)
            {
                value.attributes = [];
                value.elements = null;
            }

            vao = value || defaultVAO;
        },

        start: function ()
        {
            active = true;
            hash = 2166136261;
            draws = 0;
            vertices = 0;
            uploadBytes = 0;
            uniformCalls = 0;
            lastDraw = null;
        },

        stop: function ()
        {
            active = false;

            if (log) { require('fs').writeFileSync(process.env.GEOMETRY_LOG, log.join('\n') + '\n'); }

            return { hash: (hash >>> 0).toString(16), draws: draws, vertices: vertices, uploadBytes: uploadBytes, uniformCalls: uniformCalls };
        }
    };
}

module.exports = { track: track };
