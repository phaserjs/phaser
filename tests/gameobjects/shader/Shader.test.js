var Shader = require('../../../src/gameobjects/shader/Shader');
var Vector2 = require('../../../src/math/Vector2');

describe('Phaser.GameObjects.Shader', function ()
{
    //  A Shader without a renderer, with only the properties these methods use.
    function createShader ()
    {
        var shader = Object.create(Shader.prototype);

        shader.textures = [];
        shader.textureCoordinateTopLeft = new Vector2(0, 1);
        shader.textureCoordinateTopRight = new Vector2(1, 1);
        shader.textureCoordinateBottomLeft = new Vector2(0, 0);
        shader.textureCoordinateBottomRight = new Vector2(1, 0);

        return shader;
    }

    describe('setTextureCoordinatesFromFrame', function ()
    {
        it('should return the Shader', function ()
        {
            var shader = createShader();
            var frame = { u0: 0.25, v0: 0.75, u1: 0.5, v1: 0.5 };

            expect(shader.setTextureCoordinatesFromFrame(frame)).toBe(shader);
        });

        it('should set the texture coordinates from the frame', function ()
        {
            var shader = createShader();
            var frame = { u0: 0.25, v0: 0.75, u1: 0.5, v1: 0.5 };

            shader.setTextureCoordinatesFromFrame(frame);

            expect(shader.textureCoordinateTopLeft.x).toBe(0.25);
            expect(shader.textureCoordinateTopLeft.y).toBe(0.75);
            expect(shader.textureCoordinateTopRight.x).toBe(0.5);
            expect(shader.textureCoordinateTopRight.y).toBe(0.75);
            expect(shader.textureCoordinateBottomLeft.x).toBe(0.25);
            expect(shader.textureCoordinateBottomLeft.y).toBe(0.5);
            expect(shader.textureCoordinateBottomRight.x).toBe(0.5);
            expect(shader.textureCoordinateBottomRight.y).toBe(0.5);
        });

        it('should look up a frame name in the first texture of the Shader', function ()
        {
            var shader = createShader();
            var frame = { u0: 0, v0: 1, u1: 0.5, v1: 0.5 };

            shader.textures.push({ get: function (name) { return name === 'tile' ? frame : null; } });

            expect(shader.setTextureCoordinatesFromFrame('tile')).toBe(shader);
            expect(shader.textureCoordinateBottomRight.x).toBe(0.5);
        });
    });
});
