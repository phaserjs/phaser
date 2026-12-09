var PathFollower = require('../../../src/gameobjects/pathfollower/PathFollower');
var helper = require('../../helper');

//  Steps the Tween Manager on by about the given time, in ms, as a game frame would

function stepTweens (scene, delta)
{
    scene.tweens.startTime -= delta;
    scene.tweens.tick();
}

describe('PathFollower', function ()
{
    it('should be importable', function ()
    {
        expect(PathFollower).toBeDefined();
    });

    it('should expose a preUpdate method on its prototype', function ()
    {
        expect(typeof PathFollower.prototype.preUpdate).toBe('function');
    });

    describe('preUpdate', function ()
    {
        it('should call anims.update with time and delta', function ()
        {
            var animsUpdateSpy = vi.fn();
            var pathUpdateSpy = vi.fn();

            var mockContext = {
                anims: {
                    update: animsUpdateSpy
                },
                pathUpdate: pathUpdateSpy
            };

            PathFollower.prototype.preUpdate.call(mockContext, 1000, 16);

            expect(animsUpdateSpy).toHaveBeenCalledOnce();
            expect(animsUpdateSpy).toHaveBeenCalledWith(1000, 16);
        });

        it('should call pathUpdate with time', function ()
        {
            var animsUpdateSpy = vi.fn();
            var pathUpdateSpy = vi.fn();

            var mockContext = {
                anims: {
                    update: animsUpdateSpy
                },
                pathUpdate: pathUpdateSpy
            };

            PathFollower.prototype.preUpdate.call(mockContext, 1000, 16);

            expect(pathUpdateSpy).toHaveBeenCalledOnce();
            expect(pathUpdateSpy).toHaveBeenCalledWith(1000);
        });

        it('should call anims.update before pathUpdate', function ()
        {
            var callOrder = [];

            var mockContext = {
                anims: {
                    update: function () { callOrder.push('anims'); }
                },
                pathUpdate: function () { callOrder.push('pathUpdate'); }
            };

            PathFollower.prototype.preUpdate.call(mockContext, 500, 8);

            expect(callOrder[0]).toBe('anims');
            expect(callOrder[1]).toBe('pathUpdate');
        });

        it('should pass delta only to anims.update, not to pathUpdate', function ()
        {
            var animsArgs = null;
            var pathUpdateArgs = null;

            var mockContext = {
                anims: {
                    update: function (time, delta)
                    {
                        animsArgs = { time: time, delta: delta };
                    }
                },
                pathUpdate: function (time)
                {
                    pathUpdateArgs = { time: time };
                }
            };

            PathFollower.prototype.preUpdate.call(mockContext, 2000, 32);

            expect(animsArgs.time).toBe(2000);
            expect(animsArgs.delta).toBe(32);
            expect(pathUpdateArgs.time).toBe(2000);
        });

        it('should work with zero time and delta values', function ()
        {
            var animsUpdateSpy = vi.fn();
            var pathUpdateSpy = vi.fn();

            var mockContext = {
                anims: {
                    update: animsUpdateSpy
                },
                pathUpdate: pathUpdateSpy
            };

            PathFollower.prototype.preUpdate.call(mockContext, 0, 0);

            expect(animsUpdateSpy).toHaveBeenCalledWith(0, 0);
            expect(pathUpdateSpy).toHaveBeenCalledWith(0);
        });

        it('should work with large time and delta values', function ()
        {
            var animsUpdateSpy = vi.fn();
            var pathUpdateSpy = vi.fn();

            var mockContext = {
                anims: {
                    update: animsUpdateSpy
                },
                pathUpdate: pathUpdateSpy
            };

            PathFollower.prototype.preUpdate.call(mockContext, 9999999, 1000);

            expect(animsUpdateSpy).toHaveBeenCalledWith(9999999, 1000);
            expect(pathUpdateSpy).toHaveBeenCalledWith(9999999);
        });

        it('should work with floating point time and delta values', function ()
        {
            var animsUpdateSpy = vi.fn();
            var pathUpdateSpy = vi.fn();

            var mockContext = {
                anims: {
                    update: animsUpdateSpy
                },
                pathUpdate: pathUpdateSpy
            };

            PathFollower.prototype.preUpdate.call(mockContext, 1234.567, 16.667);

            expect(animsUpdateSpy).toHaveBeenCalledWith(1234.567, 16.667);
            expect(pathUpdateSpy).toHaveBeenCalledWith(1234.567);
        });
    });
});

describe('PathFollower, in a Scene', function ()
{
    var scene;
    var path;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        path = scene.add.path(100, 100).lineTo(200, 100);
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should leave only its current path tween in the Tween Manager when it follows again', function ()
    {
        var follower = scene.add.follower(path, 0, 0, '__DEFAULT');

        for (var i = 0; i < 5; i++)
        {
            follower.startFollow(1000);
        }

        var tweens = scene.tweens.getTweens();

        expect(tweens.length).toBe(1);
        expect(tweens[0]).toBe(follower.pathTween);
    });

    it('should remove a finished path tween from the Tween Manager when it follows again', function ()
    {
        var follower = scene.add.follower(path, 0, 0, '__DEFAULT');

        follower.startFollow(100);

        var tween = follower.pathTween;

        stepTweens(scene, 50);
        stepTweens(scene, 1000);

        expect(tween.isFinished()).toBe(true);

        follower.startFollow(100);

        expect(scene.tweens.getTweens()).toEqual([ follower.pathTween ]);
        expect(tween.isDestroyed()).toBe(true);
    });

    it('should remove a stopped path tween from the Tween Manager when it follows again', function ()
    {
        var follower = scene.add.follower(path, 0, 0, '__DEFAULT');

        follower.startFollow(1000);
        follower.stopFollow();

        stepTweens(scene, 50);

        follower.startFollow(1000);

        expect(scene.tweens.getTweens()).toEqual([ follower.pathTween ]);
    });

    it('should follow again from the onComplete callback of its path tween', function ()
    {
        var follower = scene.add.follower(path, 0, 0, '__DEFAULT');
        var follows = 0;

        var config = {
            duration: 100,
            onComplete: function ()
            {
                if (follows < 2)
                {
                    follows++;

                    follower.startFollow(config);
                }
            }
        };

        follower.startFollow(config);

        for (var i = 0; i < 6; i++)
        {
            stepTweens(scene, 1000);
        }

        expect(follows).toBe(2);
        expect(scene.tweens.getTweens()).toEqual([ follower.pathTween ]);
    });

    it('should remove its path tween from the Tween Manager when it is destroyed', function ()
    {
        var follower = scene.add.follower(path, 0, 0, '__DEFAULT');

        follower.startFollow({ duration: 1000, repeat: -1 });

        var tween = follower.pathTween;

        stepTweens(scene, 50);

        follower.destroy();

        expect(scene.tweens.getTweens().length).toBe(0);
        expect(tween.isDestroyed()).toBe(true);
        expect(follower.pathTween).toBeNull();
    });

    it('should remove its path tween from the Tween Manager when it is destroyed during an update of the Tween Manager', function ()
    {
        var follower = scene.add.follower(path, 0, 0, '__DEFAULT');

        follower.startFollow({ duration: 1000, repeat: -1 });

        var tween = follower.pathTween;

        scene.tweens.addCounter({
            duration: 10,
            onComplete: function ()
            {
                follower.destroy();
            }
        });

        stepTweens(scene, 50);
        stepTweens(scene, 50);
        stepTweens(scene, 50);

        expect(scene.tweens.getTweens().length).toBe(0);
        expect(tween.isDestroyed()).toBe(true);
    });
});
