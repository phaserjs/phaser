var helper = require('../../helper');

describe('Phaser.GameObjects.Container', function ()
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

    describe('remove', function ()
    {
        it('should remove the destroy listener it added to the child', function ()
        {
            var container = scene.add.container();
            var child = scene.add.image(0, 0, '__DEFAULT');
            var count = child.listenerCount('destroy');

            for (var i = 0; i < 5; i++)
            {
                container.add(child);
                container.remove(child);
            }

            expect(child.listenerCount('destroy')).toBe(count);
        });

        it('should not be told when a child it no longer holds is destroyed', function ()
        {
            var container = scene.add.container();
            var child = scene.add.image(0, 0, '__DEFAULT');

            container.add(child);
            container.remove(child);

            var calls = 0;

            child.removedFromScene = function ()
            {
                calls++;
            };

            child.destroy();

            expect(calls).toBe(0);
        });

        it('should still remove a child from the Container when it is destroyed', function ()
        {
            var container = scene.add.container();
            var child = scene.add.image(0, 0, '__DEFAULT');

            container.add(child);

            child.destroy();

            expect(container.list.length).toBe(0);
        });
    });
});
