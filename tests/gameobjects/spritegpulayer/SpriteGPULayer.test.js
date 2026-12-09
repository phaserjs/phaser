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

        //  Like a WebGL Renderer, it lists the textures, buffers and Vertex Array Objects it made.
        var renderer = {
            glTextureWrappers: [],
            glBufferWrappers: [],
            glVAOWrappers: [],
            glWrapper: {
                state: { vao: null },
                updateVAO: function (state)
                {
                    renderer.glWrapper.state.vao = state.vao;
                }
            },
            createUint8ArrayTexture: function (u8, width, height)
            {
                var texture = { data: u8, width: width, height: height, destroy: function () {} };

                renderer.glTextureWrappers.push(texture);

                return texture;
            },
            deleteTexture: function (texture)
            {
                var index = renderer.glTextureWrappers.indexOf(texture);

                if (index !== -1)
                {
                    renderer.glTextureWrappers.splice(index, 1);
                }

                texture.destroy();

                return renderer;
            },
            deleteBuffer: function (buffer)
            {
                var index = renderer.glBufferWrappers.indexOf(buffer);

                if (index !== -1)
                {
                    renderer.glBufferWrappers.splice(index, 1);
                }

                buffer.destroy();

                return renderer;
            }
        };

        var instanceBuffer = {
            viewF32: new Float32Array(dataBuffer),
            viewU32: new Uint32Array(dataBuffer),
            viewU8: new Uint8Array(dataBuffer),
            destroy: function () {}
        };

        var vertexBuffer = { destroy: function () {} };

        var vao = { destroyed: false };

        vao.destroy = function ()
        {
            vao.destroyed = true;
        };

        renderer.glBufferWrappers.push(instanceBuffer, vertexBuffer);
        renderer.glVAOWrappers.push(vao);

        layer.submitterNode = {
            instanceBufferLayout: {
                layout: { stride: STRIDE },
                buffer: instanceBuffer
            },
            vertexBufferLayout: {
                buffer: vertexBuffer
            },
            programManager: {
                programs: {
                    SpriteGPULayer: { program: {}, vao: vao, config: {} }
                }
            }
        };

        layer.scene = { renderer: renderer };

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

        it('should add the animations of a second call after the frames of the first', function ()
        {
            var layer = createLayer(4);

            layer.setAnimations([ { name: 'first', duration: 400, frames: [ 0, 1 ] } ]);
            layer.setAnimations([ { name: 'second', duration: 400, frames: [ 3, 2 ] } ]);

            var first = layer.animationDataNames.first;
            var second = layer.animationDataNames.second;

            //  The 5 texture frames, then the 2 frames of the first animation, then the 2 of the second.
            expect(first.index).toBe(5);
            expect(second.index).toBe(7);
            expect(layer.animationDataIndices[5]).toBe(first);
            expect(layer.animationDataIndices[7]).toBe(second);

            var u16 = new Uint16Array(layer.frameDataTexture.data.buffer);

            expect(u16[5 * 6]).toBe(0);
            expect(u16[6 * 6]).toBe(16);
            expect(u16[7 * 6]).toBe(48);
            expect(u16[8 * 6]).toBe(32);
        });

        it('should give a member the frames of an animation from a second call', function ()
        {
            var layer = createLayer(4);

            layer.setAnimations([ { name: 'first', duration: 400, frames: [ 0, 1 ] } ]);
            layer.setAnimations([ { name: 'second', duration: 400, frames: [ 3, 2 ] } ]);

            layer.addMember({ animation: 'first' });
            layer.addMember({ animation: 'second' });

            expect(getFrameIndex(layer, 0)).toBe(5);
            expect(getFrameIndex(layer, 1)).toBe(7);
        });

        it('should take the old frame data texture off the list of the renderer', function ()
        {
            var layer = createLayer(4);
            var renderer = layer.scene.renderer;

            layer.setAnimations([ { name: 'first', duration: 400, frames: [ 0, 1 ] } ]);
            layer.setAnimations([ { name: 'second', duration: 400, frames: [ 3, 2 ] } ]);

            expect(renderer.glTextureWrappers).toEqual([ layer.frameDataTexture ]);
        });
    });

    describe('preDestroy', function ()
    {
        it('should take the frame data texture off the list of the renderer', function ()
        {
            var layer = createLayer(4);
            var renderer = layer.scene.renderer;

            layer.preDestroy();

            expect(renderer.glTextureWrappers.length).toBe(0);
        });

        it('should delete the buffers of its Submitter Render Node', function ()
        {
            var layer = createLayer(4);
            var renderer = layer.scene.renderer;

            layer.preDestroy();

            expect(renderer.glBufferWrappers.length).toBe(0);
        });

        it('should destroy the Vertex Array Objects of its Submitter Render Node, and take them off the list of the renderer', function ()
        {
            var layer = createLayer(4);
            var renderer = layer.scene.renderer;
            var vao = layer.submitterNode.programManager.programs.SpriteGPULayer.vao;

            renderer.glWrapper.state.vao = vao;

            layer.preDestroy();

            expect(vao.destroyed).toBe(true);
            expect(renderer.glVAOWrappers.length).toBe(0);
            expect(renderer.glWrapper.state.vao).toBeNull();
        });
    });

    describe('getMember', function ()
    {
        it('should return the loop setting of an animation', function ()
        {
            var layer = createLayer(4);

            layer.addMember({
                x: { base: 10, amplitude: 5, duration: 100, ease: 'Quad.easeOut', loop: false },
                y: { base: 20, amplitude: 5, duration: 100, ease: 'Quad.easeOut' }
            });

            var member = layer.getMember(0);

            expect(member.x.loop).toBe(false);
            expect(member.y.loop).toBe(true);
        });

        it('should return the loop setting of a Gravity animation', function ()
        {
            var layer = createLayer(4);

            layer.addMember({
                y: { base: 20, velocity: 10, duration: 100, ease: 'Gravity', loop: false }
            });

            expect(layer.getMember(0).y.loop).toBe(false);
        });

        it('should keep a non-looping animation non-looping, when the member is passed back to editMember', function ()
        {
            var layer = createLayer(4);

            layer.addMember({
                x: { base: 10, amplitude: 5, duration: 100, ease: 'Quad.easeOut', loop: false }
            });

            layer.editMember(0, layer.getMember(0));

            var member = layer.getMember(0);

            expect(member.x.loop).toBe(false);
            expect(member.x.base).toBe(10);
            expect(member.x.amplitude).toBe(5);
            expect(member.x.duration).toBe(100);
            expect(member.x.ease).toBe(EasingEncoding['Quad.easeOut']);
        });

        it('should return a number for an animation with the None ease', function ()
        {
            var layer = createLayer(4);

            layer.addMember({
                x: { base: 10, amplitude: 5, duration: 100, ease: 'None' }
            });

            expect(layer.getMember(0).x).toBe(10);
        });

        it('should return a static frame as its name', function ()
        {
            var layer = createLayer(4);

            layer.addMember({ frame: 1 });

            expect(layer.getMember(0).frame).toBe('1');
        });

        it('should return a frame animation as an object, with the name of its first frame in base', function ()
        {
            var layer = createLayer(4);

            layer.addMember({ frame: { base: 1, amplitude: 2, duration: 300, ease: 'Linear', yoyo: false } });

            var frame = layer.getMember(0).frame;

            expect(frame.base).toBe('1');
            expect(frame.amplitude).toBe(2);
            expect(frame.duration).toBe(300);
            expect(frame.ease).toBe(EasingEncoding.Linear);
            expect(frame.yoyo).toBe(false);
            expect(frame.loop).toBe(true);
        });

        it('should keep a frame animation, when the member is passed back to editMember', function ()
        {
            var layer = createLayer(4);

            layer.addMember({ frame: { base: 1, amplitude: 2, duration: 300, ease: 'Quad.easeIn' } });

            layer.editMember(0, layer.getMember(0));

            var frame = layer.getMember(0).frame;

            expect(getFrameIndex(layer, 0)).toBe(layer.frameDataIndices[1]);
            expect(frame.base).toBe('1');
            expect(frame.amplitude).toBe(2);
            expect(frame.duration).toBe(300);
            expect(frame.ease).toBe(EasingEncoding['Quad.easeIn']);
            expect(frame.yoyo).toBe(true);
        });

        it('should return an animation given by name as its name', function ()
        {
            var layer = createLayer(4);

            layer.setAnimations([ { name: 'spin', duration: 400, frames: [ 0, 1, 2 ] } ]);
            layer.addMember({ animation: 'spin' });

            var member = layer.getMember(0);

            expect(member.animation).toBe('spin');
            expect(member.frame).toBeUndefined();
        });

        it('should return an animation as its name when it has a duration which a 32-bit float cannot hold exactly', function ()
        {
            var layer = createLayer(4);

            layer.setAnimations([ { name: 'spin', duration: 1000 / 3, frames: [ 0, 1, 2 ] } ]);
            layer.addMember({ animation: 'spin' });

            expect(layer.getMember(0).animation).toBe('spin');
        });

        it('should return an animation with timing of its own as an object, with its name in base', function ()
        {
            var layer = createLayer(4);

            layer.setAnimations([ { name: 'spin', duration: 400, frames: [ 0, 1, 2 ] } ]);
            layer.addMember({ animation: { base: 'spin', duration: 800, yoyo: true } });

            var animation = layer.getMember(0).animation;

            expect(animation.base).toBe('spin');
            expect(animation.amplitude).toBe(3);
            expect(animation.duration).toBe(800);
            expect(animation.ease).toBe(EasingEncoding.Linear);
            expect(animation.yoyo).toBe(true);
        });

        it('should keep the timing of an animation, when the member is passed back to editMember', function ()
        {
            var layer = createLayer(4);

            layer.setAnimations([ { name: 'spin', duration: 400, frames: [ 0, 1, 2 ] } ]);
            layer.addMember({ animation: { base: 'spin', amplitude: 2, duration: 800, ease: 'Quad.easeOut' } });

            layer.editMember(0, layer.getMember(0));

            var animation = layer.getMember(0).animation;

            expect(animation.base).toBe('spin');
            expect(animation.amplitude).toBe(2);
            expect(animation.duration).toBe(800);
            expect(animation.ease).toBe(EasingEncoding['Quad.easeOut']);
            expect(animation.yoyo).toBe(false);
        });
    });
});
