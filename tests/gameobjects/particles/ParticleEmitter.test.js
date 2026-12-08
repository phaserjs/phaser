var ParticleEmitter = require('../../../src/gameobjects/particles/ParticleEmitter');
var Circle = require('../../../src/geom/circle/Circle');
var Rectangle = require('../../../src/geom/rectangle/Rectangle');

function createMockScene ()
{
    var frame = { cutWidth: 32, cutHeight: 32, customPivot: false, texture: { key: '__DEFAULT' } };
    var texture = { key: '__DEFAULT', get: function () { return frame; } };

    return {
        sys: {
            queueDepthSort: function () {},
            renderer: null,
            textures: { get: function () { return texture; } }
        }
    };
}

function createEmitter ()
{
    return new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', {
        frequency: 100,
        reserve: 10,
        emitZone: { type: 'random', source: new Circle(0, 0, 50) },
        deathZone: { type: 'onLeave', source: new Rectangle(-100, -100, 200, 200) },
        bounds: { x: -50, y: -50, width: 100, height: 100 },
        collideBottom: false
    });
}

describe('Phaser.GameObjects.Particles.ParticleEmitter', function ()
{
    describe('updateConfig', function ()
    {
        it('should not add the emit zone, death zone or bounds of the current config again', function ()
        {
            var emitter = createEmitter();

            var emitZone = emitter.emitZones[0];
            var deathZone = emitter.deathZones[0];
            var bounds = emitter.processors.getAt(0);

            emitter.updateConfig({ frequency: 50 });
            emitter.updateConfig({ frequency: 25 });

            expect(emitter.frequency).toBe(25);
            expect(emitter.emitZones.length).toBe(1);
            expect(emitter.emitZones[0]).toBe(emitZone);
            expect(emitter.deathZones.length).toBe(1);
            expect(emitter.deathZones[0]).toBe(deathZone);
            expect(emitter.processors.length).toBe(1);
            expect(emitter.processors.getAt(0)).toBe(bounds);
        });

        it('should not reserve the particles of the current config again', function ()
        {
            var emitter = createEmitter();

            expect(emitter.dead.length).toBe(10);

            emitter.updateConfig({ frequency: 50 });

            expect(emitter.dead.length).toBe(10);
        });

        it('should keep the zones, bounds and reserve in the merged config', function ()
        {
            var emitter = createEmitter();

            var emitZoneConfig = emitter.config.emitZone;
            var deathZoneConfig = emitter.config.deathZone;
            var boundsConfig = emitter.config.bounds;

            emitter.updateConfig({ frequency: 50 });

            expect(emitter.config.frequency).toBe(50);
            expect(emitter.config.emitZone).toBe(emitZoneConfig);
            expect(emitter.config.deathZone).toBe(deathZoneConfig);
            expect(emitter.config.bounds).toBe(boundsConfig);
            expect(emitter.config.reserve).toBe(10);
            expect(emitter.config.collideBottom).toBe(false);
        });

        it('should still reset the other values of the emitter from the merged config', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', {
                frequency: 100,
                lifespan: 2000,
                emitZone: { type: 'random', source: new Circle(0, 0, 50) }
            });

            emitter.updateConfig({ frequency: 50 });

            expect(emitter.frequency).toBe(50);
            expect(emitter.ops.lifespan.propertyValue).toBe(2000);
        });

        it('should add values which the current config does not have', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', {
                frequency: 100
            });

            emitter.updateConfig({ speed: 50, lifespan: 500 });

            expect(emitter.ops.speedX.propertyValue).toBe(50);
            expect(emitter.ops.lifespan.propertyValue).toBe(500);
            expect(emitter.frequency).toBe(100);
            expect(emitter.config.speed).toBe(50);
        });

        it('should set the config when the emitter has none', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT');

            emitter.updateConfig({
                frequency: 50,
                emitZone: { type: 'random', source: new Circle(0, 0, 50) }
            });

            expect(emitter.frequency).toBe(50);
            expect(emitter.emitZones.length).toBe(1);
        });
    });

    describe('reserve', function ()
    {
        it('should reserve the given number of particles', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT');

            emitter.reserve(5);

            expect(emitter.dead.length).toBe(5);
        });

        it('should reserve only up to maxParticles', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', { maxParticles: 8 });

            emitter.reserve(5);
            emitter.reserve(5);

            expect(emitter.dead.length).toBe(8);
        });
    });

    describe('setParticleSpeed', function ()
    {
        it('should change the emitter to radial mode', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', { speedX: 100, speedY: 50 });

            expect(emitter.radial).toBe(false);

            emitter.setParticleSpeed(200);

            expect(emitter.radial).toBe(true);
        });
    });
});
