var helper = require('../../helper');

describe('Phaser.Physics.Matter.World', function ()
{
    afterEach(function ()
    {
        helper.destroyGame();
    });

    describe('gravity config', function ()
    {
        it('should turn gravity off when gravity is false', async function ()
        {
            var scene = await helper.createGame({
                physics: { default: 'matter', matter: { gravity: false } }
            });

            var world = scene.matter.world;

            expect(world.engine.gravity.x).toBe(0);
            expect(world.engine.gravity.y).toBe(0);
            expect(world.engine.gravity.scale).toBe(0);
            expect(world.localWorld.gravity).toBe(world.engine.gravity);
        });

        it('should keep a body still when gravity is false', async function ()
        {
            var scene = await helper.createGame({
                physics: { default: 'matter', matter: { gravity: false } }
            });

            var world = scene.matter.world;
            var body = scene.matter.add.rectangle(100, 100, 32, 32);

            world.step(16.6);
            world.step(16.6);

            expect(body.position.x).toBeCloseTo(100);
            expect(body.position.y).toBeCloseTo(100);
        });

        it('should let setGravity turn gravity back on when gravity is false', async function ()
        {
            var scene = await helper.createGame({
                physics: { default: 'matter', matter: { gravity: false } }
            });

            var world = scene.matter.world;
            var body = scene.matter.add.rectangle(100, 100, 32, 32);

            world.setGravity(0, 1);

            world.step(16.6);
            world.step(16.6);

            expect(world.localWorld.gravity.y).toBe(1);
            expect(body.position.x).toBeCloseTo(100);
            expect(body.position.y).toBeGreaterThan(100);
        });

        it('should use the gravity of the config', async function ()
        {
            var scene = await helper.createGame({
                physics: { default: 'matter', matter: { gravity: { x: 0, y: 2, scale: 0.01 } } }
            });

            var world = scene.matter.world;

            expect(world.engine.gravity.x).toBe(0);
            expect(world.engine.gravity.y).toBe(2);
            expect(world.engine.gravity.scale).toBe(0.01);
        });
    });
});
