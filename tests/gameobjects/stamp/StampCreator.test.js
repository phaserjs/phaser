var StampCreator = require('../../../src/gameobjects/stamp/StampCreator');
var helper = require('../../helper');

describe('StampCreator', function ()
{
    it('should be importable', function ()
    {
        expect(StampCreator).toBeDefined();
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
            var stamp = scene.make.stamp({}, false);

            expect(stamp.texture.key).toBe('__DEFAULT');
        });
    });
});
