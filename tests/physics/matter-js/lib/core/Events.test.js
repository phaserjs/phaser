var Events = require('../../../../../src/physics/matter-js/lib/core/Events');

describe('Phaser.Physics.Matter.Matter.Events', function ()
{
    describe('off', function ()
    {
        it('should not throw if no events have been added to the object', function ()
        {
            var body = { events: null };

            expect(function ()
            {
                Events.off(body, 'sleepStart');
            }).not.toThrow();
        });

        it('should remove a callback that was added', function ()
        {
            var body = { events: null };
            var callback = vi.fn();

            Events.on(body, 'sleepStart', callback);
            Events.off(body, 'sleepStart', callback);
            Events.trigger(body, 'sleepStart');

            expect(callback).not.toHaveBeenCalled();
        });
    });
});
