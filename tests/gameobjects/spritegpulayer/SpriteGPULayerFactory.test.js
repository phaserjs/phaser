var GameObjectFactory = require('../../../src/gameobjects/GameObjectFactory');

describe('SpriteGPULayerFactory', function ()
{
    it('should be importable', function ()
    {
        expect(function ()
        {
            require('../../../src/gameobjects/spritegpulayer/SpriteGPULayerFactory');
        }).not.toThrow();
    });

    it('should register spriteGPULayer on GameObjectFactory prototype', function ()
    {
        require('../../../src/gameobjects/spritegpulayer/SpriteGPULayerFactory');

        expect(typeof GameObjectFactory.prototype.spriteGPULayer).toBe('function');
    });

    it('should not re-register if spriteGPULayer already exists on prototype', function ()
    {
        require('../../../src/gameobjects/spritegpulayer/SpriteGPULayerFactory');

        var original = GameObjectFactory.prototype.spriteGPULayer;

        require('../../../src/gameobjects/spritegpulayer/SpriteGPULayerFactory');

        expect(GameObjectFactory.prototype.spriteGPULayer).toBe(original);
    });

    describe('size', function ()
    {
        var SpriteGPULayer;
        var mockThis;
        var layerPath;
        var factoryPath;

        beforeEach(function ()
        {
            layerPath = require.resolve('../../../src/gameobjects/spritegpulayer/SpriteGPULayer');
            factoryPath = require.resolve('../../../src/gameobjects/spritegpulayer/SpriteGPULayerFactory');

            //  A stand-in for the WebGL-only SpriteGPULayer.
            SpriteGPULayer = vi.fn(function (scene, texture, size)
            {
                this.size = size;
            });

            require.cache[layerPath] = {
                id: layerPath,
                filename: layerPath,
                loaded: true,
                exports: SpriteGPULayer,
                parent: null,
                children: []
            };

            delete require.cache[factoryPath];
            delete GameObjectFactory.prototype.spriteGPULayer;

            require('../../../src/gameobjects/spritegpulayer/SpriteGPULayerFactory');

            mockThis = {
                scene: {},
                displayList: { add: function (child) { return child; } }
            };
        });

        afterEach(function ()
        {
            delete require.cache[layerPath];
            delete require.cache[factoryPath];
            delete GameObjectFactory.prototype.spriteGPULayer;

            require('../../../src/gameobjects/spritegpulayer/SpriteGPULayerFactory');
        });

        it('should default size to 1', function ()
        {
            var layer = GameObjectFactory.prototype.spriteGPULayer.call(mockThis, 'sheet');

            expect(layer.size).toBe(1);
        });

        it('should pass the given size to the layer', function ()
        {
            var layer = GameObjectFactory.prototype.spriteGPULayer.call(mockThis, 'sheet', 500);

            expect(layer.size).toBe(500);
        });
    });
});
