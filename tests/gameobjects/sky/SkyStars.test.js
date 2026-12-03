var helper = require('../../helper');
var Sky = require('../../../src/gameobjects/sky/Sky');
var SkyStars = require('../../../src/gameobjects/sky/SkyStars');

describe('Phaser.GameObjects.SkyStars', function ()
{
    var scene;
    var sky;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        //  A Sky needs the WebGL Renderer, so this one has only what its stars use
        sky = Object.create(Sky.prototype);
        sky.scene = scene;
        sky.stars = [];
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should have sensible defaults', function ()
    {
        var stars = new SkyStars(sky);

        expect(stars.sky).toBe(sky);
        expect(stars.visible).toBe(true);
        expect(stars.count).toBe(200);
        expect(stars.layers).toBe(3);
        expect(stars.color).toBe(0xffffff);
        expect(stars.farColor).toBe(0xffffff);
        expect(stars.alpha).toBe(1);
        expect(stars.farAlpha).toBe(0.3);
        expect(stars.size).toBe(1);
        expect(stars.farSize).toBe(1);
        expect(stars.speedX).toBe(0);
        expect(stars.speedY).toBe(0);
        expect(stars.speedZ).toBe(0.25);
        expect(stars.farSpeed).toBe(0.25);
        expect(stars.scrollX).toBe(0);
        expect(stars.scrollY).toBe(0);
        expect(stars.scrollZ).toBe(0);
        expect(stars.cameraFactorX).toBe(0.5);
        expect(stars.cameraFactorY).toBe(0.5);
        expect(stars.is3D).toBe(false);
        expect(stars.originX).toBe(0.5);
        expect(stars.originY).toBe(0.5);
    });

    it('should draw with the white texture by default', function ()
    {
        var stars = new SkyStars(sky);

        expect(stars.frame).toBe(scene.textures.getFrame('__WHITE'));
    });

    it('should read its settings from the config', function ()
    {
        var stars = new SkyStars(sky, {
            count: 50,
            layers: 5,
            seed: 12,
            color: '#ff0000',
            farColor: 0x0000ff,
            alpha: 0.8,
            farAlpha: 0.1,
            size: 4,
            farSize: 2,
            speedX: 10,
            speedY: -20,
            speedZ: 2,
            farSpeed: 0.5,
            scrollX: 100,
            scrollY: 200,
            cameraFactorX: 0.1,
            cameraFactorY: 0.9,
            is3D: true,
            originX: 0.25,
            originY: 0.75,
            visible: false
        });

        expect(stars.count).toBe(50);
        expect(stars.layers).toBe(5);
        expect(stars.seed).toBe(12);
        expect(stars.color).toBe(0xff0000);
        expect(stars.farColor).toBe(0x0000ff);
        expect(stars.alpha).toBe(0.8);
        expect(stars.farAlpha).toBe(0.1);
        expect(stars.size).toBe(4);
        expect(stars.farSize).toBe(2);
        expect(stars.speedX).toBe(10);
        expect(stars.speedY).toBe(-20);
        expect(stars.speedZ).toBe(2);
        expect(stars.farSpeed).toBe(0.5);
        expect(stars.scrollX).toBe(100);
        expect(stars.scrollY).toBe(200);
        expect(stars.cameraFactorX).toBe(0.1);
        expect(stars.cameraFactorY).toBe(0.9);
        expect(stars.is3D).toBe(true);
        expect(stars.originX).toBe(0.25);
        expect(stars.originY).toBe(0.75);
        expect(stars.visible).toBe(false);
    });

    it('should use cameraFactor for both axes', function ()
    {
        var stars = new SkyStars(sky, { cameraFactor: 0 });

        expect(stars.cameraFactorX).toBe(0);
        expect(stars.cameraFactorY).toBe(0);

        stars = new SkyStars(sky, { cameraFactor: 1, cameraFactorY: 0.2 });

        expect(stars.cameraFactorX).toBe(1);
        expect(stars.cameraFactorY).toBe(0.2);
    });

    it('should give the furthest stars the color and size of the nearest by default', function ()
    {
        var stars = new SkyStars(sky, { color: 0x00ff00, size: 3 });

        expect(stars.farColor).toBe(0x00ff00);
        expect(stars.farSize).toBe(3);
    });

    it('should be as wide as its texture frame by default', function ()
    {
        var stars = new SkyStars(sky, { key: '__DEFAULT' });

        expect(stars.frame).toBe(scene.textures.getFrame('__DEFAULT'));
        expect(stars.size).toBe(32);
        expect(stars.farSize).toBe(32);
    });

    it('should keep a size given with a texture', function ()
    {
        var stars = new SkyStars(sky, { key: '__DEFAULT', size: 8, farSize: 4 });

        expect(stars.size).toBe(8);
        expect(stars.farSize).toBe(4);
    });

    it('should use the number of stars already in the Sky as its seed', function ()
    {
        var first = new SkyStars(sky);

        sky.stars.push(first);

        var second = new SkyStars(sky);

        expect(first.seed).toBe(0);
        expect(second.seed).toBe(1);
    });

    it('should set its colors', function ()
    {
        var stars = new SkyStars(sky);

        expect(stars.setColor('#ff8800', 'rgb(0, 0, 255)')).toBe(stars);
        expect(stars.color).toBe(0xff8800);
        expect(stars.farColor).toBe(0x0000ff);

        stars.setColor(0x123456);

        expect(stars.color).toBe(0x123456);
        expect(stars.farColor).toBe(0x123456);
    });

    it('should set its sizes', function ()
    {
        var stars = new SkyStars(sky);

        expect(stars.setSize(6, 2)).toBe(stars);
        expect(stars.size).toBe(6);
        expect(stars.farSize).toBe(2);

        stars.setSize(5);

        expect(stars.size).toBe(5);
        expect(stars.farSize).toBe(5);
    });

    it('should set its speed', function ()
    {
        var stars = new SkyStars(sky);

        expect(stars.setSpeed(30, -40)).toBe(stars);
        expect(stars.speedX).toBe(30);
        expect(stars.speedY).toBe(-40);

        stars.setSpeed();

        expect(stars.speedX).toBe(0);
        expect(stars.speedY).toBe(0);
    });

    it('should set its texture, and go back to a pixel', function ()
    {
        var stars = new SkyStars(sky);

        expect(stars.setTexture('__DEFAULT')).toBe(stars);
        expect(stars.frame).toBe(scene.textures.getFrame('__DEFAULT'));

        //  The size is left alone
        expect(stars.size).toBe(1);

        stars.setTexture();

        expect(stars.frame).toBe(scene.textures.getFrame('__WHITE'));
    });

    it('should use the missing texture for a key which does not exist', function ()
    {
        var stars = new SkyStars(sky, { key: 'nope' });

        expect(stars.frame).toBe(scene.textures.getFrame('__MISSING'));
    });

    it('should scroll the other way to its speed', function ()
    {
        var stars = new SkyStars(sky, { speedX: 100, speedY: -50 });

        stars.update(500);

        //  Moving right at 100 pixels a second, as a Camera scrolling left would show
        expect(stars.scrollX).toBe(-50);
        expect(stars.scrollY).toBe(25);
    });

    it('should not scroll with no speed', function ()
    {
        var stars = new SkyStars(sky, { scrollX: 10, scrollY: 20 });

        stars.update(1000);

        expect(stars.scrollX).toBe(10);
        expect(stars.scrollY).toBe(20);
        expect(stars.scrollZ).toBe(0);
    });

    it('should only travel in 3D when it is 3D', function ()
    {
        var stars = new SkyStars(sky, { speedZ: 0.5 });

        stars.update(1000);

        expect(stars.scrollZ).toBe(0);

        stars.is3D = true;
        stars.update(1000);

        expect(stars.scrollZ).toBeCloseTo(0.5);
    });

    it('should wrap how far 3D stars have travelled', function ()
    {
        var stars = new SkyStars(sky, { is3D: true, speedZ: 0.75 });

        stars.update(1000);
        stars.update(1000);

        expect(stars.scrollZ).toBeCloseTo(0.5);

        //  And backwards
        stars.speedZ = -1;
        stars.update(750);

        expect(stars.scrollZ).toBeCloseTo(0.75);
    });

    it('should remove itself from its Sky when destroyed', function ()
    {
        var first = new SkyStars(sky);
        var second = new SkyStars(sky);

        sky.stars.push(first, second);

        first.destroy();

        expect(sky.stars).toEqual([ second ]);
        expect(first.sky).toBeNull();
        expect(first.frame).toBeNull();

        //  A second call does nothing
        first.destroy();

        expect(sky.stars).toEqual([ second ]);
    });
});
