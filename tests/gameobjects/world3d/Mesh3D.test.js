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

    describe('parents and children', function ()
    {
        it('should start with no parent and no children', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            expect(mesh.parent).toBeNull();
            expect(mesh.children.length).toBe(0);
        });

        it('should add a child, or an array of children', function ()
        {
            var parent = world.addMesh(0, 0, 0, 'box');
            var a = world.addMesh(0, 0, 0, 'box');
            var b = world.addMesh(0, 0, 0, 'box');
            var c = world.addMesh(0, 0, 0, 'box');

            expect(parent.add(a)).toBe(parent);

            parent.add([ b, c ]);

            expect(parent.children).toEqual([ a, b, c ]);
            expect(a.parent).toBe(parent);
            expect(c.parent).toBe(parent);
        });

        it('should move a child from one parent to another', function ()
        {
            var first = world.addMesh(0, 0, 0, 'box');
            var second = world.addMesh(0, 0, 0, 'box');
            var child = world.addMesh(0, 0, 0, 'box');

            first.add(child);
            second.add(child);

            expect(first.children.length).toBe(0);
            expect(second.children).toEqual([ child ]);
            expect(child.parent).toBe(second);
        });

        it('should not add a mesh to itself, or to one of its own children', function ()
        {
            var parent = world.addMesh(0, 0, 0, 'box');
            var child = world.addMesh(0, 0, 0, 'box');

            parent.add(parent);
            parent.add(child);
            child.add(parent);

            expect(parent.parent).toBeNull();
            expect(parent.children).toEqual([ child ]);
            expect(child.children.length).toBe(0);
        });

        it('should not add a mesh from another world', function ()
        {
            var other = scene.add.world3D(0, 0, 100, 100);
            var parent = world.addMesh(0, 0, 0, 'box');
            var stranger = other.addMesh(0, 0, 0, 'box');

            parent.add(stranger);

            expect(parent.children.length).toBe(0);
            expect(stranger.parent).toBeNull();
        });

        it('should remove a child', function ()
        {
            var parent = world.addMesh(0, 0, 0, 'box');
            var child = world.addMesh(0, 0, 0, 'box');

            parent.add(child);

            expect(parent.remove(child)).toBe(parent);
            expect(parent.children.length).toBe(0);
            expect(child.parent).toBeNull();

            //  It is still in the world.
            expect(world.meshes.indexOf(child)).not.toBe(-1);
        });

        it('should move a child with its parent', function ()
        {
            var parent = world.addMesh(10, 20, 30, 'box');
            var child = world.addMesh(1, 2, 3, 'box');

            parent.add(child);

            var position = child.getWorldPosition();

            expect(position.x).toBeCloseTo(11);
            expect(position.y).toBeCloseTo(22);
            expect(position.z).toBeCloseTo(33);

            parent.setPosition(0, 0, 0);

            child.getWorldPosition(position);

            expect(position.x).toBeCloseTo(1);
            expect(position.y).toBeCloseTo(2);
            expect(position.z).toBeCloseTo(3);
        });

        it('should turn and scale a child with its parent', function ()
        {
            var parent = world.addMesh(0, 0, 0, 'box');
            var child = world.addMesh(1, 2, 3, 'box');

            parent.add(child);

            //  Half a turn around the y axis.
            parent.setRotation(0, Math.PI, 0);

            var position = child.getWorldPosition();

            expect(position.x).toBeCloseTo(-1);
            expect(position.y).toBeCloseTo(2);
            expect(position.z).toBeCloseTo(-3);

            parent.setRotation(0, 0, 0).setScale(2);

            child.getWorldPosition(position);

            expect(position.x).toBeCloseTo(2);
            expect(position.y).toBeCloseTo(4);
            expect(position.z).toBeCloseTo(6);
        });

        it('should not move a child by the size of its parent', function ()
        {
            var parent = world.addBox(0, 0, 0, 10, 10, 10);
            var child = world.addMesh(1, 2, 3, 'box');

            parent.add(child);

            var position = child.getWorldPosition();

            expect(position.x).toBeCloseTo(1);
            expect(position.y).toBeCloseTo(2);
            expect(position.z).toBeCloseTo(3);
        });

        it('should follow a chain of parents', function ()
        {
            var a = world.addContainer(1, 0, 0);
            var b = world.addContainer(0, 2, 0);
            var c = world.addMesh(0, 0, 3, 'box');

            a.add(b);
            b.add(c);

            var position = c.getWorldPosition();

            expect(position.x).toBeCloseTo(1);
            expect(position.y).toBeCloseTo(2);
            expect(position.z).toBeCloseTo(3);

            a.x = 5;

            expect(c.getWorldPosition().x).toBeCloseTo(5);
        });

        it('should give its own position when it has no parent', function ()
        {
            var mesh = world.addMesh(4, 5, 6, 'box');
            var position = mesh.getWorldPosition();

            expect(position.x).toBe(4);
            expect(position.y).toBe(5);
            expect(position.z).toBe(6);
        });

        it('should be hidden when a parent is', function ()
        {
            var parent = world.addContainer(0, 0, 0);
            var child = world.addMesh(0, 0, 0, 'box');

            parent.add(child);

            expect(child.isShown()).toBe(true);

            parent.setVisible(false);

            expect(child.visible).toBe(true);
            expect(child.isShown()).toBe(false);

            parent.setVisible(true);
            child.setVisible(false);

            expect(child.isShown()).toBe(false);
        });

        it('should destroy its children when it is destroyed', function ()
        {
            var parent = world.addContainer(0, 0, 0);
            var child = world.addMesh(0, 0, 0, 'box');
            var grandchild = world.addMesh(0, 0, 0, 'box');

            parent.add(child);
            child.add(grandchild);

            parent.destroy();

            expect(world.meshes.length).toBe(0);
            expect(child.world).toBeNull();
            expect(grandchild.world).toBeNull();
        });

        it('should leave its parent when it is destroyed', function ()
        {
            var parent = world.addContainer(0, 0, 0);
            var child = world.addMesh(0, 0, 0, 'box');

            parent.add(child);
            child.destroy();

            expect(parent.children.length).toBe(0);
            expect(world.meshes).toEqual([ parent ]);
        });
    });

    describe('getWorldPoint and getLocalPoint', function ()
    {
        it('should take a point from the space of a mesh to the world', function ()
        {
            var mesh = world.addMesh(10, 0, 0, 'box').setScale(2);
            var point = mesh.getWorldPoint(1, 1, 1);

            expect(point.x).toBeCloseTo(12);
            expect(point.y).toBeCloseTo(2);
            expect(point.z).toBeCloseTo(2);
        });

        it('should not scale a point by the size of the mesh', function ()
        {
            var mesh = world.addBox(10, 0, 0, 4, 4, 4);
            var point = mesh.getWorldPoint(1, 1, 1);

            expect(point.x).toBeCloseTo(11);
            expect(point.y).toBeCloseTo(1);
            expect(point.z).toBeCloseTo(1);
        });

        it('should take a point from the world to the space of a mesh', function ()
        {
            var mesh = world.addMesh(10, 0, 0, 'box').setScale(2);
            var point = mesh.getLocalPoint(12, 2, 2);

            expect(point.x).toBeCloseTo(1);
            expect(point.y).toBeCloseTo(1);
            expect(point.z).toBeCloseTo(1);
        });

        it('should be the opposite of each other, for a child which is turned', function ()
        {
            var parent = world.addContainer(3, -2, 5).setRotation(0.3, 1.1, -0.4).setScale(1.5);
            var child = world.addMesh(1, 2, 3, 'box').setRotation(-0.7, 0.2, 0.9);

            parent.add(child);

            var point = child.getWorldPoint(0.25, -0.5, 2);
            var back = child.getLocalPoint(point.x, point.y, point.z);

            expect(back.x).toBeCloseTo(0.25);
            expect(back.y).toBeCloseTo(-0.5);
            expect(back.z).toBeCloseTo(2);
        });

        it('should fill the vector it is given', function ()
        {
            var mesh = world.addMesh(1, 2, 3, 'box');
            var out = { x: 0, y: 0, z: 0 };

            expect(mesh.getWorldPoint(0, 0, 0, out)).toBe(out);
            expect(out.x).toBeCloseTo(1);
            expect(mesh.getLocalPoint(1, 2, 3, out)).toBe(out);
            expect(out.x).toBeCloseTo(0);
        });
    });

    describe('getForward and lookAt', function ()
    {
        it('should face along the negative z axis by default', function ()
        {
            var forward = world.addMesh(0, 0, 0, 'box').getForward();

            expect(forward.x).toBeCloseTo(0);
            expect(forward.y).toBeCloseTo(0);
            expect(forward.z).toBeCloseTo(-1);
        });

        it('should have a length of 1, whatever the scale', function ()
        {
            var forward = world.addMesh(0, 0, 0, 'box').setScale(4).setRotation(0.4, 0.9, 0.1).getForward();

            expect(Math.sqrt(forward.x * forward.x + forward.y * forward.y + forward.z * forward.z)).toBeCloseTo(1);
        });

        it('should turn to face a point', function ()
        {
            var mesh = world.addMesh(1, 2, 3, 'box');

            expect(mesh.lookAt(4, 6, 3)).toBe(mesh);

            //  From 1, 2, 3 to 4, 6, 3 is 3, 4, 0, which is 5 long.
            var forward = mesh.getForward();

            expect(forward.x).toBeCloseTo(0.6);
            expect(forward.y).toBeCloseTo(0.8);
            expect(forward.z).toBeCloseTo(0);
        });

        it('should face a point in the world when it has a parent', function ()
        {
            var parent = world.addContainer(5, 0, 0).setRotation(0, 1, 0);
            var child = world.addMesh(0, 0, 0, 'box');

            parent.add(child);

            child.lookAt(5, 0, 10);

            var forward = child.getForward();

            expect(forward.x).toBeCloseTo(0);
            expect(forward.y).toBeCloseTo(0);
            expect(forward.z).toBeCloseTo(1);
        });
    });

    describe('getBounds', function ()
    {
        it('should give the box around a mesh', function ()
        {
            var bounds = world.addBox(1, 2, 3, 2, 4, 6).getBounds();

            expect(bounds.minX).toBeCloseTo(0);
            expect(bounds.maxX).toBeCloseTo(2);
            expect(bounds.minY).toBeCloseTo(0);
            expect(bounds.maxY).toBeCloseTo(4);
            expect(bounds.minZ).toBeCloseTo(0);
            expect(bounds.maxZ).toBeCloseTo(6);
        });

        it('should allow for the scale of the mesh', function ()
        {
            var bounds = world.addBox(0, 0, 0, 2, 2, 2).setScale(3, 1, 1).getBounds();

            expect(bounds.minX).toBeCloseTo(-3);
            expect(bounds.maxX).toBeCloseTo(3);
            expect(bounds.maxY).toBeCloseTo(1);
        });

        it('should grow when the mesh is turned', function ()
        {
            var bounds = world.addBox(0, 0, 0, 2, 2, 2).setRotation(0, Math.PI / 4, 0).getBounds();

            expect(bounds.maxX).toBeCloseTo(Math.SQRT2);
            expect(bounds.maxY).toBeCloseTo(1);
            expect(bounds.maxZ).toBeCloseTo(Math.SQRT2);
        });

        it('should include the children of the mesh', function ()
        {
            var parent = world.addBox(0, 0, 0, 2, 2, 2);

            parent.add(world.addBox(10, 0, 0, 2, 2, 2));

            var bounds = parent.getBounds();

            expect(bounds.minX).toBeCloseTo(-1);
            expect(bounds.maxX).toBeCloseTo(11);
        });

        it('should leave the children out when asked to', function ()
        {
            var parent = world.addBox(0, 0, 0, 2, 2, 2);

            parent.add(world.addBox(10, 0, 0, 2, 2, 2));

            var bounds = parent.getBounds(undefined, false);

            expect(bounds.maxX).toBeCloseTo(1);
        });

        it('should give the box around the children of a container', function ()
        {
            var container = world.addContainer(0, 5, 0);

            container.add(world.addBox(-2, 0, 0, 2, 2, 2));
            container.add(world.addBox(2, 0, 0, 2, 2, 2));

            var bounds = container.getBounds();

            expect(bounds.minX).toBeCloseTo(-3);
            expect(bounds.maxX).toBeCloseTo(3);
            expect(bounds.minY).toBeCloseTo(4);
            expect(bounds.maxY).toBeCloseTo(6);
        });

        it('should fill the object it is given', function ()
        {
            var out = {};

            expect(world.addBox(0, 0, 0, 2, 2, 2).getBounds(out)).toBe(out);
            expect(out.minX).toBeCloseTo(-1);
        });
    });

    describe('clone', function ()
    {
        it('should make a copy of a mesh, in the same world', function ()
        {
            var mesh = world.addBox(1, 2, 3, 4, 5, 6).setRotation(0.1, 0.2, 0.3).setTint(0xff8040).setAlpha(0.5).setGlow(0.7);

            mesh.name = 'crate';

            var copy = mesh.clone();

            expect(copy).not.toBe(mesh);
            expect(world.meshes.indexOf(copy)).not.toBe(-1);
            expect(copy.geometry).toBe(mesh.geometry);
            expect(copy.name).toBe('crate');
            expect(copy.x).toBe(1);
            expect(copy.y).toBe(2);
            expect(copy.z).toBe(3);
            expect(copy.width).toBe(4);
            expect(copy.height).toBe(5);
            expect(copy.depth).toBe(6);
            expect(copy.rotationY).toBeCloseTo(0.2);
            expect(copy.tint).toBe(0xff8040);
            expect(copy.alpha).toBe(0.5);
            expect(copy.glow).toBe(0.7);
        });

        it('should copy the children of a mesh', function ()
        {
            var parent = world.addContainer(0, 0, 0);
            var child = world.addBox(1, 0, 0, 1, 1, 1);
            var grandchild = world.addBox(0, 2, 0, 1, 1, 1);

            parent.add(child);
            child.add(grandchild);

            var copy = parent.clone();

            expect(world.meshes.length).toBe(6);
            expect(copy.children.length).toBe(1);
            expect(copy.children[0]).not.toBe(child);
            expect(copy.children[0].x).toBe(1);
            expect(copy.children[0].children.length).toBe(1);
            expect(copy.children[0].children[0].y).toBe(2);

            //  The first is as it was.
            expect(parent.children).toEqual([ child ]);
        });

        it('should give the copy the parent of the mesh', function ()
        {
            var parent = world.addContainer(0, 0, 0);
            var child = world.addBox(1, 0, 0, 1, 1, 1);

            parent.add(child);

            var copy = child.clone();

            expect(copy.parent).toBe(parent);
            expect(parent.children).toEqual([ child, copy ]);
        });

        it('should move by itself, once copied', function ()
        {
            var mesh = world.addBox(0, 0, 0, 1, 1, 1);
            var copy = mesh.clone();

            copy.setPosition(5, 5, 5);

            expect(mesh.x).toBe(0);
        });
    });

    describe('setGlow and setDecal', function ()
    {
        it('should not glow, or be a decal, by default', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            expect(mesh.glow).toBe(0);
            expect(mesh.decal).toBe(false);
        });

        it('should set how much the mesh glows', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            expect(mesh.setGlow(0.5)).toBe(mesh);
            expect(mesh.glow).toBe(0.5);

            mesh.setGlow();

            expect(mesh.glow).toBe(1);
        });

        it('should set if the mesh is a decal', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'quad');

            expect(mesh.setDecal()).toBe(mesh);
            expect(mesh.decal).toBe(true);

            mesh.setDecal(false);

            expect(mesh.decal).toBe(false);
        });
    });

    describe('setBlendMode', function ()
    {
        it('should take the name of a blend mode', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');

            mesh.setBlendMode('ADD');

            expect(mesh.blendMode).toBe(helper.Phaser.BlendModes.ADD);

            mesh.setBlendMode('multiply');

            expect(mesh.blendMode).toBe(helper.Phaser.BlendModes.MULTIPLY);

            mesh.setBlendMode(helper.Phaser.BlendModes.SCREEN);

            expect(mesh.blendMode).toBe(helper.Phaser.BlendModes.SCREEN);
        });
    });

    describe('intersectRay with a normal', function ()
    {
        it('should give the direction the face it met points in', function ()
        {
            var mesh = world.addBox(0, 0, 0, 2, 2, 2);
            var normal = { x: 0, y: 0, z: 0 };

            expect(mesh.intersectRay(0, 0, 5, 0, 0, -1, normal)).toBeCloseTo(4);
            expect(normal.x).toBeCloseTo(0);
            expect(normal.y).toBeCloseTo(0);
            expect(normal.z).toBeCloseTo(1);

            expect(mesh.intersectRay(0, 5, 0, 0, -1, 0, normal)).toBeCloseTo(4);
            expect(normal.y).toBeCloseTo(1);
            expect(normal.z).toBeCloseTo(0);

            expect(mesh.intersectRay(-5, 0, 0, 1, 0, 0, normal)).toBeCloseTo(4);
            expect(normal.x).toBeCloseTo(-1);
        });

        it('should turn the normal with the mesh', function ()
        {
            var mesh = world.addBox(0, 0, 0, 2, 2, 2).setRotation(0, Math.PI / 4, 0);
            var normal = { x: 0, y: 0, z: 0 };

            //  A ray which meets the box just to one side of the edge which now faces along the z axis.
            expect(mesh.intersectRay(0.2, 0, 5, 0, 0, -1, normal)).toBeGreaterThan(0);

            expect(Math.abs(normal.x)).toBeCloseTo(Math.SQRT1_2);
            expect(normal.y).toBeCloseTo(0);
            expect(normal.z).toBeCloseTo(Math.SQRT1_2);
        });

        it('should meet a child where its parent has moved it to', function ()
        {
            var parent = world.addContainer(10, 0, 0);
            var child = world.addBox(0, 0, 0, 2, 2, 2);

            parent.add(child);

            expect(child.intersectRay(10, 0, 5, 0, 0, -1)).toBeCloseTo(4);
            expect(child.intersectRay(0, 0, 5, 0, 0, -1)).toBe(-1);
        });
    });
});
