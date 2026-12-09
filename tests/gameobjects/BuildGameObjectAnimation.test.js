var BuildGameObjectAnimation = require('../../src/gameobjects/BuildGameObjectAnimation');

describe('Phaser.GameObjects.BuildGameObjectAnimation', function ()
{
    var sprite;

    beforeEach(function ()
    {
        sprite = {
            anims: {
                play: vi.fn(),
                playAfterDelay: vi.fn(),
                load: vi.fn()
            }
        };
    });

    describe('when anims is absent or null', function ()
    {
        it('should return the sprite unchanged when config has no anims property', function ()
        {
            var result = BuildGameObjectAnimation(sprite, {});

            expect(result).toBe(sprite);
            expect(sprite.anims.play).not.toHaveBeenCalled();
            expect(sprite.anims.load).not.toHaveBeenCalled();
        });

        it('should return the sprite unchanged when anims is explicitly null', function ()
        {
            var result = BuildGameObjectAnimation(sprite, { anims: null });

            expect(result).toBe(sprite);
            expect(sprite.anims.play).not.toHaveBeenCalled();
        });

        it('should return the sprite unchanged when config is an empty object', function ()
        {
            var result = BuildGameObjectAnimation(sprite, {});

            expect(result).toBe(sprite);
        });
    });

    describe('when anims is a string', function ()
    {
        it('should call sprite.anims.play with the animation key', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: 'walk' });

            expect(sprite.anims.play).toHaveBeenCalledWith('walk');
        });

        it('should return the sprite', function ()
        {
            var result = BuildGameObjectAnimation(sprite, { anims: 'run' });

            expect(result).toBe(sprite);
        });

        it('should not call load or playAfterDelay when anims is a string', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: 'jump' });

            expect(sprite.anims.load).not.toHaveBeenCalled();
            expect(sprite.anims.playAfterDelay).not.toHaveBeenCalled();
        });
    });

    describe('when anims is an object with a key', function ()
    {
        it('should only load the animation when play and delayedPlay are not set', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'walk' } });

            expect(sprite.anims.load).toHaveBeenCalledWith({ key: 'walk' });
            expect(sprite.anims.play).not.toHaveBeenCalled();
            expect(sprite.anims.playAfterDelay).not.toHaveBeenCalled();
        });

        it('should call anims.play when play is true', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'walk', play: true } });

            expect(sprite.anims.play).toHaveBeenCalledWith({ key: 'walk' });
            expect(sprite.anims.load).not.toHaveBeenCalled();
            expect(sprite.anims.playAfterDelay).not.toHaveBeenCalled();
        });

        it('should only pass on the keys it was given, so the others come from the animation', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'walk', play: true } });

            var callArg = sprite.anims.play.mock.calls[0][0];

            expect(Object.keys(callArg)).toEqual([ 'key' ]);
        });

        it('should pass on the keys it was given', function ()
        {
            BuildGameObjectAnimation(sprite, {
                anims: {
                    key: 'walk',
                    play: true,
                    delay: 100,
                    repeat: 3,
                    repeatDelay: 200,
                    yoyo: true,
                    startFrame: 2
                }
            });

            expect(sprite.anims.play).toHaveBeenCalledWith({
                key: 'walk',
                delay: 100,
                repeat: 3,
                repeatDelay: 200,
                yoyo: true,
                startFrame: 2
            });
        });

        it('should pass on every key of a PlayAnimationConfig', function ()
        {
            var config = {
                key: 'walk',
                frameRate: 30,
                duration: 2000,
                delay: 100,
                repeat: -1,
                repeatDelay: 250,
                yoyo: true,
                showBeforeDelay: true,
                showOnStart: true,
                hideOnComplete: true,
                skipMissedFrames: false,
                startFrame: 1,
                timeScale: 2,
                randomFrame: true
            };

            BuildGameObjectAnimation(sprite, { anims: config });

            expect(sprite.anims.load).toHaveBeenCalledWith(config);
        });

        it('should pass on false and 0 values', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'walk', yoyo: false, repeat: 0, startFrame: 0 } });

            expect(sprite.anims.load).toHaveBeenCalledWith({ key: 'walk', yoyo: false, repeat: 0, startFrame: 0 });
        });

        it('should not pass on play or delayedPlay', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'walk', play: true, delayedPlay: 500 } });

            var callArg = sprite.anims.play.mock.calls[0][0];

            expect(callArg.play).toBeUndefined();
            expect(callArg.delayedPlay).toBeUndefined();
        });

        it('should read function values', function ()
        {
            BuildGameObjectAnimation(sprite, {
                anims: {
                    key: 'walk',
                    repeat: function () { return 4; },
                    repeatDelay: function () { return 300; }
                }
            });

            expect(sprite.anims.load).toHaveBeenCalledWith({ key: 'walk', repeat: 4, repeatDelay: 300 });
        });

        it('should play an Animation given as the key', function ()
        {
            var animation = { key: 'walk', frames: [] };

            BuildGameObjectAnimation(sprite, { anims: { key: animation, play: true } });

            expect(sprite.anims.play.mock.calls[0][0].key).toBe(animation);
        });

        it('should call anims.playAfterDelay when delayedPlay is greater than zero', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'walk', delayedPlay: 500 } });

            expect(sprite.anims.playAfterDelay).toHaveBeenCalled();
            expect(sprite.anims.play).not.toHaveBeenCalled();
            expect(sprite.anims.load).not.toHaveBeenCalled();
        });

        it('should pass the play config and delay to playAfterDelay', function ()
        {
            BuildGameObjectAnimation(sprite, {
                anims: {
                    key: 'run',
                    delayedPlay: 300,
                    repeat: 2,
                    yoyo: true
                }
            });

            expect(sprite.anims.playAfterDelay).toHaveBeenCalledWith({ key: 'run', repeat: 2, yoyo: true }, 300);
        });

        it('should call a delayedPlay function for the delay', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'run', delayedPlay: function () { return 750; } } });

            expect(sprite.anims.playAfterDelay).toHaveBeenCalledWith({ key: 'run' }, 750);
        });

        it('should prefer play over delayedPlay when both are set', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'walk', play: true, delayedPlay: 500 } });

            expect(sprite.anims.play).toHaveBeenCalled();
            expect(sprite.anims.playAfterDelay).not.toHaveBeenCalled();
        });

        it('should call anims.playAfterDelay when play is false and delayedPlay is set', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'walk', play: false, delayedPlay: 500 } });

            expect(sprite.anims.playAfterDelay).toHaveBeenCalledWith({ key: 'walk' }, 500);
            expect(sprite.anims.play).not.toHaveBeenCalled();
            expect(sprite.anims.load).not.toHaveBeenCalled();
        });

        it('should call anims.load when play is false and delayedPlay is zero', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'idle', play: false, delayedPlay: 0 } });

            expect(sprite.anims.load).toHaveBeenCalledWith({ key: 'idle' });
            expect(sprite.anims.play).not.toHaveBeenCalled();
            expect(sprite.anims.playAfterDelay).not.toHaveBeenCalled();
        });

        it('should call anims.load when play is false', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: 'idle', play: false, repeat: 2 } });

            expect(sprite.anims.load).toHaveBeenCalledWith({ key: 'idle', repeat: 2 });
            expect(sprite.anims.play).not.toHaveBeenCalled();
        });

        it('should not call any anim method when key is absent from the object', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { delay: 100, repeat: 2 } });

            expect(sprite.anims.play).not.toHaveBeenCalled();
            expect(sprite.anims.load).not.toHaveBeenCalled();
            expect(sprite.anims.playAfterDelay).not.toHaveBeenCalled();
        });

        it('should not call any anim method when key is an empty string', function ()
        {
            BuildGameObjectAnimation(sprite, { anims: { key: '' } });

            expect(sprite.anims.play).not.toHaveBeenCalled();
            expect(sprite.anims.load).not.toHaveBeenCalled();
            expect(sprite.anims.playAfterDelay).not.toHaveBeenCalled();
        });

        it('should return the sprite', function ()
        {
            var result = BuildGameObjectAnimation(sprite, { anims: { key: 'walk', play: true } });

            expect(result).toBe(sprite);
        });
    });

    describe('return value', function ()
    {
        it('should always return the sprite object', function ()
        {
            expect(BuildGameObjectAnimation(sprite, {})).toBe(sprite);
            expect(BuildGameObjectAnimation(sprite, { anims: 'walk' })).toBe(sprite);
            expect(BuildGameObjectAnimation(sprite, { anims: { key: 'walk' } })).toBe(sprite);
        });
    });
});
