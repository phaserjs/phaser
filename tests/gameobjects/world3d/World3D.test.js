var helper = require('../../helper');

describe('Phaser.GameObjects.World3D', function ()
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

    it('should be a Game Object, of the size it is given', function ()
    {
        expect(world.type).toBe('World3D');
        expect(world).toBeInstanceOf(helper.Phaser.GameObjects.Image);
        expect(world.x).toBe(400);
        expect(world.y).toBe(300);
        expect(world.width).toBe(320);
        expect(world.height).toBe(240);
    });

    it('should be the size of the game by default', function ()
    {
        var full = scene.add.world3D(400, 300);

        expect(full.width).toBe(800);
        expect(full.height).toBe(600);
    });

    it('should be created by the Game Object Creator', function ()
    {
        var made = scene.make.world3D({ x: 10, y: 20, width: 64, height: 32 });

        expect(made.type).toBe('World3D');
        expect(made.x).toBe(10);
        expect(made.y).toBe(20);
        expect(made.width).toBe(64);
        expect(made.height).toBe(32);
    });

    it('should start with a camera, and no meshes or lights', function ()
    {
        expect(world.camera).toBeInstanceOf(helper.Phaser.GameObjects.Camera3D);
        expect(world.meshes.length).toBe(0);
        expect(world.lights.length).toBe(0);
        expect(world.maxLights).toBe(8);
    });

    describe('getGeometry', function ()
    {
        it('should make each built-in shape once', function ()
        {
            var box = world.getGeometry('box');

            expect(box).toBeInstanceOf(helper.Phaser.GameObjects.Geometry3D);
            expect(world.getGeometry('box')).toBe(box);
        });

        it('should make every built-in shape', function ()
        {
            [ 'quad', 'plane', 'box', 'sphere', 'cylinder', 'cone' ].forEach(function (key)
            {
                expect(world.getGeometry(key)).not.toBeNull();
            });
        });

        it('should take a number of segments after the key', function ()
        {
            expect(world.getGeometry('sphere8').vertexCount).toBeLessThan(world.getGeometry('sphere16').vertexCount);
        });

        it('should return null for a key it does not know', function ()
        {
            expect(world.getGeometry('teapot')).toBeNull();
        });
    });

    describe('createGeometry', function ()
    {
        it('should keep the geometry under its key', function ()
        {
            var geometry = world.createGeometry('triangle', [ 0, 0, 0, 1, 0, 0, 0, 1, 0 ]);

            expect(geometry.vertexCount).toBe(3);
            expect(world.getGeometry('triangle')).toBe(geometry);
        });

        it('should be drawn by addMesh, by key or by reference', function ()
        {
            var geometry = world.createGeometry('triangle', [ 0, 0, 0, 1, 0, 0, 0, 1, 0 ]);

            expect(world.addMesh(0, 0, 0, 'triangle').geometry).toBe(geometry);
            expect(world.addMesh(0, 0, 0, geometry).geometry).toBe(geometry);
        });
    });

    describe('add methods', function ()
    {
        it('should add a box of the size it is given', function ()
        {
            var box = world.addBox(1, 2, 3, 4, 5, 6);

            expect(world.meshes.length).toBe(1);
            expect(box.geometry).toBe(world.getGeometry('box'));
            expect(box.x).toBe(1);
            expect(box.y).toBe(2);
            expect(box.z).toBe(3);
            expect(box.width).toBe(4);
            expect(box.height).toBe(5);
            expect(box.depth).toBe(6);
        });

        it('should add a cube when a box is given one size', function ()
        {
            var box = world.addBox(0, 0, 0, 2);

            expect(box.height).toBe(2);
            expect(box.depth).toBe(2);
        });

        it('should share one geometry between every box', function ()
        {
            expect(world.addBox(0, 0, 0, 1).geometry).toBe(world.addBox(0, 0, 0, 5, 2, 9).geometry);
        });

        it('should add a sphere twice as wide as its radius', function ()
        {
            var sphere = world.addSphere(0, 0, 0, 2);

            expect(sphere.width).toBe(4);
            expect(sphere.height).toBe(4);
            expect(sphere.depth).toBe(4);
        });

        it('should add a cylinder and a cone', function ()
        {
            var cylinder = world.addCylinder(0, 0, 0, 1, 3);
            var cone = world.addCone(0, 0, 0, 1, 3);

            expect(cylinder.width).toBe(2);
            expect(cylinder.height).toBe(3);
            expect(cone.height).toBe(3);
            expect(cone.geometry).not.toBe(cylinder.geometry);
        });

        it('should add a plane and a quad', function ()
        {
            var plane = world.addPlane(0, 0, 0, 8, 4);
            var quad = world.addQuad(0, 0, 0, 3, 2);

            expect(plane.width).toBe(8);
            expect(plane.depth).toBe(4);
            expect(quad.width).toBe(3);
            expect(quad.height).toBe(2);
        });

        it('should add a wall between two points', function ()
        {
            var wall = world.addWall(0, 0, 3, 4, 2, 1);

            expect(wall.width).toBeCloseTo(5);
            expect(wall.height).toBe(2);
            expect(wall.x).toBeCloseTo(1.5);
            expect(wall.y).toBeCloseTo(2);
            expect(wall.z).toBeCloseTo(2);
        });

        it('should face a wall to the right of the way it runs', function ()
        {
            //  This wall runs along the x axis, so its front faces the positive z axis.
            var wall = world.addWall(0, 0, 4, 0, 2);

            expect(wall.rotationY).toBeCloseTo(0);

            //  And this one runs along the z axis, so it has turned to face the negative x axis.
            var side = world.addWall(0, 0, 0, 4, 2);

            expect(side.rotationY).toBeCloseTo(-Math.PI / 2);
        });

        it('should show the texture and the frame it is given', function ()
        {
            var box = world.addBox(0, 0, 0, 1, 1, 1, '__DEFAULT');

            expect(box.texture.key).toBe('__DEFAULT');
        });
    });

    describe('addTilemapLayer', function ()
    {
        var map;

        beforeEach(function ()
        {
            //  The default texture is 32 by 32, so it holds 4 tiles of 16 by 16.
            map = scene.make.tilemap({
                data: [
                    [ 0, -1, 1 ],
                    [ -1, 2, -1 ]
                ],
                tileWidth: 16,
                tileHeight: 16
            });

            map.addTilesetImage('tiles', '__DEFAULT', 16, 16);
        });

        it('should add a mesh for each tile, and none for the gaps', function ()
        {
            var meshes = world.addTilemapLayer(map, 0, 1, 1);

            expect(meshes.length).toBe(3);
            expect(world.meshes.length).toBe(3);
        });

        it('should lay the map along the x and z axes', function ()
        {
            var meshes = world.addTilemapLayer(map, 0, 2, 3);

            //  The tile at 2, 0.
            expect(meshes[1].x).toBe(5);
            expect(meshes[1].z).toBe(1);

            //  The tile at 1, 1.
            expect(meshes[2].x).toBe(3);
            expect(meshes[2].z).toBe(3);

            //  Each is a box, 2 across and 3 high, standing on the ground.
            expect(meshes[0].width).toBe(2);
            expect(meshes[0].height).toBe(3);
            expect(meshes[0].y).toBe(1.5);
        });

        it('should add flat planes when no height is given', function ()
        {
            var meshes = world.addTilemapLayer(map);

            expect(meshes[0].geometry).toBe(world.getGeometry('plane'));
            expect(meshes[0].y).toBe(0);
        });

        it('should keep the Tile of each mesh in its data', function ()
        {
            var meshes = world.addTilemapLayer(map, 0, 1, 1);

            expect(meshes[0].data).toBe(map.getTileAt(0, 0));
            expect(meshes[2].data.index).toBe(2);
        });

        it('should return no meshes for a layer which does not exist', function ()
        {
            expect(world.addTilemapLayer(map, 'missing').length).toBe(0);
        });
    });

    describe('remove and removeAll', function ()
    {
        it('should remove a mesh', function ()
        {
            var a = world.addBox(0, 0, 0);
            var b = world.addBox(1, 0, 0);
            var c = world.addBox(2, 0, 0);

            expect(world.remove(a)).toBe(world);

            expect(world.meshes.length).toBe(2);
            expect(world.meshes.indexOf(a)).toBe(-1);
            expect(world.meshes.indexOf(b)).not.toBe(-1);
            expect(world.meshes.indexOf(c)).not.toBe(-1);
        });

        it('should ignore a mesh which is not in the world', function ()
        {
            var other = scene.add.world3D(0, 0, 64, 64);
            var mesh = other.addBox(0, 0, 0);

            world.addBox(0, 0, 0);
            world.remove(mesh);

            expect(world.meshes.length).toBe(1);
            expect(other.meshes.length).toBe(1);
        });

        it('should remove every mesh, and keep the lights', function ()
        {
            world.addBox(0, 0, 0);
            world.addSphere(0, 0, 0);
            world.addBillboard(0, 0, 0, '__DEFAULT');
            world.addLight(0, 0, 0);

            expect(world.removeAll()).toBe(world);

            expect(world.meshes.length).toBe(0);
            expect(world.lights.length).toBe(1);
        });
    });

    describe('lights', function ()
    {
        it('should add and remove a point light', function ()
        {
            var light = world.addLight(1, 2, 3, 4, 0xff0000, 2);

            expect(light).toBeInstanceOf(helper.Phaser.GameObjects.Light3D);
            expect(light.radius).toBe(4);
            expect(world.lights.length).toBe(1);

            expect(world.removeLight(light)).toBe(world);
            expect(world.lights.length).toBe(0);
        });

        it('should set the ambient color and the directional light', function ()
        {
            expect(world.setAmbientColor(0x112233)).toBe(world);
            expect(world.setDirectionalLight(1, -2, 3, 0xffeedd, 0.5)).toBe(world);

            expect(world.ambientColor).toBe(0x112233);
            expect(Array.from(world.lightDirection)).toEqual([ 1, -2, 3 ]);
            expect(world.lightColor).toBe(0xffeedd);
            expect(world.lightIntensity).toBe(0.5);
        });
    });

    describe('fog and background', function ()
    {
        it('should set and clear the fog', function ()
        {
            expect(world.setFog(0x808080, 5, 50)).toBe(world);

            expect(world.fogColor).toBe(0x808080);
            expect(world.fogNear).toBe(5);
            expect(world.fogFar).toBe(50);

            expect(world.clearFog()).toBe(world);

            expect(world.fogFar).toBe(0);
        });

        it('should set the background color, which is solid by default', function ()
        {
            expect(world.backgroundAlpha).toBe(0);
            expect(world.setBackgroundColor(0x336699)).toBe(world);

            expect(world.backgroundColor).toBe(0x336699);
            expect(world.backgroundAlpha).toBe(1);

            world.setBackgroundColor(0x336699, 0.5);

            expect(world.backgroundAlpha).toBe(0.5);
        });
    });

    describe('resize', function ()
    {
        it('should change the size of the Game Object', function ()
        {
            expect(world.resize(640, 480)).toBe(world);

            expect(world.width).toBe(640);
            expect(world.height).toBe(480);
        });

        it('should change what the camera sees', function ()
        {
            world.resize(100, 100);
            world.camera.update();

            var point = world.camera.project(0, 0, -5);

            expect(point.x).toBeCloseTo(50);
            expect(point.y).toBeCloseTo(50);
        });
    });

    describe('raycast', function ()
    {
        var Vector3;
        var ray;

        beforeEach(function ()
        {
            Vector3 = helper.Phaser.Math.Vector3;

            ray = { origin: new Vector3(0, 0, 0), direction: new Vector3(0, 0, -1) };
        });

        it('should return null when the ray meets nothing', function ()
        {
            world.addBox(10, 0, -5);

            expect(world.raycast(ray)).toBeNull();
        });

        it('should return the nearest mesh, how far it is, and where it was met', function ()
        {
            var far = world.addBox(0, 0, -20, 2);
            var near = world.addBox(0, 0, -10, 2);

            var hit = world.raycast(ray);

            expect(hit.mesh).toBe(near);
            expect(hit.mesh).not.toBe(far);
            expect(hit.distance).toBeCloseTo(9);
            expect(hit.x).toBeCloseTo(0);
            expect(hit.y).toBeCloseTo(0);
            expect(hit.z).toBeCloseTo(-9);
        });

        it('should measure the distance in units, whatever the length of the direction', function ()
        {
            world.addBox(0, 0, -10, 2);

            ray.direction.set(0, 0, -4);

            var hit = world.raycast(ray);

            expect(hit.distance).toBeCloseTo(9);
            expect(hit.z).toBeCloseTo(-9);
        });

        it('should not look further than the distance it is given', function ()
        {
            world.addBox(0, 0, -10, 2);

            expect(world.raycast(ray, 5)).toBeNull();
            expect(world.raycast(ray, 9.5)).not.toBeNull();
        });

        it('should only test the meshes it is given', function ()
        {
            var near = world.addBox(0, 0, -10, 2);
            var far = world.addBox(0, 0, -20, 2);

            expect(world.raycast(ray, Infinity, [ far ]).mesh).toBe(far);
            expect(world.raycast(ray, Infinity, [ near, far ]).mesh).toBe(near);
            expect(world.raycast(ray, Infinity, [])).toBeNull();
        });

        it('should meet billboards as well as meshes', function ()
        {
            var billboard = world.addBillboard(0, -0.5, -10, '__DEFAULT');

            expect(world.raycast(ray).mesh).toBe(billboard);
        });

        it('should work with a ray from the camera', function ()
        {
            var box = world.addBox(4, 0, -8, 1);

            world.camera.setPosition(0, 3, 2).lookAt(4, 0, -8).update();

            var hit = world.raycast(world.camera.getRay(160, 120));

            expect(hit.mesh).toBe(box);
        });
    });

    describe('setSky', function ()
    {
        it('should have no sky to begin with', function ()
        {
            expect(world.sky).toBeNull();
        });

        it('should make a sky which is an unlit mesh, and not one of the meshes of the world', function ()
        {
            expect(world.setSky('__WHITE')).toBe(world);

            expect(world.sky).toBeInstanceOf(helper.Phaser.GameObjects.Mesh3D);
            expect(world.sky.lighting).toBe(false);
            expect(world.sky.texture.key).toBe('__WHITE');
            expect(world.meshes.length).toBe(0);
        });

        it('should keep the same sky when its texture is changed', function ()
        {
            world.setSky('__WHITE');

            var sky = world.sky;

            sky.rotationY = 2;

            world.setSky('__DEFAULT');

            expect(world.sky).toBe(sky);
            expect(sky.texture.key).toBe('__DEFAULT');
            expect(sky.rotationY).toBe(2);
        });

        it('should not be met by a ray', function ()
        {
            world.setSky('__WHITE');

            var ray = { origin: new helper.Phaser.Math.Vector3(0, 0, 0), direction: new helper.Phaser.Math.Vector3(0, 0, -1) };

            expect(world.raycast(ray)).toBeNull();
        });

        it('should be removed by clearSky', function ()
        {
            world.setSky('__WHITE');

            var sky = world.sky;

            expect(world.clearSky()).toBe(world);

            expect(world.sky).toBeNull();
            expect(sky.world).toBeNull();
        });

        it('should be removed when the sky is destroyed, or removed from the world', function ()
        {
            world.setSky('__WHITE');
            world.sky.destroy();

            expect(world.sky).toBeNull();

            world.setSky('__WHITE');
            world.remove(world.sky);

            expect(world.sky).toBeNull();
        });

        it('should keep the sky when the meshes are removed', function ()
        {
            world.setSky('__WHITE');
            world.addBox(0, 0, 0);
            world.removeAll();

            expect(world.sky).not.toBeNull();
        });

        it('should not throw when there is no sky to clear', function ()
        {
            expect(function () { world.clearSky(); }).not.toThrow();
        });
    });

    describe('setEnvironment', function ()
    {
        it('should have no environment to begin with', function ()
        {
            expect(world.environment).toBeNull();
        });

        it('should take the frame of a texture', function ()
        {
            expect(world.setEnvironment('__WHITE')).toBe(world);

            expect(world.environment).toBe(scene.textures.getFrame('__WHITE'));
        });

        it('should take a Texture', function ()
        {
            world.setEnvironment(scene.textures.get('__DEFAULT'));

            expect(world.environment).toBe(scene.textures.getFrame('__DEFAULT'));
        });

        it('should go back to none with no arguments', function ()
        {
            world.setEnvironment('__WHITE');
            world.setEnvironment();

            expect(world.environment).toBeNull();
        });
    });

    describe('setShadows', function ()
    {
        it('should have shadows turned off to begin with', function ()
        {
            expect(world.shadowSize).toBe(0);
            expect(world.shadowStrength).toBe(1);
            expect(world.shadowBias).toBe(1);
            expect(world.shadowTarget).toBeNull();
            expect(world.shadowContext).toBeNull();
        });

        it('should cover 32 units, at full strength, by default', function ()
        {
            expect(world.setShadows()).toBe(world);

            expect(world.shadowSize).toBe(32);
            expect(world.shadowStrength).toBe(1);
        });

        it('should take a size and a strength', function ()
        {
            world.setShadows(64, 512, 0.5);

            expect(world.shadowSize).toBe(64);
            expect(world.shadowStrength).toBe(0.5);
        });

        it('should be turned off by clearShadows', function ()
        {
            world.setShadows(64, 512, 0.5);

            expect(world.clearShadows()).toBe(world);

            expect(world.shadowSize).toBe(0);
            expect(world.shadowContext).toBeNull();
        });
    });

    describe('destroy', function ()
    {
        it('should destroy its sky, and turn off its shadows', function ()
        {
            world.setSky('__WHITE');
            world.setShadows();

            var sky = world.sky;

            world.destroy();

            expect(sky.world).toBeNull();
            expect(world.sky).toBeNull();
            expect(world.shadowSize).toBe(0);
        });

        it('should destroy its meshes', function ()
        {
            var box = world.addBox(0, 0, 0);

            world.destroy();

            expect(box.world).toBeNull();
            expect(world.camera).toBeNull();
        });
    });

    describe('addSpotLight', function ()
    {
        it('should add a light which is a spot light', function ()
        {
            var light = world.addSpotLight(1, 2, 3, 20, 0xff0000, 2, 0.6, 0.3);

            expect(world.lights).toEqual([ light ]);
            expect(light.x).toBe(1);
            expect(light.y).toBe(2);
            expect(light.z).toBe(3);
            expect(light.radius).toBe(20);
            expect(light.color).toBe(0xff0000);
            expect(light.intensity).toBe(2);
            expect(light.spot).toBe(true);
            expect(light.cone).toBe(0.6);
            expect(light.softness).toBe(0.3);
        });

        it('should use the default cone', function ()
        {
            var light = world.addSpotLight();

            expect(light.spot).toBe(true);
            expect(light.cone).toBe(0.8);
            expect(light.softness).toBe(0.5);
        });
    });

    describe('a light which follows a mesh', function ()
    {
        it('should move to the mesh when it starts to follow it', function ()
        {
            var mesh = world.addMesh(10, 20, 30, 'box');
            var light = world.addLight(0, 0, 0);

            expect(light.startFollow(mesh)).toBe(light);
            expect(light.follow).toBe(mesh);
            expect(light.x).toBeCloseTo(10);
            expect(light.y).toBeCloseTo(20);
            expect(light.z).toBeCloseTo(30);
        });

        it('should stay at an offset, in the space of the mesh', function ()
        {
            var mesh = world.addMesh(10, 0, 0, 'box').setRotation(0, Math.PI, 0);
            var light = world.addLight(0, 0, 0).startFollow(mesh, 1, 2, 3);

            expect(light.followX).toBe(1);
            expect(light.followY).toBe(2);
            expect(light.followZ).toBe(3);

            //  The mesh has made half a turn, so the offset is turned too.
            expect(light.x).toBeCloseTo(9);
            expect(light.y).toBeCloseTo(2);
            expect(light.z).toBeCloseTo(-3);
        });

        it('should stop following', function ()
        {
            var mesh = world.addMesh(10, 20, 30, 'box');
            var light = world.addLight(0, 0, 0).startFollow(mesh);

            expect(light.stopFollow()).toBe(light);
            expect(light.follow).toBeNull();

            //  It stays where it was.
            expect(light.x).toBeCloseTo(10);
        });

        it('should aim in the space of the mesh it follows', function ()
        {
            var mesh = world.addMesh(10, 0, 0, 'box');
            var light = world.addSpotLight().startFollow(mesh, 0, 1, 0);

            //  From 10, 1, 0 to 10, 1, -5 is straight ahead of the mesh.
            light.lookAt(10, 1, -5);

            expect(light.directionX).toBeCloseTo(0);
            expect(light.directionY).toBeCloseTo(0);
            expect(light.directionZ).toBeCloseTo(-5);
        });
    });

    describe('addContainer', function ()
    {
        it('should add a mesh which has no geometry', function ()
        {
            var container = world.addContainer(1, 2, 3);

            expect(world.meshes).toEqual([ container ]);
            expect(container.geometry).toBeNull();
            expect(container.x).toBe(1);
            expect(container.y).toBe(2);
            expect(container.z).toBe(3);
        });

        it('should take its children', function ()
        {
            var a = world.addMesh(0, 0, 0, 'box');
            var b = world.addMesh(0, 0, 0, 'box');
            var container = world.addContainer(0, 0, 0, [ a, b ]);

            expect(container.children).toEqual([ a, b ]);
            expect(a.parent).toBe(container);
        });

        it('should not be met by a ray', function ()
        {
            world.addContainer(0, 0, 0);

            var ray = { origin: new helper.Phaser.Math.Vector3(0, 0, 5), direction: new helper.Phaser.Math.Vector3(0, 0, -1) };

            expect(world.raycast(ray)).toBeNull();
        });
    });

    describe('remove', function ()
    {
        it('should remove the children of a mesh with it', function ()
        {
            var other = world.addMesh(0, 0, 0, 'box');
            var parent = world.addContainer(0, 0, 0);
            var child = world.addMesh(0, 0, 0, 'box');

            parent.add(child);

            world.remove(parent);

            expect(world.meshes).toEqual([ other ]);
        });
    });

    describe('createLathe, createExtrude and createFlatGeometry', function ()
    {
        it('should keep a lathe under its key', function ()
        {
            var geometry = world.createLathe('vase', [ 0, 0, 1, 0, 1, 2 ], 8);

            expect(world.getGeometry('vase')).toBe(geometry);
            expect(world.addMesh(0, 0, 0, 'vase').geometry).toBe(geometry);
        });

        it('should keep an extruded shape under its key', function ()
        {
            var geometry = world.createExtrude('ramp', [ 0, 0, 4, 0, 4, 2 ], 3);

            expect(world.getGeometry('ramp')).toBe(geometry);
            expect(geometry.indexCount).toBe(24);
        });

        it('should make a flat copy of a geometry, from the geometry or its key', function ()
        {
            var sphere = world.getGeometry('sphere8');
            var fromKey = world.createFlatGeometry('faceted', 'sphere8');
            var fromGeometry = world.createFlatGeometry('faceted2', sphere);

            expect(world.getGeometry('faceted')).toBe(fromKey);
            expect(fromKey.vertexCount).toBe(sphere.indexCount);
            expect(fromGeometry.vertexCount).toBe(sphere.indexCount);
        });
    });

    describe('creating a geometry with a key in use', function ()
    {
        var warn;

        beforeEach(function ()
        {
            warn = vi.spyOn(console, 'warn').mockImplementation(function () {});
        });

        afterEach(function ()
        {
            warn.mockRestore();
        });

        function expectKept (key, first, second)
        {
            expect(second).toBe(first);
            expect(world.getGeometry(key)).toBe(first);
            expect(warn).toHaveBeenCalledWith('Geometry key already in use: ' + key);
        }

        it('should keep the geometry which has the key, and warn, in createGeometry', function ()
        {
            var first = world.createGeometry('shape', [ 0, 0, 0, 1, 0, 0, 0, 1, 0 ]);
            var second = world.createGeometry('shape', [ 0, 0, 0, 2, 0, 0, 0, 2, 0 ]);

            expectKept('shape', first, second);
        });

        it('should keep the geometry which has the key, and warn, in createLathe', function ()
        {
            var first = world.createLathe('shape', [ 0, 0, 1, 0, 1, 2 ], 8);
            var second = world.createLathe('shape', [ 0, 0, 2, 0, 2, 4 ], 8);

            expectKept('shape', first, second);
        });

        it('should keep the geometry which has the key, and warn, in createExtrude', function ()
        {
            var first = world.createExtrude('shape', [ 0, 0, 4, 0, 4, 2 ], 3);
            var second = world.createExtrude('shape', [ 0, 0, 2, 0, 2, 1 ], 3);

            expectKept('shape', first, second);
        });

        it('should keep the geometry which has the key, and warn, in createFlatGeometry', function ()
        {
            var first = world.createFlatGeometry('shape', 'sphere8');
            var second = world.createFlatGeometry('shape', 'sphere6');

            expectKept('shape', first, second);
        });

        it('should keep a built-in shape which has been made, and warn', function ()
        {
            var box = world.getGeometry('box');
            var second = world.createLathe('box', [ 0, 0, 1, 0, 1, 2 ], 8);

            expectKept('box', box, second);
        });

        it('should destroy every geometry it made when the world is destroyed', function ()
        {
            var first = world.createLathe('shape', [ 0, 0, 1, 0, 1, 2 ], 8);

            world.createLathe('shape', [ 0, 0, 2, 0, 2, 4 ], 8);

            var destroy = vi.spyOn(first, 'destroy');

            world.destroy();

            expect(destroy).toHaveBeenCalledTimes(1);
        });
    });

    describe('getGeometry with flat shapes', function ()
    {
        it('should make the flat form of a shape from its key', function ()
        {
            var smooth = world.getGeometry('sphere8');
            var flat = world.getGeometry('sphere8flat');

            expect(flat).not.toBe(smooth);
            expect(flat.vertexCount).toBe(smooth.indexCount);
            expect(world.getGeometry('sphere8flat')).toBe(flat);
        });

        it('should make flat cylinders and cones', function ()
        {
            var cylinder = world.getGeometry('cylinder8flat');
            var cone = world.getGeometry('cone8flat');

            expect(cylinder.vertexCount).toBe(cylinder.indexCount);
            expect(cone.vertexCount).toBe(cone.indexCount);
        });
    });

    describe('addBox with frames', function ()
    {
        beforeEach(function ()
        {
            var texture = scene.textures.createCanvas('atlas', 64, 64);

            texture.add('a', 0, 0, 0, 32, 32);
            texture.add('b', 0, 32, 0, 32, 32);
            texture.add('c', 0, 0, 32, 32, 32);
        });

        it('should make a box with a frame for each face', function ()
        {
            var box = world.addBox(0, 0, 0, 2, 2, 2, 'atlas', [ 'a', 'b', 'c', 'a', 'b', 'c' ]);

            expect(box.texture.key).toBe('atlas');
            expect(box.geometry).not.toBe(world.getGeometry('box'));
            expect(box.geometry.vertexCount).toBe(24);
            expect(box.width).toBe(2);
        });

        it('should take three frames, for the top, the bottom and the sides', function ()
        {
            var box = world.addBox(0, 0, 0, 1, 1, 1, 'atlas', [ 'a', 'b', 'c' ]);
            var f32 = new Float32Array(box.geometry.vertexData);

            for (var i = 0; i < 24; i++)
            {
                var o = i * 10;
                var u = f32[o + 6];
                var v = f32[o + 7];

                //  The texture coordinates of a frame run up from the bottom of the texture, as its `v0` and `v1` do.
                if (f32[o + 4] === 1)
                {
                    //  The top shows frame a, which is the top left quarter.
                    expect(u).toBeLessThanOrEqual(0.5);
                    expect(v).toBeGreaterThanOrEqual(0.5);
                }
                else if (f32[o + 4] === -1)
                {
                    //  The bottom shows frame b, which is the top right quarter.
                    expect(u).toBeGreaterThanOrEqual(0.5);
                    expect(v).toBeGreaterThanOrEqual(0.5);
                }
                else
                {
                    //  The sides show frame c, which is the bottom left quarter.
                    expect(u).toBeLessThanOrEqual(0.5);
                    expect(v).toBeLessThanOrEqual(0.5);
                }
            }
        });

        it('should share a geometry between boxes with the same frames', function ()
        {
            var first = world.addBox(0, 0, 0, 1, 1, 1, 'atlas', [ 'a', 'b', 'c' ]);
            var second = world.addBox(5, 0, 0, 2, 2, 2, 'atlas', [ 'a', 'b', 'c' ]);
            var third = world.addBox(5, 0, 0, 2, 2, 2, 'atlas', [ 'c', 'b', 'a' ]);

            expect(second.geometry).toBe(first.geometry);
            expect(third.geometry).not.toBe(first.geometry);
        });
    });

    describe('addTerrain', function ()
    {
        it('should make a terrain from rows of heights', function ()
        {
            var terrain = world.addTerrain(0, 0, 0, 20, 5, 10, [ [ 0, 0, 0 ], [ 0, 1, 0 ] ]);

            expect(terrain).toBeInstanceOf(helper.Phaser.GameObjects.Terrain3D);
            expect(world.meshes).toEqual([ terrain ]);
            expect(terrain.columns).toBe(3);
            expect(terrain.rows).toBe(2);
            expect(terrain.width).toBe(20);
            expect(terrain.height).toBe(5);
            expect(terrain.depth).toBe(10);
            expect(terrain.geometry.vertexCount).toBe(6);
        });
    });

    describe('addDecal', function ()
    {
        it('should add a quad which is a decal', function ()
        {
            var decal = world.addDecal(1, 2, 3, 0, 1, 0, 4);

            expect(world.meshes).toEqual([ decal ]);
            expect(decal.decal).toBe(true);
            expect(decal.geometry).toBe(world.getGeometry('quad'));
            expect(decal.x).toBe(1);
            expect(decal.y).toBe(2);
            expect(decal.z).toBe(3);
            expect(decal.width).toBe(4);
            expect(decal.height).toBe(4);
        });

        it('should lie on a floor by default', function ()
        {
            var decal = world.addDecal(0, 0, 0);

            //  A quad faces along its z axis, so the decal has turned that to point up: its own forward points down.
            var forward = decal.getForward();

            expect(forward.x).toBeCloseTo(0);
            expect(forward.y).toBeCloseTo(-1);
            expect(forward.z).toBeCloseTo(0);
        });

        it('should face the way the surface does', function ()
        {
            var wall = world.addDecal(0, 0, 0, 1, 0, 0).getForward();

            expect(wall.x).toBeCloseTo(-1);
            expect(wall.y).toBeCloseTo(0);
            expect(wall.z).toBeCloseTo(0);

            var slope = world.addDecal(0, 0, 0, 0, 3, 4).getForward();

            expect(slope.x).toBeCloseTo(0);
            expect(slope.y).toBeCloseTo(-0.6);
            expect(slope.z).toBeCloseTo(-0.8);
        });

        it('should not cast a shadow', function ()
        {
            expect(world.addDecal(0, 0, 0).castShadow).toBe(false);
        });
    });

    describe('raycast with a normal', function ()
    {
        it('should give the direction the face it met points in', function ()
        {
            world.addBox(0, 0, 0, 2, 2, 2);

            var ray = { origin: new helper.Phaser.Math.Vector3(0, 5, 0), direction: new helper.Phaser.Math.Vector3(0, -1, 0) };
            var hit = world.raycast(ray);

            expect(hit.y).toBeCloseTo(1);
            expect(hit.normalX).toBeCloseTo(0);
            expect(hit.normalY).toBeCloseTo(1);
            expect(hit.normalZ).toBeCloseTo(0);
        });

        it('should give what addDecal needs', function ()
        {
            world.addBox(0, 0, -5, 10, 10, 1);

            var ray = { origin: new helper.Phaser.Math.Vector3(1, 2, 5), direction: new helper.Phaser.Math.Vector3(0, 0, -1) };
            var hit = world.raycast(ray);
            var decal = world.addDecal(hit.x, hit.y, hit.z, hit.normalX, hit.normalY, hit.normalZ);

            expect(decal.z).toBeCloseTo(-4.5);
            expect(decal.getForward().z).toBeCloseTo(-1);
        });
    });

    describe('setCulling', function ()
    {
        it('should be off by default', function ()
        {
            expect(world.cullSize).toBe(0);
            expect(world.culledBatches).toBe(0);
        });

        it('should set the size of the cells', function ()
        {
            expect(world.setCulling(40)).toBe(world);
            expect(world.cullSize).toBe(40);

            world.setCulling();

            expect(world.cullSize).toBe(0);
        });
    });

    describe('setGlow', function ()
    {
        it('should have no glow by default', function ()
        {
            expect(world.glowStrength).toBe(0);
        });

        it('should set the strength, size and resolution of the glow', function ()
        {
            expect(world.setGlow(3, 1.5, 0.5)).toBe(world);
            expect(world.glowStrength).toBe(3);
            expect(world.glowSize).toBe(1.5);
            expect(world.glowResolution).toBe(0.5);
        });

        it('should have defaults', function ()
        {
            world.setGlow();

            expect(world.glowStrength).toBe(2);
            expect(world.glowSize).toBe(1);
            expect(world.glowResolution).toBe(0.25);
        });

        it('should turn the glow off with clearGlow', function ()
        {
            world.setGlow();

            expect(world.clearGlow()).toBe(world);
            expect(world.glowStrength).toBe(0);
        });
    });

    describe('setTiledLights', function ()
    {
        it('should be off by default', function ()
        {
            expect(world.tiledLights).toBe(false);
            expect(world.maxTileLights).toBe(16);
            expect(world.lightsDrawn).toBe(0);
            expect(world.lightsDropped).toBe(0);
        });

        it('should turn the tiled lights on, with 16 to a tile', function ()
        {
            expect(world.setTiledLights()).toBe(world);
            expect(world.tiledLights).toBe(true);
            expect(world.maxTileLights).toBe(16);
        });

        it('should set the most lights in a tile', function ()
        {
            world.setTiledLights(4);

            expect(world.maxTileLights).toBe(4);

            world.setTiledLights(8);

            expect(world.maxTileLights).toBe(8);

            world.setTiledLights(12);

            expect(world.maxTileLights).toBe(12);
        });

        it('should keep the most lights in a tile to a multiple of 4, from 4 to 16', function ()
        {
            world.setTiledLights(1);

            expect(world.maxTileLights).toBe(4);

            world.setTiledLights(7);

            expect(world.maxTileLights).toBe(8);

            world.setTiledLights(100);

            expect(world.maxTileLights).toBe(16);
        });

        it('should not change maxLights', function ()
        {
            world.setTiledLights();

            expect(world.maxLights).toBe(8);
        });

        it('should turn them off with clearTiledLights', function ()
        {
            world.setTiledLights(8);

            expect(world.clearTiledLights()).toBe(world);
            expect(world.tiledLights).toBe(false);
        });

        it('should be safe to clear when it was never set, and to destroy when it was', function ()
        {
            expect(world.clearTiledLights()).toBe(world);

            world.setTiledLights();
            world.addLight(0, 1, 0, 4);

            expect(function ()
            {
                world.destroy();
            }).not.toThrow();
        });
    });

    describe('createFollowControl', function ()
    {
        it('should make a control for the camera of the world', function ()
        {
            var mesh = world.addMesh(0, 0, 0, 'box');
            var control = world.createFollowControl({ target: mesh });

            expect(control).toBeInstanceOf(helper.Phaser.GameObjects.FollowControl3D);
            expect(control.camera).toBe(world.camera);
            expect(control.target).toBe(mesh);
            expect(world.controls.indexOf(control)).not.toBe(-1);
        });
    });
});
