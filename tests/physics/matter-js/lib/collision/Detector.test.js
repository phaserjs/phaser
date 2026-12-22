var Bodies = require('../../../../../src/physics/matter-js/lib/factory/Bodies');
var Collision = require('../../../../../src/physics/matter-js/lib/collision/Collision');
var Detector = require('../../../../../src/physics/matter-js/lib/collision/Detector');

describe('Detector', function ()
{
    function key (a, b)
    {
        return Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id);
    }

    function createBodies ()
    {
        var bodies = [];

        for (var i = 0; i < 120; i++)
        {
            //  Scattered, but the same every run
            var body = Bodies.rectangle((i * 73) % 400, (i * 131) % 300, 40, 30, { isStatic: i % 3 !== 0 });

            if (i % 9 === 0) { body.isSleeping = true; }

            bodies.push(body);
        }

        return bodies;
    }

    it('should find the same collisions as testing every pair', function ()
    {
        var bodies = createBodies();
        var expected = [];

        bodies.forEach(function (a, i)
        {
            bodies.slice(i + 1).forEach(function (b)
            {
                var fixed = (a.isStatic || a.isSleeping) && (b.isStatic || b.isSleeping);

                if (!fixed && Collision.collides(a, b)) { expected.push(key(a, b)); }
            });
        });

        var detector = Detector.create();

        Detector.setBodies(detector, bodies);

        var found = Detector.collisions(detector).map(function (c) { return key(c.bodyA, c.bodyB); });

        expect(expected.length).toBeGreaterThan(50);
        expect(found.slice().sort()).toEqual(expected.sort());
    });

    it('should not keep references to the bodies', function ()
    {
        var detector = Detector.create();

        Detector.setBodies(detector, createBodies());
        Detector.collisions(detector);

        expect(Detector._movers.length).toBe(0);
    });
});
