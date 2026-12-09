var ParticleEmitter = require('../../../src/gameobjects/particles/ParticleEmitter');
var Circle = require('../../../src/geom/circle/Circle');
var Frame = require('../../../src/textures/Frame');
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

//  A texture with the frames 'first' and 'second'. As Texture.get does, it gives the first frame for an unknown name.

function createFramesScene ()
{
    var texture = { key: 'atlas', source: [ { width: 64, height: 32 } ], frames: {}, missed: [] };

    texture.frames.first = new Frame(texture, 'first', 0, 0, 0, 32, 32);
    texture.frames.second = new Frame(texture, 'second', 0, 32, 0, 32, 32);

    texture.get = function (name)
    {
        if (!name)
        {
            return texture.frames.first;
        }

        if (!texture.frames[name])
        {
            texture.missed.push(name);

            return texture.frames.first;
        }

        return texture.frames[name];
    };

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

        it('should not advance the emitter by the advance of the current config again', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', {
                frequency: 100,
                advance: 500
            });

            var advanced = [];

            emitter.fastForward = function (time)
            {
                advanced.push(time);

                return this;
            };

            emitter.updateConfig({ frequency: 50 });

            expect(advanced).toEqual([]);
            expect(emitter.config.advance).toBe(500);

            emitter.updateConfig({ advance: 200 });

            expect(advanced).toEqual([ 200 ]);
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

        it('should replace the emit zone of the current config with the given one', function ()
        {
            var emitter = createEmitter();

            var oldZone = emitter.emitZones[0];

            emitter.updateConfig({ emitZone: { type: 'random', source: new Rectangle(0, 0, 10, 10) } });

            expect(emitter.emitZones.length).toBe(1);
            expect(emitter.emitZones[0]).not.toBe(oldZone);
            expect(emitter.emitZones[0].source.width).toBe(10);
        });

        it('should keep an emit zone added with addEmitZone when it replaces the zone of the config', function ()
        {
            var emitter = createEmitter();

            var added = emitter.addEmitZone({ type: 'random', source: new Circle(0, 0, 5) })[0];

            emitter.updateConfig({ emitZone: { type: 'random', source: new Rectangle(0, 0, 10, 10) } });
            emitter.updateConfig({ emitZone: { type: 'random', source: new Rectangle(0, 0, 20, 20) } });

            expect(emitter.emitZones.length).toBe(2);
            expect(emitter.emitZones[0]).toBe(added);
            expect(emitter.emitZones[1].source.width).toBe(20);
        });

        it('should replace every emit zone made from an array of zones in the config', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', {
                emitZone: [
                    { type: 'random', source: new Circle(0, 0, 5) },
                    { type: 'random', source: new Circle(0, 0, 10) }
                ]
            });

            expect(emitter.emitZones.length).toBe(2);

            emitter.updateConfig({ emitZone: { type: 'random', source: new Rectangle(0, 0, 10, 10) } });

            expect(emitter.emitZones.length).toBe(1);
        });

        it('should replace the death zone of the current config, and keep one added with addDeathZone', function ()
        {
            var emitter = createEmitter();

            var added = emitter.addDeathZone({ type: 'onEnter', source: new Circle(0, 0, 5) })[0];

            emitter.updateConfig({ deathZone: { type: 'onEnter', source: new Rectangle(0, 0, 10, 10) } });

            expect(emitter.deathZones.length).toBe(2);
            expect(emitter.deathZones[0]).toBe(added);
            expect(emitter.deathZones[1].source.width).toBe(10);
            expect(emitter.deathZones[1].killOnEnter).toBe(true);
        });

        it('should replace the bounds of the current config, and keep bounds added with addParticleBounds', function ()
        {
            var emitter = createEmitter();

            var oldBounds = emitter.processors.getAt(0);
            var added = emitter.addParticleBounds(0, 0, 400, 400);

            emitter.updateConfig({ bounds: { x: 0, y: 0, width: 300, height: 300 } });

            expect(emitter.processors.length).toBe(2);
            expect(emitter.processors.exists(oldBounds)).toBe(false);
            expect(oldBounds.emitter).toBe(null);
            expect(emitter.processors.getAt(0)).toBe(added);
            expect(emitter.processors.getAt(1).bounds.width).toBe(300);
        });

        it('should replace the bounds of the current config when only a collide setting is given', function ()
        {
            var emitter = createEmitter();

            emitter.updateConfig({ collideTop: false });

            expect(emitter.processors.length).toBe(1);

            var bounds = emitter.processors.getAt(0);

            expect(bounds.bounds.width).toBe(100);
            expect(bounds.collideTop).toBe(false);
            expect(bounds.collideBottom).toBe(false);
            expect(bounds.collideLeft).toBe(true);
        });
    });

    describe('setConfig', function ()
    {
        it('should replace the zones and bounds made by an earlier config', function ()
        {
            var emitter = createEmitter();

            emitter.setConfig({
                emitZone: { type: 'random', source: new Rectangle(0, 0, 10, 10) },
                deathZone: { type: 'onEnter', source: new Rectangle(0, 0, 10, 10) },
                bounds: { x: 0, y: 0, width: 300, height: 300 }
            });

            expect(emitter.emitZones.length).toBe(1);
            expect(emitter.emitZones[0].source.width).toBe(10);
            expect(emitter.deathZones.length).toBe(1);
            expect(emitter.deathZones[0].killOnEnter).toBe(true);
            expect(emitter.processors.length).toBe(1);
            expect(emitter.processors.getAt(0).bounds.width).toBe(300);
        });

        it('should keep the zones and bounds of an earlier config when the new one has none', function ()
        {
            var emitter = createEmitter();

            emitter.setConfig({ frequency: 50 });

            expect(emitter.emitZones.length).toBe(1);
            expect(emitter.deathZones.length).toBe(1);
            expect(emitter.processors.length).toBe(1);
        });

        it('should read speedX and speedY after an earlier config gave speed', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', { speed: 200, emitting: false });

            emitter.setConfig({ speedX: 100, speedY: -50, emitting: false });

            var particle = emitter.emitParticle(1);

            expect(particle.velocityX).toBe(100);
            expect(particle.velocityY).toBe(-50);
        });

        it('should read scaleX and scaleY after an earlier config gave scale', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', { scale: 0.5, emitting: false });

            emitter.setConfig({ scaleX: 3, scaleY: 2, emitting: false });

            var particle = emitter.emitParticle(1);

            expect(particle.scaleX).toBe(3);
            expect(particle.scaleY).toBe(2);
        });

        it('should read tint after an earlier config gave color', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', { color: [ 0xff0000, 0x00ff00 ], emitting: false });

            emitter.setConfig({ tint: 0x0000ff, emitting: false });

            var particle = emitter.emitParticle(1);

            expect(particle.tint).toBe(0x0000ff);
        });

        it('should read speed, scale and color after an earlier config gave speedX, scaleX and tint', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', { speedX: 100, speedY: 50, scaleX: 3, tint: 0x0000ff, emitting: false });

            emitter.setConfig({ speed: 200, angle: 0, radial: true, scale: 2, color: [ 0xff0000, 0x00ff00 ], emitting: false });

            var particle = emitter.emitParticle(1);

            expect(particle.velocityX).toBeCloseTo(200);
            expect(particle.velocityY).toBeCloseTo(0);
            expect(particle.scaleX).toBe(2);
            expect(particle.scaleY).toBe(2);
            expect(particle.tint).toBe(0xff0000);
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

        it('should set the vertical speed after a config gave speed', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', { speed: 50, angle: 90, emitting: false });

            emitter.setParticleSpeed(100, 200);

            var particle = emitter.emitParticle(1);

            expect(particle.velocityX).toBeCloseTo(0);
            expect(particle.velocityY).toBeCloseTo(200);
        });
    });

    describe('setParticleScale', function ()
    {
        it('should set the vertical scale after a config gave scale', function ()
        {
            var emitter = new ParticleEmitter(createMockScene(), 0, 0, '__DEFAULT', { scale: 0.5, emitting: false });

            emitter.setParticleScale(1, 2);

            var particle = emitter.emitParticle(1);

            expect(particle.scaleX).toBe(1);
            expect(particle.scaleY).toBe(2);
        });
    });

    describe('setEmitterFrame', function ()
    {
        it('should use a Frame given as the frame', function ()
        {
            var scene = createFramesScene();
            var texture = scene.sys.textures.get();
            var emitter = new ParticleEmitter(scene, 0, 0, 'atlas', { frame: texture.frames.second, emitting: false });

            var particle = emitter.emitParticle(1);

            expect(particle.frame).toBe(texture.frames.second);
            expect(texture.missed.length).toBe(0);
        });

        it('should use an array of Frames given as the frame', function ()
        {
            var scene = createFramesScene();
            var texture = scene.sys.textures.get();
            var emitter = new ParticleEmitter(scene, 0, 0, 'atlas', { frame: [ texture.frames.second, texture.frames.first ], emitting: false });

            emitter.setEmitterFrame([ texture.frames.second, texture.frames.first ], false);

            expect(emitter.emitParticle(1).frame).toBe(texture.frames.second);
            expect(emitter.emitParticle(1).frame).toBe(texture.frames.first);
            expect(texture.missed.length).toBe(0);
        });

        it('should use the Frames in a frame config', function ()
        {
            var scene = createFramesScene();
            var texture = scene.sys.textures.get();
            var emitter = new ParticleEmitter(scene, 0, 0, 'atlas', { frame: { frames: [ texture.frames.second ] }, emitting: false });

            expect(emitter.emitParticle(1).frame).toBe(texture.frames.second);
            expect(texture.missed.length).toBe(0);
        });

        it('should still use a frame given by name', function ()
        {
            var scene = createFramesScene();
            var texture = scene.sys.textures.get();
            var emitter = new ParticleEmitter(scene, 0, 0, 'atlas', { frame: [ 'second', 'first' ], emitting: false });

            emitter.setEmitterFrame([ 'second', 'first' ], false);

            expect(emitter.emitParticle(1).frame).toBe(texture.frames.second);
            expect(emitter.emitParticle(1).frame).toBe(texture.frames.first);
        });
    });
});
