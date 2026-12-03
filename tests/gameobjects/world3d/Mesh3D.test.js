var helper = require('../../helper');

describe('Phaser.GameObjects.Mesh3D', function ()
{
    var scene;
    var world;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        world = scene.add.world3D(400, 300, 800, 600);
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should start with default values', function ()
    {
        var mesh = world.addMesh(1, 2, 3, 'box');

        expect(mesh.world).toBe(world);
        expect(mesh.x).toBe(1);
        expect(mesh.y).toBe(2);
        expect(mesh.z).toBe(3);
        expect(mesh.rotationX).toBe(0);
        expect(mesh.rotationY).toBe(0);
        expect(mesh.rotationZ).toBe(0);
        expect(mesh.scaleX).toBe(1);
        expect(mesh.width).toBe(1);
        expect(mesh.height).toBe(1);
        expect(mesh.depth).toBe(1);
        expect(mesh.tint).toBe(0xffffff);
        expect(mesh.alpha).toBe(1);
        expect(mesh.visible).toBe(true);
        expect(mesh.lighting).toBe(true);
        expect(mesh.doubleSided).toBe(false);
        expect(mesh.transparent).toBe(false);
        expect(mesh.body).toBeNull();
    });

    it('should show the white texture when it is given none', function ()
    {
        var mesh = world.addMesh(0, 0, 0, 'box');

        expect(mesh.texture.key).toBe('__WHITE');
    });

    describe('position, scale and size', function ()
    {
        it('should set them with methods, which return the mesh', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            expect(mesh.setPosition(4, 5, 6)).toBe(mesh);
            expect(mesh.setScale(2, 3, 4)).toBe(mesh);
            expect(mesh.setSize(7, 8, 9)).toBe(mesh);

            expect(mesh.x).toBe(4);
            expect(mesh.y).toBe(5);
            expect(mesh.z).toBe(6);
            expect(mesh.scaleX).toBe(2);
            expect(mesh.scaleY).toBe(3);
            expect(mesh.scaleZ).toBe(4);
            expect(mesh.width).toBe(7);
            expect(mesh.height).toBe(8);
            expect(mesh.depth).toBe(9);
        });

        it('should set them with properties', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            mesh.x = 1;
            mesh.y = 2;
            mesh.z = 3;
            mesh.scaleX = 4;
            mesh.width = 5;

            expect(mesh.x).toBe(1);
            expect(mesh.y).toBe(2);
            expect(mesh.z).toBe(3);
            expect(mesh.scaleX).toBe(4);
            expect(mesh.width).toBe(5);
        });

        it('should use one value for every axis of a scale or a size', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box').setScale(2).setSize(3);

            expect(mesh.scaleY).toBe(2);
            expect(mesh.scaleZ).toBe(2);
            expect(mesh.height).toBe(3);
            expect(mesh.depth).toBe(3);
        });
    });

    describe('setTransform', function ()
    {
        it('should take the position and quaternion as arrays', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            expect(mesh.setTransform([ 1, 2, 3 ], [ 0, 0, 0, 1 ])).toBe(mesh);

            expect(mesh.x).toBe(1);
            expect(mesh.y).toBe(2);
            expect(mesh.z).toBe(3);
        });

        it('should take the position and quaternion as objects', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            mesh.setTransform({ x: 4, y: 5, z: 6 }, { x: 0, y: 0, z: 0, w: 1 });

            expect(mesh.x).toBe(4);
            expect(mesh.y).toBe(5);
            expect(mesh.z).toBe(6);
        });

        it('should take the position alone', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            mesh.setTransform([ 7, 8, 9 ]);

            expect(mesh.z).toBe(9);
        });

        it('should turn the mesh by the quaternion', function ()
        {
            //  A box 4 long, turned a quarter of the way around the y axis, so it lies along the z axis.
            var mesh = world.addBox(0, 0, 0, 4, 1, 1);
            var half = Math.SQRT1_2;

            mesh.setTransform([ 0, 0, 0 ], [ 0, half, 0, half ]);

            //  A ray down the y axis, 1.5 along the z axis, now meets it.
            expect(mesh.intersectRay(0, 5, 1.5, 0, -1, 0)).toBeCloseTo(4.5);

            //  And one 1.5 along the x axis now misses.
            expect(mesh.intersectRay(1.5, 5, 0, 0, -1, 0)).toBe(-1);
        });
    });

    describe('setRotation', function ()
    {
        it('should set the angles, and return the mesh', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            expect(mesh.setRotation(0.1, 0.2, 0.3)).toBe(mesh);

            expect(mesh.rotationX).toBe(0.1);
            expect(mesh.rotationY).toBe(0.2);
            expect(mesh.rotationZ).toBe(0.3);
        });

        it('should turn the mesh the same way as setQuaternion', function ()
        {
            var a = world.addBox(0, 0, 0, 4, 1, 1).setRotation(0, Math.PI / 2, 0);
            var b = world.addBox(0, 0, 0, 4, 1, 1).setQuaternion(0, Math.SQRT1_2, 0, Math.SQRT1_2);

            expect(a.intersectRay(0, 5, 1.5, 0, -1, 0)).toBeCloseTo(b.intersectRay(0, 5, 1.5, 0, -1, 0));
            expect(a.intersectRay(1.5, 5, 0, 0, -1, 0)).toBe(-1);
        });
    });

    describe('texture', function ()
    {
        it('should set the texture and the frame', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            expect(mesh.setTexture('__DEFAULT')).toBe(mesh);

            expect(mesh.texture.key).toBe('__DEFAULT');
            expect(mesh.frame.texture.key).toBe('__DEFAULT');
        });

        it('should set the repeat and the scroll', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'plane');

            expect(mesh.setTextureRepeat(4)).toBe(mesh);
            expect(mesh.setTextureScroll(0.25, 0.5)).toBe(mesh);

            expect(mesh.textureScrollX).toBe(0.25);
            expect(mesh.textureScrollY).toBe(0.5);

            mesh.textureScrollX = 0.75;

            expect(mesh.textureScrollX).toBe(0.75);
        });
    });

    describe('isTransparent', function ()
    {
        it('should be false for a new mesh', function ()
        {
            expect(world.addMesh(0, 0, 0, 'box').isTransparent()).toBe(false);
        });

        it('should be true with an alpha below 1', function ()
        {
            expect(world.addMesh(0, 0, 0, 'box').setAlpha(0.5).isTransparent()).toBe(true);
        });

        it('should be true with a blend mode other than NORMAL', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box').setBlendMode(helper.Phaser.BlendModes.ADD);

            expect(mesh.isTransparent()).toBe(true);
        });

        it('should be true after setTransparent', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box').setTransparent();

            expect(mesh.isTransparent()).toBe(true);

            mesh.setTransparent(false);

            expect(mesh.isTransparent()).toBe(false);
        });
    });

    describe('setters', function ()
    {
        it('should set the tint, alpha, visibility, lighting and sides', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            expect(mesh.setTint(0xff0000)).toBe(mesh);
            expect(mesh.setAlpha(0.25)).toBe(mesh);
            expect(mesh.setVisible(false)).toBe(mesh);
            expect(mesh.setLighting(false)).toBe(mesh);
            expect(mesh.setDoubleSided()).toBe(mesh);

            expect(mesh.tint).toBe(0xff0000);
            expect(mesh.alpha).toBe(0.25);
            expect(mesh.visible).toBe(false);
            expect(mesh.lighting).toBe(false);
            expect(mesh.doubleSided).toBe(true);
        });
    });

    describe('intersectRay', function ()
    {
        it('should return how far along the ray a box is', function ()
        {
            var mesh = world.addBox(0, 0, -10, 2, 2, 2);

            expect(mesh.intersectRay(0, 0, 0, 0, 0, -1)).toBeCloseTo(9);
        });

        it('should return -1 when the ray misses', function ()
        {
            var mesh = world.addBox(0, 0, -10, 2, 2, 2);

            expect(mesh.intersectRay(0, 5, 0, 0, 0, -1)).toBe(-1);
        });

        it('should return -1 when the mesh is behind the start of the ray', function ()
        {
            var mesh = world.addBox(0, 0, 10, 2, 2, 2);

            expect(mesh.intersectRay(0, 0, 0, 0, 0, -1)).toBe(-1);
        });

        it('should return 0 when the ray starts inside the mesh', function ()
        {
            var mesh = world.addBox(0, 0, 0, 2, 2, 2);

            expect(mesh.intersectRay(0, 0, 0, 0, 0, -1)).toBe(0);
        });

        it('should measure in multiples of the length of the direction', function ()
        {
            var mesh = world.addBox(0, 0, -10, 2, 2, 2);

            expect(mesh.intersectRay(0, 0, 0, 0, 0, -2)).toBeCloseTo(4.5);
        });

        it('should allow for the size and the scale of the mesh', function ()
        {
            var mesh = world.addBox(0, 0, -10, 2, 2, 2).setScale(2);

            expect(mesh.intersectRay(0, 0, 0, 0, 0, -1)).toBeCloseTo(8);
            expect(mesh.intersectRay(1.9, 0, 0, 0, 0, -1)).toBeCloseTo(8);
        });

        it('should meet a flat plane', function ()
        {
            var mesh = world.addPlane(0, 0, 0, 10, 10);

            expect(mesh.intersectRay(2, 3, 2, 0, -1, 0)).toBeCloseTo(3);
            expect(mesh.intersectRay(20, 3, 2, 0, -1, 0)).toBe(-1);
        });

        it('should miss a mesh which is not visible', function ()
        {
            var mesh = world.addBox(0, 0, -10, 2, 2, 2).setVisible(false);

            expect(mesh.intersectRay(0, 0, 0, 0, 0, -1)).toBe(-1);
        });
    });

    describe('setReflection', function ()
    {
        it('should not reflect by default', function ()
        {
            expect(world.addBox(0, 0, 0).reflection).toBe(0);
        });

        it('should set how much the mesh reflects, and return the mesh', function ()
        {
            var mesh = world.addBox(0, 0, 0);

            expect(mesh.setReflection(0.25)).toBe(mesh);
            expect(mesh.reflection).toBe(0.25);
        });

        it('should be a mirror with no argument', function ()
        {
            expect(world.addBox(0, 0, 0).setReflection().reflection).toBe(1);
        });
    });

    describe('setCastShadow', function ()
    {
        it('should cast a shadow by default', function ()
        {
            expect(world.addBox(0, 0, 0).castShadow).toBe(true);
        });

        it('should set if the mesh casts a shadow, and return the mesh', function ()
        {
            var mesh = world.addBox(0, 0, 0);

            expect(mesh.setCastShadow(false)).toBe(mesh);
            expect(mesh.castShadow).toBe(false);

            expect(mesh.setCastShadow().castShadow).toBe(true);
        });
    });

    describe('destroy', function ()
    {
        it('should remove the mesh from its world', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            mesh.destroy();

            expect(world.meshes.indexOf(mesh)).toBe(-1);
            expect(mesh.world).toBeNull();
        });

        it('should not throw if the mesh is changed afterwards', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            mesh.destroy();

            expect(function ()
            {
                mesh.x = 5;
                mesh.setRotation(1, 2, 3);
            }).not.toThrow();
        });
    });
});
