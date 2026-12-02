/**
 * Phaser performance harness scenarios.
 *
 * Each scenario builds a deterministic Scene that stresses one part of the engine.
 * They are shared by the browser runner (`runner.js`) and the Node runner (`node-bench.js`).
 *
 * A scenario has:
 *
 * - `title`: what it measures.
 * - `physics`: `true` if the Scene needs Arcade Physics.
 * - `create (scene, rnd, P)`: builds the Scene. `rnd()` is a seeded random number generator
 *   returning 0 to 1. `P` is the Phaser namespace. It may return a state object.
 * - `update (scene, state, frame)`: optional, called before every measured frame.
 */

(function (root)
{
    var W = 1280;
    var H = 720;

    /**
     * Creates the textures used by the scenarios. They are drawn to canvases, so the
     * harness needs no external assets, and every run uses identical images.
     */
    function createTextures (scene, P)
    {
        var textures = scene.textures;
        var i;

        function make (key, size, hue, draw)
        {
            if (textures.exists(key)) { return; }

            var tex = textures.createCanvas(key, size, size);
            var ctx = tex.context;

            ctx.fillStyle = 'hsl(' + hue + ', 70%, 55%)';
            ctx.fillRect(0, 0, size, size);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.fillRect(size * 0.25, size * 0.25, size * 0.5, size * 0.5);
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
            ctx.lineWidth = 2;
            ctx.strokeRect(1, 1, size - 2, size - 2);

            if (draw) { draw(tex, ctx); }

            tex.refresh();

            return tex;
        }

        // 32 individual 32x32 textures.
        for (i = 0; i < 32; i++)
        {
            make('tex' + i, 32, (i * 37) % 360);
        }

        // A soft particle.
        if (!textures.exists('dot'))
        {
            var dot = textures.createCanvas('dot', 16, 16);
            var dctx = dot.context;
            dctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            dctx.beginPath();
            dctx.arc(8, 8, 7, 0, Math.PI * 2);
            dctx.fill();
            dot.refresh();
        }

        // An 8x8 grid of 32x32 frames, used as a sprite sheet, an atlas and a tileset.
        if (!textures.exists('sheet'))
        {
            var sheet = textures.createCanvas('sheet', 256, 256);
            var sctx = sheet.context;

            for (i = 0; i < 64; i++)
            {
                var fx = (i % 8) * 32;
                var fy = Math.floor(i / 8) * 32;

                sctx.fillStyle = 'hsl(' + ((i * 23) % 360) + ', 65%, 50%)';
                sctx.fillRect(fx, fy, 32, 32);
                sctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                sctx.fillRect(fx + 4 + (i % 5) * 2, fy + 4, 12, 12);
                sctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
                sctx.strokeRect(fx + 0.5, fy + 0.5, 31, 31);

                sheet.add(i, 0, fx, fy, 32, 32);
            }

            sheet.refresh();
        }

        // An 8x8 pixel font covering 64 characters, in an 8 column grid.
        if (!textures.exists('font'))
        {
            var font = textures.createCanvas('font', 64, 64);
            var fctx = font.context;

            fctx.fillStyle = '#ffffff';

            for (i = 0; i < 64; i++)
            {
                var gx = (i % 8) * 8;
                var gy = Math.floor(i / 8) * 8;

                fctx.fillRect(gx + 1, gy + 1, 2 + (i % 5), 6);
                fctx.fillRect(gx + 1, gy + 1 + (i % 6), 6, 1);
            }

            font.refresh();
        }
    }

    function createFont (scene, P)
    {
        if (scene.cache.bitmapFont.exists('font')) { return; }

        var chars = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_';

        scene.cache.bitmapFont.add('font', P.GameObjects.RetroFont.Parse(scene, {
            image: 'font',
            width: 8,
            height: 8,
            chars: chars,
            charsPerRow: 8,
            spacing: { x: 0, y: 0 }
        }));
    }

    //  Turns a flat list of x, y values into a list of points.
    function toPoints (values)
    {
        var points = [];

        for (var i = 0; i < values.length; i += 2)
        {
            points.push({ x: values[i], y: values[i + 1] });
        }

        return points;
    }

    function placeImages (scene, rnd, count, keyFn, each)
    {
        var list = [];

        for (var i = 0; i < count; i++)
        {
            var image = scene.add.image(rnd() * W, rnd() * H, keyFn(i));

            image.setRotation(rnd() * Math.PI * 2);
            image.setScale(0.5 + rnd());

            if (each) { each(image, i); }

            list.push(image);
        }

        return list;
    }

    var scenarios = {

        'quads-1tex': {
            title: '20,000 static Images sharing one texture (per-quad render cost)',
            create: function (scene, rnd)
            {
                placeImages(scene, rnd, 20000, function () { return 'tex0'; });
            }
        },

        'quads-8tex': {
            title: '20,000 static Images cycling 8 textures (multi-texture batching)',
            create: function (scene, rnd)
            {
                placeImages(scene, rnd, 20000, function (i) { return 'tex' + (i % 8); });
            }
        },

        'quads-32tex': {
            title: '20,000 static Images cycling 32 textures (more textures than units)',
            create: function (scene, rnd)
            {
                placeImages(scene, rnd, 20000, function (i) { return 'tex' + (i % 32); });
            }
        },

        'quads-tinted': {
            title: '20,000 Images with tint and alpha, from an atlas',
            create: function (scene, rnd)
            {
                for (var i = 0; i < 20000; i++)
                {
                    var image = scene.add.image(rnd() * W, rnd() * H, 'sheet', i % 64);

                    image.setTint((rnd() * 0xffffff) | 0);
                    image.setAlpha(0.5 + rnd() * 0.5);
                    image.setFlipX(i % 3 === 0);
                }
            }
        },

        'blend-break': {
            title: '4,000 Images alternating NORMAL and ADD blend modes (a draw call each)',
            create: function (scene, rnd, P)
            {
                placeImages(scene, rnd, 4000, function () { return 'tex0'; }, function (image, i)
                {
                    if (i % 2) { image.setBlendMode(P.BlendModes.ADD); }
                });
            }
        },

        'type-break': {
            title: '4,000 objects alternating Image and Rectangle (batch handler switch each)',
            create: function (scene, rnd)
            {
                for (var i = 0; i < 4000; i++)
                {
                    if (i % 2)
                    {
                        scene.add.rectangle(rnd() * W, rnd() * H, 24, 24, 0x66ccff);
                    }
                    else
                    {
                        scene.add.image(rnd() * W, rnd() * H, 'tex1');
                    }
                }
            }
        },

        'sprites-anim': {
            title: '10,000 animated Sprites, moved and rotated every frame',
            create: function (scene, rnd)
            {
                var a;

                for (a = 0; a < 4; a++)
                {
                    var frames = [];

                    for (var f = 0; f < 16; f++)
                    {
                        frames.push({ key: 'sheet', frame: a * 16 + f });
                    }

                    scene.anims.create({ key: 'anim' + a, frames: frames, frameRate: 20 + a * 5, repeat: -1 });
                }

                var sprites = [];

                for (var i = 0; i < 10000; i++)
                {
                    var sprite = scene.add.sprite(rnd() * W, rnd() * H, 'sheet', 0);

                    sprite.play({ key: 'anim' + (i % 4), startFrame: i % 16 });
                    sprite.vx = (rnd() - 0.5) * 4;
                    sprite.vy = (rnd() - 0.5) * 4;

                    sprites.push(sprite);
                }

                return sprites;
            },
            update: function (scene, sprites)
            {
                for (var i = 0; i < sprites.length; i++)
                {
                    var sprite = sprites[i];

                    sprite.x += sprite.vx;
                    sprite.y += sprite.vy;
                    sprite.rotation += 0.01;

                    if (sprite.x < 0 || sprite.x > W) { sprite.vx *= -1; }
                    if (sprite.y < 0 || sprite.y > H) { sprite.vy *= -1; }
                }
            }
        },

        'containers': {
            title: '500 rotating Containers of 20 Images each',
            create: function (scene, rnd)
            {
                var containers = [];

                for (var c = 0; c < 500; c++)
                {
                    var container = scene.add.container(rnd() * W, rnd() * H);

                    for (var i = 0; i < 20; i++)
                    {
                        container.add(scene.make.image({ x: (rnd() - 0.5) * 120, y: (rnd() - 0.5) * 120, key: 'tex' + (c % 4), add: false }));
                    }

                    containers.push(container);
                }

                return containers;
            },
            update: function (scene, containers)
            {
                for (var i = 0; i < containers.length; i++)
                {
                    containers[i].rotation += 0.01;
                }
            }
        },

        'bitmaptext': {
            title: '400 BitmapText objects of 48 characters',
            create: function (scene, rnd, P)
            {
                createFont(scene, P);

                var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';

                for (var i = 0; i < 400; i++)
                {
                    var text = '';

                    for (var c = 0; c < 48; c++)
                    {
                        text += chars.charAt((rnd() * chars.length) | 0);
                    }

                    scene.add.bitmapText(rnd() * (W - 400), rnd() * H, 'font', text, 8);
                }
            }
        },

        'graphics': {
            title: 'A Graphics object redrawn every frame with 3,000 shapes',
            create: function (scene)
            {
                return scene.add.graphics();
            },
            update: function (scene, graphics, frame)
            {
                graphics.clear();

                for (var i = 0; i < 1000; i++)
                {
                    var x = (i * 53 + frame * 3) % W;
                    var y = (i * 97) % H;

                    graphics.fillStyle((i * 4391) & 0xffffff, 1);
                    graphics.fillRect(x, y, 20, 14);

                    graphics.lineStyle(2, 0xffffff, 0.8);
                    graphics.strokeCircle(x, y, 12);

                    graphics.lineBetween(x, y, x + 30, y + 20);
                }
            }
        },

        'graphics-paths': {
            title: 'A Graphics object redrawn every frame with every kind of path, fill and stroke',
            create: function (scene)
            {
                return scene.add.graphics();
            },
            update: function (scene, graphics, frame)
            {
                graphics.clear();

                for (var i = 0; i < 150; i++)
                {
                    var x = (i * 53 + frame * 3) % W;
                    var y = (i * 97) % H;
                    var color = (i * 4391) & 0xffffff;

                    //  Thick closed strokes, which join their segments.
                    graphics.lineStyle(6, color, 0.9);
                    graphics.strokeCircle(x, y, 20);
                    graphics.lineStyle(4, 0xffffff, 1);
                    graphics.strokeRect(x - 30, y - 30, 60, 40);

                    //  Triangles.
                    graphics.fillStyle(color, 0.8);
                    graphics.fillTriangle(x, y - 20, x + 20, y + 20, x - 20, y + 20);
                    graphics.lineStyle(3, 0x00ff00, 1);
                    graphics.strokeTriangle(x, y - 24, x + 24, y + 24, x - 24, y + 24);

                    //  Polygons, which are triangulated.
                    var points = [ x, y, x + 30, y + 5, x + 22, y + 28, x + 8, y + 16, x - 14, y + 30 ];

                    graphics.fillPoints(toPoints(points), true);
                    graphics.lineStyle(1, 0xff00ff, 1);
                    graphics.strokePoints(toPoints(points), false);
                    graphics.lineStyle(5, 0xffff00, 0.5);
                    graphics.strokePoints(toPoints(points), true, true);

                    //  Gradients.
                    graphics.fillGradientStyle(0xff0000, 0x00ff00, 0x0000ff, 0xffffff, 1);
                    graphics.fillRect(x + 20, y - 40, 24, 18);
                    graphics.lineGradientStyle(4, 0xff0000, 0x00ff00, 0x0000ff, 0xffffff, 1);
                    graphics.lineBetween(x - 40, y, x + 40, y + 10);

                    //  A path built by hand, filled and stroked, with the transform changed.
                    graphics.save();
                    graphics.translateCanvas(x, y);
                    graphics.rotateCanvas(i * 0.1 + frame * 0.01);
                    graphics.scaleCanvas(1.5, 0.75);
                    graphics.fillStyle(color ^ 0xffffff, 1);
                    graphics.lineStyle(3, 0x000000, 1);
                    graphics.beginPath();
                    graphics.moveTo(-20, -10);
                    graphics.lineTo(20, -10);
                    graphics.arc(20, 0, 10, -Math.PI / 2, Math.PI / 2);
                    graphics.lineTo(-20, 10);
                    graphics.closePath();
                    graphics.fillPath();
                    graphics.strokePath();
                    graphics.restore();

                    //  Shapes made from arcs.
                    graphics.fillStyle(0x3366ff, 1);
                    graphics.fillRoundedRect(x - 60, y + 30, 50, 24, 8);
                    graphics.lineStyle(2, 0xffffff, 1);
                    graphics.strokeRoundedRect(x - 60, y + 30, 50, 24, 8);
                    graphics.fillEllipse(x + 50, y + 40, 40, 20);
                    graphics.strokeEllipse(x + 50, y + 40, 44, 24);
                    graphics.slice(x, y + 60, 18, 0.3, 4.2, false);
                    graphics.fillPath();
                }
            }
        },

        'shapes-stroked': {
            title: '2,400 Shape objects of every kind, filled and stroked',
            create: function (scene, rnd)
            {
                for (var i = 0; i < 300; i++)
                {
                    scene.add.rectangle(rnd() * W, rnd() * H, 24, 16, (rnd() * 0xffffff) | 0).setStrokeStyle(3, 0xffffff, 0.9);
                    scene.add.circle(rnd() * W, rnd() * H, 10, (rnd() * 0xffffff) | 0).setStrokeStyle(4, 0x000000, 1);
                    scene.add.star(rnd() * W, rnd() * H, 5, 6, 12, (rnd() * 0xffffff) | 0).setStrokeStyle(2, 0xffff00, 1);
                    scene.add.ellipse(rnd() * W, rnd() * H, 30, 16, (rnd() * 0xffffff) | 0).setStrokeStyle(1, 0xffffff, 1);
                    scene.add.triangle(rnd() * W, rnd() * H, 0, 20, 12, 0, 24, 20, (rnd() * 0xffffff) | 0).setStrokeStyle(3, 0x00ffff, 1);
                    scene.add.polygon(rnd() * W, rnd() * H, [ 0, 0, 30, 5, 22, 28, 8, 16, -14, 30 ], (rnd() * 0xffffff) | 0).setStrokeStyle(5, 0xff00ff, 0.6);
                    scene.add.line(rnd() * W, rnd() * H, 0, 0, 40, 20, (rnd() * 0xffffff) | 0).setLineWidth(3, 1);
                    scene.add.arc(rnd() * W, rnd() * H, 14, 30, 260, false, (rnd() * 0xffffff) | 0).setStrokeStyle(3, 0xffffff, 1).setRotation(rnd() * 6);
                }
            }
        },

        'shapes': {
            title: '6,000 Shape objects (Rectangle, Arc and Star)',
            create: function (scene, rnd)
            {
                for (var i = 0; i < 2000; i++)
                {
                    scene.add.rectangle(rnd() * W, rnd() * H, 24, 16, (rnd() * 0xffffff) | 0);
                    scene.add.circle(rnd() * W, rnd() * H, 10, (rnd() * 0xffffff) | 0);
                    scene.add.star(rnd() * W, rnd() * H, 5, 6, 12, (rnd() * 0xffffff) | 0);
                }
            }
        },

        'tilemap': {
            title: 'A scrolling 200x200 tile TilemapLayer, with a second layer on top',
            create: function (scene, rnd)
            {
                var data = [];
                var data2 = [];

                for (var y = 0; y < 200; y++)
                {
                    var row = [];
                    var row2 = [];

                    for (var x = 0; x < 200; x++)
                    {
                        row.push((rnd() * 64) | 0);
                        row2.push(rnd() < 0.3 ? ((rnd() * 64) | 0) : -1);
                    }

                    data.push(row);
                    data2.push(row2);
                }

                var map = scene.make.tilemap({ data: data, tileWidth: 32, tileHeight: 32 });
                var tiles = map.addTilesetImage('sheet', 'sheet', 32, 32);

                map.createLayer(0, tiles, 0, 0);

                var map2 = scene.make.tilemap({ data: data2, tileWidth: 32, tileHeight: 32 });
                var tiles2 = map2.addTilesetImage('sheet', 'sheet', 32, 32);

                map2.createLayer(0, tiles2, 0, 0);

                scene.cameras.main.setZoom(0.5);
            },
            update: function (scene, state, frame)
            {
                scene.cameras.main.scrollX = 400 + (frame * 4) % 3000;
                scene.cameras.main.scrollY = 300 + (frame * 2) % 3000;
            }
        },

        'particles': {
            title: 'A particle emitter with about 20,000 live particles',
            create: function (scene)
            {
                scene.add.particles(W / 2, H / 2, 'dot', {
                    speed: { min: 50, max: 250 },
                    angle: { min: 0, max: 360 },
                    scale: { start: 1, end: 0.2 },
                    alpha: { start: 1, end: 0 },
                    lifespan: 4000,
                    frequency: 16,
                    quantity: 80,
                    maxAliveParticles: 20000
                });
            },
            warmup: 300
        },

        'filters': {
            title: '150 Images each with their own internal Blur and Glow filters',
            create: function (scene, rnd)
            {
                for (var i = 0; i < 150; i++)
                {
                    var image = scene.add.image(rnd() * W, rnd() * H, 'tex' + (i % 4));

                    image.setScale(2);
                    image.enableFilters();
                    image.filters.internal.addBlur();
                    image.filters.internal.addGlow();
                }
            }
        },

        'camera-filter': {
            title: '5,000 Images under a Camera with Blur, ColorMatrix and Vignette filters',
            create: function (scene, rnd)
            {
                placeImages(scene, rnd, 5000, function (i) { return 'tex' + (i % 4); });

                var camera = scene.cameras.main;

                camera.filters.internal.addBlur();
                camera.filters.internal.addColorMatrix().colorMatrix.sepia();
                camera.filters.external.addVignette();
            }
        },

        'lights': {
            title: '4,000 lit Images with 12 Lights',
            create: function (scene, rnd)
            {
                scene.lights.enable();
                scene.lights.setAmbientColor(0x555555);

                for (var l = 0; l < 12; l++)
                {
                    scene.lights.addLight(rnd() * W, rnd() * H, 300, (rnd() * 0xffffff) | 0, 1.5);
                }

                placeImages(scene, rnd, 4000, function (i) { return 'tex' + (i % 2); }, function (image)
                {
                    image.setLighting(true);
                });
            }
        },

        'texture-growth': {
            title: 'A new texture comes into use every 10 frames, until there are 16',
            create: function (scene)
            {
                scene.add.image(60, 60, 'tex0');

                return { count: 1 };
            },
            update: function (scene, state, frame)
            {
                //  Phaser compiles a shader for each number of textures in a batch,
                //  the first time it sees that number. This shows what each one costs.
                if (frame % 10 === 0 && state.count < 16)
                {
                    scene.add.image(60 + state.count * 70, 60, 'tex' + state.count);

                    state.count++;
                }
            }
        },

        'cameras': {
            title: '5,000 Images drawn by 4 Cameras',
            create: function (scene, rnd)
            {
                placeImages(scene, rnd, 5000, function (i) { return 'tex' + (i % 4); });

                scene.cameras.main.setViewport(0, 0, W / 2, H / 2);
                scene.cameras.add(W / 2, 0, W / 2, H / 2).setZoom(0.5);
                scene.cameras.add(0, H / 2, W / 2, H / 2).setRotation(0.3);
                scene.cameras.add(W / 2, H / 2, W / 2, H / 2).setScroll(200, 100);
            }
        },

        'rendertexture': {
            title: 'A RenderTexture that has 2,000 Images drawn to it every frame',
            create: function (scene, rnd)
            {
                var images = [];

                for (var i = 0; i < 2000; i++)
                {
                    images.push(scene.make.image({ x: rnd() * W, y: rnd() * H, key: 'tex' + (i % 4), add: false }));
                }

                var rt = scene.add.renderTexture(W / 2, H / 2, W, H);

                return { rt: rt, images: images };
            },
            update: function (scene, state)
            {
                state.rt.clear();
                state.rt.draw(state.images);
                state.rt.render();
            }
        },

        'depth-sort': {
            title: '10,000 Images given a new depth every frame (display list sort)',
            create: function (scene, rnd)
            {
                return placeImages(scene, rnd, 10000, function (i) { return 'tex' + (i % 4); });
            },
            update: function (scene, images, frame)
            {
                for (var i = 0; i < images.length; i++)
                {
                    images[i].setDepth((i * 7919 + frame * 13) % 1000);
                }
            }
        },

        'arcade-move': {
            title: '10,000 Arcade Physics Images bouncing off the World bounds, no colliders',
            physics: true,
            create: function (scene, rnd)
            {
                for (var i = 0; i < 10000; i++)
                {
                    var image = scene.physics.add.image(40 + rnd() * (W - 80), 40 + rnd() * (H - 80), 'tex' + (i % 4));

                    image.setVelocity((rnd() - 0.5) * 300, (rnd() - 0.5) * 300);
                    image.setBounce(1, 1);
                    image.setCollideWorldBounds(true);
                }
            }
        },

        'arcade-gravity': {
            title: '10,000 Arcade Physics Sprites with gravity, drag and acceleration',
            physics: true,
            create: function (scene, rnd)
            {
                scene.physics.world.gravity.y = 200;

                for (var i = 0; i < 10000; i++)
                {
                    var sprite = scene.physics.add.sprite(40 + rnd() * (W - 80), 40 + rnd() * (H - 80), 'tex' + (i % 4));

                    sprite.setVelocity((rnd() - 0.5) * 300, (rnd() - 0.5) * 300);
                    sprite.setBounce(0.9, 0.9);
                    sprite.setDrag(10, 10);
                    sprite.setAccelerationX((rnd() - 0.5) * 50);
                    sprite.setCollideWorldBounds(true);
                    sprite.setAngularVelocity(50);
                }
            }
        },

        'arcade-collide': {
            title: 'A Group of 3,000 Arcade Physics Images colliding with itself and 200 static bodies',
            physics: true,
            create: function (scene, rnd)
            {
                var group = scene.physics.add.group({ bounceX: 1, bounceY: 1, collideWorldBounds: true });
                var statics = scene.physics.add.staticGroup();
                var i;

                for (i = 0; i < 3000; i++)
                {
                    var image = group.create(20 + rnd() * (W - 40), 20 + rnd() * (H - 40), 'dot');

                    image.body.setVelocity((rnd() - 0.5) * 200, (rnd() - 0.5) * 200);
                }

                for (i = 0; i < 200; i++)
                {
                    statics.create(rnd() * W, rnd() * H, 'tex0');
                }

                scene.physics.add.collider(group);
                scene.physics.add.collider(group, statics);
            }
        },

        'arcade-tilemap': {
            title: '2,000 Arcade Physics Images colliding with a TilemapLayer',
            physics: true,
            create: function (scene, rnd)
            {
                var data = [];

                for (var y = 0; y < 23; y++)
                {
                    var row = [];

                    for (var x = 0; x < 40; x++)
                    {
                        row.push(rnd() < 0.15 ? 1 + ((rnd() * 60) | 0) : -1);
                    }

                    data.push(row);
                }

                var map = scene.make.tilemap({ data: data, tileWidth: 32, tileHeight: 32 });
                var tiles = map.addTilesetImage('sheet', 'sheet', 32, 32);
                var layer = map.createLayer(0, tiles, 0, 0);

                map.setCollisionBetween(1, 63);

                var group = scene.physics.add.group({ bounceX: 1, bounceY: 1, collideWorldBounds: true });

                for (var i = 0; i < 2000; i++)
                {
                    var image = group.create(20 + rnd() * (W - 40), 20 + rnd() * (H - 40), 'dot');

                    image.body.setVelocity((rnd() - 0.5) * 200, (rnd() - 0.5) * 200);
                }

                scene.physics.add.collider(group, layer);
            }
        }
    };

    var api = {
        width: W,
        height: H,
        createTextures: createTextures,
        scenarios: scenarios,

        /**
         * A small seeded random number generator (mulberry32).
         */
        makeRandom: function (seed)
        {
            var a = seed >>> 0;

            return function ()
            {
                a = (a + 0x6D2B79F5) | 0;

                var t = Math.imul(a ^ (a >>> 15), 1 | a);

                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
        }
    };

    if (typeof module !== 'undefined' && module.exports)
    {
        module.exports = api;
    }
    else
    {
        root.PerfScenarios = api;
    }

})(typeof window !== 'undefined' ? window : this);
