var GameObjectCreator = require('../../../src/gameobjects/GameObjectCreator');
var helper = require('../../helper');

describe('NineSliceCreator', function ()
{
    it('should be importable without errors', function ()
    {
        expect(function ()
        {
            require('../../../src/gameobjects/nineslice/NineSliceCreator');
        }).not.toThrow();
    });

    it('should register the nineslice creator on GameObjectCreator', function ()
    {
        require('../../../src/gameobjects/nineslice/NineSliceCreator');

        expect(typeof GameObjectCreator.prototype.nineslice).toBe('function');
    });

    describe('making one without a key', function ()
    {
        var scene;

        beforeEach(async function ()
        {
            scene = await helper.createGame();
        });

        afterEach(function ()
        {
            helper.destroyGame();
        });

        it('should use the __DEFAULT texture, as the Factory does', function ()
        {
            var nineslice = scene.make.nineslice({}, false);

            expect(nineslice.texture.key).toBe('__DEFAULT');
        });
    });
});
