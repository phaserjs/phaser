var DrawingContextPool = require('../../../src/renderer/webgl/DrawingContextPool');

function createMockRenderer ()
{
    return {
        width: 800,
        height: 600,
        config: {
            antialias: true
        },
        gl: {
            COLOR_BUFFER_BIT: 16384,
            DEPTH_BUFFER_BIT: 256,
            STENCIL_BUFFER_BIT: 1024,
            clear: vi.fn()
        },
        blendModes: [
            { enabled: false, equation: null, func: null }
        ],
        createTexture2D: vi.fn(function () { return {}; }),
        createFramebuffer: vi.fn(function () { return { resize: vi.fn() }; }),
        renderNodes: {
            finishBatch: vi.fn()
        },
        glTextureUnits: {
            unbindTexture: vi.fn()
        },
        glWrapper: {
            update: vi.fn()
        },
        deleteTexture: vi.fn(),
        deleteFramebuffer: vi.fn(),
        getMaxTextureSize: function () { return 4096; }
    };
}

describe('DrawingContextPool', function ()
{
    var renderer;
    var pool;

    beforeEach(function ()
    {
        renderer = createMockRenderer();
        pool = new DrawingContextPool(renderer, 1000, 2);
    });

    describe('get', function ()
    {
        it('should reuse a released context of the requested size', function ()
        {
            var a = pool.get(100, 100);
            a.release();

            expect(pool.get(100, 100)).toBe(a);
            expect(pool.agePool.length).toBe(0);
            expect(pool.sizePool['100x100'].length).toBe(0);
        });

        it('should reuse a released context when the requested size is fractional', function ()
        {
            var a = pool.get(720, 951.6);
            a.release();

            expect(pool.get(720, 951.6)).toBe(a);
            expect(pool.agePool.length).toBe(0);
        });

        it('should keep one spare when a fractional size is requested every frame', function ()
        {
            for (var i = 0; i < 10; i++)
            {
                pool.get(720, 951.6).release();
            }

            expect(pool.agePool.length).toBe(1);
        });

        it('should resize the oldest spare when the pool is full and no spare matches', function ()
        {
            var a = pool.get(100, 100);
            var b = pool.get(100, 100);
            a.release();
            b.release();

            var c = pool.get(200, 200);

            expect(c).toBe(a);
            expect(c.width).toBe(200);
            expect(c.height).toBe(200);
            expect(pool.agePool).toEqual([ b ]);
            expect(pool.sizePool['100x100']).toEqual([ b ]);
        });

        it('should take the oldest spare out of its own size list when the requested size list is empty', function ()
        {
            var x = pool.get(200, 200);
            x.release();
            expect(pool.get(200, 200)).toBe(x);

            var a = pool.get(100, 100);
            var b = pool.get(100, 100);
            a.release();
            b.release();

            var c = pool.get(200, 200);

            expect(c).toBe(a);
            expect(pool.sizePool['100x100']).toEqual([ b ]);
            expect(pool.sizePool['200x200']).toEqual([]);

            c.release();

            expect(pool.sizePool['200x200']).toEqual([ a ]);
            expect(pool.get(100, 100)).toBe(b);
        });
    });
});
