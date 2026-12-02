var Body = require('../../../../src/physics/matter-js/lib/body/Body');
var Bodies = require('../../../../src/physics/matter-js/lib/factory/Bodies');
var Transform = require('../../../../src/physics/matter-js/components/Transform');

describe('Phaser.Physics.Matter.Components.Transform', function ()
{
    function createGameObject (body)
    {
        return {
            body: body,
            setFixedRotation: Transform.setFixedRotation
        };
    }

    describe('setFixedRotation', function ()
    {
        it('should set the inertia to Infinity by default', function ()
        {
            var gameObject = createGameObject(Bodies.rectangle(100, 100, 40, 20));

            var result = gameObject.setFixedRotation();

            expect(result).toBe(gameObject);
            expect(gameObject.body.inertia).toBe(Infinity);
            expect(gameObject.body.inverseInertia).toBe(0);
        });

        it('should stop a body that is already rotating', function ()
        {
            var body = Bodies.rectangle(100, 100, 40, 20);
            var gameObject = createGameObject(body);

            Body.setAngularVelocity(body, 0.2);

            gameObject.setFixedRotation();

            expect(body.angularVelocity).toBe(0);

            var angle = body.angle;

            Body.update(body, 1000 / 60);

            expect(body.angle).toBe(angle);
        });

        it('should restore the inertia the body was created with when given false', function ()
        {
            var body = Bodies.rectangle(100, 100, 40, 20);
            var inertia = body.inertia;
            var gameObject = createGameObject(body);

            gameObject.setFixedRotation();
            gameObject.setFixedRotation(false);

            expect(body.inertia).toBeCloseTo(inertia, 8);
            expect(body.inverseInertia).toBeCloseTo(1 / inertia, 12);
        });

        it('should calculate the inertia from the current mass when given false', function ()
        {
            var body = Bodies.rectangle(100, 100, 40, 20);
            var inertia = body.inertia;
            var gameObject = createGameObject(body);

            gameObject.setFixedRotation();

            Body.setMass(body, body.mass * 2);

            gameObject.setFixedRotation(false);

            expect(body.inertia).toBeCloseTo(inertia * 2, 8);
        });

        it('should let a body created with an inertia of Infinity rotate when given false', function ()
        {
            var body = Bodies.rectangle(100, 100, 40, 20, { inertia: Infinity });
            var gameObject = createGameObject(body);

            gameObject.setFixedRotation(false);

            expect(body.inertia).toBeCloseTo(Bodies.rectangle(100, 100, 40, 20).inertia, 8);
        });

        it('should restore the inertia of a compound body from its parts when given false', function ()
        {
            var body = Body.create({
                parts: [
                    Bodies.rectangle(0, 0, 20, 20),
                    Bodies.rectangle(100, 0, 20, 20)
                ]
            });

            var inertia = body.inertia;
            var gameObject = createGameObject(body);

            gameObject.setFixedRotation();
            gameObject.setFixedRotation(false);

            expect(body.inertia).toBeCloseTo(inertia, 8);
        });

        it('should not change the inertia of a static body when given false', function ()
        {
            var body = Bodies.rectangle(100, 100, 40, 20, { isStatic: true });
            var gameObject = createGameObject(body);

            gameObject.setFixedRotation(false);

            expect(body.inertia).toBe(Infinity);
        });

        it('should not change a custom inertia when given false and the rotation is not fixed', function ()
        {
            var body = Bodies.rectangle(100, 100, 40, 20);
            var gameObject = createGameObject(body);

            Body.setInertia(body, 12345);

            gameObject.setFixedRotation(false);

            expect(body.inertia).toBe(12345);
        });
    });
});
