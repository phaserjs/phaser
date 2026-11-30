var helper = require('../../../../helper');
var SubmitterMeshToQuad = require('../../../../../src/renderer/webgl/renderNodes/submitter/SubmitterMeshToQuad');
var TransformerVertex = require('../../../../../src/renderer/webgl/renderNodes/transformer/TransformerVertex');

describe('Phaser.Renderer.WebGL.RenderNodes.SubmitterMeshToQuad', function ()
{
    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should submit ordered triangles with their shared edge and matching UVs', async function ()
    {
        var scene = await helper.createGame();
        var vertices = [
            0, 0, 0, 0,
            100, 0, 1, 0,
            0, 100, 0, 1,
            100, 100, 1, 0.5
        ];
        var indices = [ 0, 1, 2, 0, 2, 1, 3, 0 ];
        var mesh = scene.add.mesh2d(0, 0, '__DEFAULT', vertices, indices).buildOrderedIndices(2, true);

        var batchWithUV = vi.fn();
        mesh.customRenderNodes.BatchHandler = { batchWithUV: batchWithUV };

        var node = new SubmitterMeshToQuad();
        var drawingContext = { camera: scene.cameras.main };
        node.run(drawingContext, mesh, null, new TransformerVertex());

        expect(batchWithUV).toHaveBeenCalledOnce();

        // The handler writes the corners BL, TL, BR, TR into its triangle strip.
        // Its middle vertices must be 1 and 2, the shared edge of the input triangles.
        expect(batchWithUV.mock.calls[0].slice(2, 18)).toEqual([
            100, 0, 0, 0, 100, 100, 0, 100,
            1, 0, 0, 0, 1, 0.5, 0, 1
        ]);
    });
});
