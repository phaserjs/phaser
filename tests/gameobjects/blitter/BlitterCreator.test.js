var BlitterCreator = require('../../../src/gameobjects/blitter/BlitterCreator');
var helper = require('../../helper');

describe('BlitterCreator', function ()
{
    it('should be importable', function ()
    {
        expect(BlitterCreator).toBeDefined();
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
            var blitter = scene.make.blitter({}, false);

            expect(blitter.texture.key).toBe('__DEFAULT');
        });
    });
});
