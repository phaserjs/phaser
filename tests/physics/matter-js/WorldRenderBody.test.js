var World = require('../../../src/physics/matter-js/World');
var Bodies = require('../../../src/physics/matter-js/lib/factory/Bodies');
var Body = require('../../../src/physics/matter-js/lib/body/Body');

describe('Phaser.Physics.Matter.World#renderBody', function ()
{
    //  A mock Graphics object, which records the line segments of each path it strokes and fills.
    function createGraphics ()
    {
        var graphics = {
            stroked: [],
            filled: [],
            segments: [],
            pen: null,
            start: null
        };

        function key (a, b)
        {
            var p = Math.round(a.x) + ',' + Math.round(a.y);
            var q = Math.round(b.x) + ',' + Math.round(b.y);

            return (p < q) ? p + '-' + q : q + '-' + p;
        }

        graphics.beginPath = function () { this.segments = []; this.pen = null; this.start = null; return this; };
        graphics.moveTo = function (x, y) { this.pen = { x: x, y: y }; this.start = this.pen; return this; };
        graphics.lineTo = function (x, y)
        {
            var p = { x: x, y: y };

            this.segments.push(key(this.pen, p));
            this.pen = p;

            return this;
        };
        graphics.closePath = function ()
        {
            if (this.pen && this.start && (this.pen.x !== this.start.x || this.pen.y !== this.start.y))
            {
                this.segments.push(key(this.pen, this.start));
            }

            this.pen = this.start;

            return this;
        };
        graphics.arc = function () { return this; };
        graphics.fillStyle = function () { return this; };
        graphics.lineStyle = function () { return this; };
        graphics.strokePath = function () { this.stroked = this.stroked.concat(this.segments); return this; };
        graphics.fillPath = function () { this.filled.push(this.segments.slice()); return this; };

        return graphics;
    }

    var world = {
        debugConfig: {
            sensorFillColor: 0x0d177b,
            sensorLineColor: 0x1327e4,
            showSensors: true
        }
    };

    //  Two 20 x 20 squares side by side, from 0x0 to 40x20, which share the edge at x 20.
    function createCompoundBody ()
    {
        var left = Bodies.rectangle(10, 10, 20, 20);
        var right = Bodies.rectangle(30, 10, 20, 20);

        Bodies.flagCoincidentParts([ left, right ], 5);

        return Body.create({ parts: [ left, right ] });
    }

    function sorted (list)
    {
        return list.slice().sort();
    }

    var outside = [
        '0,0-20,0', '20,0-40,0',
        '40,0-40,20',
        '20,20-40,20', '0,20-20,20',
        '0,0-0,20'
    ];

    it('should flag the shared edge of the two parts as internal', function ()
    {
        var body = createCompoundBody();

        var internal = body.parts.slice(1).map(function (part)
        {
            return part.vertices.filter(function (v) { return v.isInternal; }).length;
        });

        expect(internal).toEqual([ 1, 1 ]);
    });

    it('should stroke every external edge of a compound body once, and no internal edge', function ()
    {
        var graphics = createGraphics();

        World.prototype.renderBody.call(world, createCompoundBody(), graphics, false, 0xff0000, 1, 1);

        expect(sorted(graphics.stroked)).toEqual(sorted(outside));
    });

    it('should stroke the internal edges too, if showInternalEdges is set', function ()
    {
        var graphics = createGraphics();

        World.prototype.renderBody.call(world, createCompoundBody(), graphics, true, 0xff0000, 1, 1);

        expect(sorted(graphics.stroked)).toEqual(sorted(outside.concat([ '20,0-20,20', '20,0-20,20' ])));
    });

    it('should fill the whole of each part, even when the internal edges are not stroked', function ()
    {
        var graphics = createGraphics();

        World.prototype.renderBody.call(world, createCompoundBody(), graphics, false, null, null, 1, 0x00ff00, 1);

        expect(graphics.filled.length).toBe(2);
        expect(sorted(graphics.filled[0])).toEqual(sorted([ '0,0-20,0', '20,0-20,20', '0,20-20,20', '0,0-0,20' ]));
        expect(sorted(graphics.filled[1])).toEqual(sorted([ '20,0-40,0', '40,0-40,20', '20,20-40,20', '20,0-20,20' ]));
        expect(graphics.stroked.length).toBe(0);
    });

    it('should stroke a body without internal edges as one closed path', function ()
    {
        var graphics = createGraphics();

        World.prototype.renderBody.call(world, Bodies.rectangle(10, 10, 20, 20), graphics, false, 0xff0000, 1, 1);

        expect(sorted(graphics.stroked)).toEqual(sorted([ '0,0-20,0', '20,0-20,20', '0,20-20,20', '0,0-0,20' ]));
    });

    it('should stroke the external edges of a part whose first vertex starts an internal edge', function ()
    {
        var body = createCompoundBody();
        var part = body.parts[1];

        //  Turn the vertices of the left part so that its internal edge comes first.
        while (!part.vertices[0].isInternal)
        {
            part.vertices.push(part.vertices.shift());
        }

        var graphics = createGraphics();

        World.prototype.renderBody.call(world, body, graphics, false, 0xff0000, 1, 1);

        expect(sorted(graphics.stroked)).toEqual(sorted(outside));
    });
});
