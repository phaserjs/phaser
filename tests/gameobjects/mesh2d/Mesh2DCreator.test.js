var helper = require('../../helper');

describe('Mesh2DCreator', function ()
{
    var scene;

    var vertices = [
        0, 0, 0, 0,
        100, 0, 1, 0,
        100, 100, 1, 1,
        0, 100, 0, 1
    ];

    var indices = [
        0, 1, 2, 0,
        0, 2, 3, 0
    ];

    beforeEach(async function ()
    {
        scene = await helper.createGame();
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should register under the key "mesh2d"', function ()
    {
        expect(typeof scene.make.mesh2d).toBe('function');
    });

    it('should give the Mesh2D all of its vertices and indices', function ()
    {
        //  Run it a few times, as a random element was picked from each array
        for (var i = 0; i < 5; i++)
        {
            var mesh = scene.make.mesh2d({ key: '__DEFAULT', vertices: vertices, indices: indices }, false);

            expect(mesh.vertices).toEqual(vertices);
            expect(mesh.indices).toEqual(indices);
        }
    });

    it('should give the same vertices and indices as the Factory', function ()
    {
        var viaAdd = scene.add.mesh2d(0, 0, '__DEFAULT', vertices, indices);
        var viaMake = scene.make.mesh2d({ key: '__DEFAULT', vertices: vertices, indices: indices });

        expect(viaMake.vertices).toEqual(viaAdd.vertices);
        expect(viaMake.indices).toEqual(viaAdd.indices);
    });

    it('should give empty arrays when there are no vertices or indices', function ()
    {
        var mesh = scene.make.mesh2d({ key: '__DEFAULT' }, false);

        expect(mesh.vertices).toEqual([]);
        expect(mesh.indices).toEqual([]);
    });

    it('should read flipV', function ()
    {
        var mesh = scene.make.mesh2d({ key: '__DEFAULT', vertices: vertices, indices: indices, flipV: true }, false);

        expect(mesh.flipV).toBe(true);
    });

    it('should use the __DEFAULT texture when no key is given, as the Factory does', function ()
    {
        var mesh = scene.make.mesh2d({}, false);

        expect(mesh.texture.key).toBe('__DEFAULT');
    });
});
