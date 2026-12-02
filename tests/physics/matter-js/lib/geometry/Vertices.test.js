var Vertices = require('../../../../../src/physics/matter-js/lib/geometry/Vertices');
var Body = require('../../../../../src/physics/matter-js/lib/body/Body');
var Bodies = require('../../../../../src/physics/matter-js/lib/factory/Bodies');
var Collision = require('../../../../../src/physics/matter-js/lib/collision/Collision');

describe('Phaser.Physics.Matter.Matter.Vertices', function ()
{
    describe('scale with a negative scale', function ()
    {
        //  A square around 0x0, wound in the order Matter creates them.
        function makeSquare ()
        {
            return Vertices.create([
                { x: -10, y: -10 },
                { x: 10, y: -10 },
                { x: 10, y: 10 },
                { x: -10, y: 10 }
            ], null);
        }

        //  A triangle, which isn't symmetric, so a flip moves its vertices.
        function makeTriangle ()
        {
            return Vertices.create([
                { x: 0, y: -10 },
                { x: 20, y: 10 },
                { x: -10, y: 10 }
            ], null);
        }

        function positions (vertices)
        {
            return vertices.map(function (vertex)
            {
                return [ vertex.x, vertex.y ];
            });
        }

        it('should keep the winding order when flipped on the x axis', function ()
        {
            var vertices = makeTriangle();
            var area = Vertices.area(vertices, true);

            Vertices.scale(vertices, -1, 1, { x: 0, y: 0 });

            expect(Math.sign(Vertices.area(vertices, true))).toBe(Math.sign(area));
        });

        it('should keep the winding order when flipped on the y axis', function ()
        {
            var vertices = makeTriangle();
            var area = Vertices.area(vertices, true);

            Vertices.scale(vertices, 2, -1, { x: 0, y: 0 });

            expect(Math.sign(Vertices.area(vertices, true))).toBe(Math.sign(area));
        });

        it('should not reverse the vertices when flipped on both axes, which is a rotation', function ()
        {
            var vertices = makeTriangle();

            Vertices.scale(vertices, -1, -1, { x: 0, y: 0 });

            expect(positions(vertices)).toEqual([ [ 0, 10 ], [ -20, -10 ], [ 10, -10 ] ]);
        });

        it('should mirror the positions of the vertices', function ()
        {
            var vertices = makeTriangle();

            Vertices.scale(vertices, -1, 1, { x: 0, y: 0 });

            //  The mirrored triangle, from the last vertex to the first.
            expect(positions(vertices)).toEqual([ [ 10, 10 ], [ -20, 10 ], [ 0, -10 ] ]);
        });

        it('should give each vertex the index of its new position', function ()
        {
            var vertices = makeTriangle();

            Vertices.scale(vertices, -1, 1, { x: 0, y: 0 });

            expect(vertices.map(function (vertex) { return vertex.index; })).toEqual([ 0, 1, 2 ]);
        });

        it('should keep the vertex objects', function ()
        {
            var vertices = makeTriangle();
            var first = vertices[0];

            Vertices.scale(vertices, -1, 1, { x: 0, y: 0 });

            expect(vertices[2]).toBe(first);
        });

        it('should keep an internal edge flagged on the vertex the edge starts from', function ()
        {
            var vertices = makeSquare();

            //  The edge from vertex 1 to vertex 2, the right side.
            vertices[1].isInternal = true;

            Vertices.scale(vertices, -1, 1, { x: 0, y: 0 });

            var flagged = vertices.filter(function (vertex) { return vertex.isInternal; });

            expect(flagged.length).toBe(1);

            //  The right side is now the left side, from (-10, 10) to (-10, -10).
            var start = flagged[0];
            var end = vertices[(start.index + 1) % vertices.length];

            expect([ start.x, start.y ]).toEqual([ -10, 10 ]);
            expect([ end.x, end.y ]).toEqual([ -10, -10 ]);
        });

        it('should keep the vertices the same when flipped twice', function ()
        {
            var vertices = makeTriangle();
            var original = positions(vertices);

            vertices[0].isInternal = true;

            Vertices.scale(vertices, -1, 1, { x: 0, y: 0 });
            Vertices.scale(vertices, -1, 1, { x: 0, y: 0 });

            expect(positions(vertices)).toEqual(original);
            expect(vertices[0].isInternal).toBe(true);
            expect(vertices[1].isInternal).toBe(false);
            expect(vertices[2].isInternal).toBe(false);
        });

        it('should still contain points inside the flipped vertices', function ()
        {
            var vertices = makeTriangle();

            Vertices.scale(vertices, -1, 1, { x: 0, y: 0 });

            expect(Vertices.contains(vertices, { x: 0, y: 5 })).toBe(true);
            expect(Vertices.contains(vertices, { x: 50, y: 5 })).toBe(false);
        });
    });

    describe('collisions of a flipped body', function ()
    {
        //  A box resting 2 pixels into the top of a wide ground body.
        function getSupports (scaleX, scaleY)
        {
            var ground = Bodies.rectangle(400, 500, 600, 40, { isStatic: true });
            var box = Bodies.rectangle(400, 462, 60, 40);

            Body.scale(ground, scaleX, scaleY);

            var collision = Collision.collides(box, ground);
            var supports = [];

            for (var i = 0; i < collision.supportCount; i++)
            {
                supports.push(Math.round(collision.supports[i].x) + ',' + Math.round(collision.supports[i].y));
            }

            return supports.sort();
        }

        it('should find the same supports when the body is flipped on the x axis', function ()
        {
            expect(getSupports(1, 1)).toEqual([ '370,482', '430,482' ]);
            expect(getSupports(-1, 1)).toEqual([ '370,482', '430,482' ]);
        });

        it('should find the same supports when the body is flipped on the y axis', function ()
        {
            expect(getSupports(1, -1)).toEqual([ '370,482', '430,482' ]);
        });

        it('should contain its own position when flipped', function ()
        {
            var body = Bodies.polygon(400, 400, 5, 80);

            Body.scale(body, -1, 1);

            expect(Vertices.contains(body.vertices, body.position)).toBe(true);
        });
    });
});
