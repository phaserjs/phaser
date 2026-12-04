var helper = require('../../helper');

describe('Phaser.GameObjects.ParticleEmitter3D', function ()
{
    var scene;
    var world;

    //  The values of a particle in the buffer of an emitter.
    var read = function (emitter, index)
    {
        var data = emitter.data;
        var i = index * 16;

        return {
            x: data[i],
            y: data[i + 1],
            z: data[i + 2],
            birth: data[i + 3],
            vx: data[i + 4],
            vy: data[i + 5],
            vz: data[i + 6],
            life: data[i + 7],
            rotation: data[i + 12],
            spin: data[i + 13],
            scale: data[i + 14],
            aspect: data[i + 15]
        };
    };

    beforeEach(async function ()
    {
        scene = await helper.createGame();

        world = scene.add.world3D(400, 300, 320, 240);
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should be created by the world, with its defaults', function ()
    {
        var emitter = world.addParticles(1, 2, 3, '__WHITE');

        expect(emitter).toBeInstanceOf(helper.Phaser.GameObjects.ParticleEmitter3D);
        expect(world.emitters).toEqual([ emitter ]);

        expect(emitter.x).toBe(1);
        expect(emitter.y).toBe(2);
        expect(emitter.z).toBe(3);
        expect(emitter.maxParticles).toBe(500);
        expect(emitter.emitting).toBe(true);
        expect(emitter.frequency).toBe(50);
        expect(emitter.quantity).toBe(1);
        expect(emitter.lifespan).toEqual({ min: 1000, max: 1000 });
        expect(emitter.speed).toEqual({ min: 1, max: 1 });
        expect(emitter.size).toEqual({ start: 0.25, end: 0.25 });
        expect(emitter.alpha).toEqual({ start: 1, end: 0 });
        expect(emitter.spread).toBe(180);
        expect(emitter.blendMode).toBe(helper.Phaser.BlendModes.NORMAL);
        expect(emitter.count).toBe(0);
        expect(emitter.isAlive()).toBe(false);
    });

    it('should read numbers and ranges from its config', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', {
            lifespan: { min: 200, max: 400 },
            speed: 3,
            size: { start: 1, end: 0 },
            alpha: 0.5,
            tint: { start: 0xff0000, end: 0x0000ff },
            gravityY: -9,
            direction: { x: 1, y: 0, z: 0 },
            zone: { x: 2, y: 0, z: 4 },
            blendMode: 'ADD',
            maxParticles: 32
        });

        expect(emitter.lifespan).toEqual({ min: 200, max: 400 });
        expect(emitter.speed).toEqual({ min: 3, max: 3 });
        expect(emitter.size).toEqual({ start: 1, end: 0 });
        expect(emitter.alpha).toEqual({ start: 0.5, end: 0.5 });
        expect(emitter.tint).toEqual({ start: 0xff0000, end: 0x0000ff });
        expect(emitter.gravity.y).toBe(-9);
        expect(emitter.direction.x).toBe(1);
        expect(emitter.zone.z).toBe(4);
        expect(emitter.blendMode).toBe(helper.Phaser.BlendModes.ADD);
        expect(emitter.maxParticles).toBe(32);
    });

    it('should emit its quantity every frequency ms', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', { frequency: 100, quantity: 3 });

        world.preUpdate(0, 50);

        expect(emitter.count).toBe(0);

        world.preUpdate(0, 50);

        expect(emitter.count).toBe(3);

        world.preUpdate(0, 250);

        expect(emitter.count).toBe(9);
        expect(emitter.isAlive()).toBe(true);
    });

    it('should give each emission the time it was due, not the end of the frame', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', { frequency: 100 });
        var start = emitter.time;

        world.preUpdate(0, 250);

        expect(emitter.count).toBe(2);
        expect(read(emitter, 0).birth).toBeCloseTo(start + 0.1);
        expect(read(emitter, 1).birth).toBeCloseTo(start + 0.2);
    });

    it('should emit every frame with a frequency of 0, and never by itself when stopped', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', { frequency: 0, quantity: 2 });

        world.preUpdate(0, 16);
        world.preUpdate(0, 16);

        expect(emitter.count).toBe(4);

        emitter.stop();

        world.preUpdate(0, 16);

        expect(emitter.count).toBe(4);

        emitter.start();

        world.preUpdate(0, 16);

        expect(emitter.count).toBe(6);
    });

    it('should write where, when and how fast each particle is born', function ()
    {
        var emitter = world.addParticles(1, 2, 3, '__WHITE', {
            emitting: false,
            lifespan: 2000,
            speed: 5,
            direction: { x: 0, y: 0, z: -2 },
            spread: 0,
            rotation: 1,
            spin: 2,
            scale: 3
        });

        emitter.explode(1);

        var particle = read(emitter, 0);

        expect(particle.x).toBe(1);
        expect(particle.y).toBe(2);
        expect(particle.z).toBe(3);
        expect(particle.birth).toBe(emitter.time);
        expect(particle.vx).toBeCloseTo(0);
        expect(particle.vy).toBeCloseTo(0);
        expect(particle.vz).toBeCloseTo(-5);
        expect(particle.life).toBe(2);
        expect(particle.rotation).toBe(1);
        expect(particle.spin).toBe(2);
        expect(particle.scale).toBe(3);
        expect(particle.aspect).toBe(1);

        expect(emitter.aliveUntil).toBeCloseTo(emitter.time + 2);
    });

    it('should throw particles within its spread of its direction, at a speed within its range', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', {
            emitting: false,
            speed: { min: 2, max: 4 },
            direction: { x: 1, y: 1, z: 0 },
            spread: 20,
            maxParticles: 200
        });

        emitter.explode(200);

        var least = Math.cos(20 * Math.PI / 180) - 0.0001;

        for (var i = 0; i < 200; i++)
        {
            var particle = read(emitter, i);
            var speed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy + particle.vz * particle.vz);

            expect(speed).toBeGreaterThanOrEqual(2 - 0.0001);
            expect(speed).toBeLessThanOrEqual(4 + 0.0001);

            //  The cosine of the angle between the velocity and the direction.
            expect((particle.vx + particle.vy) * Math.SQRT1_2 / speed).toBeGreaterThanOrEqual(least);
        }
    });

    it('should throw particles every way with a spread of 180', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', { emitting: false, maxParticles: 400 });

        emitter.explode(400);

        var up = 0;

        for (var i = 0; i < 400; i++)
        {
            if (read(emitter, i).vy > 0)
            {
                up++;
            }
        }

        //  About half go up. 100 to 300 is far outside what chance allows.
        expect(up).toBeGreaterThan(100);
        expect(up).toBeLessThan(300);
    });

    it('should be born within its zone', function ()
    {
        var emitter = world.addParticles(10, 0, 0, '__WHITE', { emitting: false, zone: { x: 2, y: 0, z: 0 }, maxParticles: 50 });

        emitter.explode(50);

        for (var i = 0; i < 50; i++)
        {
            var particle = read(emitter, i);

            expect(particle.x).toBeGreaterThanOrEqual(9);
            expect(particle.x).toBeLessThanOrEqual(11);
            expect(particle.y).toBe(0);
        }
    });

    it('should explode at a position, and stop emitting by itself', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', { quantity: 4 });

        emitter.explode(undefined, 5, 6, 7);

        expect(emitter.emitting).toBe(false);
        expect(emitter.count).toBe(4);
        expect(read(emitter, 3).x).toBe(5);
        expect(read(emitter, 3).y).toBe(6);
        expect(read(emitter, 3).z).toBe(7);
        expect(emitter.x).toBe(0);

        emitter.emitting = true;

        emitter.emitParticle(2);

        expect(emitter.emitting).toBe(true);
        expect(emitter.count).toBe(6);
    });

    it('should replace the oldest particle when it is full', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', { emitting: false, maxParticles: 4 });

        emitter.explode(4, 1, 0, 0);
        emitter.explode(1, 2, 0, 0);

        expect(emitter.count).toBe(4);
        expect(read(emitter, 0).x).toBe(2);
        expect(read(emitter, 1).x).toBe(1);

        //  It never holds more than it has room for.
        emitter.explode(100, 3, 0, 0);

        expect(emitter.count).toBe(4);
        expect(emitter.data.length).toBe(4 * 16);
    });

    it('should know when its last particle has died', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', { emitting: false, lifespan: 500 });

        emitter.explode(3);

        expect(emitter.isAlive()).toBe(true);

        world.preUpdate(0, 400);

        expect(emitter.isAlive()).toBe(true);

        world.preUpdate(0, 200);

        expect(emitter.isAlive()).toBe(false);
    });

    it('should kill every particle with killAll', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', { emitting: false });

        emitter.explode(10);
        emitter.killAll();

        expect(emitter.count).toBe(0);
        expect(emitter.isAlive()).toBe(false);
        expect(read(emitter, 0).life).toBe(0);
    });

    it('should not let time pass while it is not active', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', { frequency: 10 });
        var time = emitter.time;

        emitter.active = false;

        world.preUpdate(0, 100);

        expect(emitter.time).toBe(time);
        expect(emitter.count).toBe(0);
    });

    it('should keep its time small, and its particles alive, however long it runs', function ()
    {
        var emitter = world.addParticles(0, 0, 0, '__WHITE', { emitting: false, lifespan: 5000 });

        //  Half an hour is the limit.
        world.preUpdate(0, 1799 * 1000);

        emitter.explode(1);

        var age = emitter.time - read(emitter, 0).birth;

        world.preUpdate(0, 2000);

        expect(emitter.time).toBeLessThan(10);
        expect(emitter.time - read(emitter, 0).birth).toBeCloseTo(age + 2, 3);
        expect(emitter.isAlive()).toBe(true);

        world.preUpdate(0, 4000);

        expect(emitter.isAlive()).toBe(false);
    });

    it('should give each particle one of its frames', function ()
    {
        var texture = scene.textures.createCanvas('sheet', 64, 32);

        texture.add('a', 0, 0, 0, 32, 32);
        texture.add('b', 0, 32, 0, 16, 32);

        var emitter = world.addParticles(0, 0, 0, 'sheet', { emitting: false, frame: [ 'a', 'b' ], maxParticles: 100 });

        expect(emitter.frames.length).toBe(2);

        emitter.explode(100);

        var wide = 0;
        var narrow = 0;

        for (var i = 0; i < 100; i++)
        {
            var aspect = read(emitter, i).aspect;

            if (aspect === 1) { wide++; }
            if (aspect === 0.5) { narrow++; }
        }

        expect(wide + narrow).toBe(100);
        expect(wide).toBeGreaterThan(10);
        expect(narrow).toBeGreaterThan(10);

        emitter.setTexture('__WHITE');

        expect(emitter.frames.length).toBe(1);
    });

    it('should leave the world when destroyed, and be destroyed with it', function ()
    {
        var first = world.addParticles(0, 0, 0, '__WHITE');
        var second = world.addParticles(0, 0, 0, '__WHITE');

        first.destroy();

        expect(world.emitters).toEqual([ second ]);
        expect(first.world).toBe(null);

        //  A second call does nothing.
        first.destroy();

        world.destroy();

        expect(second.world).toBe(null);
    });

    describe('following a mesh', function ()
    {
        it('should not follow, or glow, by default', function ()
        {
            var emitter = world.addParticles(0, 0, 0, '__WHITE');

            expect(emitter.follow).toBeNull();
            expect(emitter.glow).toBe(0);
        });

        it('should start and stop following a mesh', function ()
        {
            var mesh = world.addMesh(10, 20, 30, 'box');
            var emitter = world.addParticles(0, 0, 0, '__WHITE');

            expect(emitter.startFollow(mesh, 1, 2, 3)).toBe(emitter);
            expect(emitter.follow).toBe(mesh);
            expect(emitter.followX).toBe(1);
            expect(emitter.followY).toBe(2);
            expect(emitter.followZ).toBe(3);

            expect(emitter.stopFollow()).toBe(emitter);
            expect(emitter.follow).toBeNull();
        });

        it('should have no offset unless one is given', function ()
        {
            var mesh = world.addMesh(10, 20, 30, 'box');
            var emitter = world.addParticles(0, 0, 0, '__WHITE').startFollow(mesh);

            expect(emitter.followX).toBe(0);
            expect(emitter.followY).toBe(0);
            expect(emitter.followZ).toBe(0);
        });
    });

    describe('setGlow', function ()
    {
        it('should take a glow from its config', function ()
        {
            var emitter = world.addParticles(0, 0, 0, '__WHITE', { glow: 0.6 });

            expect(emitter.glow).toBe(0.6);
        });

        it('should set how much the particles glow', function ()
        {
            var emitter = world.addParticles(0, 0, 0, '__WHITE');

            expect(emitter.setGlow(0.4)).toBe(emitter);
            expect(emitter.glow).toBe(0.4);

            emitter.setGlow();

            expect(emitter.glow).toBe(1);
        });
    });
});
