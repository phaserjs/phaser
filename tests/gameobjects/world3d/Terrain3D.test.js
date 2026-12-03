var helper = require('../../helper');

describe('Phaser.GameObjects.Terrain3D', function ()
{
    var scene;
    var world;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        world = scene.add.world3D(400, 300, 320, 240);
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    //  A terrain of 3 by 3 heights, which is 2 by 2 squares, with a peak in the middle.
    var peak = [
        [ 0, 0, 0 ],
        [ 0, 1, 0 ],
        [ 0, 0, 0 ]
    ];

    //  A terrain which slopes up along the x axis.
    var slope = [
        [ 0, 0.5, 1 ],
        [ 0, 0.5, 1 ],
        [ 0, 0.5, 1 ]
    ];

    it('should be a mesh, which keeps its heights', function ()
    {
        var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, peak);

        expect(terrain).toBeInstanceOf(helper.Phaser.GameObjects.Mesh3D);
        expect(terrain.columns).toBe(3);
        expect(terrain.rows).toBe(3);
        expect(terrain.heights.length).toBe(9);
        expect(terrain.heights[4]).toBe(1);
    });

    it('should have a vertex for each height', function ()
    {
        var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, peak);

        expect(terrain.geometry.vertexCount).toBe(9);
        expect(terrain.geometry.indexCount).toBe(24);
    });

    it('should be plain white when no texture is given', function ()
    {
        var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, peak);

        expect(terrain.texture.key).toBe('__WHITE');
    });

    it('should show the texture it is given', function ()
    {
        var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, peak, '__DEFAULT');

        expect(terrain.texture.key).toBe('__DEFAULT');
    });

    describe('getHeightAt', function ()
    {
        it('should give the height at each corner and at the peak', function ()
        {
            var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, peak);

            expect(terrain.getHeightAt(0, 0)).toBeCloseTo(4);
            expect(terrain.getHeightAt(-5, -5)).toBeCloseTo(0);
            expect(terrain.getHeightAt(5, 5)).toBeCloseTo(0);
            expect(terrain.getHeightAt(5, -5)).toBeCloseTo(0);
        });

        it('should slope between the heights', function ()
        {
            var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, slope);

            expect(terrain.getHeightAt(-5, 0)).toBeCloseTo(0);
            expect(terrain.getHeightAt(-2.5, 0)).toBeCloseTo(1);
            expect(terrain.getHeightAt(0, 0)).toBeCloseTo(2);
            expect(terrain.getHeightAt(2.5, 3)).toBeCloseTo(3);
            expect(terrain.getHeightAt(5, -4)).toBeCloseTo(4);
        });

        it('should run its rows from the far side to the near side', function ()
        {
            var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, [ [ 1, 1 ], [ 0, 0 ] ]);

            //  The first row is at the lowest z.
            expect(terrain.getHeightAt(0, -5)).toBeCloseTo(4);
            expect(terrain.getHeightAt(0, 5)).toBeCloseTo(0);
            expect(terrain.getHeightAt(0, 0)).toBeCloseTo(2);
        });

        it('should give the height of the nearest edge to a position which is off the terrain', function ()
        {
            var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, slope);

            expect(terrain.getHeightAt(-50, 0)).toBeCloseTo(0);
            expect(terrain.getHeightAt(50, 0)).toBeCloseTo(4);
            expect(terrain.getHeightAt(0, 50)).toBeCloseTo(2);
        });

        it('should allow for where the terrain is', function ()
        {
            var terrain = world.addTerrain(100, 20, -50, 10, 4, 10, peak);

            expect(terrain.getHeightAt(100, -50)).toBeCloseTo(24);
            expect(terrain.getHeightAt(95, -55)).toBeCloseTo(20);

            terrain.setPosition(0, 0, 0);

            expect(terrain.getHeightAt(0, 0)).toBeCloseTo(4);
        });

        it('should allow for the size and scale of the terrain', function ()
        {
            var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, slope);

            terrain.setSize(20, 8, 20);

            expect(terrain.getHeightAt(10, 0)).toBeCloseTo(8);
            expect(terrain.getHeightAt(5, 0)).toBeCloseTo(6);

            terrain.setScale(2);

            expect(terrain.getHeightAt(20, 0)).toBeCloseTo(16);
        });

        it('should give 0 once the terrain is destroyed', function ()
        {
            var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, peak);

            terrain.destroy();

            expect(terrain.getHeightAt(0, 0)).toBe(0);
        });
    });

    describe('clone', function ()
    {
        it('should make a terrain with the same heights', function ()
        {
            var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, peak);
            var copy = terrain.clone();

            expect(copy).toBeInstanceOf(helper.Phaser.GameObjects.Terrain3D);
            expect(copy.geometry).toBe(terrain.geometry);
            expect(copy.columns).toBe(3);
            expect(copy.rows).toBe(3);

            copy.setPosition(100, 0, 0);

            expect(copy.getHeightAt(100, 0)).toBeCloseTo(4);
        });
    });

    describe('destroy', function ()
    {
        it('should remove the terrain from the world', function ()
        {
            var terrain = world.addTerrain(0, 0, 0, 10, 4, 10, peak);

            terrain.destroy();

            expect(world.meshes.length).toBe(0);
            expect(terrain.heights).toBeNull();
        });
    });
});
