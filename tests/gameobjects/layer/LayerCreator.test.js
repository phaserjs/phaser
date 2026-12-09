var LayerCreator = require('../../../src/gameobjects/layer/LayerCreator');
var helper = require('../../helper');

describe('LayerCreator', function ()
{
    it('should be importable', function ()
    {
        expect(LayerCreator).toBeDefined();
    });

    describe('making a Layer', function ()
    {
        var scene;

        beforeEach(async function ()
        {
            scene = await helper.createGame();
        });

        afterEach(function ()
        {
            helper.destroyGame();
        });

        it('should add every Game Object in children to the Layer', function ()
        {
            //  Run it a few times, as one element was picked from the array at random
            for (var i = 0; i < 5; i++)
            {
                var a = scene.add.image(0, 0, '__DEFAULT');
                var b = scene.add.image(0, 0, '__DEFAULT');
                var c = scene.add.image(0, 0, '__DEFAULT');

                var layer = scene.make.layer({ children: [ a, b, c ] });

                expect(layer.list).toEqual([ a, b, c ]);
                expect(scene.children.exists(a)).toBe(false);
                expect(scene.children.exists(c)).toBe(false);
            }
        });

        it('should hold the same children as the Factory', function ()
        {
            var viaAdd = scene.add.layer([ scene.add.image(0, 0, '__DEFAULT'), scene.add.image(0, 0, '__DEFAULT') ]);
            var viaMake = scene.make.layer({ children: [ scene.add.image(0, 0, '__DEFAULT'), scene.add.image(0, 0, '__DEFAULT') ] });

            expect(viaAdd.list.length).toBe(2);
            expect(viaMake.list.length).toBe(viaAdd.list.length);
        });

        it('should make an empty Layer without children', function ()
        {
            var layer = scene.make.layer({});

            expect(layer.list.length).toBe(0);
        });
    });
});
