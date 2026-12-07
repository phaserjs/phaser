/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 * @skills       npx skills add phaserjs/skills
 */

var BatchGradient = require('./BatchGradientWebGL');
var Commands = require('./Commands');
var GetCalcMatrix = require('../GetCalcMatrix');
var GetJoinLimit = require('./GetJoinLimit');
var SetGradientValues = require('./SetGradientValues');
var Utils = require('../../renderer/webgl/Utils');
var TransformMatrix = require('../components/TransformMatrix');

var Point = function (x, y, width)
{
    this.x = x;
    this.y = y;
    this.width = width;
};

//  The points of the paths being drawn.
//  A Graphics object builds its paths again every time it renders,
//  so the points are taken from this pool, rather than created each time.
//  They are free to use again as soon as a new path begins.
var pointPool = [];
var pointPoolIndex = 0;

var GetPoint = function (x, y, width)
{
    var point = pointPool[pointPoolIndex];

    if (point)
    {
        point.x = x;
        point.y = y;
        point.width = width;
    }
    else
    {
        point = new Point(x, y, width);

        pointPool[pointPoolIndex] = point;
    }

    pointPoolIndex++;

    return point;
};

//  A path, which is a list of points. `count` is how many it has.
//  The list is used again every time the path comes out of the pool, and it
//  is only cut to the length of the path when the path is drawn. So a path
//  with as many points as it had the last time doesn't change the length of
//  the list, and the list never has to grow again.
var Path = function ()
{
    this.points = [];
    this.count = 0;
};

Path.prototype.addPoint = function (x, y, width)
{
    var point = this.points[this.count - 1];

    if (point.x === x && point.y === y)
    {
        return;
    }

    this.points[this.count++] = GetPoint(x, y, width);
};

//  Closes the path, by adding its first point to the end of it.
Path.prototype.close = function ()
{
    this.points[this.count++] = this.points[0];
};

//  Returns the points of the path, ready to be drawn.
Path.prototype.getPoints = function ()
{
    var points = this.points;

    if (points.length !== this.count)
    {
        points.length = this.count;
    }

    return points;
};

//  The paths being drawn come from a pool as well, so that the list of
//  points each one has is used again, and doesn't have to grow every time.
var pathPool = [];
var pathPoolIndex = 0;

var GetPath = function (x, y, width)
{
    var path = pathPool[pathPoolIndex];

    if (!path)
    {
        path = new Path();

        pathPool[pathPoolIndex] = path;
    }

    pathPoolIndex++;

    path.points[0] = GetPoint(x, y, width);
    path.count = 1;

    return path;
};

var PI2 = Math.PI * 2;
var HALF_PI = Math.PI / 2;
var ITER_STEP = 0.01;

//  The angle an arc turns through, from where it starts.
var GetSweep = function (startAngle, endAngle, anticlockwise)
{
    endAngle -= startAngle;

    if (anticlockwise)
    {
        if (endAngle < -PI2)
        {
            endAngle = -PI2;
        }
        else if (endAngle > 0)
        {
            endAngle = -PI2 + endAngle % PI2;
        }
    }
    else if (endAngle > PI2)
    {
        endAngle = PI2;
    }
    else if (endAngle < 0)
    {
        endAngle = PI2 + endAngle % PI2;
    }

    return endAngle;
};

//  Adds the points of an arc to the last path, or starts a new path with them.
//  Each point is the one before it, turned by the angle of one step, which
//  is much quicker than working out a sine and a cosine for every point.
var ArcTo = function (path, lastPath, x, y, radius, startAngle, sweep, overshoot, lineWidth)
{
    var iteration = 0;
    var step = sweep * ITER_STEP;
    var stepCos = Math.cos(step);
    var stepSin = Math.sin(step);
    var cos = Math.cos(startAngle);
    var sin = Math.sin(startAngle);
    var next;

    if (lastPath === null)
    {
        lastPath = GetPath(x + cos * radius, y + sin * radius, lineWidth);
        path.push(lastPath);
        iteration += ITER_STEP;

        next = cos * stepCos - sin * stepSin;
        sin = sin * stepCos + cos * stepSin;
        cos = next;
    }

    while (iteration < 1 + overshoot)
    {
        lastPath.addPoint(x + cos * radius, y + sin * radius, lineWidth);

        iteration += ITER_STEP;

        next = cos * stepCos - sin * stepSin;
        sin = sin * stepCos + cos * stepSin;
        cos = next;
    }

    // The last point is worked out on its own, so it is exactly on the end.
    var ta = sweep + startAngle;

    lastPath.addPoint(x + Math.cos(ta) * radius, y + Math.sin(ta) * radius, lineWidth);

    return lastPath;
};

//  Builds the points of the path made by a run of commands,
//  which must hold nothing but MOVE_TO, LINE_TO and ARC.
//  A shape which was recognised in the command list is drawn without its
//  points. This makes them after all, if the path is added to afterwards.
var BuildPath = function (commands, from, to, path, lineWidth)
{
    var lastPath = null;
    var x, y, radius, startAngle, endAngle, anticlockwise;

    for (var i = from; i < to; i++)
    {
        switch (commands[i])
        {
            case Commands.MOVE_TO:
            {
                x = commands[++i];
                y = commands[++i];

                lastPath = GetPath(x, y, lineWidth);
                path.push(lastPath);
                break;
            }

            case Commands.LINE_TO:
            {
                x = commands[++i];
                y = commands[++i];

                if (lastPath !== null)
                {
                    lastPath.addPoint(x, y, lineWidth);
                }
                else
                {
                    lastPath = GetPath(x, y, lineWidth);
                    path.push(lastPath);
                }
                break;
            }

            case Commands.ARC:
            {
                x = commands[++i];
                y = commands[++i];
                radius = commands[++i];
                startAngle = commands[++i];
                endAngle = commands[++i];
                anticlockwise = commands[++i];

                lastPath = ArcTo(path, lastPath, x, y, radius, startAngle, GetSweep(startAngle, endAngle, anticlockwise), commands[++i], lineWidth);
                break;
            }
        }
    }

    return lastPath;
};

var Near = function (a, b)
{
    return Math.abs(a - b) <= 0.000001 * (1 + Math.abs(a) + Math.abs(b));
};

//  The shapes which can be recognised in the command list.
var SHAPE_NONE = 0;
var SHAPE_CIRCLE = 1;
var SHAPE_ROUNDED = 2;
var SHAPE_ARC = 3;
var SHAPE_ELLIPSE = 4;

//  The shape which is waiting to be filled or stroked.
//  `from` and `to` are the commands which make its path.
//  `kind` is the kind of shape the Submitter is to draw: 1 is a box,
//  which is also a circle, and 2 is an ellipse.
//  An arc is kept as its angles instead. `start` is where it starts and
//  `sweep` is how far it turns. `fromCenter` and `toCenter` say if the path
//  comes from the center of the arc, or goes back to it, which makes it a
//  slice. `closed` says if the path has been closed.
var shape = {
    type: SHAPE_NONE,
    kind: 1,
    from: 0,
    to: 0,
    lineWidth: 0,
    split: false,
    x: 0,
    y: 0,
    halfWidth: 0,
    halfHeight: 0,
    tl: 0,
    tr: 0,
    br: 0,
    bl: 0,
    start: 0,
    sweep: 0,
    fromCenter: false,
    toCenter: false,
    centerWidth: 0,
    closed: false
};

//  Builds the points of the shape which is waiting to be drawn, because
//  its path is being added to, or it is to be drawn in a way that needs them.
//  The shape is no longer waiting after this. Returns the last path.
var BuildShape = function (commands, path, lastPath)
{
    var type = shape.type;

    shape.type = SHAPE_NONE;

    if (type !== SHAPE_ARC)
    {
        return BuildPath(commands, shape.from, shape.to, path, shape.lineWidth);
    }

    //  The points of an arc carry on from the center, if the path began there.
    lastPath = ArcTo(path, lastPath, shape.x, shape.y, shape.halfWidth, shape.start, shape.sweep, 0, shape.lineWidth);

    if (shape.toCenter)
    {
        lastPath.addPoint(shape.x, shape.y, shape.centerWidth);
    }

    if (shape.closed)
    {
        lastPath.close();
    }

    return lastPath;
};

//  Draws the arc which is waiting to be drawn, as one quad.
//  Kind 3 is the slice of the circle which the arc is the edge of, or the
//  arc itself if it is stroked. Kind 4 is the circle on the arc's side of
//  a straight line between its ends, which is an arc filled on its own.
var BatchArc = function (shapeNode, currentContext, matrix, kind, halfStroke, tint, lighting, hardEdges, gradient)
{
    var middle = shape.start + shape.sweep / 2;
    var half = Math.abs(shape.sweep) / 2;

    shapeNode.batchShape(
        currentContext,
        matrix,
        kind,
        shape.x,
        shape.y,
        shape.halfWidth,
        shape.halfWidth,
        halfStroke,
        Math.cos(middle),
        Math.sin(middle),
        Math.cos(half),
        Math.sin(half),
        tint.TL,
        tint.TR,
        tint.BL,
        tint.BR,
        lighting,
        1, 0,
        hardEdges,
        gradient
    );
};

//  Are the commands after the BEGIN_PATH at `index` the path of a rectangle
//  with rounded corners, exactly as `fillRoundedRect` writes it, or as
//  `strokeRoundedRect` does, which begins a new path at every corner?
//  Every value is checked, because a command and a coordinate are both just
//  numbers. Returns the index of the command after the path, or 0.
var MatchRoundedRect = function (commands, index, split, out)
{
    var skip = split ? 3 : 0;
    var step = 11 + skip;
    var first = index + 7 + skip;
    var end = first + step * 3 + 8;

    if (end > commands.length)
    {
        return 0;
    }

    var arc;

    for (var i = 0; i < 4; i++)
    {
        arc = first + step * i;

        //  Each corner is a line, then an arc which turns clockwise.
        //  One which turns the other way is a corner which curves inwards.
        if (commands[arc] !== Commands.ARC || commands[arc + 6] || commands[arc - 3 - skip] !== Commands.LINE_TO)
        {
            return 0;
        }

        if (split && (
            commands[arc - 3] !== Commands.MOVE_TO ||
            commands[arc - 2] !== commands[arc - 5] ||
            commands[arc - 1] !== commands[arc - 4]
        ))
        {
            return 0;
        }
    }

    var a0 = first;
    var a1 = first + step;
    var a2 = a1 + step;
    var a3 = a2 + step;

    var tr = commands[a0 + 3];
    var br = commands[a1 + 3];
    var bl = commands[a2 + 3];
    var tl = commands[a3 + 3];

    var right = commands[a0 + 1] + tr;
    var top = commands[a0 + 2] - tr;
    var bottom = commands[a1 + 2] + br;
    var left = commands[a2 + 1] - bl;

    var width = right - left;
    var height = bottom - top;
    var maxRadius = Math.min(width, height) / 2 + 0.000001;

    //  The corners can only be drawn if none of them reaches past the middle.
    if (!(
        width >= 0 && height >= 0 &&
        tl >= 0 && tr >= 0 && br >= 0 && bl >= 0 &&
        tl <= maxRadius && tr <= maxRadius && br <= maxRadius && bl <= maxRadius
    ))
    {
        return 0;
    }

    if (
        Near(commands[index + 2], left + tl) && Near(commands[index + 3], top) &&

        Near(commands[a0 - 2 - skip], right - tr) && Near(commands[a0 - 1 - skip], top) &&
        Near(commands[a0 + 4], -HALF_PI) && Near(commands[a0 + 5], 0) &&

        Near(commands[a1 - 2 - skip], right) && Near(commands[a1 - 1 - skip], bottom - br) &&
        Near(commands[a1 + 1], right - br) &&
        Near(commands[a1 + 4], 0) && Near(commands[a1 + 5], HALF_PI) &&

        Near(commands[a2 - 2 - skip], left + bl) && Near(commands[a2 - 1 - skip], bottom) &&
        Near(commands[a2 + 2], bottom - bl) &&
        Near(commands[a2 + 4], HALF_PI) && Near(commands[a2 + 5], Math.PI) &&

        Near(commands[a3 - 2 - skip], left) && Near(commands[a3 - 1 - skip], top + tl) &&
        Near(commands[a3 + 1], left + tl) && Near(commands[a3 + 2], top + tl) &&
        Near(commands[a3 + 4], -Math.PI) && Near(commands[a3 + 5], -HALF_PI)
    )
    {
        out.split = split;
        out.x = left + width / 2;
        out.y = top + height / 2;
        out.halfWidth = width / 2;
        out.halfHeight = height / 2;
        out.tl = tl;
        out.tr = tr;
        out.br = br;
        out.bl = bl;

        return end;
    }

    return 0;
};

//  Are the commands after the BEGIN_PATH at `index` the path of an ellipse,
//  as `fillEllipse` and `strokeEllipse` write it? That is a move to the
//  right-hand end of the ellipse, a line to each of the points around it,
//  which are spaced evenly by angle, and a last line back to the start.
//  Every point is checked. An ellipse of fewer than 32 points was set to
//  draw a polygon, so it isn't matched.
//  Returns the index of the command after the path, or 0.
var MatchEllipse = function (commands, index, out)
{
    var first = index + 4;
    var length = commands.length;
    var end = first;

    while (end + 2 < length && commands[end] === Commands.LINE_TO)
    {
        end += 3;
    }

    var count = (end - first) / 3;

    if (count < 32)
    {
        return 0;
    }

    var startX = commands[index + 2];
    var startY = commands[index + 3];

    //  The last line goes back to the start.
    if (commands[end - 2] !== startX || commands[end - 1] !== startY)
    {
        return 0;
    }

    //  The first point is on the right, level with the center. The size is
    //  worked out from the points half way and a quarter of the way round.
    var step = PI2 / count;
    var half = count >> 1;
    var quarter = Math.round(count / 4);

    var halfWidth = (startX - commands[first + half * 3 - 2]) / (1 - Math.cos(step * half));
    var halfHeight = (commands[first + quarter * 3 - 1] - startY) / Math.sin(step * quarter);
    var x = startX - halfWidth;

    if (!(halfWidth !== 0 && halfHeight !== 0))
    {
        return 0;
    }

    var stepCos = Math.cos(step);
    var stepSin = Math.sin(step);
    var cos = 1;
    var sin = 0;
    var next;

    for (var i = first + 1; i < end - 3; i += 3)
    {
        next = cos * stepCos - sin * stepSin;
        sin = sin * stepCos + cos * stepSin;
        cos = next;

        if (!Near(commands[i], x + halfWidth * cos) || !Near(commands[i + 1], startY + halfHeight * sin))
        {
            return 0;
        }
    }

    out.split = false;
    out.x = x;
    out.y = startY;
    out.halfWidth = Math.abs(halfWidth);
    out.halfHeight = Math.abs(halfHeight);

    return end;
};

//  Are the commands from the BEGIN_PATH at `index` the four lines which
//  `strokeRect` writes? If so, the rectangle is put in `out`.
var MatchStrokeRect = function (commands, index, lineWidth, out)
{
    if (index + 32 > commands.length || !(lineWidth > 0))
    {
        return false;
    }

    for (var i = index; i < index + 32; i += 8)
    {
        if (
            commands[i] !== Commands.BEGIN_PATH ||
            commands[i + 1] !== Commands.MOVE_TO ||
            commands[i + 4] !== Commands.LINE_TO ||
            commands[i + 7] !== Commands.STROKE_PATH
        )
        {
            return false;
        }
    }

    var left = commands[index + 2];
    var top = commands[index + 3];
    var bottom = commands[index + 6];
    var right = commands[index + 10];
    var half = lineWidth / 2;

    if (
        right >= left && bottom >= top &&

        //  The left side, then the right side.
        commands[index + 5] === left &&
        commands[index + 11] === top && commands[index + 13] === right && commands[index + 14] === bottom &&

        //  The top, then the bottom. They reach out to the corners.
        Near(commands[index + 18], left - half) && commands[index + 19] === top &&
        Near(commands[index + 21], right + half) && commands[index + 22] === top &&
        Near(commands[index + 26], left - half) && commands[index + 27] === bottom &&
        Near(commands[index + 29], right + half) && commands[index + 30] === bottom
    )
    {
        out.x = (left + right) / 2;
        out.y = (top + bottom) / 2;
        out.halfWidth = (right - left) / 2;
        out.halfHeight = (bottom - top) / 2;

        return true;
    }

    return false;
};

//  The gradients which shapes are being filled and stroked with, each as the
//  eight values which `BatchHandlerShape.batchShape` takes. The first six
//  take a position in the Graphics object to where it is in the gradient.
var fillValues = [ 0, 0, 0, 0, 0, 0, 0, 0 ];
var strokeValues = [ 0, 0, 0, 0, 0, 0, 0, 0 ];

//  The corners of a rectangle or a triangle which is filled with a gradient.
var gradientPoints = [ 0, 0, 0, 0, 0, 0, 0, 0 ];

var matrixStack = [];
var tempMatrix = new TransformMatrix();
var renderMatrix = new TransformMatrix();
var fillTint = { TL: 0, TR: 0, BL: 0, BR: 0 };
var strokeTint = { TL: 0, TR: 0, BL: 0, BR: 0 };
var trianglePath = [
    { x: 0, y: 0, width: 0 },
    { x: 0, y: 0, width: 0 },
    { x: 0, y: 0, width: 0 },
    { x: 0, y: 0, width: 0 }
];

/**
 * Renders this Game Object with the WebGL Renderer to the given Camera.
 * The object will not render if any of its renderFlags are set or it is being actively filtered out by the Camera.
 * This method should not be called directly. It is a utility function of the Render module.
 *
 * @method Phaser.GameObjects.Graphics#renderWebGL
 * @since 3.0.0
 * @private
 *
 * @param {Phaser.Renderer.WebGL.WebGLRenderer} renderer - A reference to the current active WebGL renderer.
 * @param {Phaser.GameObjects.Graphics} src - The Game Object being rendered in this call.
 * @param {Phaser.Renderer.WebGL.DrawingContext} drawingContext - The current drawing context.
 * @param {Phaser.GameObjects.Components.TransformMatrix} parentMatrix - This transform matrix is defined if the game object is nested
 */
var GraphicsWebGLRenderer = function (renderer, src, drawingContext, parentMatrix)
{
    //  The triangles of the paths which were filled the last time this rendered.
    var fillPathCache = src.fillPathCache;
    var fillPathIndex = 0;

    if (src.commandBuffer.length === 0)
    {
        fillPathCache.length = 0;

        return;
    }

    var customRenderNodes = src.customRenderNodes;
    var defaultRenderNodes = src.defaultRenderNodes;
    var submitterNode = customRenderNodes.Submitter || defaultRenderNodes.Submitter;
    var lighting = src.lighting;
    var hardEdges = src.hardEdges;

    //  A Submitter which can draw shapes takes a circle, an ellipse, an arc,
    //  a slice, a rectangle with rounded corners, a stroked rectangle or a
    //  single line as one quad. Everything else is drawn as triangles, and so are
    //  these when another node has been set to fill or stroke paths.
    var shapeNode = (submitterNode.sdf && !customRenderNodes.FillPath && !customRenderNodes.StrokePath) ? submitterNode : null;

    var currentContext = drawingContext;

    var camera = currentContext.camera;
    camera.addToRenderList(src);

    var calcMatrix = GetCalcMatrix(src, camera, parentMatrix, !drawingContext.useCanvas).calc;

    var currentMatrix = tempMatrix.loadIdentity();

    var commands = src.commandBuffer;
    var alpha = src.alpha;

    var pathDetailThreshold = Math.max(
        src.pathDetailThreshold,
        renderer.config.pathDetailThreshold,
        0
    );

    var lineWidth = 1;

    //  How long the point of a join may be, and how joins are drawn.
    //  A path can be given its own.
    var miterLimit = src.defaultMiterLimit;
    var lineJoin = src.defaultLineJoin;

    //  The gradients which shapes are filled and stroked with, if there are
    //  any, and the node which draws them. A gradient which has no length
    //  draws nothing.
    var fillGradient = null;
    var fillNothing = false;
    var fillStops = null;
    var strokeGradient = null;
    var strokeNothing = false;
    var strokeStops = null;
    var gradientNode = null;

    var cmd;
    var end, points, halfStroke;

    var path = [];
    var pathIndex = 0;
    var pathOpen = true;
    var lastPath = null;

    pointPoolIndex = 0;
    pathPoolIndex = 0;

    shape.type = SHAPE_NONE;

    var getTint = Utils.getTintAppendFloatAlpha;

    for (var cmdIndex = 0; cmdIndex < commands.length; cmdIndex++)
    {
        cmd = commands[cmdIndex];

        switch (cmd)
        {
            case Commands.BEGIN_PATH:
            {
                path.length = 0;
                lastPath = null;
                pathOpen = true;

                // Nothing refers to the previous paths or their points now.
                pointPoolIndex = 0;
                pathPoolIndex = 0;

                shape.type = SHAPE_NONE;

                if (shapeNode && commands[cmdIndex + 1] === Commands.MOVE_TO)
                {
                    if (MatchStrokeRect(commands, cmdIndex, lineWidth, shape))
                    {
                        // The four lines of `strokeRect` are drawn as one shape,
                        // so they don't overlap at the corners.
                        if (!strokeNothing)
                        {
                            calcMatrix.multiply(currentMatrix, renderMatrix);

                            shapeNode.batchShape(
                                currentContext,
                                renderMatrix,
                                1,
                                shape.x,
                                shape.y,
                                shape.halfWidth,
                                shape.halfHeight,
                                lineWidth / 2,
                                0, 0, 0, 0,
                                strokeTint.TL,
                                strokeTint.TR,
                                strokeTint.BL,
                                strokeTint.BR,
                                lighting,
                                1, 0,
                                hardEdges,
                                strokeGradient
                            );
                        }

                        // Leave the path as the fourth line, as it would have been.
                        cmdIndex += 24;
                        lastPath = BuildPath(commands, cmdIndex + 1, cmdIndex + 7, path, lineWidth);
                        cmdIndex += 7;
                    }
                    else
                    {
                        end = MatchRoundedRect(commands, cmdIndex, false, shape) || MatchRoundedRect(commands, cmdIndex, true, shape);

                        if (end)
                        {
                            shape.type = SHAPE_ROUNDED;
                            shape.kind = 1;
                            shape.from = cmdIndex + 1;
                            shape.to = end;
                            shape.lineWidth = lineWidth;

                            cmdIndex = end - 1;
                        }
                        else if (commands[cmdIndex + 4] === Commands.LINE_TO)
                        {
                            end = MatchEllipse(commands, cmdIndex, shape);

                            if (end)
                            {
                                // An ellipse which is as wide as it is tall is a circle,
                                // which is quicker to draw as a box with round corners.
                                var round = Near(shape.halfWidth, shape.halfHeight);

                                if (round)
                                {
                                    shape.halfHeight = shape.halfWidth;
                                }

                                shape.type = SHAPE_ELLIPSE;
                                shape.kind = (round) ? 1 : 2;
                                shape.from = cmdIndex + 1;
                                shape.to = end;
                                shape.lineWidth = lineWidth;
                                shape.tl = shape.halfWidth;
                                shape.tr = shape.halfWidth;
                                shape.br = shape.halfWidth;
                                shape.bl = shape.halfWidth;

                                cmdIndex = end - 1;
                            }
                        }
                    }
                }
                break;
            }

            case Commands.CLOSE_PATH:
            {
                pathOpen = false;

                if (shape.type === SHAPE_ARC)
                {
                    // The arc has no points to join up yet.
                    shape.closed = true;
                }
                else if (lastPath && lastPath.count)
                {
                    lastPath.close();
                }
                break;
            }

            case Commands.FILL_PATH:
            {
                if (fillNothing)
                {
                    break;
                }

                calcMatrix.multiply(currentMatrix, renderMatrix);

                if (shape.type === SHAPE_ARC)
                {
                    // An arc with a line to or from its center is a slice.
                    // On its own, it is filled as far as a straight line
                    // between its ends.
                    if (shape.sweep !== 0)
                    {
                        BatchArc(shapeNode, currentContext, renderMatrix, (shape.fromCenter || shape.toCenter) ? 3 : 4, 0, fillTint, lighting, hardEdges, fillGradient);
                    }
                    break;
                }

                if (shape.type !== SHAPE_NONE)
                {
                    if (!shape.split)
                    {
                        shapeNode.batchShape(
                            currentContext,
                            renderMatrix,
                            shape.kind,
                            shape.x,
                            shape.y,
                            shape.halfWidth,
                            shape.halfHeight,
                            0,
                            shape.tl,
                            shape.tr,
                            shape.br,
                            shape.bl,
                            fillTint.TL,
                            fillTint.TR,
                            fillTint.BL,
                            fillTint.BR,
                            lighting,
                            1, 0,
                            hardEdges,
                            fillGradient
                        );
                        break;
                    }

                    // The path of `strokeRoundedRect` is five separate
                    // pieces, which don't fill as a rectangle.
                    lastPath = BuildShape(commands, path, lastPath);
                }

                for (pathIndex = 0; pathIndex < path.length; pathIndex++)
                {
                    // Each path which is filled keeps its triangles in its
                    // own place in the cache, in the order they are filled.
                    var fillPathEntry = fillPathCache[fillPathIndex];

                    if (!fillPathEntry)
                    {
                        fillPathEntry = {};

                        fillPathCache[fillPathIndex] = fillPathEntry;
                    }

                    fillPathIndex++;

                    (customRenderNodes.FillPath || defaultRenderNodes.FillPath).run(
                        currentContext,
                        renderMatrix,
                        (fillGradient) ? gradientNode : submitterNode,
                        path[pathIndex].getPoints(),
                        fillTint.TL,
                        fillTint.TR,
                        fillTint.BL,
                        pathDetailThreshold,
                        lighting,
                        (shapeNode) ? fillTint.BR : undefined,
                        fillPathEntry,
                        fillGradient || undefined
                    );
                }
                break;
            }

            case Commands.STROKE_PATH:
            {
                if (strokeNothing)
                {
                    break;
                }

                calcMatrix.multiply(currentMatrix, renderMatrix);

                if (shape.type === SHAPE_ARC)
                {
                    if (shape.fromCenter || shape.toCenter || shape.closed)
                    {
                        // The straight lines of a slice, or of an arc which
                        // has been closed, are stroked along with it.
                        lastPath = BuildShape(commands, path, lastPath);
                    }
                    else
                    {
                        if (shape.sweep !== 0 && shape.lineWidth > 0)
                        {
                            BatchArc(shapeNode, currentContext, renderMatrix, 3, shape.lineWidth / 2, strokeTint, lighting, hardEdges, strokeGradient);
                        }
                        break;
                    }
                }

                if (shape.type !== SHAPE_NONE)
                {
                    halfStroke = shape.lineWidth / 2;

                    if (halfStroke > 0)
                    {
                        shapeNode.batchShape(
                            currentContext,
                            renderMatrix,
                            shape.kind,
                            shape.x,
                            shape.y,
                            shape.halfWidth,
                            shape.halfHeight,
                            halfStroke,
                            shape.tl,
                            shape.tr,
                            shape.br,
                            shape.bl,
                            strokeTint.TL,
                            strokeTint.TR,
                            strokeTint.BL,
                            strokeTint.BR,
                            lighting,
                            1, 0,
                            hardEdges,
                            strokeGradient
                        );
                    }
                    break;
                }

                for (pathIndex = 0; pathIndex < path.length; pathIndex++)
                {
                    points = path[pathIndex].getPoints();

                    if (shapeNode && points.length === 2 && points[0].width === points[1].width)
                    {
                        // A single line is a long thin box, which lies along it.
                        x = points[1].x - points[0].x;
                        y = points[1].y - points[0].y;

                        var lineLength = Math.sqrt(x * x + y * y);

                        if (lineLength > 0 && points[0].width > 0)
                        {
                            shapeNode.batchShape(
                                currentContext,
                                renderMatrix,
                                1,
                                (points[0].x + points[1].x) / 2,
                                (points[0].y + points[1].y) / 2,
                                lineLength / 2,
                                points[0].width / 2,
                                0,
                                0, 0, 0, 0,
                                strokeTint.TL,
                                strokeTint.TR,
                                strokeTint.BL,
                                strokeTint.BR,
                                lighting,
                                x / lineLength,
                                y / lineLength,
                                hardEdges,
                                strokeGradient
                            );
                        }
                        continue;
                    }

                    (customRenderNodes.StrokePath || defaultRenderNodes.StrokePath).run(
                        currentContext,
                        submitterNode,
                        points,
                        lineWidth,
                        pathOpen,
                        renderMatrix,
                        strokeTint.TL,
                        strokeTint.TR,
                        strokeTint.BL,
                        strokeTint.BR,
                        pathDetailThreshold,
                        lighting,
                        hardEdges,
                        GetJoinLimit(lineJoin, miterLimit),
                        strokeGradient || undefined
                    );
                }
                break;
            }

            case Commands.MITER_LIMIT:
            {
                //  Zero stands for the default of the Graphics object.
                miterLimit = commands[++cmdIndex];

                if (!(miterLimit > 0))
                {
                    miterLimit = src.defaultMiterLimit;
                }
                break;
            }

            case Commands.LINE_JOIN:
            {
                //  An empty string stands for the default of the Graphics object.
                lineJoin = commands[++cmdIndex] || src.defaultLineJoin;
                break;
            }

            case Commands.LINE_STYLE:
            {
                lineWidth = commands[++cmdIndex];
                var strokeColor = commands[++cmdIndex];
                var strokeAlpha = commands[++cmdIndex] * alpha;
                var strokeTintColor = getTint(strokeColor, strokeAlpha);
                strokeTint.TL = strokeTintColor;
                strokeTint.TR = strokeTintColor;
                strokeTint.BL = strokeTintColor;
                strokeTint.BR = strokeTintColor;
                strokeGradient = null;
                strokeNothing = false;
                break;
            }

            case Commands.FILL_STYLE:
            {
                var fillColor = commands[++cmdIndex];
                var fillAlpha = commands[++cmdIndex] * alpha;
                var fillTintColor = getTint(fillColor, fillAlpha);
                fillTint.TL = fillTintColor;
                fillTint.TR = fillTintColor;
                fillTint.BL = fillTintColor;
                fillTint.BR = fillTintColor;
                fillGradient = null;
                fillNothing = false;
                break;
            }

            case Commands.LINEAR_GRADIENT_FILL_STYLE:
            case Commands.RADIAL_GRADIENT_FILL_STYLE:
            case Commands.LINEAR_GRADIENT_LINE_STYLE:
            case Commands.RADIAL_GRADIENT_LINE_STYLE:
            {
                var gradientForLine = (cmd === Commands.LINEAR_GRADIENT_LINE_STYLE || cmd === Commands.RADIAL_GRADIENT_LINE_STYLE);

                if (gradientForLine)
                {
                    lineWidth = commands[++cmdIndex];
                }

                var gradientValues = (gradientForLine) ? strokeValues : fillValues;
                var gradientTint = (gradientForLine) ? strokeTint : fillTint;

                // A gradient with no length draws nothing, as in Canvas.
                var gradientDrawn = SetGradientValues(
                    gradientValues,
                    (cmd === Commands.RADIAL_GRADIENT_FILL_STYLE || cmd === Commands.RADIAL_GRADIENT_LINE_STYLE),
                    commands[++cmdIndex],
                    commands[++cmdIndex],
                    commands[++cmdIndex],
                    commands[++cmdIndex]
                );

                var gradientStops = commands[++cmdIndex];

                // The gradient is multiplied by white, with the alpha of this object.
                var gradientTintColor = getTint(0xffffff, alpha);
                gradientTint.TL = gradientTintColor;
                gradientTint.TR = gradientTintColor;
                gradientTint.BL = gradientTintColor;
                gradientTint.BR = gradientTintColor;

                if (gradientForLine)
                {
                    strokeGradient = (gradientDrawn) ? gradientValues : null;
                    strokeNothing = !gradientDrawn;
                    strokeStops = gradientStops;
                }
                else
                {
                    fillGradient = (gradientDrawn) ? gradientValues : null;
                    fillNothing = !gradientDrawn;
                    fillStops = gradientStops;
                }

                if (!gradientNode)
                {
                    // The Submitter draws gradients if it can. If not,
                    // they are drawn by the node which draws shapes.
                    gradientNode = (submitterNode.batchGradient) ? submitterNode : renderer.renderNodes.getNode('BatchHandlerShape');
                }

                // Find the row the colors of each gradient are in. Both are
                // asked for, because a row which hasn't been asked for in
                // a long time can be given to a new gradient.
                if (fillGradient)
                {
                    fillGradient[7] = gradientNode.getGradientRow(currentContext, fillStops);
                }

                if (strokeGradient)
                {
                    strokeGradient[7] = gradientNode.getGradientRow(currentContext, strokeStops);
                }
                break;
            }

            case Commands.GRADIENT_FILL_STYLE:
            {
                fillGradient = null;
                fillNothing = false;

                var alphaTL = commands[++cmdIndex] * alpha;
                var alphaTR = commands[++cmdIndex] * alpha;
                var alphaBL = commands[++cmdIndex] * alpha;
                var alphaBR = commands[++cmdIndex] * alpha;

                fillTint.TL = getTint(commands[++cmdIndex], alphaTL);
                fillTint.TR = getTint(commands[++cmdIndex], alphaTR);
                fillTint.BL = getTint(commands[++cmdIndex], alphaBL);
                fillTint.BR = getTint(commands[++cmdIndex], alphaBR);
                break;
            }

            case Commands.GRADIENT_LINE_STYLE:
            {
                lineWidth = commands[++cmdIndex];
                var gradientLineAlpha = commands[++cmdIndex] * alpha;
                strokeTint.TL = getTint(commands[++cmdIndex], gradientLineAlpha);
                strokeTint.TR = getTint(commands[++cmdIndex], gradientLineAlpha);
                strokeTint.BL = getTint(commands[++cmdIndex], gradientLineAlpha);
                strokeTint.BR = getTint(commands[++cmdIndex], gradientLineAlpha);
                strokeGradient = null;
                strokeNothing = false;
                break;
            }

            case Commands.ARC:
            {
                var x = commands[++cmdIndex];
                var y = commands[++cmdIndex];
                var radius = commands[++cmdIndex];
                var startAngle = commands[++cmdIndex];
                var endAngle = commands[++cmdIndex];
                var anticlockwise = commands[++cmdIndex];
                var overshoot = commands[++cmdIndex];

                endAngle = GetSweep(startAngle, endAngle, anticlockwise);

                if (shape.type !== SHAPE_NONE)
                {
                    // The path is being added to, so it needs its points.
                    lastPath = BuildShape(commands, path, lastPath);
                }
                else if (shapeNode && path.length === 0 && radius > 0 && Math.abs(endAngle) >= PI2 - 0.000001)
                {
                    // An arc which goes all the way round, on its own, is a circle.
                    shape.type = SHAPE_CIRCLE;
                    shape.kind = 1;
                    shape.from = cmdIndex - 7;
                    shape.to = cmdIndex + 1;
                    shape.lineWidth = lineWidth;
                    shape.split = false;
                    shape.x = x;
                    shape.y = y;
                    shape.halfWidth = radius;
                    shape.halfHeight = radius;
                    shape.tl = radius;
                    shape.tr = radius;
                    shape.br = radius;
                    shape.bl = radius;
                    break;
                }
                else if (
                    shapeNode && radius > 0 && overshoot === 0 && pathOpen &&
                    (path.length === 0 || (
                        path.length === 1 && lastPath.count === 1 &&
                        lastPath.points[0].x === x && lastPath.points[0].y === y
                    ))
                )
                {
                    // An arc on its own, or one which follows a move to its
                    // center, as `slice` writes it, is a part of a circle.
                    // An arc with an overshoot is left as the points it asks for.
                    shape.type = SHAPE_ARC;
                    shape.lineWidth = lineWidth;
                    shape.split = false;
                    shape.x = x;
                    shape.y = y;
                    shape.halfWidth = radius;
                    shape.halfHeight = radius;
                    shape.start = startAngle;
                    shape.sweep = endAngle;
                    shape.fromCenter = (path.length === 1);
                    shape.toCenter = false;
                    shape.closed = false;
                    break;
                }

                lastPath = ArcTo(path, lastPath, x, y, radius, startAngle, endAngle, overshoot, lineWidth);

                break;
            }

            case Commands.FILL_RECT:
            {
                if (fillNothing)
                {
                    cmdIndex += 4;
                    break;
                }

                calcMatrix.multiply(currentMatrix, renderMatrix);

                if (fillGradient)
                {
                    x = commands[++cmdIndex];
                    y = commands[++cmdIndex];

                    var rectRight = x + commands[++cmdIndex];
                    var rectBottom = y + commands[++cmdIndex];

                    gradientPoints[0] = x;
                    gradientPoints[1] = y;
                    gradientPoints[2] = x;
                    gradientPoints[3] = rectBottom;
                    gradientPoints[4] = rectRight;
                    gradientPoints[5] = rectBottom;
                    gradientPoints[6] = rectRight;
                    gradientPoints[7] = y;

                    BatchGradient(gradientNode, currentContext, renderMatrix, gradientPoints, 4, fillGradient, fillTint.TL, lighting);
                    break;
                }

                (customRenderNodes.FillRect || defaultRenderNodes.FillRect).run(
                    currentContext,
                    renderMatrix,
                    submitterNode,
                    commands[++cmdIndex],
                    commands[++cmdIndex],
                    commands[++cmdIndex],
                    commands[++cmdIndex],
                    fillTint.TL,
                    fillTint.TR,
                    fillTint.BL,
                    fillTint.BR,
                    lighting
                );

                break;
            }

            case Commands.FILL_TRIANGLE:
            {
                if (fillNothing)
                {
                    cmdIndex += 6;
                    break;
                }

                calcMatrix.multiply(currentMatrix, renderMatrix);

                if (fillGradient)
                {
                    for (pathIndex = 0; pathIndex < 6; pathIndex++)
                    {
                        gradientPoints[pathIndex] = commands[++cmdIndex];
                    }

                    BatchGradient(gradientNode, currentContext, renderMatrix, gradientPoints, 3, fillGradient, fillTint.TL, lighting);
                    break;
                }

                (customRenderNodes.FillTri || defaultRenderNodes.FillTri).run(
                    currentContext,
                    renderMatrix,
                    submitterNode,
                    commands[++cmdIndex],
                    commands[++cmdIndex],
                    commands[++cmdIndex],
                    commands[++cmdIndex],
                    commands[++cmdIndex],
                    commands[++cmdIndex],
                    fillTint.TL,
                    fillTint.TR,
                    fillTint.BL,
                    lighting
                );

                break;
            }

            case Commands.STROKE_TRIANGLE:
            {
                if (strokeNothing)
                {
                    cmdIndex += 6;
                    break;
                }

                calcMatrix.multiply(currentMatrix, renderMatrix);

                trianglePath[0].x = commands[++cmdIndex];
                trianglePath[0].y = commands[++cmdIndex];
                trianglePath[0].width = lineWidth;

                trianglePath[1].x = commands[++cmdIndex];
                trianglePath[1].y = commands[++cmdIndex];
                trianglePath[1].width = lineWidth;

                trianglePath[2].x = commands[++cmdIndex];
                trianglePath[2].y = commands[++cmdIndex];
                trianglePath[2].width = lineWidth;

                trianglePath[3].x = trianglePath[0].x;
                trianglePath[3].y = trianglePath[0].y;
                trianglePath[3].width = lineWidth;

                (customRenderNodes.StrokePath || defaultRenderNodes.StrokePath).run(
                    currentContext,
                    submitterNode,
                    trianglePath,
                    lineWidth,
                    false,
                    renderMatrix,
                    strokeTint.TL,
                    strokeTint.TR,
                    strokeTint.BL,
                    strokeTint.BR,
                    0,
                    lighting,
                    hardEdges,
                    GetJoinLimit(lineJoin, miterLimit),
                    strokeGradient || undefined
                );
                break;
            }

            case Commands.LINE_TO:
            {
                x = commands[++cmdIndex];
                y = commands[++cmdIndex];

                if (shape.type === SHAPE_ARC && !shape.toCenter && !shape.closed && x === shape.x && y === shape.y)
                {
                    // A line from the end of an arc to its center makes a slice of it.
                    shape.toCenter = true;
                    shape.centerWidth = lineWidth;
                    break;
                }

                if (shape.type !== SHAPE_NONE)
                {
                    // The path is being added to, so it needs its points.
                    lastPath = BuildShape(commands, path, lastPath);
                }

                if (lastPath !== null)
                {
                    lastPath.addPoint(x, y, lineWidth);
                }
                else
                {
                    lastPath = GetPath(x, y, lineWidth);
                    path.push(lastPath);
                }
                break;
            }

            case Commands.MOVE_TO:
            {
                if (shape.type !== SHAPE_NONE)
                {
                    // The path is being added to, so it needs its points.
                    BuildShape(commands, path, lastPath);
                }

                lastPath = GetPath(commands[++cmdIndex], commands[++cmdIndex], lineWidth);
                path.push(lastPath);
                break;
            }

            case Commands.SAVE:
            {
                matrixStack.push(currentMatrix.copyToArray());
                break;
            }

            case Commands.RESTORE:
            {
                currentMatrix.copyFromArray(matrixStack.pop());
                break;
            }

            case Commands.TRANSLATE:
            {
                x = commands[++cmdIndex];
                y = commands[++cmdIndex];
                currentMatrix.translate(x, y);
                break;
            }

            case Commands.SCALE:
            {
                x = commands[++cmdIndex];
                y = commands[++cmdIndex];
                currentMatrix.scale(x, y);
                break;
            }

            case Commands.ROTATE:
            {
                currentMatrix.rotate(commands[++cmdIndex]);
                break;
            }
        }
    }

    //  Drop the triangles of the paths which are no longer filled.
    if (fillPathCache.length > fillPathIndex)
    {
        fillPathCache.length = fillPathIndex;
    }
};

module.exports = GraphicsWebGLRenderer;
