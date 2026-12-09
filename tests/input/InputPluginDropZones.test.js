var helper = require('../helper');

describe('Phaser.Input.InputPlugin#sortDropZones', function ()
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

    function zone (name)
    {
        return scene.add.zone(0, 0, 10, 10).setName(name);
    }

    function sort (zones)
    {
        return scene.input.sortDropZones(zones).map(function (gameObject)
        {
            return gameObject.name;
        });
    }

    it('should sort drop zones in the Scene, top first', function ()
    {
        var lower = zone('lower');
        var upper = zone('upper');

        expect(sort([ lower, upper ])).toEqual([ 'upper', 'lower' ]);
        expect(sort([ upper, lower ])).toEqual([ 'upper', 'lower' ]);
    });

    it('should sort drop zones in a Container, top first', function ()
    {
        var container = scene.add.container();
        var lower = zone('lower');
        var upper = zone('upper');

        container.add([ lower, upper ]);

        expect(sort([ lower, upper ])).toEqual([ 'upper', 'lower' ]);
        expect(sort([ upper, lower ])).toEqual([ 'upper', 'lower' ]);
    });

    it('should sort drop zones in a Layer, top first', function ()
    {
        var layer = scene.add.layer();
        var lower = zone('lower');
        var upper = zone('upper');

        layer.add([ lower, upper ]);

        expect(sort([ lower, upper ])).toEqual([ 'upper', 'lower' ]);
        expect(sort([ upper, lower ])).toEqual([ 'upper', 'lower' ]);
    });

    it('should sort a drop zone in a Layer by where the Layer is in the Scene', function ()
    {
        var below = zone('below');
        var layer = scene.add.layer();
        var inLayer = zone('inLayer');

        layer.add(inLayer);

        var above = zone('above');

        expect(sort([ below, inLayer, above ])).toEqual([ 'above', 'inLayer', 'below' ]);
        expect(sort([ inLayer, above, below ])).toEqual([ 'above', 'inLayer', 'below' ]);
        expect(sort([ above, below, inLayer ])).toEqual([ 'above', 'inLayer', 'below' ]);
    });

    it('should sort drop zones in two Layers by the order of the Layers', function ()
    {
        var lowerLayer = scene.add.layer();
        var upperLayer = scene.add.layer();
        var a = zone('a');
        var b = zone('b');
        var c = zone('c');
        var d = zone('d');

        upperLayer.add([ a, b ]);
        lowerLayer.add([ c, d ]);

        expect(sort([ a, b, c, d ])).toEqual([ 'b', 'a', 'd', 'c' ]);
        expect(sort([ d, c, b, a ])).toEqual([ 'b', 'a', 'd', 'c' ]);
    });

    it('should sort drop zones in a Layer inside a Layer', function ()
    {
        var below = zone('below');
        var outer = scene.add.layer();
        var inner = scene.add.layer();
        var inOuter = zone('inOuter');
        var inInner = zone('inInner');

        outer.add([ inner, inOuter ]);
        inner.add(inInner);

        var above = zone('above');

        expect(sort([ inInner, below, above, inOuter ])).toEqual([ 'above', 'inOuter', 'inInner', 'below' ]);
    });

    it('should sort a drop zone in a Container in a Layer', function ()
    {
        var below = zone('below');
        var layer = scene.add.layer();
        var container = scene.add.container();
        var inContainer = zone('inContainer');
        var inLayer = zone('inLayer');

        container.add(inContainer);
        layer.add([ container, inLayer ]);

        var above = zone('above');

        expect(sort([ inContainer, below, above, inLayer ])).toEqual([ 'above', 'inLayer', 'inContainer', 'below' ]);
    });

    it('should sort drop zones by depth in a Layer', function ()
    {
        var layer = scene.add.layer();
        var lower = zone('lower');
        var upper = zone('upper');

        layer.add([ upper, lower ]);

        upper.setDepth(1);

        expect(sort([ lower, upper ])).toEqual([ 'upper', 'lower' ]);
    });
});
