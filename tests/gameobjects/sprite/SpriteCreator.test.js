var helper = require('../../helper');

describe('SpriteCreator', function ()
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

    it('should register the sprite factory with GameObjectCreator', function ()
    {
        expect(typeof scene.make.sprite).toBe('function');
    });

    it('should register under the key "sprite"', function ()
    {
        var Phaser = helper.Phaser;

        expect(Phaser.GameObjects.GameObjectCreator.prototype.hasOwnProperty('sprite')).toBe(true);
    });

    it('should create a new Sprite instance', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', add: false });

        expect(sprite).toBeDefined();
        expect(sprite.type).toBe('Sprite');
    });

    it('should create a Sprite at position 0, 0 by default', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', add: false });

        expect(sprite.x).toBe(0);
        expect(sprite.y).toBe(0);
    });

    it('should use an empty config object when config is undefined', function ()
    {
        var sprite = scene.make.sprite(undefined, false);

        expect(sprite).toBeDefined();
        expect(sprite.type).toBe('Sprite');
    });

    it('should extract key from config', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', add: false });

        expect(sprite.texture.key).toBe('__DEFAULT');
    });

    it('should extract string frame from config', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', frame: 0, add: false });

        expect(sprite).toBeDefined();
        expect(sprite.type).toBe('Sprite');
    });

    it('should extract numeric frame from config', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', frame: 0, add: false });

        expect(sprite.frame).toBeDefined();
    });

    it('should use null key when key is not in config', function ()
    {
        var sprite = scene.make.sprite({ add: false });

        expect(sprite).toBeDefined();
        expect(sprite.type).toBe('Sprite');
    });

    it('should return a Sprite instance', function ()
    {
        var Phaser = helper.Phaser;
        var sprite = scene.make.sprite({ key: '__DEFAULT', add: false });

        expect(sprite instanceof Phaser.GameObjects.Sprite).toBe(true);
    });

    it('should add the sprite to the display list when addToScene is true', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT' }, true);

        expect(scene.sys.displayList.exists(sprite)).toBe(true);
    });

    it('should not add the sprite to the display list when addToScene is false', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT' }, false);

        expect(scene.sys.displayList.exists(sprite)).toBe(false);
    });

    it('should not add the sprite to the display list when config.add is false', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', add: false });

        expect(scene.sys.displayList.exists(sprite)).toBe(false);
    });

    it('should add the sprite to the display list when config.add is true', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', add: true });

        expect(scene.sys.displayList.exists(sprite)).toBe(true);
    });

    it('should override config.add with addToScene parameter when addToScene is true', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', add: false }, true);

        expect(scene.sys.displayList.exists(sprite)).toBe(true);
    });

    it('should override config.add with addToScene parameter when addToScene is false', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', add: true }, false);

        expect(scene.sys.displayList.exists(sprite)).toBe(false);
    });

    it('should not modify whether sprite is added when addToScene is undefined', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', add: false }, undefined);

        expect(scene.sys.displayList.exists(sprite)).toBe(false);
    });

    it('should pass animation config through BuildGameObjectAnimation', function ()
    {
        var sprite = scene.make.sprite({ key: '__DEFAULT', add: false });

        expect(sprite.anims).toBeDefined();
    });

    describe('with an anims object', function ()
    {
        beforeEach(function ()
        {
            scene.anims.create({
                key: 'walk',
                frames: [ { key: '__DEFAULT' }, { key: '__DEFAULT' }, { key: '__DEFAULT' }, { key: '__DEFAULT' } ],
                frameRate: 10,
                repeat: -1,
                yoyo: true,
                repeatDelay: 250,
                delay: 100
            });
        });

        afterEach(function ()
        {
            scene.anims.remove('walk');
        });

        it('should only load it, unless play is true', function ()
        {
            var sprite = scene.make.sprite({ key: '__DEFAULT', anims: { key: 'walk' } });

            expect(sprite.anims.isPlaying).toBe(false);
            expect(sprite.anims.currentAnim.key).toBe('walk');
        });

        it('should play it when play is true', function ()
        {
            var sprite = scene.make.sprite({ key: '__DEFAULT', anims: { key: 'walk', play: true } });

            expect(sprite.anims.isPlaying).toBe(true);
            expect(sprite.anims.currentAnim.key).toBe('walk');
        });

        it('should keep the repeat, yoyo and delays of the animation', function ()
        {
            var sprite = scene.make.sprite({ key: '__DEFAULT', anims: { key: 'walk', play: true } });

            expect(sprite.anims.repeat).toBe(-1);
            expect(sprite.anims.yoyo).toBe(true);
            expect(sprite.anims.repeatDelay).toBe(250);
            expect(sprite.anims.delay).toBe(100);
        });

        it('should match sprite.play with the same config', function ()
        {
            var config = { key: 'walk', frameRate: 30, timeScale: 2, repeat: 3 };

            var viaMake = scene.make.sprite({ key: '__DEFAULT', anims: config });
            var viaPlay = scene.add.sprite(0, 0, '__DEFAULT').play(config);

            expect(viaMake.anims.frameRate).toBe(30);
            expect(viaMake.anims.timeScale).toBe(2);
            expect(viaMake.anims.repeat).toBe(3);
            expect(viaMake.anims.frameRate).toBe(viaPlay.anims.frameRate);
            expect(viaMake.anims.timeScale).toBe(viaPlay.anims.timeScale);
            expect(viaMake.anims.yoyo).toBe(viaPlay.anims.yoyo);
            expect(viaMake.anims.repeatDelay).toBe(viaPlay.anims.repeatDelay);
        });

        it('should read random values', function ()
        {
            var sprite = scene.make.sprite({ key: '__DEFAULT', anims: { key: 'walk', repeat: { randInt: [ 2, 2 ] } } });

            expect(sprite.anims.repeat).toBe(2);
        });

        it('should set how long the animation plays for from a duration', function ()
        {
            var sprite = scene.make.sprite({ key: '__DEFAULT', anims: { key: 'walk', duration: 4000 } });

            expect(sprite.anims.duration).toBe(4000);
        });

        it('should load an Animation instance', function ()
        {
            var sprite = scene.make.sprite({ key: '__DEFAULT', anims: scene.anims.get('walk') });

            expect(sprite.anims.isPlaying).toBe(false);
            expect(sprite.anims.currentAnim.key).toBe('walk');
            expect(sprite.anims.repeat).toBe(-1);
            expect(sprite.anims.frameRate).toBe(10);
        });

        it('should only load the animation when play is false', function ()
        {
            var sprite = scene.make.sprite({ key: '__DEFAULT', anims: { key: 'walk', play: false } });

            expect(sprite.anims.isPlaying).toBe(false);
            expect(sprite.anims.currentAnim.key).toBe('walk');
            expect(sprite.anims.repeat).toBe(-1);
        });
    });

    it('should use the __DEFAULT texture when no key is given, as the Factory does', function ()
    {
        var sprite = scene.make.sprite({}, false);

        expect(sprite.texture.key).toBe('__DEFAULT');
    });
});
