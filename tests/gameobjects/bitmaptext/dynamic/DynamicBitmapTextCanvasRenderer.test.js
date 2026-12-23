var DynamicBitmapTextCanvasRenderer = require('../../../../src/gameobjects/bitmaptext/dynamic/DynamicBitmapTextCanvasRenderer');
var helper = require('../../../helper');

function makeGlyph (kerning)
{
    return { x: 0, y: 0, width: 10, height: 10, xOffset: 0, yOffset: 0, xAdvance: 10, data: {}, kerning: kerning };
}

describe('DynamicBitmapTextCanvasRenderer', function ()
{
    var scene;

    beforeEach(async function ()
    {
        scene = await helper.createGame();
    });

    afterEach(function ()
    {
        helper.destroyGame();
    });

    it('should not carry the kerning at the end of a line over to the next line', function ()
    {
        //  B moves 2px to the left when it follows A
        scene.cache.bitmapFont.add('kerned', {
            data: {
                font: 'kerned',
                size: 16,
                lineHeight: 16,
                chars: { 65: makeGlyph({}), 66: makeGlyph({ 65: -2 }) }
            },
            texture: '__DEFAULT',
            frame: null
        });

        var text = scene.add.dynamicBitmapText(0, 0, 'kerned', 'AB\nAB');
        var ctx = document.createElement('canvas').getContext('2d');
        var renderer = { currentContext: ctx, blendModes: [], antialias: true };

        vi.spyOn(ctx, 'translate');

        DynamicBitmapTextCanvasRenderer(renderer, text, scene.cameras.main);

        //  The first call is for the origin, then there is one per character
        var positions = ctx.translate.mock.calls.slice(1);

        expect(positions).toEqual([ [ 0, 0 ], [ 8, 0 ], [ 0, 16 ], [ 8, 16 ] ]);
    });
});
