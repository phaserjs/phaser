var MatterTileBody = require('../../../src/physics/matter-js/MatterTileBody');
var Bodies = require('../../../src/physics/matter-js/lib/factory/Bodies');
var ParseGID = require('../../../src/tilemaps/parsers/tiled/ParseGID');

describe('Phaser.Physics.Matter.TileBody', function ()
{
    var FLIP_H = 0x80000000;
    var FLIP_V = 0x40000000;
    var FLIP_D = 0x20000000;

    var world;

    beforeEach(function ()
    {
        world = { add: function () {}, remove: function () {} };
    });

    //  A 64x64 tile at 0x0, flipped and rotated as the Tiled parser does from the flags of its gid.
    //  Its collision shape is a 32x16 rectangle in its top-left corner, which isn't symmetric.
    function makeTile (flags, objects)
    {
        var gidInfo = ParseGID((1 | flags) >>> 0);

        if (objects === undefined)
        {
            objects = [ { rectangle: true, x: 0, y: 0, width: 32, height: 16 } ];
        }

        return {
            physics: {},
            flipX: gidInfo.flipped,
            flipY: false,
            rotation: gidInfo.rotation,
            tilemapLayer: { scaleX: 1, scaleY: 1 },
            getLeft: function () { return 0; },
            getTop: function () { return 0; },
            getCenterX: function () { return 32; },
            getCenterY: function () { return 32; },
            getBounds: function () { return { x: 0, y: 0, width: 64, height: 64 }; },
            getCollisionGroup: function () { return { objects: objects }; }
        };
    }

    function expectBounds (body, left, top, right, bottom)
    {
        expect(body.bounds.min.x).toBeCloseTo(left, 5);
        expect(body.bounds.min.y).toBeCloseTo(top, 5);
        expect(body.bounds.max.x).toBeCloseTo(right, 5);
        expect(body.bounds.max.y).toBeCloseTo(bottom, 5);
    }

    it('should leave the body of a tile that is not flipped or rotated where it is', function ()
    {
        var tileBody = new MatterTileBody(world, makeTile(0));

        expectBounds(tileBody.body, 0, 0, 32, 16);
        expect(tileBody.body.angle).toBe(0);
    });

    it('should flip the body of a tile flipped horizontally', function ()
    {
        var tileBody = new MatterTileBody(world, makeTile(FLIP_H));

        expectBounds(tileBody.body, 32, 0, 64, 16);
    });

    it('should flip the body of a tile flipped vertically', function ()
    {
        var tileBody = new MatterTileBody(world, makeTile(FLIP_V));

        expectBounds(tileBody.body, 0, 48, 32, 64);
    });

    it('should rotate the body of a tile rotated 90 degrees', function ()
    {
        var tileBody = new MatterTileBody(world, makeTile(FLIP_D | FLIP_H));

        expectBounds(tileBody.body, 48, 0, 64, 32);
        expect(tileBody.body.angle).toBeCloseTo(Math.PI / 2, 5);
    });

    it('should rotate the body of a tile rotated 180 degrees', function ()
    {
        var tileBody = new MatterTileBody(world, makeTile(FLIP_H | FLIP_V));

        expectBounds(tileBody.body, 32, 48, 64, 64);
    });

    it('should rotate the body of a tile rotated 270 degrees', function ()
    {
        var tileBody = new MatterTileBody(world, makeTile(FLIP_D | FLIP_V));

        expectBounds(tileBody.body, 0, 32, 16, 64);
    });

    it('should flip and rotate the body of a tile flipped on its diagonal', function ()
    {
        //  A diagonal flip swaps x and y, so the shape moves to the bottom-left corner.
        var tileBody = new MatterTileBody(world, makeTile(FLIP_D));

        expectBounds(tileBody.body, 0, 0, 16, 32);
    });

    it('should flip and rotate every part of a body made from more than one shape', function ()
    {
        var objects = [
            { rectangle: true, x: 0, y: 0, width: 32, height: 16 },
            { rectangle: true, x: 0, y: 48, width: 16, height: 16 }
        ];

        var tileBody = new MatterTileBody(world, makeTile(FLIP_D | FLIP_H, objects));
        var parts = tileBody.body.parts;

        expect(parts.length).toBe(3);

        //  Rotated 90 degrees: the top-left strip goes to the top-right, and the bottom-left square to the top-left.
        expectBounds(parts[1], 48, 0, 64, 32);
        expectBounds(parts[2], 0, 0, 16, 16);
    });

    it('should flip and rotate a body passed in the options, as the tile is', function ()
    {
        var body = Bodies.rectangle(16, 8, 32, 16, { isStatic: true });

        var tileBody = new MatterTileBody(world, makeTile(FLIP_V), { body: body });

        expect(tileBody.body).toBe(body);
        expectBounds(body, 0, 48, 32, 64);
    });
});
