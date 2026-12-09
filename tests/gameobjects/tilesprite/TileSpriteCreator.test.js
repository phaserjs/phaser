var GameObjectCreator = require('../../../src/gameobjects/GameObjectCreator');
var helper = require('../../helper');

describe('TileSpriteCreator', function ()
{
    it('should be importable', function ()
    {
        require('../../../src/gameobjects/tilesprite/TileSpriteCreator');
    });

    it('should register tileSprite on GameObjectCreator', function ()
    {
        require('../../../src/gameobjects/tilesprite/TileSpriteCreator');

        expect(typeof GameObjectCreator.prototype.tileSprite).toBe('function');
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
            var tileSprite = scene.make.tileSprite({}, false);

            expect(tileSprite.texture.key).toBe('__DEFAULT');
        });
    });
});
