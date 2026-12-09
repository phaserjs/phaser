var helper = require('../../helper');

describe('Phaser.GameObjects.Rope', function ()
{
    var scene;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        var texture = scene.textures.get('__DEFAULT');

        texture.add('a', 0, 0, 0, 8, 8);
        texture.add('b', 0, 8, 0, 8, 8);
        texture.add('c', 0, 16, 0, 8, 8);
        texture.add('d', 0, 24, 0, 8, 8);

        scene.anims.create({
            key: 'wave',
            frames: [
                { key: '__DEFAULT', frame: 'a' },
                { key: '__DEFAULT', frame: 'b' },
                { key: '__DEFAULT', frame: 'c' },
                { key: '__DEFAULT', frame: 'd' }
            ],
            frameRate: 10
        });
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    describe('play', function ()
    {
        it('should play the animation from its first frame', function ()
        {
            var rope = scene.add.rope(0, 0, '__DEFAULT', 'a');

            expect(rope.play('wave')).toBe(rope);

            expect(rope.anims.isPlaying).toBe(true);
            expect(rope.anims.currentFrame.textureFrame).toBe('a');
        });

        it('should play the animation from the given frame index', function ()
        {
            var rope = scene.add.rope(0, 0, '__DEFAULT', 'a');

            rope.play('wave', false, 2);

            expect(rope.anims.isPlaying).toBe(true);
            expect(rope.anims.currentFrame.textureFrame).toBe('c');
        });

        it('should ignore the call if the animation is already playing and ignoreIfPlaying is set', function ()
        {
            var rope = scene.add.rope(0, 0, '__DEFAULT', 'a');

            rope.play('wave');
            rope.anims.nextFrame();

            rope.play('wave', true, 3);

            expect(rope.anims.currentFrame.textureFrame).toBe('b');
        });
    });
});
