var Light3D = require('../../../src/gameobjects/world3d/Light3D');

describe('Phaser.GameObjects.Light3D', function ()
{
    describe('constructor', function ()
    {
        it('should have default values', function ()
        {
            var light = new Light3D();

            expect(light.x).toBe(0);
            expect(light.y).toBe(0);
            expect(light.z).toBe(0);
            expect(light.radius).toBe(10);
            expect(light.color).toBe(0xffffff);
            expect(light.intensity).toBe(1);
            expect(light.visible).toBe(true);
        });

        it('should take the values it is given', function ()
        {
            var light = new Light3D(1, 2, 3, 4, 0xff0000, 0.5);

            expect(light.x).toBe(1);
            expect(light.y).toBe(2);
            expect(light.z).toBe(3);
            expect(light.radius).toBe(4);
            expect(light.color).toBe(0xff0000);
            expect(light.intensity).toBe(0.5);
        });
    });

    describe('setPosition', function ()
    {
        it('should set the position, and return the light', function ()
        {
            var light = new Light3D();

            expect(light.setPosition(5, 6, 7)).toBe(light);
            expect(light.x).toBe(5);
            expect(light.y).toBe(6);
            expect(light.z).toBe(7);
        });
    });

    describe('setRadius', function ()
    {
        it('should set the radius, and return the light', function ()
        {
            var light = new Light3D();

            expect(light.setRadius(3)).toBe(light);
            expect(light.radius).toBe(3);
        });
    });

    describe('setColor', function ()
    {
        it('should set the color, and return the light', function ()
        {
            var light = new Light3D();

            expect(light.setColor(0x00ff00)).toBe(light);
            expect(light.color).toBe(0x00ff00);
        });
    });

    describe('setIntensity', function ()
    {
        it('should set the intensity, and return the light', function ()
        {
            var light = new Light3D();

            expect(light.setIntensity(2)).toBe(light);
            expect(light.intensity).toBe(2);
        });
    });

    describe('setVisible', function ()
    {
        it('should set if the light is visible, and return the light', function ()
        {
            var light = new Light3D();

            expect(light.setVisible(false)).toBe(light);
            expect(light.visible).toBe(false);
        });
    });

    describe('spot lights', function ()
    {
        it('should be a point light, which shines down, by default', function ()
        {
            var light = new Light3D(0, 5, 0);

            expect(light.spot).toBe(false);
            expect(light.cone).toBe(0);
            expect(light.directionX).toBe(0);
            expect(light.directionY).toBe(-1);
            expect(light.directionZ).toBe(0);
            expect(light.follow).toBeNull();
        });

        it('should become a spot light with setCone', function ()
        {
            var light = new Light3D(0, 5, 0);

            expect(light.setCone(1.2, 0.25)).toBe(light);
            expect(light.spot).toBe(true);
            expect(light.cone).toBe(1.2);
            expect(light.softness).toBe(0.25);
        });

        it('should use the default cone when none is given', function ()
        {
            var light = new Light3D(0, 5, 0).setCone();

            expect(light.spot).toBe(true);
            expect(light.cone).toBe(0.8);
            expect(light.softness).toBe(0.5);
        });

        it('should become a point light again with a cone of 0', function ()
        {
            var light = new Light3D(0, 5, 0).setCone(1).setCone(0);

            expect(light.spot).toBe(false);
        });

        it('should set its direction', function ()
        {
            var light = new Light3D(0, 5, 0);

            expect(light.setDirection(1, 2, 3)).toBe(light);
            expect(light.directionX).toBe(1);
            expect(light.directionY).toBe(2);
            expect(light.directionZ).toBe(3);
        });

        it('should point at a position', function ()
        {
            var light = new Light3D(1, 5, 2);

            expect(light.lookAt(4, 1, 2)).toBe(light);
            expect(light.directionX).toBe(3);
            expect(light.directionY).toBe(-4);
            expect(light.directionZ).toBe(0);
        });
    });
});
