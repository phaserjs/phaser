var helper = require('../../helper');

describe('Phaser.GameObjects.Text', function ()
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

    describe('setStyle', function ()
    {
        it('should set the padding, lineSpacing and letterSpacing in the style', function ()
        {
            var text = scene.add.text(0, 0, 'hi');

            expect(text.setStyle({ padding: { left: 10, top: 4 }, lineSpacing: 8, letterSpacing: 2 })).toBe(text);

            expect(text.padding.left).toBe(10);
            expect(text.padding.right).toBe(10);
            expect(text.padding.top).toBe(4);
            expect(text.padding.bottom).toBe(4);
            expect(text.lineSpacing).toBe(8);
            expect(text.letterSpacing).toBe(2);
        });

        it('should set them as the style given to the Text when it is made does', function ()
        {
            var style = { padding: 6, lineSpacing: 8, letterSpacing: 2 };
            var made = scene.add.text(0, 0, 'hi', style);
            var text = scene.add.text(0, 0, 'hi');

            text.setStyle(style);

            expect(text.padding).toEqual(made.padding);
            expect(text.lineSpacing).toBe(made.lineSpacing);
            expect(text.letterSpacing).toBe(made.letterSpacing);
            expect(text.width).toBe(made.width);
            expect(text.height).toBe(made.height);
        });

        it('should set them back to 0', function ()
        {
            var text = scene.add.text(0, 0, 'hi', { padding: 6, lineSpacing: 8, letterSpacing: 2 });

            text.setStyle({ padding: 0, lineSpacing: 0, letterSpacing: 0 });

            expect(text.padding.left).toBe(0);
            expect(text.padding.bottom).toBe(0);
            expect(text.lineSpacing).toBe(0);
            expect(text.letterSpacing).toBe(0);
        });

        it('should keep them if the style doesn\'t have them', function ()
        {
            var text = scene.add.text(0, 0, 'hi', { padding: 6, lineSpacing: 8, letterSpacing: 2 });

            text.setStyle({ color: '#ff0000' });

            expect(text.padding.left).toBe(6);
            expect(text.lineSpacing).toBe(8);
            expect(text.letterSpacing).toBe(2);
            expect(text.style.color).toBe('#ff0000');
        });
    });
});
