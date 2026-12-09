var helper = require('../../helper');

describe('Layer', function ()
{
    var scene;
    var Phaser;

    beforeEach(async function ()
    {
        scene = await helper.createGame();
        Phaser = helper.Phaser;
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    describe('class', function ()
    {
        it('should be an instance of GameObject', function ()
        {
            expect(scene.add.layer() instanceof Phaser.GameObjects.GameObject).toBe(true);
        });

        it('should be an instance of Layer', function ()
        {
            expect(scene.add.layer() instanceof Phaser.GameObjects.Layer).toBe(true);
        });

        it('should have the methods of List mixed in, rather than extend it', function ()
        {
            var layer = scene.add.layer();

            expect(layer instanceof Phaser.Structs.List).toBe(false);
            expect(layer.add).toBe(Phaser.Structs.List.prototype.add);
            expect(layer.shutdown).toBe(Phaser.Structs.List.prototype.shutdown);
        });

        it('should have its own destroy method', function ()
        {
            var layer = scene.add.layer();

            expect(layer.destroy).not.toBe(Phaser.Structs.List.prototype.destroy);
            expect(layer.destroy).not.toBe(Phaser.GameObjects.GameObject.prototype.destroy);
        });

        it('should have the type Layer', function ()
        {
            expect(scene.add.layer().type).toBe('Layer');
        });
    });

    describe('as a list', function ()
    {
        it('should manage its children', function ()
        {
            var layer = scene.add.layer();
            var a = scene.add.image(0, 0, '__DEFAULT');
            var b = scene.add.image(0, 0, '__DEFAULT');
            var c = scene.add.image(0, 0, '__DEFAULT');

            layer.add([ a, b, c ]);

            expect(layer.length).toBe(3);
            expect(layer.first).toBe(a);
            expect(layer.next).toBe(b);
            expect(layer.last).toBe(c);
            expect(layer.getAt(1)).toBe(b);
            expect(layer.getIndex(c)).toBe(2);

            layer.bringToTop(a);

            expect(layer.getIndex(a)).toBe(2);

            layer.remove(b);

            expect(layer.length).toBe(2);
            expect(layer.exists(b)).toBe(false);
        });

        it('should move children off the display list of the Scene and back', function ()
        {
            var layer = scene.add.layer();
            var a = scene.add.image(0, 0, '__DEFAULT');

            layer.add(a);

            expect(a.displayList).toBe(layer);
            expect(scene.children.exists(a)).toBe(false);

            layer.remove(a);

            expect(a.displayList).toBe(null);
        });

        it('should take children in the constructor', function ()
        {
            var a = scene.add.image(0, 0, '__DEFAULT');
            var layer = scene.add.layer([ a ]);

            expect(layer.list).toEqual([ a ]);
        });
    });

    describe('as a Game Object', function ()
    {
        it('should have the methods of a Game Object', function ()
        {
            var layer = scene.add.layer();

            layer.setName('layer').setData('level', 3).setActive(false);

            expect(layer.name).toBe('layer');
            expect(layer.getData('level')).toBe(3);
            expect(layer.active).toBe(false);
        });

        it('should emit events', function ()
        {
            var layer = scene.add.layer();
            var fired = 0;

            layer.on('test', function () { fired++; });
            layer.emit('test');

            expect(fired).toBe(1);
        });

        it('should have its components', function ()
        {
            var layer = scene.add.layer();

            layer.setAlpha(0.5).setDepth(4).setVisible(false);

            expect(layer.alpha).toBe(0.5);
            expect(layer.depth).toBe(4);
            expect(layer.visible).toBe(false);
        });
    });

    describe('destroy', function ()
    {
        it('should destroy its children, and nested Layers', function ()
        {
            var outer = scene.add.layer();
            var inner = scene.add.layer();
            var image = scene.add.image(0, 0, '__DEFAULT');

            inner.add(image);
            outer.add(inner);

            var destroyed = [];

            inner.on('destroy', function () { destroyed.push('inner'); });
            image.on('destroy', function () { destroyed.push('image'); });

            outer.destroy();

            expect(destroyed).toEqual([ 'inner', 'image' ]);
            expect(outer.list).toBe(undefined);
            expect(outer.scene).toBe(undefined);
            expect(image.scene).toBe(undefined);
        });

        it('should remove a child which has ignoreDestroy set, and destroy the others', function ()
        {
            var layer = scene.add.layer();
            var a = scene.add.image(0, 0, '__DEFAULT');
            var kept = scene.add.image(0, 0, '__DEFAULT');
            var b = scene.add.image(0, 0, '__DEFAULT');

            layer.add([ a, kept, b ]);

            kept.ignoreDestroy = true;

            //  Count the calls, and throw rather than loop for ever
            var calls = 0;

            kept.destroy = function ()
            {
                calls++;

                if (calls > 1)
                {
                    throw new Error('destroy was called more than once');
                }

                return Phaser.GameObjects.Image.prototype.destroy.apply(this, arguments);
            };

            layer.destroy();

            expect(calls).toBe(1);
            expect(a.scene).toBe(undefined);
            expect(b.scene).toBe(undefined);
            expect(kept.scene).toBe(scene);
            expect(kept.displayList).toBe(null);
        });
    });

    describe('data', function ()
    {
        it('should emit its data events from the Layer, not from the Scene', function ()
        {
            var layer = scene.add.layer();
            var onLayer = 0;
            var onScene = 0;

            layer.on('setdata', function () { onLayer++; });
            scene.sys.events.on('setdata', function () { onScene++; });

            layer.setData('level', 3);

            expect(onLayer).toBe(1);
            expect(onScene).toBe(0);
            expect(layer.data.events).toBe(layer);
        });

        it('should emit its data events from the Layer, however the data was enabled', function ()
        {
            var layers = [ scene.add.layer(), scene.add.layer(), scene.add.layer(), scene.add.layer(), scene.add.layer() ];

            layers[0].setDataEnabled();
            layers[1].setData('level', 3);
            layers[2].incData('level');
            layers[3].toggleData('level');
            layers[4].getData('level');

            for (var i = 0; i < layers.length; i++)
            {
                expect(layers[i].data.events).toBe(layers[i]);
            }
        });

        it('should leave the data listeners of the Scene when it is destroyed', function ()
        {
            var layer = scene.add.layer();
            var events = scene.sys.events;
            var fired = 0;

            events.on('setdata', function () { fired++; });
            events.on('changedata', function () {});
            events.on('removedata', function () {});

            layer.setData('level', 3);

            layer.destroy();

            expect(events.listenerCount('setdata')).toBe(1);
            expect(events.listenerCount('changedata')).toBe(1);
            expect(events.listenerCount('removedata')).toBe(1);

            fired = 0;

            scene.data.set('lives', 3);

            expect(fired).toBe(1);
        });
    });
});
