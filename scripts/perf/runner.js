/**
 * Phaser performance harness: browser runner.
 *
 * Runs one scenario against one build of Phaser, stepping the Game by hand so that the
 * results don't depend on the display refresh rate, and reports the CPU time of the
 * update and render steps.
 *
 * Query string:
 *
 * - `build`: `dev` (build/phaser.js) or `baseline` (build/phaser-baseline.js), or a path.
 * - `scenario`: a key from `scenarios.js`.
 * - `frames`: the number of measured frames (default 200).
 * - `warmup`: the number of frames to run first (default 90).
 * - `profile`: `1` to sample call stacks with the JS Self-Profiling API.
 * - `save`: a name. The results are written to `build/perf-results/<name>.json`.
 * - `suite`: run a list of scenarios against several builds, each in its own iframe.
 *   Either `all`, or a comma separated list of scenario keys.
 * - `builds`: for `suite`, the builds to compare (default `baseline,dev`).
 * - `rounds`: for `suite`, how many times to run each pairing (default 3).
 */

(function ()
{
    var params = new URLSearchParams(location.search);
    var out = document.getElementById('out');
    var S = window.PerfScenarios;

    function log (text)
    {
        out.textContent = text;
    }

    function buildPath (build)
    {
        if (build === 'dev') { return '/build/phaser.js'; }
        if (build.indexOf('/') === -1) { return '/build/phaser-' + build + '.js'; }

        return build;
    }

    function stats (values)
    {
        var sorted = values.slice().sort(function (a, b) { return a - b; });
        var sum = 0;

        for (var i = 0; i < sorted.length; i++) { sum += sorted[i]; }

        return {
            mean: sum / sorted.length,
            median: sorted[Math.floor(sorted.length / 2)],
            min: sorted[0],
            p95: sorted[Math.floor(sorted.length * 0.95)]
        };
    }

    //  ----------------------------------------------------------------------------------
    //  Suite mode: run every pairing in its own iframe and collect the results.
    //  ----------------------------------------------------------------------------------

    if (params.has('suite'))
    {
        var suite = params.get('suite');
        var names = (suite === 'all') ? Object.keys(S.scenarios) : suite.split(',');
        var builds = (params.get('builds') || 'baseline,dev').split(',');
        var rounds = parseInt(params.get('rounds'), 10) || 3;
        var frames = params.get('frames') || '200';
        var queue = [];
        var results = {};

        names.forEach(function (name)
        {
            results[name] = {};

            for (var r = 0; r < rounds; r++)
            {
                builds.forEach(function (build)
                {
                    results[name][build] = [];
                    queue.push({ scenario: name, build: build });
                });
            }
        });

        var total = queue.length;
        var frame = null;

        window.__perfSuite = { done: false, results: results };

        var next = function ()
        {
            if (frame)
            {
                document.body.removeChild(frame);
                frame = null;
            }

            if (queue.length === 0)
            {
                window.__perfSuite.done = true;
                window.__perfSuite.summary = summarize(results, builds);

                log(window.__perfSuite.summary.text);

                fetch('/save?name=' + encodeURIComponent(params.get('save') || 'suite'), {
                    method: 'POST',
                    body: JSON.stringify(window.__perfSuite)
                }).catch(function () {});

                return;
            }

            var job = queue.shift();

            log('Running ' + (total - queue.length) + ' / ' + total + ': ' + job.scenario + ' (' + job.build + ')');

            frame = document.createElement('iframe');
            frame.width = S.width;
            frame.height = S.height;
            frame.style.border = '0';
            frame.src = 'index.html?build=' + job.build + '&scenario=' + job.scenario + '&frames=' + frames + (params.get('profile') === '1' ? '&profile=1' : '');

            document.body.insertBefore(frame, out);
        };

        window.addEventListener('message', function (event)
        {
            var data = event.data;

            if (!data || !data.perfResult) { return; }

            results[data.perfResult.scenario][data.perfResult.build].push(data.perfResult);

            if (data.perfResult.profile)
            {
                //  Profiles are saved one per file, for `profile-report.js`.
                fetch('/save?name=' + encodeURIComponent('profile-' + data.perfResult.scenario + '-' + data.perfResult.build), {
                    method: 'POST',
                    body: JSON.stringify(data.perfResult)
                }).catch(function () {});
            }

            setTimeout(next, 50);
        });

        next();

        return;
    }

    function summarize (results, builds)
    {
        var rows = [];
        var text = '';
        var pad = function (v, n) { v = String(v); while (v.length < n) { v = ' ' + v; } return v; };

        text += pad('scenario', 16) + pad('build', 10) + pad('script', 9) + pad('update', 9) + pad('render', 9) + pad('sync', 9) + pad('draws', 7) + pad('glCalls', 9) + '  pixels\n';

        Object.keys(results).forEach(function (name)
        {
            builds.forEach(function (build)
            {
                var runs = results[name][build];

                if (!runs || runs.length === 0) { return; }

                //  Take the best (lowest) median of the rounds. Noise only ever adds time.
                var best = function (key)
                {
                    var v = Infinity;

                    runs.forEach(function (run) { if (run[key] !== undefined && run[key].median < v) { v = run[key].median; } });

                    return v;
                };

                var row = {
                    scenario: name,
                    build: build,
                    script: best('script'),
                    update: best('update'),
                    render: best('render'),
                    sync: best('sync'),
                    draws: runs[0].drawCalls,
                    glCalls: runs[0].glCalls,
                    pixels: runs[0].pixelHash,
                    error: runs[0].error
                };

                rows.push(row);

                text += pad(name, 16) + pad(build, 10) + pad(row.script.toFixed(3), 9) + pad(row.update.toFixed(3), 9) + pad(row.render.toFixed(3), 9) + pad(row.sync.toFixed(3), 9) + pad(row.draws, 7) + pad(row.glCalls, 9) + '  ' + row.pixels + (row.error ? '  ERROR ' + row.error : '') + '\n';
            });
        });

        return { rows: rows, text: text };
    }

    //  ----------------------------------------------------------------------------------
    //  Single run mode.
    //  ----------------------------------------------------------------------------------

    var build = params.get('build') || 'dev';
    var scenarioName = params.get('scenario') || 'quads-1tex';
    var frameCount = parseInt(params.get('frames'), 10) || 200;
    var scenario = S.scenarios[scenarioName];
    var warmup = parseInt(params.get('warmup'), 10) || scenario.warmup || 90;
    var profile = params.get('profile') === '1';

    var result = { scenario: scenarioName, build: build, title: scenario.title };

    window.__perfResult = null;

    function finish ()
    {
        window.__perfResult = result;

        log(JSON.stringify(result, function (key, value)
        {
            return (typeof value === 'number') ? Math.round(value * 10000) / 10000 : value;
        }, 2));

        if (window.parent !== window)
        {
            window.parent.postMessage({ perfResult: result }, '*');
        }
        else if (params.has('save'))
        {
            fetch('/save?name=' + encodeURIComponent(params.get('save')), {
                method: 'POST',
                body: JSON.stringify(result)
            }).catch(function () {});
        }
    }

    window.addEventListener('error', function (event)
    {
        result.error = String(event.message);
        finish();
    });

    var script = document.createElement('script');

    script.src = buildPath(build);
    script.onload = start;

    document.head.appendChild(script);

    function start ()
    {
        var P = window.Phaser;
        var rnd = S.makeRandom(12345);
        var state;

        //  Anything inside Phaser that uses Math.random gets the same sequence every run.
        Math.random = S.makeRandom(67890);

        result.version = P.VERSION;

        var config = {
            type: P.WEBGL,
            width: S.width,
            height: S.height,
            parent: 'game',
            banner: false,
            backgroundColor: '#1d2b3a',
            audio: { noAudio: true },
            input: { keyboard: false, gamepad: false },
            scene: {
                create: function ()
                {
                    S.createTextures(this, P);

                    state = scenario.create(this, rnd, P);

                    setTimeout(measure, 0, this);
                }
            }
        };

        if (scenario.physics)
        {
            config.physics = { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } };
        }

        var game = new P.Game(config);

        function measure (scene)
        {
            var renderer = game.renderer;
            var gl = renderer.gl;
            var ee = game.events;
            var E = P.Core.Events;
            var time = 1000;
            var delta = 1000 / 60;
            var frame = 0;
            var i;
            var pixel = new Uint8Array(4);

            game.loop.stop();

            var tScript = 0;
            var tUpdate = 0;
            var tRender = 0;

            function step ()
            {
                time += delta;
                frame++;

                var ts = performance.now();

                if (scenario.update) { scenario.update(scene, state, frame); }

                var t0 = performance.now();

                ee.emit(E.PRE_STEP, time, delta);
                ee.emit(E.STEP, time, delta);

                game.scene.update(time, delta);

                ee.emit(E.POST_STEP, time, delta);

                var t1 = performance.now();

                renderer.preRender();

                ee.emit(E.PRE_RENDER, renderer, time, delta);

                game.scene.render(renderer);

                renderer.postRender();

                ee.emit(E.POST_RENDER, renderer, time, delta);

                var t2 = performance.now();

                tScript = t0 - ts;
                tUpdate = t1 - t0;
                tRender = t2 - t1;
            }

            //  Warm up: JIT, shader compilation, pools.
            for (i = 0; i < warmup; i++) { step(); }

            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);

            var runPasses = function (profiler)
            {
                //  Pass 1: CPU time of the update and render steps.
                var scripts = [];
                var updates = [];
                var renders = [];

                for (i = 0; i < frameCount; i++)
                {
                    step();

                    scripts.push(tScript);
                    updates.push(tUpdate);
                    renders.push(tRender);
                }

                //  `script` is the time spent in the scenario's own per-frame code.
                result.script = stats(scripts);
                result.update = stats(updates);
                result.render = stats(renders);

                var afterPasses = function ()
                {
                    //  Pass 2: whole frame, waiting for the GPU to finish each one.
                    var syncs = [];
                    var syncFrames = profile ? 10 : Math.min(200, Math.ceil(frameCount / 2));

                    for (i = 0; i < syncFrames; i++)
                    {
                        var s0 = performance.now();

                        step();

                        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);

                        syncs.push(performance.now() - s0);
                    }

                    result.sync = stats(syncs);

                    //  Pass 3: count the WebGL calls made in one frame.
                    var counts = {};
                    var totalCalls = 0;
                    var proto = Object.getPrototypeOf(gl);
                    var wrapped = [];

                    Object.getOwnPropertyNames(proto).forEach(function (name)
                    {
                        var desc = Object.getOwnPropertyDescriptor(proto, name);

                        if (!desc || typeof desc.value !== 'function') { return; }

                        var fn = desc.value;

                        gl[name] = function ()
                        {
                            counts[name] = (counts[name] || 0) + 1;
                            totalCalls++;

                            return fn.apply(gl, arguments);
                        };

                        wrapped.push(name);
                    });

                    step();

                    wrapped.forEach(function (name) { delete gl[name]; });

                    result.glCalls = totalCalls;
                    result.drawCalls = (counts.drawElements || 0) + (counts.drawArrays || 0) + (counts.drawArraysInstanced || 0) + (counts.drawElementsInstanced || 0);
                    result.glCallCounts = counts;

                    //  Pass 4: hash the pixels of one more frame, to compare builds.
                    step();

                    var w = gl.drawingBufferWidth;
                    var h = gl.drawingBufferHeight;
                    var pixels = new Uint8Array(w * h * 4);

                    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

                    var hash = 2166136261;

                    for (i = 0; i < pixels.length; i++)
                    {
                        hash ^= pixels[i];
                        hash = Math.imul(hash, 16777619);
                    }

                    result.pixelHash = (hash >>> 0).toString(16);
                    result.frames = frame;

                    if (performance.memory)
                    {
                        result.heapMB = performance.memory.usedJSHeapSize / 1048576;
                    }

                    finish();
                };

                if (profiler)
                {
                    profiler.stop().then(function (trace)
                    {
                        result.profile = summarizeProfile(trace);

                        afterPasses();
                    });
                }
                else
                {
                    afterPasses();
                }
            };

            if (profile && window.Profiler)
            {
                runPasses(new window.Profiler({ sampleInterval: 1, maxBufferSize: 200000 }));
            }
            else
            {
                runPasses(null);
            }
        }
    }

    /**
     * Turns a JS Self-Profiling trace into the functions with the most self time.
     */
    function summarizeProfile (trace)
    {
        var self = {};
        var inclusive = {};
        var total = 0;

        var frameName = function (id)
        {
            var f = trace.frames[id];

            return (f.name || '(anonymous)') + ':' + (f.line || 0);
        };

        trace.samples.forEach(function (sample)
        {
            total++;

            if (sample.stackId === undefined)
            {
                self['(native / idle)'] = (self['(native / idle)'] || 0) + 1;

                return;
            }

            var stack = trace.stacks[sample.stackId];
            var top = frameName(stack.frameId);
            var seen = {};

            self[top] = (self[top] || 0) + 1;

            while (stack)
            {
                var name = frameName(stack.frameId);

                if (!seen[name])
                {
                    seen[name] = true;
                    inclusive[name] = (inclusive[name] || 0) + 1;
                }

                stack = (stack.parentId !== undefined) ? trace.stacks[stack.parentId] : null;
            }
        });

        var toList = function (map)
        {
            return Object.keys(map).map(function (name)
            {
                return [ name, Math.round(map[name] / total * 1000) / 10 ];
            }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 45);
        };

        return { samples: total, self: toList(self), inclusive: toList(inclusive) };
    }

})();
