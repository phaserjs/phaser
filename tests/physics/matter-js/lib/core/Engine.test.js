var Engine = require('../../../../../src/physics/matter-js/lib/core/Engine');
var Bodies = require('../../../../../src/physics/matter-js/lib/factory/Bodies');
var Body = require('../../../../../src/physics/matter-js/lib/body/Body');
var Composite = require('../../../../../src/physics/matter-js/lib/body/Composite');

describe('Phaser.Physics.Matter.Matter.Engine', function ()
{
    describe('update', function ()
    {
        it('should scale the gravity applied to a body by its gravityScale', function ()
        {
            var engine = Engine.create();
            var normal = Bodies.rectangle(100, 0, 20, 20);
            var half = Bodies.rectangle(200, 0, 20, 20, { gravityScale: { x: 1, y: 0.5 } });
            var none = Bodies.rectangle(300, 0, 20, 20, { gravityScale: { x: 1, y: 0 } });

            Composite.add(engine.world, [ normal, half, none ]);

            for (var i = 0; i < 30; i++)
            {
                Engine.update(engine, 1000 / 60);
            }

            expect(half.position.y / normal.position.y).toBeCloseTo(0.5, 5);
            expect(none.position.y).toBeCloseTo(0, 10);
        });

        it('should keep the velocity of a body that was made static at zero', function ()
        {
            var engine = Engine.create();
            var body = Bodies.rectangle(100, 0, 20, 20);

            Composite.add(engine.world, body);

            for (var i = 0; i < 10; i++)
            {
                Engine.update(engine, 1000 / 60);
            }

            expect(body.velocity.y).toBeGreaterThan(0);

            Body.setStatic(body, true);

            for (i = 0; i < 10; i++)
            {
                Engine.update(engine, 1000 / 60);
            }

            expect(body.velocity.x).toBe(0);
            expect(body.velocity.y).toBe(0);
        });
    });
});
