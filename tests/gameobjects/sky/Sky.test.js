var helper = require('../../helper');
var Sky = require('../../../src/gameobjects/sky/Sky');
var SkyPresets = require('../../../src/gameobjects/sky/SkyPresets');
var SkyStars = require('../../../src/gameobjects/sky/SkyStars');

describe('Phaser.GameObjects.Sky', function ()
{
    var scene;
    var sky;
    var glTexture;

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        glTexture = { update: vi.fn(), wrapS: 1, wrapT: 2, minFilter: 3, magFilter: 4, format: 5 };

        //  A Sky needs the WebGL Renderer, which the tests don't have.
        //  So this one is made without its constructor, and given a texture to hold its colors.
        sky = Object.create(Sky.prototype);
        sky.scene = scene;
        sky.width = 800;
        sky.height = 600;
        sky.bandHeight = 16;
        sky.gradientHeight = 0;
        sky.scrollY = 0;
        sky.scrollSpeed = 0;
        sky.cameraFactor = 0;
        sky.stops = [];
        sky.stars = [];
        sky.starsNode = {};
        sky.textures = [ { source: [ { glTexture: glTexture } ] } ];
        sky._ramp = new Uint8Array(1024);
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should have the presets', function ()
    {
        expect(Sky.Presets).toBe(SkyPresets);
        expect(Sky.Presets.sunset.length).toBeGreaterThan(1);
    });

    it('should set its colors, and send them to its texture', function ()
    {
        expect(sky.setColors([ 0xff0000, 0x0000ff ])).toBe(sky);

        expect(sky.stops.length).toBe(2);
        expect(sky.stops[0].r).toBe(255);
        expect(sky.stops[1].b).toBe(255);

        expect(glTexture.update).toHaveBeenCalledOnce();

        var args = glTexture.update.mock.calls[0];

        expect(args[0]).toBe(sky._ramp);
        expect(args[1]).toBe(256);
        expect(args[2]).toBe(1);

        //  The first and last pixels are the first and last colors
        expect(Array.from(sky._ramp.subarray(0, 4))).toEqual([ 255, 0, 0, 255 ]);
        expect(Array.from(sky._ramp.subarray(1020, 1024))).toEqual([ 0, 0, 255, 255 ]);
    });

    it('should set its colors from a preset', function ()
    {
        sky.setColors('night');

        expect(sky.stops.length).toBe(SkyPresets.night.length);
    });

    it('should use a preset added by the user', function ()
    {
        SkyPresets.test = [ 0x010203, 0x040506 ];

        sky.setColors('test');

        delete SkyPresets.test;

        expect(sky.stops[0].r).toBe(1);
        expect(sky.stops[1].b).toBe(6);
    });

    it('should set the band height', function ()
    {
        expect(sky.setBandHeight(32)).toBe(sky);
        expect(sky.bandHeight).toBe(32);

        sky.setBandHeight(0);

        expect(sky.bandHeight).toBe(0);

        sky.setBandHeight();

        expect(sky.bandHeight).toBe(16);
    });

    it('should set the band height from a number of bands', function ()
    {
        expect(sky.setBands(8)).toBe(sky);
        expect(sky.bandHeight).toBe(75);
    });

    it('should count the bands over the gradient height when it has one', function ()
    {
        sky.gradientHeight = 2400;
        sky.setBands(8);

        expect(sky.bandHeight).toBe(300);
    });

    it('should never have less than one band', function ()
    {
        sky.setBands(0);

        expect(sky.bandHeight).toBe(600);
    });

    it('should set the gradient height, and leave the camera factor alone', function ()
    {
        sky.cameraFactor = 0.5;

        expect(sky.setGradientHeight(2400)).toBe(sky);
        expect(sky.gradientHeight).toBe(2400);
        expect(sky.cameraFactor).toBe(0.5);

        sky.setGradientHeight();

        expect(sky.gradientHeight).toBe(0);
        expect(sky.cameraFactor).toBe(0.5);
    });

    it('should set the gradient height and the camera factor', function ()
    {
        sky.setGradientHeight(3000, 1);

        expect(sky.gradientHeight).toBe(3000);
        expect(sky.cameraFactor).toBe(1);

        sky.setGradientHeight(3000, 0);

        expect(sky.cameraFactor).toBe(0);
    });

    it('should set the scroll, and leave the speed alone', function ()
    {
        sky.scrollSpeed = 20;

        expect(sky.setScrollY(150)).toBe(sky);
        expect(sky.scrollY).toBe(150);
        expect(sky.scrollSpeed).toBe(20);

        sky.setScrollY();

        expect(sky.scrollY).toBe(0);
    });

    it('should set the scroll and the speed', function ()
    {
        sky.setScrollY(10, -60);

        expect(sky.scrollY).toBe(10);
        expect(sky.scrollSpeed).toBe(-60);
    });

    it('should add stars, and return them', function ()
    {
        var stars = sky.addStars({ count: 10 });

        expect(stars).toBeInstanceOf(SkyStars);
        expect(stars.sky).toBe(sky);
        expect(stars.count).toBe(10);
        expect(sky.stars).toEqual([ stars ]);
    });

    it('should give each set of stars a different seed', function ()
    {
        var first = sky.addStars();
        var second = sky.addStars();

        expect(sky.stars.length).toBe(2);
        expect(first.seed).not.toBe(second.seed);
    });

    it('should remove all of its stars', function ()
    {
        var first = sky.addStars();

        sky.addStars();

        expect(sky.removeStars()).toBe(sky);
        expect(sky.stars.length).toBe(0);
        expect(first.sky).toBeNull();
    });

    it('should scroll its colors by its speed', function ()
    {
        sky.scrollSpeed = 100;

        sky.preUpdate(0, 250);

        expect(sky.scrollY).toBe(25);

        sky.scrollSpeed = -40;

        sky.preUpdate(250, 500);

        expect(sky.scrollY).toBe(5);
    });

    it('should not scroll its colors with no speed', function ()
    {
        sky.scrollY = 12;

        sky.preUpdate(0, 1000);

        expect(sky.scrollY).toBe(12);
    });

    it('should move its stars as it updates', function ()
    {
        var stars = sky.addStars({ speedX: 10, speedY: 20 });

        sky.preUpdate(0, 1000);

        expect(stars.scrollX).toBe(-10);
        expect(stars.scrollY).toBe(-20);
    });
});
