var helper = require('../../helper');

describe('Phaser.GameObjects.Billboard3D', function ()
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

    it('should be a mesh of its world', function ()
    {
        var billboard = world.addBillboard(1, 2, 3, '__DEFAULT');

        expect(billboard).toBeInstanceOf(helper.Phaser.GameObjects.Mesh3D);
        expect(world.meshes.indexOf(billboard)).not.toBe(-1);
        expect(billboard.x).toBe(1);
        expect(billboard.y).toBe(2);
        expect(billboard.z).toBe(3);
    });

    it('should start upright, 1 unit high, in the shape of its frame', function ()
    {
        //  The default texture is 32 by 32.
        var billboard = world.addBillboard(0, 0, 0, '__DEFAULT');

        expect(billboard.upright).toBe(true);
        expect(billboard.height).toBeCloseTo(1);
        expect(billboard.width).toBeCloseTo(1);
        expect(billboard.unitsPerPixel).toBeCloseTo(1 / 32);
    });

    describe('setSizeToFrame', function ()
    {
        it('should size the billboard from the pixels of its frame', function ()
        {
            var billboard = world.addBillboard(0, 0, 0, '__DEFAULT');

            expect(billboard.setSizeToFrame(1 / 16)).toBe(billboard);

            expect(billboard.width).toBeCloseTo(2);
            expect(billboard.height).toBeCloseTo(2);
            expect(billboard.unitsPerPixel).toBe(1 / 16);
        });
    });

    describe('setSize', function ()
    {
        it('should set the width and the height', function ()
        {
            var billboard = world.addBillboard(0, 0, 0, '__DEFAULT').setSize(3, 4);

            expect(billboard.width).toBe(3);
            expect(billboard.height).toBe(4);
        });

        it('should use the width for the height, if it is not given', function ()
        {
            var billboard = world.addBillboard(0, 0, 0, '__DEFAULT').setSize(3);

            expect(billboard.height).toBe(3);
        });
    });

    describe('setUpright, setRotation and setFlip', function ()
    {
        it('should set the values, and return the billboard', function ()
        {
            var billboard = world.addBillboard(0, 0, 0, '__DEFAULT');

            expect(billboard.setUpright(false)).toBe(billboard);
            expect(billboard.setRotation(0.5)).toBe(billboard);
            expect(billboard.setFlip(true)).toBe(billboard);

            expect(billboard.upright).toBe(false);
            expect(billboard.rotation).toBe(0.5);
            expect(billboard.flipX).toBe(true);
        });

        it('should set the rotation and the flip with properties', function ()
        {
            var billboard = world.addBillboard(0, 0, 0, '__DEFAULT');

            billboard.rotation = 1.5;
            billboard.flipX = true;

            expect(billboard.rotation).toBe(1.5);
            expect(billboard.flipX).toBe(true);
        });
    });

    describe('intersectRay', function ()
    {
        it('should meet a sphere around the billboard, which stands on its position', function ()
        {
            //  1 unit high, on the ground, so its middle is 0.5 up, and the sphere has a radius of 0.5.
            var billboard = world.addBillboard(0, 0, -10, '__DEFAULT');

            expect(billboard.intersectRay(0, 0.5, 0, 0, 0, -1)).toBeCloseTo(9.5);
        });

        it('should return -1 when the ray misses', function ()
        {
            var billboard = world.addBillboard(0, 0, -10, '__DEFAULT');

            expect(billboard.intersectRay(0, 2, 0, 0, 0, -1)).toBe(-1);
        });

        it('should return -1 when the billboard is behind the start of the ray', function ()
        {
            var billboard = world.addBillboard(0, 0, 10, '__DEFAULT');

            expect(billboard.intersectRay(0, 0.5, 0, 0, 0, -1)).toBe(-1);
        });

        it('should allow for the origin', function ()
        {
            //  With its origin in its middle, the sphere is around its position.
            var billboard = world.addBillboard(0, 0, -10, '__DEFAULT').setOrigin(0.5, 0.5);

            expect(billboard.intersectRay(0, 0, 0, 0, 0, -1)).toBeCloseTo(9.5);
            expect(billboard.intersectRay(0, 0.8, 0, 0, 0, -1)).toBe(-1);
        });

        it('should miss a billboard which is not visible', function ()
        {
            var billboard = world.addBillboard(0, 0, -10, '__DEFAULT').setVisible(false);

            expect(billboard.intersectRay(0, 0.5, 0, 0, 0, -1)).toBe(-1);
        });
    });

    describe('play', function ()
    {
        it('should play an animation, and change frame as it goes', function ()
        {
            var texture = scene.textures.get('__DEFAULT');

            texture.add('a', 0, 0, 0, 16, 16);
            texture.add('b', 0, 16, 0, 16, 16);

            scene.anims.create({
                key: 'blink',
                frames: [ { key: '__DEFAULT', frame: 'a' }, { key: '__DEFAULT', frame: 'b' } ],
                frameRate: 10,
                repeat: -1
            });

            var billboard = world.addBillboard(0, 0, 0, '__DEFAULT', 'a');

            expect(billboard.anims).toBeNull();
            expect(billboard.play('blink')).toBe(billboard);

            expect(billboard.anims.isPlaying).toBe(true);
            expect(billboard.frame.name).toBe('a');

            //  The world updates the animations of its billboards.
            world.preUpdate(0, 16);
            world.preUpdate(150, 150);

            expect(billboard.frame.name).toBe('b');
        });

        it('should stop', function ()
        {
            scene.anims.create({
                key: 'still',
                frames: [ { key: '__DEFAULT', frame: '__BASE' } ],
                repeat: -1
            });

            var billboard = world.addBillboard(0, 0, 0, '__DEFAULT').play('still');

            expect(billboard.stop()).toBe(billboard);
            expect(billboard.anims.isPlaying).toBe(false);
        });
    });

    describe('castShadow', function ()
    {
        it('should not cast a shadow, unless it is asked to', function ()
        {
            var billboard = world.addBillboard(0, 0, 0, '__DEFAULT');

            expect(billboard.castShadow).toBe(false);
            expect(billboard.setCastShadow(true).castShadow).toBe(true);
        });
    });

    describe('destroy', function ()
    {
        it('should remove the billboard, and stop the world updating its animation', function ()
        {
            scene.anims.create({
                key: 'still',
                frames: [ { key: '__DEFAULT', frame: '__BASE' } ],
                repeat: -1
            });

            var billboard = world.addBillboard(0, 0, 0, '__DEFAULT').play('still');

            billboard.destroy();

            expect(world.meshes.indexOf(billboard)).toBe(-1);

            expect(function () { world.preUpdate(0, 16); }).not.toThrow();
        });
    });

    describe('as a child', function ()
    {
        it('should move with its parent', function ()
        {
            var parent = world.addContainer(10, 0, 0);
            var billboard = world.addBillboard(0, 2, 0, '__WHITE');

            parent.add(billboard);

            var position = billboard.getWorldPosition();

            expect(position.x).toBeCloseTo(10);
            expect(position.y).toBeCloseTo(2);
            expect(position.z).toBeCloseTo(0);
        });

        it('should be copied by clone, as a billboard', function ()
        {
            var billboard = world.addBillboard(1, 2, 3, '__WHITE').setSize(4, 5);
            var copy = billboard.clone();

            expect(copy.constructor).toBe(billboard.constructor);
            expect(copy.width).toBe(4);
            expect(copy.height).toBe(5);
            expect(copy.x).toBe(1);
        });

        it('should have bounds which stand on its origin', function ()
        {
            var bounds = world.addBillboard(0, 0, 0, '__WHITE').setSize(2, 4).getBounds();

            //  Its origin is the middle of its bottom edge, by default.
            expect(bounds.minX).toBeCloseTo(-1);
            expect(bounds.maxX).toBeCloseTo(1);
            expect(bounds.minY).toBeCloseTo(0);
            expect(bounds.maxY).toBeCloseTo(4);
        });

        it('should have bounds around its middle when its origin is there', function ()
        {
            var bounds = world.addBillboard(0, 0, 0, '__WHITE').setSize(2, 4).setOrigin(0.5, 0.5).getBounds();

            expect(bounds.minY).toBeCloseTo(-2);
            expect(bounds.maxY).toBeCloseTo(2);
        });
    });
});
