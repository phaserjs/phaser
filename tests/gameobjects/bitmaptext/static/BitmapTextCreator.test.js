var GameObjectCreator = require('../../../../src/gameobjects/GameObjectCreator');
var helper = require('../../../helper');

describe('BitmapTextCreator', function ()
{
    it('should be importable', function ()
    {
        require('../../../../src/gameobjects/bitmaptext/static/BitmapTextCreator');
    });

    it('should register bitmapText on GameObjectCreator', function ()
    {
        require('../../../../src/gameobjects/bitmaptext/static/BitmapTextCreator');

        expect(typeof GameObjectCreator.register).toBe('function');
    });

    describe('making a BitmapText', function ()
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
                var text = scene.make.bitmapText({ font: 'testFont', text: [ 'AB', 'CD', 'EF' ] }, false);

                expect(text.text).toBe('AB\nCD\nEF');
            }
        });

        it('should show the same text as the Factory for an array of strings', function ()
        {
            var lines = [ 'line one', 'line two' ];

            var viaAdd = scene.add.bitmapText(0, 0, 'testFont', lines);
            var viaMake = scene.make.bitmapText({ font: 'testFont', text: lines }, false);

            expect(viaMake.text).toBe(viaAdd.text);
        });

        it('should still read a string', function ()
        {
            expect(scene.make.bitmapText({ font: 'testFont', text: 'HELLO' }, false).text).toBe('HELLO');
        });

        it('should still call a function given as the text', function ()
        {
            var text = scene.make.bitmapText({ font: 'testFont', text: function () { return 'FN'; } }, false);

            expect(text.text).toBe('FN');
        });
    });
});
