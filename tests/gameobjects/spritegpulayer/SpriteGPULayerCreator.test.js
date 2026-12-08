describe('SpriteGPULayerCreator', function ()
{
    var GameObjectCreator;
    var SpriteGPULayer;
    var mockDisplayList;
    var mockThis;

    var layerPath;
    var creatorPath;

    beforeAll(function ()
    {
        layerPath = require.resolve('../../../src/gameobjects/spritegpulayer/SpriteGPULayer');
        creatorPath = require.resolve('../../../src/gameobjects/spritegpulayer/SpriteGPULayerCreator');
    });

    beforeEach(function ()
    {
        //  A stand-in for the WebGL-only SpriteGPULayer.
        SpriteGPULayer = vi.fn(function (scene, texture, size)
        {
            this.scene = scene;
            this.texture = texture;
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

        delete require.cache[creatorPath];

        GameObjectCreator = require('../../../src/gameobjects/GameObjectCreator');

        delete GameObjectCreator.prototype.spriteGPULayer;

        require('../../../src/gameobjects/spritegpulayer/SpriteGPULayerCreator');

        mockDisplayList = { add: vi.fn() };
        mockThis = {
            scene: { sys: { displayList: mockDisplayList } }
        };
    });

    afterEach(function ()
    {
        delete require.cache[layerPath];
        delete require.cache[creatorPath];
        delete GameObjectCreator.prototype.spriteGPULayer;
    });

    it('should not add the layer to the Scene by default', function ()
    {
        GameObjectCreator.prototype.spriteGPULayer.call(mockThis, { key: 'sheet' });

        expect(mockDisplayList.add).not.toHaveBeenCalled();
    });

    it('should add the layer to the Scene when config.add is true', function ()
    {
        var layer = GameObjectCreator.prototype.spriteGPULayer.call(mockThis, { key: 'sheet', add: true });

        expect(mockDisplayList.add).toHaveBeenCalledWith(layer);
    });

    it('should add the layer to the Scene when addToScene is true', function ()
    {
        var layer = GameObjectCreator.prototype.spriteGPULayer.call(mockThis, { key: 'sheet' }, true);

        expect(mockDisplayList.add).toHaveBeenCalledWith(layer);
    });

    it('should let addToScene override config.add', function ()
    {
        GameObjectCreator.prototype.spriteGPULayer.call(mockThis, { key: 'sheet', add: true }, false);

        expect(mockDisplayList.add).not.toHaveBeenCalled();
    });

    it('should default size to 1', function ()
    {
        var layer = GameObjectCreator.prototype.spriteGPULayer.call(mockThis, { key: 'sheet' });

        expect(layer.size).toBe(1);
    });
});
