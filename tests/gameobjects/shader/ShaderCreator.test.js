var GameObjectCreator = require('../../../src/gameobjects/GameObjectCreator');

describe('ShaderCreator', function ()
{
    it('should be importable', function ()
    {
        require('../../../src/gameobjects/shader/ShaderCreator');
    });

    it('should register a shader factory on GameObjectCreator', function ()
    {
        require('../../../src/gameobjects/shader/ShaderCreator');

        expect(typeof GameObjectCreator.prototype.shader).toBe('function');
    });

    describe('creating a Shader', function ()
    {
        var Shader;
        var mockThis;
        var shaderPath;
        var creatorPath;

        beforeEach(function ()
        {
            shaderPath = require.resolve('../../../src/gameobjects/shader/Shader');
            creatorPath = require.resolve('../../../src/gameobjects/shader/ShaderCreator');

            //  A stand-in for the WebGL-only Shader, which records its arguments.
            Shader = vi.fn(function (scene, config, x, y, width, height, textures)
            {
                this.config = config;
                this.textures = textures;
                this.setScale = function () { return this; };
                this.setScrollFactor = function () { return this; };
                this.setOrigin = function () { return this; };
            });

            require.cache[shaderPath] = {
                id: shaderPath,
                filename: shaderPath,
                loaded: true,
                exports: Shader,
                parent: null,
                children: []
            };

            delete require.cache[creatorPath];
            delete GameObjectCreator.prototype.shader;

            require('../../../src/gameobjects/shader/ShaderCreator');

            mockThis = {
                scene: {
                    sys: {
                        displayList: { add: vi.fn() },
                        updateList: { add: vi.fn() }
                    }
                }
            };
        });

        afterEach(function ()
        {
            delete require.cache[shaderPath];
            delete require.cache[creatorPath];
            delete GameObjectCreator.prototype.shader;

            require('../../../src/gameobjects/shader/ShaderCreator');
        });

        it('should pass an empty config object to the Shader when no config is given', function ()
        {
            var shader = GameObjectCreator.prototype.shader.call(mockThis);

            expect(shader.config).toEqual({});
        });

        it('should pass an empty config object to the Shader when the config has no config property', function ()
        {
            var shader = GameObjectCreator.prototype.shader.call(mockThis, { x: 100 });

            expect(shader.config).toEqual({});
        });

        it('should pass the config property to the Shader', function ()
        {
            var shader = GameObjectCreator.prototype.shader.call(mockThis, { config: 'fire' });

            expect(shader.config).toBe('fire');
        });

        it('should pass the whole textures array to the Shader', function ()
        {
            var textures = [ 'metal', 'normal' ];
            var shader = GameObjectCreator.prototype.shader.call(mockThis, { textures: textures });

            expect(shader.textures).toBe(textures);
        });

        it('should pass an empty textures array to the Shader when none are given', function ()
        {
            var shader = GameObjectCreator.prototype.shader.call(mockThis, {});

            expect(shader.textures).toEqual([]);
        });
    });
});
