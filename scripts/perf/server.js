/**
 * Static file server for the Phaser performance harness.
 *
 * Serves the Phaser repo root to the browser runner (`runner.js`), with caching turned off,
 * so that a rebuilt bundle is always the one that is tested.
 *
 * Usage: node scripts/perf/server.js [port]
 */

var http = require('http');
var fs = require('fs');
var path = require('path');

var root = path.resolve(__dirname, '..', '..');
var port = parseInt(process.argv[2], 10) || 8091;

var types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.css': 'text/css; charset=utf-8'
};

http.createServer(function (req, res)
{
    var urlPath = decodeURIComponent(req.url.split('?')[0]);

    if (urlPath === '/')
    {
        urlPath = '/scripts/perf/index.html';
    }

    var file = path.join(root, urlPath);

    if (file.indexOf(root) !== 0)
    {
        res.writeHead(403);
        res.end();
        return;
    }

    fs.readFile(file, function (err, data)
    {
        if (err)
        {
            res.writeHead(404);
            res.end('Not found: ' + urlPath);
            return;
        }

        res.writeHead(200, {
            'Content-Type': types[path.extname(file)] || 'application/octet-stream',
            'Cache-Control': 'no-store'
        });
        res.end(data);
    });

}).listen(port, function ()
{
    console.log('Phaser perf harness: http://localhost:' + port + '/');
});
