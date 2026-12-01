var Body = require('../../../../../src/physics/matter-js/lib/body/Body');
var Bodies = require('../../../../../src/physics/matter-js/lib/factory/Bodies');

describe('Phaser.Physics.Matter.Matter.Body', function ()
{
    describe('compound body inertia', function ()
    {
        function makeCompound ()
        {
            return Body.create({
                parts: [
                    Bodies.rectangle(0, 0, 20, 20),
                    Bodies.rectangle(100, 0, 20, 20)
                ]
            });
        }

        it('should include the distance of each part from the centre of mass', function ()
        {
            var compound = makeCompound();
            var partA = compound.parts[1];
            var partB = compound.parts[2];

            //  Each part is 50 pixels from the centre of mass
            var expected = partA.inertia + partB.inertia + (partA.mass + partB.mass) * 50 * 50;

            expect(compound.inertia).toBeCloseTo(expected, 5);
        });

        it('should calculate the same inertia when scaled by 1 as when created', function ()
        {
            var compound = makeCompound();
            var inertia = compound.inertia;

            Body.scale(compound, 1, 1);

            expect(compound.inertia).toBeCloseTo(inertia, 5);
        });

        it('should keep the parallel axis term when scaled', function ()
        {
            var compound = makeCompound();

            Body.scale(compound, 2, 2);

            var partA = compound.parts[1];
            var partB = compound.parts[2];
            var expected = partA.inertia + partB.inertia + (partA.mass + partB.mass) * 100 * 100;

            expect(compound.inertia).toBeCloseTo(expected, 3);
        });
    });

    describe('update', function ()
    {
        it('should not change speed, which is calculated by updateVelocities', function ()
        {
            var body = Bodies.rectangle(0, 0, 20, 20);

            body.speed = 123;

            Body.update(body, 1000 / 60);

            expect(body.speed).toBe(123);
        });
    });
});
