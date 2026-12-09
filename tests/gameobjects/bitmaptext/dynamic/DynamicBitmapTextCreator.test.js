var GameObjectCreator = require('../../../../src/gameobjects/GameObjectCreator');
var helper = require('../../../helper');

describe('DynamicBitmapTextCreator', function ()
{
    it('should be importable', function ()
    {
        //  DynamicBitmapTextCreator registers itself onto GameObjectCreator as a side
        //  effect of being required.
        require('../../../../src/gameobjects/bitmaptext/dynamic/DynamicBitmapTextCreator');

        expect(typeof GameObjectCreator.prototype.dynamicBitmapText).toBe('function');
    });

    describe('making a DynamicBitmapText', function ()
    {
        var scene;

        beforeEach(async function ()
        {
            scene = await helper.createGame();

            scene.cache.bitmapFont.add('testFont', {
                data: { font: 'testFont', size: 16, lineHeight: 16, retroFont: false, chars: {} },
                texture: '__DEFAULT',
                frame: null
            });
        });

        afterEach(function ()
        {
            helper.destroyGame();
        });

        it('should show every line of an array of strings', function ()
        {
            //  Run it a few times, as one element was picked from the array at random
            for (var i = 0; i < 5; i++)
            {
                var text = scene.make.dynamicBitmapText({ font: 'testFont', text: [ 'AB', 'CD', 'EF' ] }, false);

                expect(text.text).toBe('AB\nCD\nEF');
            }
        });

        it('should show the same text as the Factory for an array of strings', function ()
        {
            var lines = [ 'line one', 'line two' ];

            var viaAdd = scene.add.dynamicBitmapText(0, 0, 'testFont', lines);
            var viaMake = scene.make.dynamicBitmapText({ font: 'testFont', text: lines }, false);

            expect(viaMake.text).toBe(viaAdd.text);
        });

        it('should still read a string', function ()
        {
            expect(scene.make.dynamicBitmapText({ font: 'testFont', text: 'HELLO' }, false).text).toBe('HELLO');
        });
    });
});
