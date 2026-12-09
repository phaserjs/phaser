var EventEmitter = require('eventemitter3');
var PointerConstraint = require('../../../src/physics/matter-js/PointerConstraint');

describe('Phaser.Physics.Matter.PointerConstraint', function ()
{
    var scene;
    var world;

    beforeEach(function ()
    {
        scene = { sys: { input: new EventEmitter() } };

        world = new EventEmitter();
        world.removeConstraint = function () {};
    });

    describe('destroy', function ()
    {
        it('should remove its own listeners', function ()
        {
            var constraint = new PointerConstraint(scene, world);

            constraint.destroy();

            expect(world.listenerCount('beforeupdate')).toBe(0);
            expect(scene.sys.input.listenerCount('pointerdown')).toBe(0);
            expect(scene.sys.input.listenerCount('pointerup')).toBe(0);
        });

        it('should leave the update listener of another Pointer Constraint', function ()
        {
            var first = new PointerConstraint(scene, world);
            var second = new PointerConstraint(scene, world);

            first.destroy();

            expect(world.listenerCount('beforeupdate')).toBe(1);
            expect(scene.sys.input.listenerCount('pointerdown')).toBe(1);

            second.destroy();

            expect(world.listenerCount('beforeupdate')).toBe(0);
        });
    });
});
