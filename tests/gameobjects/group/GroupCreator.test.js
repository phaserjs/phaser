var GroupCreator = require('../../../src/gameobjects/group/GroupCreator');
var helper = require('../../helper');

describe('GroupCreator', function ()
{
    it('should be importable', function ()
    {
        expect(GroupCreator).toBeDefined();
    });

    describe('making a Group', function ()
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

        it('should add the Group to the Update List, as the Factory does', function ()
        {
            var viaAdd = scene.add.group();
            var viaMake = scene.make.group({});

            var updateList = scene.sys.updateList;

            expect(updateList.isPending(viaAdd) || updateList.isActive(viaAdd)).toBe(true);
            expect(updateList.isPending(viaMake) || updateList.isActive(viaMake)).toBe(true);
        });

        it('should call update on its children each step when runChildUpdate is set', function ()
        {
            var viaAdd = scene.add.group({ runChildUpdate: true });
            var viaMake = scene.make.group({ runChildUpdate: true });

            var a = scene.add.image(0, 0, '__DEFAULT');
            var b = scene.add.image(0, 0, '__DEFAULT');

            a.update = vi.fn();
            b.update = vi.fn();

            viaAdd.add(a);
            viaMake.add(b);

            for (var i = 1; i <= 3; i++)
            {
                scene.sys.step(i * 16, 16);
            }

            expect(a.update).toHaveBeenCalledTimes(3);
            expect(b.update).toHaveBeenCalledTimes(3);
        });

        it('should still create the members of its config', function ()
        {
            var group = scene.make.group({ key: '__DEFAULT', quantity: 3 });

            expect(group.getLength()).toBe(3);
        });
    });
});
