/**
 * Phaser performance harness: a headless browser environment for Node.
 *
 * Sets up jsdom, a mock Canvas 2D context and a mock WebGL 1 context, so that the real
 * WebGL Renderer can boot and render in Node. Nothing is drawn, but every line of the
 * renderer's JavaScript runs, which makes it possible to:
 *
 * - profile the renderer with the V8 CPU profiler
 * - measure how much memory a frame allocates
 * - record every WebGL call a frame makes, and compare the recording between two builds
 *
 * The mock reads the GLSL of each program it is given, so that the attributes and uniforms
 * it reports match what a real context would report.
 */

var path = require('path');
var JSDOM = require('jsdom').JSDOM;
var api = require('./gl-api.json');

var C = api.constants;

//  ----------------------------------------------------------------------------------
//  GLSL reflection
//  ----------------------------------------------------------------------------------

var glslTypes = {
    'float': C.FLOAT, vec2: C.FLOAT_VEC2, vec3: C.FLOAT_VEC3, vec4: C.FLOAT_VEC4,
    'int': C.INT, ivec2: C.INT_VEC2, ivec3: C.INT_VEC3, ivec4: C.INT_VEC4,
    bool: C.BOOL, bvec2: C.BOOL_VEC2, bvec3: C.BOOL_VEC3, bvec4: C.BOOL_VEC4,
    mat2: C.FLOAT_MAT2, mat3: C.FLOAT_MAT3, mat4: C.FLOAT_MAT4,
    sampler2D: C.SAMPLER_2D, samplerCube: C.SAMPLER_CUBE
};

/**
 * Runs the parts of the GLSL preprocessor that decide which declarations exist:
 * `#define`, `#undef`, `#ifdef`, `#ifndef`, `#if`, `#elif`, `#else` and `#endif`.
 */
function preprocess (source)
{
    var defines = {};
    var stack = [];
    var out = [];
    var lines = source.replace(/\/\*[\s\S]*?\*\//g, '').split('\n');

    var active = function ()
    {
        for (var i = 0; i < stack.length; i++)
        {
            if (!stack[i].on) { return false; }
        }

        return true;
    };

    var evaluate = function (expr)
    {
        expr = expr.replace(/defined\s*\(?\s*([A-Za-z_][A-Za-z0-9_]*)\s*\)?/g, function (m, name)
        {
            return (defines[name] !== undefined) ? '1' : '0';
        });

        expr = expr.replace(/[A-Za-z_][A-Za-z0-9_]*/g, function (name)
        {
            return (defines[name] !== undefined && defines[name] !== '') ? defines[name] : '0';
        });

        try
        {
            // eslint-disable-next-line no-new-func
            return !!(new Function('return (' + expr + ');'))();
        }
        catch (e)
        {
            return false;
        }
    };

    for (var i = 0; i < lines.length; i++)
    {
        var line = lines[i].replace(/\/\/.*$/, '');
        var m = /^\s*#\s*(\w+)\s*(.*)$/.exec(line);

        if (!m)
        {
            if (active()) { out.push(line); }

            continue;
        }

        var directive = m[1];
        var rest = m[2].trim();
        var top = stack[stack.length - 1];

        if (directive === 'ifdef')
        {
            stack.push({ on: defines[rest] !== undefined, taken: defines[rest] !== undefined });
        }
        else if (directive === 'ifndef')
        {
            stack.push({ on: defines[rest] === undefined, taken: defines[rest] === undefined });
        }
        else if (directive === 'if')
        {
            var result = evaluate(rest);

            stack.push({ on: result, taken: result });
        }
        else if (directive === 'elif')
        {
            if (top.taken)
            {
                top.on = false;
            }
            else
            {
                top.on = evaluate(rest);
                top.taken = top.on;
            }
        }
        else if (directive === 'else')
        {
            top.on = !top.taken;
            top.taken = true;
        }
        else if (directive === 'endif')
        {
            stack.pop();
        }
        else if (directive === 'define' && active())
        {
            var d = /^([A-Za-z_][A-Za-z0-9_]*)(\([^)]*\))?\s*(.*)$/.exec(rest);

            //  Function-like macros are not expanded. They never size a declaration.
            if (d && !d[2]) { defines[d[1]] = d[3]; }
        }
        else if (directive === 'undef' && active())
        {
            delete defines[rest];
        }
    }

    return { source: out.join('\n'), defines: defines };
}

function resolveSize (text, defines)
{
    if (text === undefined) { return 0; }

    text = text.trim();

    var guard = 0;

    while (defines[text] !== undefined && guard++ < 10) { text = defines[text].trim(); }

    return parseInt(text, 10) || 1;
}

function reflect (program)
{
    var attributes = [];
    var uniforms = [];
    var seen = {};

    program.shaders.forEach(function (shader)
    {
        var pre = preprocess(shader.source || '');
        var source = pre.source;
        var structs = {};
        var m;

        var reStruct = /struct\s+(\w+)\s*\{([^}]*)\}/g;

        while ((m = reStruct.exec(source)))
        {
            var fields = [];
            var reField = /(\w+)\s+(\w+)\s*(?:\[\s*(\w+)\s*\])?\s*;/g;
            var f;

            while ((f = reField.exec(m[2])))
            {
                fields.push({ type: f[1], name: f[2], size: resolveSize(f[3], pre.defines) });
            }

            structs[m[1]] = fields;
        }

        if (shader.type === C.VERTEX_SHADER)
        {
            var reAttr = /\battribute\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+(\w+)\s*;/g;

            while ((m = reAttr.exec(source)))
            {
                attributes.push({ name: m[2], size: 1, type: glslTypes[m[1]] });
            }
        }

        var reUniform = /\buniform\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+(\w+)\s*(?:\[\s*(\w+)\s*\])?\s*;/g;

        var add = function (name, type, size)
        {
            var isArray = size > 0;
            var fullName = isArray ? name + '[0]' : name;

            if (seen[fullName]) { return; }

            seen[fullName] = true;

            uniforms.push({ name: fullName, size: isArray ? size : 1, type: glslTypes[type] });
        };

        while ((m = reUniform.exec(source)))
        {
            var type = m[1];
            var name = m[2];
            var size = resolveSize(m[3], pre.defines);

            if (structs[type])
            {
                var count = size || 1;

                for (var i = 0; i < count; i++)
                {
                    var prefix = size ? name + '[' + i + '].' : name + '.';

                    structs[type].forEach(function (field)
                    {
                        add(prefix + field.name, field.type, field.size);
                    });
                }
            }
            else if (glslTypes[type] !== undefined)
            {
                add(name, type, size);
            }
        }
    });

    program.attributes = attributes;
    program.uniforms = uniforms;
    program.locations = {};

    uniforms.forEach(function (uniform)
    {
        var location = { uniform: uniform.name, id: program.id };

        program.locations[uniform.name] = location;

        //  `uFoo[0]` can also be looked up as `uFoo`.
        if (/\[0\]$/.test(uniform.name))
        {
            program.locations[uniform.name.slice(0, -3)] = location;
        }
    });
}

//  ----------------------------------------------------------------------------------
//  Mock WebGL context
//  ----------------------------------------------------------------------------------

function WebGLRenderingContext () {}

var nextId = 1;

function MockGL (canvas, options)
{
    this.canvas = canvas;
    this.drawingBufferWidth = canvas.width;
    this.drawingBufferHeight = canvas.height;
    this._options = options || {};
}

MockGL.prototype = Object.create(WebGLRenderingContext.prototype);
MockGL.prototype.constructor = MockGL;

Object.keys(C).forEach(function (name)
{
    MockGL.prototype[name] = C[name];
});

var noop = function () {};

api.methods.forEach(function (name)
{
    MockGL.prototype[name] = noop;
});

//  Phaser keeps its own references to the uniform functions when the renderer boots,
//  so wrapping them on the context afterwards doesn't catch the calls. They report to
//  a hook instead, which the recorder and the geometry tracker set when they need it.
api.methods.forEach(function (name)
{
    if (name.indexOf('uniform') !== 0) { return; }

    MockGL.prototype[name] = function ()
    {
        if (this._onUniform) { this._onUniform(name, arguments); }
    };
});

var makeResource = function (kind)
{
    return function (type)
    {
        return { kind: kind, id: nextId++, type: type, shaders: [] };
    };
};

var overrides = {

    createBuffer: makeResource('buffer'),
    createFramebuffer: makeResource('framebuffer'),
    createProgram: makeResource('program'),
    createRenderbuffer: makeResource('renderbuffer'),
    createShader: makeResource('shader'),
    createTexture: makeResource('texture'),

    isContextLost: function () { return false; },

    getContextAttributes: function ()
    {
        return { alpha: true, antialias: true, depth: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: false };
    },

    getSupportedExtensions: function ()
    {
        return [ 'ANGLE_instanced_arrays', 'OES_vertex_array_object', 'OES_standard_derivatives' ];
    },

    getExtension: function (name)
    {
        var gl = this;

        if (name === 'OES_vertex_array_object')
        {
            return {
                createVertexArrayOES: function () { return { kind: 'vao', id: nextId++ }; },
                bindVertexArrayOES: function (vao) { if (gl._geometry) { gl._geometry.bindVertexArray(vao); } },
                deleteVertexArrayOES: noop,
                isVertexArrayOES: function () { return true; }
            };
        }

        if (name === 'ANGLE_instanced_arrays')
        {
            return {
                drawArraysInstancedANGLE: noop,
                drawElementsInstancedANGLE: noop,
                vertexAttribDivisorANGLE: noop
            };
        }

        if (name === 'OES_standard_derivatives')
        {
            return { FRAGMENT_SHADER_DERIVATIVE_HINT_OES: 0x8B8B };
        }

        return null;
    },

    getParameter: function (pname)
    {
        switch (pname)
        {
            case C.MAX_TEXTURE_IMAGE_UNITS: return 16;
            case C.MAX_COMBINED_TEXTURE_IMAGE_UNITS: return 32;
            case C.MAX_TEXTURE_SIZE: return 16384;
            case C.MAX_VERTEX_ATTRIBS: return 16;
            case C.MAX_RENDERBUFFER_SIZE: return 16384;
            case C.VERSION: return 'WebGL 1.0 (Phaser perf mock)';
            default: return 0;
        }
    },

    getShaderPrecisionFormat: function ()
    {
        return { precision: 23, rangeMin: 127, rangeMax: 127 };
    },

    getError: function () { return 0; },

    checkFramebufferStatus: function () { return C.FRAMEBUFFER_COMPLETE; },

    shaderSource: function (shader, source) { shader.source = source; },

    attachShader: function (program, shader) { program.shaders.push(shader); },

    linkProgram: function (program) { reflect(program); },

    getShaderParameter: function () { return true; },

    getShaderInfoLog: function () { return ''; },

    getProgramInfoLog: function () { return ''; },

    getProgramParameter: function (program, pname)
    {
        if (pname === C.ACTIVE_ATTRIBUTES) { return program.attributes.length; }
        if (pname === C.ACTIVE_UNIFORMS) { return program.uniforms.length; }

        return true;
    },

    getActiveAttrib: function (program, index) { return program.attributes[index]; },

    getActiveUniform: function (program, index) { return program.uniforms[index]; },

    getAttribLocation: function (program, name)
    {
        for (var i = 0; i < program.attributes.length; i++)
        {
            if (program.attributes[i].name === name) { return i; }
        }

        return -1;
    },

    getUniformLocation: function (program, name)
    {
        return program.locations[name] || null;
    }
};

Object.keys(overrides).forEach(function (name)
{
    MockGL.prototype[name] = overrides[name];
});

//  ----------------------------------------------------------------------------------
//  WebGL call recorder
//  ----------------------------------------------------------------------------------

function hashBytes (view)
{
    var bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    var hash = 2166136261;

    for (var i = 0; i < bytes.length; i++)
    {
        hash ^= bytes[i];
        hash = Math.imul(hash, 16777619);
    }

    return (hash >>> 0).toString(16);
}

function describe (arg)
{
    if (arg === null || arg === undefined) { return String(arg); }

    if (typeof arg === 'number')
    {
        //  Round, so that harmless differences in the last bits don't show up.
        return (Math.round(arg * 1e6) / 1e6).toString();
    }

    if (typeof arg !== 'object') { return String(arg); }

    if (ArrayBuffer.isView(arg)) { return 'data(' + arg.byteLength + ':' + hashBytes(arg) + ')'; }

    if (arg instanceof ArrayBuffer) { return 'data(' + arg.byteLength + ':' + hashBytes(new Uint8Array(arg)) + ')'; }

    if (arg.kind) { return arg.kind + '#' + arg.id; }

    if (arg.uniform) { return 'loc(' + arg.id + ':' + arg.uniform + ')'; }

    if (Array.isArray(arg)) { return '[' + arg.map(describe).join(',') + ']'; }

    return 'object';
}

/**
 * Starts recording every WebGL call made on the given mock context.
 * Returns a function that stops recording and returns the calls, one string each.
 */
function record (gl)
{
    var calls = [];
    var saved = [];
    var name;

    //  Phaser copies the extension functions onto the context (`gl.bindVertexArray` and so on),
    //  so wrap whatever is there now, own property or inherited, and put it back afterwards.
    var wrap = function (key)
    {
        var fn = gl[key];

        if (typeof fn !== 'function') { return; }

        saved.push({ key: key, own: Object.prototype.hasOwnProperty.call(gl, key), fn: fn });

        gl[key] = function ()
        {
            var args = [];

            for (var i = 0; i < arguments.length; i++) { args.push(describe(arguments[i])); }

            calls.push(key + '(' + args.join(', ') + ')');

            return fn.apply(gl, arguments);
        };
    };

    for (name in gl)
    {
        if (name.indexOf('uniform') !== 0) { wrap(name); }
    }

    gl._onUniform = function (key, values)
    {
        var args = [];

        for (var i = 0; i < values.length; i++) { args.push(describe(values[i])); }

        calls.push(key + '(' + args.join(', ') + ')');
    };

    return function ()
    {
        gl._onUniform = null;

        saved.forEach(function (entry)
        {
            if (entry.own)
            {
                gl[entry.key] = entry.fn;
            }
            else
            {
                delete gl[entry.key];
            }
        });

        return calls;
    };
}

//  ----------------------------------------------------------------------------------
//  Mock Canvas 2D context
//  ----------------------------------------------------------------------------------

function make2D (canvas)
{
    var target = {
        canvas: canvas,
        getImageData: function (x, y, w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
        createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
        measureText: function (text) { return { width: text ? text.length * 6 : 0, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }; },
        createLinearGradient: function () { return { addColorStop: noop }; },
        createRadialGradient: function () { return { addColorStop: noop }; },
        createPattern: function () { return {}; },
        getLineDash: function () { return []; },
        isPointInPath: function () { return false; }
    };

    return new Proxy(target, {
        get: function (obj, prop)
        {
            if (prop in obj) { return obj[prop]; }

            return noop;
        },
        set: function (obj, prop, value)
        {
            obj[prop] = value;

            return true;
        }
    });
}

//  ----------------------------------------------------------------------------------
//  Environment
//  ----------------------------------------------------------------------------------

/**
 * Installs the environment as globals and loads a Phaser build.
 *
 * @param {string} bundle - Path to the Phaser build, relative to the repo root.
 * @param {boolean} [mobile=false] - Pretend to be a mobile device.
 *
 * @return {object} `{ Phaser, record, contexts }`, where `contexts` is the list of mock WebGL contexts created.
 */
function setup (bundle, mobile, trackGeometry)
{
    //  Phaser batches one texture at a time on mobile devices, and up to 16 on desktop
    //  (see the `autoMobileTextures` game config), so the device matters to the renderer.
    var userAgent = mobile
        ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'
        : 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

    var dom = new JSDOM('<!DOCTYPE html><html><body><div id="game"></div></body></html>', {
        pretendToBeVisual: true,
        url: 'http://localhost/'
    });

    Object.defineProperty(dom.window.navigator, 'userAgent', { value: userAgent, configurable: true });
    Object.defineProperty(dom.window.navigator, 'appVersion', { value: userAgent.replace('Mozilla/', ''), configurable: true });

    var win = dom.window;
    var contexts = [];

    win.HTMLCanvasElement.prototype.getContext = function (type, options)
    {
        if (type === '2d')
        {
            if (!this._ctx2d) { this._ctx2d = make2D(this); }

            return this._ctx2d;
        }

        if (type === 'webgl' || type === 'experimental-webgl')
        {
            if (!this._gl)
            {
                this._gl = new MockGL(this, options);

                if (trackGeometry)
                {
                    this._gl._geometry = require('./geometry').track(this._gl, describe);
                }

                contexts.push(this._gl);
            }

            return this._gl;
        }

        return null;
    };

    win.HTMLCanvasElement.prototype.toDataURL = function () { return 'data:image/png;base64,'; };

    //  jsdom has no image decoder, so its Image never fires `load`.
    var MockImage = function ()
    {
        var img = win.document.createElement('img');
        var src = '';

        Object.defineProperty(img, 'width', { value: 32, writable: true });
        Object.defineProperty(img, 'height', { value: 32, writable: true });
        Object.defineProperty(img, 'complete', { value: true, writable: true });
        Object.defineProperty(img, 'src', {
            get: function () { return src; },
            set: function (value)
            {
                src = value;

                setTimeout(function ()
                {
                    if (typeof img.onload === 'function') { img.onload(); }
                }, 0);
            }
        });

        return img;
    };

    win.Image = MockImage;
    win.focus = noop;
    win.WebGLRenderingContext = WebGLRenderingContext;

    var skip = { window: true, self: true, global: true, globalThis: true, performance: true, console: true, setTimeout: true, clearTimeout: true, setInterval: true, clearInterval: true, queueMicrotask: true };

    Object.getOwnPropertyNames(win).forEach(function (key)
    {
        if (skip[key] || key in global) { return; }

        try
        {
            global[key] = win[key];
        }
        catch (e)
        {
            //  Not copyable. Phaser doesn't need it.
        }
    });

    global.window = win;
    global.document = win.document;

    //  Node has a `navigator` of its own. Phaser must see the browser's.
    Object.defineProperty(global, 'navigator', { value: win.navigator, configurable: true, writable: true });
    global.Image = MockImage;
    global.WebGLRenderingContext = WebGLRenderingContext;
    global.HTMLCanvasElement = win.HTMLCanvasElement;
    global.screen = { width: 1920, height: 1080, orientation: { type: 'landscape-primary' } };

    if (typeof global.self === 'undefined') { global.self = global; }

    //  jsdom complains about window.focus and friends. Keep the output readable.
    var consoleError = console.error;

    console.error = function (message)
    {
        if (typeof message === 'string' && message.indexOf('Not implemented') !== -1) { return; }

        consoleError.apply(console, arguments);
    };

    var Phaser = require(path.resolve(__dirname, '..', '..', bundle));

    return { Phaser: Phaser, record: record, contexts: contexts, window: win };
}

module.exports = { setup: setup, preprocess: preprocess };
