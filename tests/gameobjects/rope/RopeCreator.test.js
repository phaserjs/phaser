var RopeCreator = require('../../../src/gameobjects/rope/RopeCreator');
var helper = require('../../helper');

describe('RopeCreator', function ()
{
    it('should be importable', function ()
    {
        expect(RopeCreator).toBeDefined();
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
            var rope = scene.make.rope({}, false);

            expect(rope.texture.key).toBe('__DEFAULT');
            expect(rope.tintMode).toBe(helper.Phaser.TintModes.FILL);
        });
    });
});
