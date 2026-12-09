var GameObjectCreator = require('../../../src/gameobjects/GameObjectCreator');
var helper = require('../../helper');

require('../../../src/gameobjects/particles/ParticleEmitterCreator');

describe('ParticleEmitterCreator', function ()
{
    it('should be importable', function ()
    {
        expect(GameObjectCreator).toBeDefined();
    });

    it('should register particles on GameObjectCreator prototype', function ()
    {
        expect(typeof GameObjectCreator.prototype.particles).toBe('function');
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
            var emitter = scene.make.particles({}, false);

            expect(emitter.texture.key).toBe('__DEFAULT');
        });
    });
});
