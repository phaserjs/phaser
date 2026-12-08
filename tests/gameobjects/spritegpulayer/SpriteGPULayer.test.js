var SpriteGPULayer = require('../../../src/gameobjects/spritegpulayer/SpriteGPULayer');
var EasingEncoding = require('../../../src/gameobjects/spritegpulayer/EasingEncoding');
var EasingNaming = require('../../../src/gameobjects/spritegpulayer/EasingNaming');
var Texture = require('../../../src/textures/Texture');

describe('Phaser.GameObjects.SpriteGPULayer', function ()
{
    //  The number of bytes used by one member: 42 32-bit values.
    var STRIDE = 168;

    function createFrame (name, x)
    {
        return {
            name: name,
            cutX: x,
            cutY: 0,
            cutWidth: 16,
            cutHeight: 16,
            customPivot: false
        };
    }

    //  A spritesheet-like texture, with frames named 0 to 3, and __BASE.
    function createTexture ()
    {
        var texture = Object.create(Texture.prototype);

        texture.key = 'sheet';
        texture.manager = {};
        texture.frames = { __BASE: createFrame('__BASE', 0) };

        for (var i = 0; i < 4; i++)
        {
            texture.frames[i] = createFrame(i, i * 16);
        }

        texture.firstFrame = 0;

        return texture;
    }

    //  A layer with a plain array buffer, in place of the WebGL buffer and Submitter.
    function createLayer (size)
    {
        var texture = createTexture();
        var layer = Object.create(SpriteGPULayer.prototype);
        var dataBuffer = new ArrayBuffer(STRIDE * size);

        layer.submitterNode = {
            instanceBufferLayout: {
                layout: { stride: STRIDE },
                buffer: {
                    viewF32: new Float32Array(dataBuffer),
                    viewU32: new Uint32Array(dataBuffer),
                    viewU8: new Uint8Array(dataBuffer)
                }
            }
        };

        layer.scene = {
            renderer: {
                createUint8ArrayTexture: function (u8, width, height)
                {
                    return { data: u8, width: width, height: height, destroy: function () {} };
                }
            }
        };

        layer.size = size;
        layer.memberCount = 0;
        layer._segments = 24;
        layer.MAX_BUFFER_UPDATE_SEGMENTS_FULL = 0xffffff;
        layer.bufferUpdateSegments = 0;
        layer.bufferUpdateSegmentSize = Math.ceil(size / 24);
        layer.timeElapsed = 0;
        layer.EASE = EasingEncoding;
        layer.EASE_CODES = EasingNaming;
        layer._animationsEnabled = {};
        layer.texture = texture;
        layer.frame = texture.get();
        layer.frameDataTexture = null;
        layer.frameDataIndices = {};
        layer.frameDataIndicesInv = {};
        layer.animationData = [];
        layer.animationDataNames = {};
        layer.animationDataIndices = {};
        layer.nextMember = new ArrayBuffer(STRIDE);
        layer.nextMemberF32 = new Float32Array(layer.nextMember);
        layer.nextMemberU32 = new Uint32Array(layer.nextMember);

        layer.generateFrameDataTexture();

        return layer;
    }

    //  The frame index the shader reads for the member, from the raw buffer.
    function getFrameIndex (layer, index)
    {
        return layer.submitterNode.instanceBufferLayout.buffer.viewF32[(index * STRIDE / 4) + 24];
    }

    describe('addMember', function ()
    {
        it('should use the frame with the given number, when frame is a number', function ()
        {
            var layer = createLayer(4);

            layer.addMember({ frame: 3 });

            expect(getFrameIndex(layer, 0)).toBe(layer.frameDataIndices[3]);
            expect(layer.getMember(0).frame).toBe('3');
        });

        it('should use the frame with the given name, when frame is a string', function ()
        {
            var layer = createLayer(4);

            layer.addMember({ frame: '2' });

            expect(layer.getMember(0).frame).toBe('2');
        });

        it('should use the frame with the given number as the base of a frame animation', function ()
        {
            var layer = createLayer(4);

            layer.addMember({ frame: { base: 2, amplitude: 1, duration: 100, ease: 'Linear' } });

            expect(getFrameIndex(layer, 0)).toBe(layer.frameDataIndices[2]);
        });
    });

    describe('setAnimations', function ()
    {
        it('should accept frame numbers in the frames array', function ()
        {
            var layer = createLayer(4);

            expect(function ()
            {
                layer.setAnimations([ { name: 'spin', duration: 400, frames: [ 3, 1 ] } ]);
            }).not.toThrow();

            //  Animation frames come after the 5 texture frames, 6 16-bit values each.
            var u16 = new Uint16Array(layer.frameDataTexture.data.buffer);

            expect(u16[5 * 6]).toBe(48);
            expect(u16[6 * 6]).toBe(16);
        });
    });
});
