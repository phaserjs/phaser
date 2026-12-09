var GameObjectCreator = require('../../../src/gameobjects/GameObjectCreator');
var helper = require('../../helper');

describe('TextCreator', function ()
{
    it('should be importable', function ()
    {
        require('../../../src/gameobjects/text/TextCreator');
    });

    it('should register a text creator on GameObjectCreator', function ()
    {
        require('../../../src/gameobjects/text/TextCreator');

        expect(typeof GameObjectCreator.prototype.text).toBe('function');
    });

    describe('making a Text', function ()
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

        it('should set the padding when the config has no style', function ()
        {
            var text = scene.make.text({ text: 'hello', padding: 4 }, false);

            expect(text.padding.left).toBe(4);
            expect(text.padding.top).toBe(4);
            expect(text.padding.right).toBe(4);
            expect(text.padding.bottom).toBe(4);
        });

        it('should set a padding object when the config has no style', function ()
        {
            var text = scene.make.text({ text: 'hello', padding: { x: 8, y: 4 } }, false);

            expect(text.padding.left).toBe(8);
            expect(text.padding.right).toBe(8);
            expect(text.padding.top).toBe(4);
            expect(text.padding.bottom).toBe(4);
        });

        it('should not change the style object it is given', function ()
        {
            var style = { color: '#ffffff' };

            var text = scene.make.text({ text: 'a', style: style, padding: { x: 8 } }, false);

            expect(text.padding.left).toBe(8);
            expect(Object.keys(style)).toEqual([ 'color' ]);
        });

        it('should not give the padding of one Text to the next made with the same style', function ()
        {
            var style = { color: '#ffffff' };

            scene.make.text({ text: 'a', style: style, padding: 10 }, false);

            var text = scene.make.text({ text: 'b', style: style }, false);

            expect(text.padding.left).toBe(0);
            expect(text.padding.top).toBe(0);
        });

        it('should use the padding of the config over the padding of the style', function ()
        {
            var text = scene.make.text({ text: 'a', style: { padding: 2 }, padding: 10 }, false);

            expect(text.padding.left).toBe(10);
            expect(text.padding.bottom).toBe(10);
        });

        it('should use the padding of the style when the config has none', function ()
        {
            var text = scene.make.text({ text: 'a', style: { padding: 6 } }, false);

            expect(text.padding.left).toBe(6);
        });

        it('should show every line of an array of strings', function ()
        {
            //  Run it a few times, as one element was picked from the array at random
            for (var i = 0; i < 5; i++)
            {
                var text = scene.make.text({ text: [ 'one', 'two', 'three' ] }, false);

                expect(text.text).toBe('one\ntwo\nthree');
            }
        });

        it('should show the same text as the Factory for an array of strings', function ()
        {
            var lines = [ 'line one', 'line two' ];

            expect(scene.make.text({ text: lines }, false).text).toBe(scene.add.text(0, 0, lines).text);
        });

        it('should still call a function given as the text', function ()
        {
            var text = scene.make.text({ text: function () { return 'from a function'; } }, false);

            expect(text.text).toBe('from a function');
        });

        it('should set the resolution of the style from the resolution of the config', function ()
        {
            var text = scene.make.text({ text: 'hello', resolution: 2 }, false);

            expect(text.style.resolution).toBe(2);
        });

        it('should keep the resolution of the style when the config has none', function ()
        {
            var text = scene.make.text({ text: 'hello', style: { resolution: 3 } }, false);

            expect(text.style.resolution).toBe(3);
        });

        it('should set autoRound from the config', function ()
        {
            expect(scene.make.text({ text: 'a' }, false).autoRound).toBe(true);
            expect(scene.make.text({ text: 'a', autoRound: false }, false).autoRound).toBe(false);
        });
    });
});
