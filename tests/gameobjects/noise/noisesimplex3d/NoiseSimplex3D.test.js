var NoiseSimplex3D = require('../../../../src/gameobjects/noise/noisesimplex3d/NoiseSimplex3D');

describe('Phaser.GameObjects.NoiseSimplex3D', function ()
{
    describe('randomizeNoiseSeed', function ()
    {
        it('should set every seed value to an integer from 0 to 288', function ()
        {
            var noise = { noiseSeed: [ 1, 2, 3 ] };

            for (var run = 0; run < 200; run++)
            {
                NoiseSimplex3D.prototype.randomizeNoiseSeed.call(noise);

                expect(noise.noiseSeed.length).toBe(3);

                for (var i = 0; i < 3; i++)
                {
                    expect(Number.isInteger(noise.noiseSeed[i])).toBe(true);
                    expect(noise.noiseSeed[i]).toBeGreaterThanOrEqual(0);
                    expect(noise.noiseSeed[i]).toBeLessThanOrEqual(288);
                }
            }
        });

        it('should create different seeds', function ()
        {
            var noise = { noiseSeed: [ 1, 2, 3 ] };
            var seen = {};

            for (var run = 0; run < 20; run++)
            {
                NoiseSimplex3D.prototype.randomizeNoiseSeed.call(noise);

                seen[noise.noiseSeed.join(',')] = true;
            }

            expect(Object.keys(seen).length).toBeGreaterThan(1);
        });

        it('should modify the existing seed array', function ()
        {
            var seed = [ 1, 2, 3 ];
            var noise = { noiseSeed: seed };

            NoiseSimplex3D.prototype.randomizeNoiseSeed.call(noise);

            expect(noise.noiseSeed).toBe(seed);
        });

        it('should return this', function ()
        {
            var noise = { noiseSeed: [ 1, 2, 3 ] };

            expect(NoiseSimplex3D.prototype.randomizeNoiseSeed.call(noise)).toBe(noise);
        });
    });
});
