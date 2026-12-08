var BatchHandlerTri = require('../../../../src/renderer/webgl/renderNodes/BatchHandlerTri');
var Utils = require('../../../../src/renderer/webgl/Utils');
var Vector2 = require('../../../../src/math/Vector2');

describe('Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTri', function ()
{
    describe('batchTriangles', function ()
    {
        var floatsPerVertex = 7;
        var handler;
        var transformerNode;
        var gameObject;

        //  One triangle, with vertices x, y, u, v.
        var vertices = [
            0, 0, 0, 0,
            10, 0, 1, 0,
            0, 10, 0, 1
        ];

        var indices = [ 0, 1, 2, 0 ];

        beforeEach(function ()
        {
            //  A stand-in for the handler, as the real one needs a WebGL Renderer.
            //  `instanceCount` starts at 1 so the batch isn't started or flushed,
            //  and the triangle is written after a first, empty instance.
            var buffer = new ArrayBuffer(floatsPerVertex * 3 * 4 * 4);

            handler = {
                instanceCount: 1,
                floatsPerInstance: floatsPerVertex * 3,
                instancesPerBatch: 100,
                vertexBufferLayout: {
                    buffer: {
                        viewF32: new Float32Array(buffer),
                        viewU32: new Uint32Array(buffer)
                    }
                },
                currentBatchEntry: { count: 0 },
                _tempPoint: new Vector2(),
                _renderOptionsChanged: false,
                updateRenderOptions: function () {},
                batchTextures: function () { return 0; },
                run: function () {}
            };

            transformerNode = {
                setupMatrix: function () {},
                transformVertex: function () {}
            };

            gameObject = {
                flipV: false,
                tintMode: 2,
                tint: 0xffffff,
                tint2: 0x336699,
                alpha: 1,
                texture: {
                    source: [ { glTexture: {} } ]
                }
            };
        });

        function batch ()
        {
            BatchHandlerTri.prototype.batchTriangles.call(
                handler,
                { alphaStrategy: 'keep' },
                gameObject,
                undefined,
                transformerNode,
                vertices,
                indices,
                {}
            );
        }

        function getTint2 (vertex)
        {
            return handler.vertexBufferLayout.buffer.viewU32[handler.floatsPerInstance + (vertex * floatsPerVertex) + 5];
        }

        it('should write the secondary tint color and the tint mode to every vertex', function ()
        {
            batch();

            var expected = Utils.getTintAppendFloatAlpha(0x336699, 2 / 255);

            expect(getTint2(0)).toBe(expected);
            expect(getTint2(1)).toBe(expected);
            expect(getTint2(2)).toBe(expected);
        });

        it('should pack the tint mode in the top byte of the secondary tint', function ()
        {
            batch();

            expect(getTint2(0) >>> 24).toBe(2);
            expect(getTint2(0) & 0xffffff).toBe(0x336699);
        });

        it('should write only the tint mode when the secondary tint is black', function ()
        {
            gameObject.tint2 = 0x000000;

            batch();

            expect(getTint2(0)).toBe(2 << 24);
        });

        it('should add one instance for the triangle', function ()
        {
            batch();

            expect(handler.instanceCount).toBe(2);
            expect(handler.currentBatchEntry.count).toBe(1);
        });
    });
});
