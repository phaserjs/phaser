var helper = require('../helper');

describe('Phaser.Input.InputPlugin with interactive Game Objects', function ()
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

    describe('removeInteractive then setInteractive in the same frame', function ()
    {
        it('should keep the new Interactive Object after the next update', function ()
        {
            var sprite = scene.add.sprite(100, 100, '__DEFAULT').setInteractive();

            scene.sys.step(0, 16);

            var circle = new Phaser.Geom.Circle(16, 16, 16);

            sprite.removeInteractive();
            sprite.setInteractive(circle, Phaser.Geom.Circle.Contains);

            scene.sys.step(16, 16);

            expect(sprite.input).not.toBeNull();
            expect(sprite.input.enabled).toBe(true);
            expect(sprite.input.hitArea).toBe(circle);
            expect(sprite.input.hitAreaCallback).toBe(Phaser.Geom.Circle.Contains);
        });

        it('should keep the new Interactive Object if it was never updated', function ()
        {
            var sprite = scene.add.sprite(100, 100, '__DEFAULT').setInteractive();
            var circle = new Phaser.Geom.Circle(16, 16, 16);

            sprite.removeInteractive();
            sprite.setInteractive(circle, Phaser.Geom.Circle.Contains);

            scene.sys.step(0, 16);

            expect(sprite.input).not.toBeNull();
            expect(sprite.input.hitArea).toBe(circle);
        });

        it('should still remove the Interactive Object if setInteractive isn\'t called again', function ()
        {
            var sprite = scene.add.sprite(100, 100, '__DEFAULT').setInteractive();

            scene.sys.step(0, 16);

            sprite.removeInteractive();

            scene.sys.step(16, 16);

            expect(sprite.input).toBeUndefined();
            expect(scene.input._list).not.toContain(sprite);
        });
    });
});
