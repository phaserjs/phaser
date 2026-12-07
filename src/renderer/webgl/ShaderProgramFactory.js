/**
 * @author       Benjamin D. Richards <benjamindrichards@gmail.com>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var Class = require('../../utils/Class');

/**
 * @typedef {object} BaseShaderConfig
 * @property {string} name - The name of the shader program, used as its key. Shaders with the same name but different source are given keys of their own, so the name doesn't need to be unique.
 * @property {string} vertexShader - The vertex shader source code.
 * @property {string} fragmentShader - The fragment shader source code.
 */

/**
 * @classdesc
 * The ShaderProgramFactory is a utility class used to create and cache
 * {@link Phaser.Renderer.WebGL.Wrappers.WebGLProgramWrapper} objects for the
 * WebGL renderer. It assembles compiled shader programs from a base shader
 * combined with optional additions and feature flags, then stores the result
 * under a unique key so that the same combination is never compiled more than
 * once. Use this class when you need to obtain a shader program that may vary
 * at runtime based on renderer capabilities or pipeline configuration.
 *
 * @class ShaderProgramFactory
 * @memberof Phaser.Renderer.WebGL
 * @constructor
 * @since 4.0.0
 * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - The WebGLRenderer that owns this ShaderProgramFactory.
 */
var ShaderProgramFactory = new Class({
    initialize: function ShaderProgramFactory (renderer)
    {
        /**
         * The WebGLRenderer that owns this ShaderProgramFactory.
         *
         * @name Phaser.Renderer.WebGL.ShaderProgramFactory#renderer
         * @type {Phaser.Renderer.WebGL.WebGLRenderer}
         * @since 4.0.0
         */
        this.renderer = renderer;

        /**
         * A map of shader programs, identified by a unique key.
         *
         * The key of each shader program is made up of the following components:
         *
         * - The key of the base shader program.
         * - The key of each shader addition, in addition order.
         * - The key of each enabled shader feature, sorted alphabetically.
         *
         * @name Phaser.Renderer.WebGL.ShaderProgramFactory#programs
         * @type {object}
         * @since 4.0.0
         */
        this.programs = {};

        /**
         * The base shaders seen by `getBaseKey`, in a map of base shader
         * names. Each name maps to an array of the base shaders with that name,
         * as objects holding their `vertexShader` and `fragmentShader` source,
         * and the `key` they are cached under.
         *
         * @name Phaser.Renderer.WebGL.ShaderProgramFactory#_baseShaders
         * @type {Map.<string, object[]>}
         * @private
         * @since 4.3.0
         */
        this._baseShaders = new Map();

        /**
         * The keys given to base shaders by `getBaseKey`, so that no two
         * base shaders are given the same key.
         *
         * @name Phaser.Renderer.WebGL.ShaderProgramFactory#_baseKeys
         * @type {Set.<string>}
         * @private
         * @since 4.3.0
         */
        this._baseKeys = new Set();
    },

    /**
     * Checks whether a compiled shader program with the given key already exists
     * in the internal cache.
     *
     * @method Phaser.Renderer.WebGL.ShaderProgramFactory#has
     * @since 4.0.0
     * @param {string} key - The unique key of the shader program.
     * @return {boolean} `true` if a shader program with this key exists in the cache, otherwise `false`.
     */
    has: function (key)
    {
        return this.programs[key] !== undefined;
    },

    /**
     * Returns a compiled shader program for the given configuration. If a
     * program matching the derived key already exists in the cache it is
     * returned immediately; otherwise a new program is compiled, stored in the
     * cache, and returned.
     *
     * @method Phaser.Renderer.WebGL.ShaderProgramFactory#getShaderProgram
     * @since 4.0.0
     * @param {BaseShaderConfig} base - The base shader configuration.
     * @param {Phaser.Types.Renderer.WebGL.ShaderAdditionConfig[]} [additions] - An array of shader addition configurations.
     * @param {string[]} [features] - An array of enabled shader feature keys.
     * @return {Phaser.Renderer.WebGL.Wrappers.WebGLProgramWrapper} The compiled shader program wrapper.
     */
    getShaderProgram: function (base, additions, features)
    {
        var key = this.getKey(base, additions, features);

        var program = this.programs[key];

        if (!program)
        {
            program = this.createShaderProgram(key, base, additions, features);
        }

        return program;
    },

    /**
     * Returns the key of a base shader, which starts the key of every
     * shader program made from it.
     *
     * The first base shader with a given name is keyed by its name.
     * A base shader with the same name, but a different vertex or fragment
     * source, is given a key of its own, made by adding a number to the name,
     * such as `ShaderQuad_1`. This means that each one compiles its own shader
     * program, rather than drawing with the program of the first one.
     * For example, every Shader Game Object created without a name has
     * the name `ShaderQuad`.
     *
     * @method Phaser.Renderer.WebGL.ShaderProgramFactory#getBaseKey
     * @since 4.3.0
     * @param {BaseShaderConfig} base - The base shader configuration.
     * @return {string} The key of the base shader.
     */
    getBaseKey: function (base)
    {
        var name = base.name;
        var vertexShader = base.vertexShader;
        var fragmentShader = base.fragmentShader;

        var shaders = this._baseShaders.get(name);

        if (!shaders)
        {
            shaders = [];

            this._baseShaders.set(name, shaders);
        }

        for (var i = 0; i < shaders.length; i++)
        {
            var shader = shaders[i];

            if (shader.vertexShader === vertexShader && shader.fragmentShader === fragmentShader)
            {
                return shader.key;
            }
        }

        //  Find a key that no other base shader has, starting with the name itself
        var baseKeys = this._baseKeys;
        var key = name;
        var count = Math.max(1, shaders.length);

        while (baseKeys.has(key))
        {
            key = name + '_' + count;

            count++;
        }

        baseKeys.add(key);

        shaders.push({
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            key: key
        });

        return key;
    },

    /**
     * Returns a unique key for a shader program based on the given configuration settings.
     *
     * The key is made up of the following components:
     *
     * - The key of the base shader program, from `getBaseKey`.
     * - The key of each shader addition, in addition order.
     * - The key of each enabled shader feature, sorted alphabetically.
     *
     * @method Phaser.Renderer.WebGL.ShaderProgramFactory#getKey
     * @since 4.0.0
     * @param {BaseShaderConfig} base - The base shader configuration.
     * @param {Phaser.Types.Renderer.WebGL.ShaderAdditionConfig[]} [additions] - An array of shader addition configurations.
     * @param {string[]} [features] - An array of enabled shader feature keys.
     * @return {string} The unique cache key for this shader configuration.
     */
    getKey: function (base, additions, features)
    {
        var key = this.getBaseKey(base);

        if (additions && additions.length > 0)
        {
            key += '_';
            for (var i = 0; i < additions.length; i++)
            {
                var addition = additions[i];
                if (!addition.disable)
                {
                    key += '_' + addition.name;
                }
            }
        }

        if (features && features.length > 0)
        {
            key += '__';
            key += features.sort().join('_');
        }

        return key;
    },

    /**
     * Creates a shader program based on the given configuration settings.
     *
     * @method Phaser.Renderer.WebGL.ShaderProgramFactory#createShaderProgram
     * @since 4.0.0
     * @param {string} name - The unique key of the shader program.
     * @param {BaseShaderConfig} base - The base shader configuration.
     * @param {Phaser.Types.Renderer.WebGL.ShaderAdditionConfig[]} [additions] - An array of shader addition configurations.
     * @param {string[]} [features] - An array of enabled shader feature keys.
     * @return {Phaser.Renderer.WebGL.Wrappers.WebGLProgramWrapper} The newly compiled and cached shader program wrapper.
     */
    createShaderProgram: function (name, base, additions, features)
    {
        var vertexSource = base.vertexShader;
        var fragmentSource = base.fragmentShader;

        // Remove carriage return characters from the shader source.
        vertexSource = vertexSource.replace(/\r/g, '');
        fragmentSource = fragmentSource.replace(/\r/g, '');

        if (additions)
        {
            var key, value;
            var templates = {};

            for (var i = 0; i < additions.length; i++)
            {
                var addition = additions[i];

                if (addition.disable)
                {
                    continue;
                }

                for (key in addition.additions)
                {
                    value = addition.additions[key];

                    // Remove carriage return characters from the shader source.
                    value = value.replace(/\r/g, '');

                    if (!templates[key])
                    {
                        templates[key] = '';
                    }

                    templates[key] += value + '\n';
                }
            }

            for (key in templates)
            {
                var template = '#pragma phaserTemplate(' + key + ')\n';
                value = templates[key];

                vertexSource = vertexSource.replace(template, value);
                fragmentSource = fragmentSource.replace(template, value);
            }
        }

        if (features)
        {
            var featureDefines = '';
            var reInvalid = /[^a-zA-Z0-9]/g;

            for (i = 0; i < features.length; i++)
            {
                var feature = features[i].toUpperCase().replace(reInvalid, '_');
                featureDefines += '#define FEATURE_' + feature + '\n';
            }

            vertexSource = vertexSource.replace('#pragma phaserTemplate(features)', featureDefines);
            fragmentSource = fragmentSource.replace('#pragma phaserTemplate(features)', featureDefines);
        }

        // Name the program after the key.
        vertexSource = vertexSource.replace('#pragma phaserTemplate(shaderName)', '#define SHADER_NAME ' + name + '__VERTEX');
        fragmentSource = fragmentSource.replace('#pragma phaserTemplate(shaderName)', '#define SHADER_NAME ' + name + '__FRAGMENT');

        // Remove any remaining template directives.
        var rePragma = /\s*#pragma phaserTemplate\(.*/g;
        vertexSource = vertexSource.replace(rePragma, '');
        fragmentSource = fragmentSource.replace(rePragma, '');

        var program = this.renderer.createProgram(vertexSource, fragmentSource);

        this.programs[name] = program;

        return program;
    }
});

module.exports = ShaderProgramFactory;
