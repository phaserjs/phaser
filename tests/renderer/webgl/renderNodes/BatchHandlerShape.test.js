var helper = require('../../../helper');

describe('BatchHandlerShape', function ()
{
    var BatchHandlerShape = helper.Phaser.Renderer.WebGL.RenderNodes.BatchHandlerShape;
    var proto = BatchHandlerShape.prototype;

    var VERTEX_SIZE = 26;

    function stopsOf (colors, alphas, offsets)
    {
        var count = colors.length;

        if (!alphas)
        {
            alphas = colors.map(function () { return 1; });
        }

        if (!offsets)
        {
            offsets = colors.map(function (color, index) { return (count === 1) ? 0 : index / (count - 1); });
        }

        return { offsets: offsets, colors: colors, alphas: alphas, key: offsets.join(',') + '|' + colors.join(',') + '|' + alphas.join(',') };
    }

    //  The parts of the node which the gradient methods use.
    function makeNode ()
    {
        var buffer = new ArrayBuffer(VERTEX_SIZE * 4 * 64);

        var node = {
            rampTexture: null,
            textures: [],
            _rampData: null,
            _rampHeight: 0,
            _rampRows: {},
            _rampKeys: [],
            _rampUsed: [],
            _rampTick: 0,
            _rampDirty: false,

            instanceCount: 0,
            vertexCount: 0,
            instancesPerBatch: 16,
            verticesPerInstance: 3,
            indicesPerInstance: 3,
            indexBuffer: { viewU16: new Uint16Array(96) },
            vertexBufferLayout: { buffer: { viewF32: new Float32Array(buffer), viewU32: new Uint32Array(buffer) } },
            _vertexPasses: [],
            _vertexSlots: [],
            _passID: 0,
            _renderOptionsChanged: false,

            runs: 0,
            created: [],
            options: [],
            current: null,
            configs: 0,

            manager: {
                renderer: {
                    gl: { LINEAR: 'LINEAR', CLAMP_TO_EDGE: 'CLAMP', RGBA: 'RGBA' },
                    createTexture2D: function ()
                    {
                        var texture = { args: Array.prototype.slice.call(arguments) };

                        node.created.push(texture);

                        return texture;
                    }
                },
                setCurrentBatchNode: function (batchNode)
                {
                    node.current = batchNode;
                }
            },

            run: function ()
            {
                this.runs++;
                this.instanceCount = 0;
                this.vertexCount = 0;
            },

            updateRenderOptions: function (lighting, alphaStrategy, gradient)
            {
                this.options.push([ lighting, alphaStrategy, gradient ]);
            },

            updateShaderConfig: function ()
            {
                this.configs++;
            }
        };

        return node;
    }

    function pixel (node, row, x)
    {
        var index = (row * 256 + x) * 4;

        return Array.prototype.slice.call(node._rampData, index, index + 4);
    }

    it('should be exported', function ()
    {
        expect(BatchHandlerShape).toBeDefined();
        expect(typeof proto.getGradientRow).toBe('function');
        expect(typeof proto.batchGradient).toBe('function');
    });

    describe('getGradientRow', function ()
    {
        it('should make a texture of 16 rows of 256 pixels for the first gradient', function ()
        {
            var node = makeNode();

            proto.getGradientRow.call(node, {}, stopsOf([ 0xff0000, 0x0000ff ]));

            expect(node.created.length).toBe(1);
            expect(node.rampTexture).toBe(node.created[0]);
            expect(node.textures).toEqual([ node.rampTexture ]);

            var args = node.created[0].args;

            expect(args.slice(0, 6)).toEqual([ 0, 'LINEAR', 'LINEAR', 'CLAMP', 'CLAMP', 'RGBA' ]);
            expect(args[6]).toBe(node._rampData);
            expect(args[7]).toBe(256);
            expect(args[8]).toBe(16);
            expect(node._rampData.length).toBe(256 * 16 * 4);
        });

        it('should not premultiply the texture, or flip it', function ()
        {
            var node = makeNode();

            proto.getGradientRow.call(node, {}, stopsOf([ 0xff0000, 0x0000ff ]));

            expect(node.created[0].args.slice(9, 12)).toEqual([ false, false, false ]);
        });

        it('should return the middle of the row, as a part of the height of the texture', function ()
        {
            var node = makeNode();

            expect(proto.getGradientRow.call(node, {}, stopsOf([ 1, 2 ]))).toBe(0.5 / 16);
            expect(proto.getGradientRow.call(node, {}, stopsOf([ 3, 4 ]))).toBe(1.5 / 16);
            expect(proto.getGradientRow.call(node, {}, stopsOf([ 5, 6 ]))).toBe(2.5 / 16);
        });

        it('should give the same gradient the same row, and not write it again', function ()
        {
            var node = makeNode();

            var row = proto.getGradientRow.call(node, {}, stopsOf([ 1, 2 ]));

            proto.getGradientRow.call(node, {}, stopsOf([ 3, 4 ]));

            node._rampDirty = false;

            expect(proto.getGradientRow.call(node, {}, stopsOf([ 1, 2 ]))).toBe(row);
            expect(node._rampDirty).toBe(false);
            expect(node.created.length).toBe(1);
        });

        it('should mark the texture as changed when a gradient is written to it', function ()
        {
            var node = makeNode();

            proto.getGradientRow.call(node, {}, stopsOf([ 1, 2 ]));

            expect(node._rampDirty).toBe(true);
        });

        it('should write the colors from the start of the gradient to its end', function ()
        {
            var node = makeNode();

            proto.getGradientRow.call(node, {}, stopsOf([ 0xff0000, 0x0000ff ]));

            expect(pixel(node, 0, 0)).toEqual([ 255, 0, 0, 255 ]);
            expect(pixel(node, 0, 255)).toEqual([ 0, 0, 255, 255 ]);
            expect(pixel(node, 0, 51)).toEqual([ 204, 0, 51, 255 ]);
            expect(pixel(node, 0, 204)).toEqual([ 51, 0, 204, 255 ]);
        });

        it('should write each gradient to its own row', function ()
        {
            var node = makeNode();

            proto.getGradientRow.call(node, {}, stopsOf([ 0xff0000, 0xff0000 ]));
            proto.getGradientRow.call(node, {}, stopsOf([ 0x00ff00, 0x00ff00 ]));

            expect(pixel(node, 0, 100)).toEqual([ 255, 0, 0, 255 ]);
            expect(pixel(node, 1, 100)).toEqual([ 0, 255, 0, 255 ]);
            expect(pixel(node, 2, 100)).toEqual([ 0, 0, 0, 0 ]);
        });

        it('should pass through a stop in the middle', function ()
        {
            var node = makeNode();

            proto.getGradientRow.call(node, {}, stopsOf([ 0xff0000, 0x00ff00, 0x0000ff ], null, [ 0, 0.2, 1 ]));

            expect(pixel(node, 0, 51)).toEqual([ 0, 255, 0, 255 ]);
            expect(pixel(node, 0, 102)).toEqual([ 0, 191, 64, 255 ]);
            expect(pixel(node, 0, 204)).toEqual([ 0, 64, 191, 255 ]);
        });

        it('should blend the alpha, and keep the color of a stop which cannot be seen', function ()
        {
            var node = makeNode();

            proto.getGradientRow.call(node, {}, stopsOf([ 0xff0000, 0xff0000 ], [ 0, 1 ]));

            expect(pixel(node, 0, 0)).toEqual([ 255, 0, 0, 0 ]);
            expect(pixel(node, 0, 51)).toEqual([ 255, 0, 0, 51 ]);
            expect(pixel(node, 0, 255)).toEqual([ 255, 0, 0, 255 ]);
        });

        it('should change color from one pixel to the next where two stops are in the same place', function ()
        {
            var node = makeNode();

            proto.getGradientRow.call(node, {}, stopsOf([ 0xff0000, 0xff0000, 0x0000ff, 0x0000ff ], null, [ 0, 0.5, 0.5, 1 ]));

            expect(pixel(node, 0, 127)).toEqual([ 255, 0, 0, 255 ]);
            expect(pixel(node, 0, 128)).toEqual([ 0, 0, 255, 255 ]);
        });

        it('should carry the first and last colors out to the ends', function ()
        {
            var node = makeNode();

            proto.getGradientRow.call(node, {}, stopsOf([ 0xff0000, 0x0000ff ], null, [ 0.4, 0.6 ]));

            expect(pixel(node, 0, 0)).toEqual([ 255, 0, 0, 255 ]);
            expect(pixel(node, 0, 100)).toEqual([ 255, 0, 0, 255 ]);
            expect(pixel(node, 0, 160)).toEqual([ 0, 0, 255, 255 ]);
            expect(pixel(node, 0, 255)).toEqual([ 0, 0, 255, 255 ]);
        });

        it('should fill the row with one color when there is one stop', function ()
        {
            var node = makeNode();

            proto.getGradientRow.call(node, {}, stopsOf([ 0x112233 ], [ 0.2 ]));

            expect(pixel(node, 0, 0)).toEqual([ 0x11, 0x22, 0x33, 51 ]);
            expect(pixel(node, 0, 255)).toEqual([ 0x11, 0x22, 0x33, 51 ]);
        });

        it('should draw the batch and then double the rows when they are all taken', function ()
        {
            var node = makeNode();
            var i;

            for (i = 0; i < 16; i++)
            {
                proto.getGradientRow.call(node, {}, stopsOf([ i, 0xff0000 ]));
            }

            expect(node.runs).toBe(0);
            expect(node._rampHeight).toBe(16);

            var row = proto.getGradientRow.call(node, {}, stopsOf([ 16, 0xff0000 ]));

            expect(node.runs).toBe(1);
            expect(node._rampHeight).toBe(32);
            expect(node._rampData.length).toBe(256 * 32 * 4);
            expect(row).toBe(16.5 / 32);
            expect(node.created.length).toBe(1);

            // The rows which were there are kept.
            expect(pixel(node, 3, 0)).toEqual([ 0, 0, 3, 255 ]);
            expect(pixel(node, 16, 0)).toEqual([ 0, 0, 16, 255 ]);

            // And are now a different part of the height.
            expect(proto.getGradientRow.call(node, {}, stopsOf([ 3, 0xff0000 ]))).toBe(3.5 / 32);
        });

        it('should stop at 256 rows, and then take the row which was asked for longest ago', function ()
        {
            var node = makeNode();
            var i;

            for (i = 0; i < 256; i++)
            {
                proto.getGradientRow.call(node, {}, stopsOf([ i, 0xff0000 ]));
            }

            expect(node._rampHeight).toBe(256);

            // Ask for the first again, so the second is the oldest.
            proto.getGradientRow.call(node, {}, stopsOf([ 0, 0xff0000 ]));

            var runs = node.runs;
            var row = proto.getGradientRow.call(node, {}, stopsOf([ 256, 0xff0000 ]));

            expect(node._rampHeight).toBe(256);
            expect(node.runs).toBe(runs + 1);
            expect(row).toBe(1.5 / 256);
            expect(pixel(node, 1, 0)).toEqual([ 0, 1, 0, 255 ]);

            // The first is still where it was.
            expect(proto.getGradientRow.call(node, {}, stopsOf([ 0, 0xff0000 ]))).toBe(0.5 / 256);

            // The one which lost its row is given the next oldest.
            expect(proto.getGradientRow.call(node, {}, stopsOf([ 1, 0xff0000 ]))).toBe(2.5 / 256);
            expect(pixel(node, 2, 0)).toEqual([ 0, 0, 1, 255 ]);
        });
    });

    describe('batchGradient', function ()
    {
        var indexes = [ 0, 1, 2, 2, 3, 0 ];
        var vertices = [ 10, 20, 10, 60, 90, 60, 90, 20 ];
        var coords = [ 0, 0.5, 0, 1.5, 1, 1.5, 1, 0.5 ];

        it('should write each vertex once, with its place in the gradient', function ()
        {
            var node = makeNode();

            proto.batchGradient.call(node, {}, indexes, vertices, coords, 0.25, 0.125, 0x80ffffff, false);

            var f32 = node.vertexBufferLayout.buffer.viewF32;
            var u32 = node.vertexBufferLayout.buffer.viewU32;

            expect(node.vertexCount).toBe(4);
            expect(node.instanceCount).toBe(2);

            for (var i = 0; i < 4; i++)
            {
                var offset = i * VERTEX_SIZE;

                expect(f32[offset]).toBe(vertices[i * 2]);
                expect(f32[offset + 1]).toBe(vertices[i * 2 + 1]);
                expect(f32[offset + 9]).toBe(8);
                expect(u32[offset + 14]).toBe(0x80ffffff);
                expect(f32[offset + 15]).toBe(coords[i * 2]);
                expect(f32[offset + 16]).toBe(coords[i * 2 + 1]);
                expect(f32[offset + 17]).toBe(0.25);
                expect(f32[offset + 18]).toBe(0.125);
            }

            expect(Array.prototype.slice.call(node.indexBuffer.viewU16, 0, 6)).toEqual([ 0, 1, 2, 2, 3, 0 ]);
        });

        it('should add to what is already in the batch', function ()
        {
            var node = makeNode();

            proto.batchGradient.call(node, {}, indexes, vertices, coords, -1, 0.125, 0xffffffff, false);
            proto.batchGradient.call(node, {}, [ 0, 1, 2 ], [ 1, 2, 3, 4, 5, 6 ], [ 0, 0, 1, 0, 2, 0 ], -1, 0.375, 0xffffffff, false);

            var f32 = node.vertexBufferLayout.buffer.viewF32;

            expect(node.vertexCount).toBe(7);
            expect(node.instanceCount).toBe(3);
            expect(Array.prototype.slice.call(node.indexBuffer.viewU16, 6, 9)).toEqual([ 4, 5, 6 ]);
            expect(f32[6 * VERTEX_SIZE]).toBe(5);
            expect(f32[6 * VERTEX_SIZE + 15]).toBe(2);
            expect(f32[6 * VERTEX_SIZE + 17]).toBe(-1);
            expect(f32[6 * VERTEX_SIZE + 18]).toBe(0.375);
        });

        it('should become the batch which is being built when it is empty', function ()
        {
            var node = makeNode();

            proto.batchGradient.call(node, {}, indexes, vertices, coords, -1, 0.125, 0xffffffff, false);

            expect(node.current).toBe(node);

            node.current = null;

            proto.batchGradient.call(node, {}, indexes, vertices, coords, -1, 0.125, 0xffffffff, false);

            expect(node.current).toBe(null);
        });

        it('should ask for the shader which draws gradients', function ()
        {
            var node = makeNode();
            var lighting = {};

            proto.batchGradient.call(node, { alphaStrategy: 'keep' }, indexes, vertices, coords, -1, 0.125, 0xffffffff, lighting);

            expect(node.options).toEqual([ [ lighting, 'keep', true ] ]);
            expect(node.options[0][0]).toBe(lighting);
            expect(node.runs).toBe(0);
        });

        it('should draw what is waiting when the shader has to change', function ()
        {
            var node = makeNode();

            node._renderOptionsChanged = true;
            node.instanceCount = 2;
            node.vertexCount = 4;

            proto.batchGradient.call(node, {}, indexes, vertices, coords, -1, 0.125, 0xffffffff, false);

            expect(node.runs).toBe(1);
            expect(node.configs).toBe(1);
            expect(node.vertexCount).toBe(4);
            expect(node.instanceCount).toBe(2);
        });

        it('should draw the batch when it is full, and carry on in the next', function ()
        {
            var node = makeNode();
            var many = [];

            // 20 triangles which share the same three points. The batch holds 16.
            for (var i = 0; i < 20; i++)
            {
                many.push(0, 1, 2);
            }

            proto.batchGradient.call(node, {}, many, [ 1, 2, 3, 4, 5, 6 ], [ 0, 0, 1, 0, 2, 0 ], -1, 0.125, 0xffffffff, false);

            expect(node.runs).toBe(1);
            expect(node.instanceCount).toBe(4);
            expect(node.vertexCount).toBe(3);
            expect(Array.prototype.slice.call(node.indexBuffer.viewU16, 0, 3)).toEqual([ 0, 1, 2 ]);
        });
    });

    describe('batchShape with a gradient', function ()
    {
        function makeMatrix (scale, tx, ty)
        {
            return { matrix: [ scale, 0, 0, scale, tx, ty ] };
        }

        function shape (node, matrix, kind, gradient, axisX, axisY)
        {
            proto.batchShape.call(node, {}, matrix, kind, 100, 50, 40, 20, 0, 0, 0, 0, 0, 0x80ffffff, 1, 2, 3, false, axisX, axisY, false, gradient);
        }

        it('should add 8 to the kind of the shape', function ()
        {
            var node = makeNode();

            shape(node, makeMatrix(1, 0, 0), 2, [ 0.01, 0, 0, 0.01, 0, 0, -1, 0.125 ]);

            var f32 = node.vertexBufferLayout.buffer.viewF32;

            for (var i = 0; i < 4; i++)
            {
                expect(f32[i * VERTEX_SIZE + 9]).toBe(10);
            }
        });

        it('should leave the kind alone when there is no gradient', function ()
        {
            var node = makeNode();

            shape(node, makeMatrix(1, 0, 0), 2);

            expect(node.vertexBufferLayout.buffer.viewF32[9]).toBe(2);
            expect(node.options[0][2]).toBe(false);
        });

        it('should give every corner the first tint', function ()
        {
            var node = makeNode();

            shape(node, makeMatrix(1, 0, 0), 1, [ 0.01, 0, 0, 0.01, 0, 0, -1, 0.125 ]);

            var u32 = node.vertexBufferLayout.buffer.viewU32;

            for (var i = 0; i < 4; i++)
            {
                expect(u32[i * VERTEX_SIZE + 14]).toBe(0x80ffffff);
            }
        });

        it('should give each corner of the quad where it is in the gradient', function ()
        {
            var node = makeNode();

            // One unit of the gradient is 100 pixels, from 50 across.
            shape(node, makeMatrix(1, 0, 0), 1, [ 0.01, 0, 0, 0.01, -0.5, 0, 0.5, 0.125 ]);

            var f32 = node.vertexBufferLayout.buffer.viewF32;

            // The quad reaches one pixel past the shape, which is 80 by 40 at 100 x 50.
            expect(f32[15]).toBeCloseTo(0.09, 6);
            expect(f32[16]).toBeCloseTo(0.29, 6);
            expect(f32[VERTEX_SIZE + 15]).toBeCloseTo(0.09, 6);
            expect(f32[VERTEX_SIZE + 16]).toBeCloseTo(0.71, 6);
            expect(f32[VERTEX_SIZE * 2 + 15]).toBeCloseTo(0.91, 6);
            expect(f32[VERTEX_SIZE * 2 + 16]).toBeCloseTo(0.71, 6);
            expect(f32[VERTEX_SIZE * 3 + 15]).toBeCloseTo(0.91, 6);
            expect(f32[VERTEX_SIZE * 3 + 16]).toBeCloseTo(0.29, 6);

            for (var i = 0; i < 4; i++)
            {
                expect(f32[i * VERTEX_SIZE + 17]).toBe(0.5);
                expect(f32[i * VERTEX_SIZE + 18]).toBe(0.125);
            }
        });

        it('should measure the gradient before the matrix, so it moves and scales with the shape', function ()
        {
            var a = makeNode();
            var b = makeNode();
            var gradient = [ 0.01, 0, 0, 0.01, -0.5, 0, -1, 0.125 ];

            shape(a, makeMatrix(1, 0, 0), 1, gradient);
            shape(b, makeMatrix(4, 300, -200), 1, gradient);

            var fa = a.vertexBufferLayout.buffer.viewF32;
            var fb = b.vertexBufferLayout.buffer.viewF32;

            // At four times the size, a pixel is a quarter as far across the shape.
            expect(fb[15]).toBeCloseTo(0.0975, 6);
            expect(fb[VERTEX_SIZE * 2 + 15]).toBeCloseTo(0.9025, 6);
            expect(fa[15]).toBeCloseTo(0.09, 6);

            // And the quad is somewhere else on the screen.
            expect(fb[0]).toBeCloseTo(300 + 4 * 59.75, 3);
            expect(fa[0]).toBeCloseTo(59, 3);
        });

        it('should follow the axis of a shape which has been turned', function ()
        {
            var node = makeNode();

            // Turned a quarter turn, so the long side of the shape runs down.
            shape(node, makeMatrix(1, 0, 0), 1, [ 0.01, 0, 0, 0.01, 0, 0, -1, 0.125 ], 0, 1);

            var f32 = node.vertexBufferLayout.buffer.viewF32;

            // The first corner is 41 back along the axis and 21 to its left.
            expect(f32[15]).toBeCloseTo(1.21, 6);
            expect(f32[16]).toBeCloseTo(0.09, 6);
        });

        it('should ask for the shader which draws gradients', function ()
        {
            var node = makeNode();

            shape(node, makeMatrix(1, 0, 0), 1, [ 0.01, 0, 0, 0.01, 0, 0, -1, 0.125 ]);

            expect(node.options[0][2]).toBe(true);
        });
    });
});
