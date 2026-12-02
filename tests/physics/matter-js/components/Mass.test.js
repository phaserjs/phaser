var Bodies = require('../../../../src/physics/matter-js/lib/factory/Bodies');
var Mass = require('../../../../src/physics/matter-js/components/Mass');

describe('Phaser.Physics.Matter.Components.Mass', function ()
{
    function createGameObject (body)
    {
        return {
            body: body,
            setInertia: Mass.setInertia
        };
    }

    describe('setInertia', function ()
    {
        it('should set the inertia and the inverse inertia of the body', function ()
        {
            var gameObject = createGameObject(Bodies.rectangle(100, 100, 40, 20));

            var result = gameObject.setInertia(500);

            expect(result).toBe(gameObject);
            expect(gameObject.body.inertia).toBe(500);
            expect(gameObject.body.inverseInertia).toBe(1 / 500);
        });

        it('should stop the body from rotating when set to Infinity', function ()
        {
            var gameObject = createGameObject(Bodies.rectangle(100, 100, 40, 20));

            gameObject.setInertia(Infinity);

            expect(gameObject.body.inverseInertia).toBe(0);
        });
    });
});
