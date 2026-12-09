var EventEmitter = require('eventemitter3');
var Bodies = require('../../../../src/physics/matter-js/lib/factory/Bodies');
var Sleep = require('../../../../src/physics/matter-js/components/Sleep');

describe('Phaser.Physics.Matter.Components.Sleep', function ()
{
    var world;
    var gameObject;
    var starts;
    var ends;

    beforeEach(function ()
    {
        world = new EventEmitter();

        gameObject = {
            body: Bodies.rectangle(100, 100, 40, 20),
            world: world,
            setToSleep: Sleep.setToSleep,
            setAwake: Sleep.setAwake,
            setSleepEvents: Sleep.setSleepEvents,
            setSleepStartEvent: Sleep.setSleepStartEvent,
            setSleepEndEvent: Sleep.setSleepEndEvent
        };

        starts = 0;
        ends = 0;

        world.on('sleepstart', function () { starts++; });
        world.on('sleepend', function () { ends++; });
    });

    describe('setSleepStartEvent', function ()
    {
        it('should make the World emit sleepstart when the body goes to sleep', function ()
        {
            gameObject.setSleepStartEvent(true);

            gameObject.setToSleep();

            expect(starts).toBe(1);
        });

        it('should make the World emit sleepstart once, however many times it is called', function ()
        {
            gameObject.setSleepStartEvent(true);
            gameObject.setSleepStartEvent(true);
            gameObject.setSleepStartEvent(true);

            gameObject.setToSleep();

            expect(starts).toBe(1);
        });

        it('should stop the World emitting sleepstart when called with false', function ()
        {
            gameObject.setSleepStartEvent(true);
            gameObject.setSleepStartEvent(false);

            gameObject.setToSleep();

            expect(starts).toBe(0);
        });
    });

    describe('setSleepEndEvent', function ()
    {
        it('should make the World emit sleepend once, however many times it is called', function ()
        {
            gameObject.setSleepEndEvent(true);
            gameObject.setSleepEndEvent(true);

            gameObject.setToSleep();
            gameObject.setAwake();

            expect(ends).toBe(1);
        });

        it('should stop the World emitting sleepend when called with false', function ()
        {
            gameObject.setSleepEndEvent(true);
            gameObject.setSleepEndEvent(false);

            gameObject.setToSleep();
            gameObject.setAwake();

            expect(ends).toBe(0);
        });
    });

    describe('setSleepEvents', function ()
    {
        it('should make the World emit each event once, however many times it is called', function ()
        {
            gameObject.setSleepStartEvent(true);
            gameObject.setSleepEvents(true, true);
            gameObject.setSleepEvents(true, true);

            gameObject.setToSleep();
            gameObject.setAwake();

            expect(starts).toBe(1);
            expect(ends).toBe(1);
        });

        it('should return the Game Object', function ()
        {
            expect(gameObject.setSleepEvents(true, false)).toBe(gameObject);
        });
    });
});
