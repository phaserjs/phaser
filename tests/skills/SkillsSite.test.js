var crypto = require('crypto');
var fs = require('fs');
var os = require('os');
var path = require('path');
var zlib = require('zlib');

var build = require('../../scripts/build-skills-site');

//  Checks the files scripts/build-skills-site.js makes for phaser.io, which the skills CLI
//  installs with `npx skills add phaser.io`.

var ROOT = path.resolve(__dirname, '../..');
var SKILLS = path.join(ROOT, 'skills');
var INDEX = '.well-known/agent-skills/index.json';

function readText (file)
{
    return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
}

function digest (bytes)
{
    return 'sha256:' + crypto.createHash('sha256').update(bytes).digest('hex');
}

//  The files in a .tar.gz, as { path: contents }.
function untar (bytes)
{
    var tar = zlib.gunzipSync(bytes);
    var files = {};

    for (var offset = 0; offset + 512 <= tar.length;)
    {
        var header = tar.subarray(offset, offset + 512);

        if (header.every(function (byte) { return byte === 0; }))
        {
            break;
        }

        var name = header.subarray(0, 100).toString('utf8').replace(/\0[\s\S]*$/, '');
        var size = parseInt(header.subarray(124, 136).toString('utf8'), 8);

        offset += 512;
        files[name] = tar.subarray(offset, offset + size).toString('utf8');
        offset += Math.ceil(size / 512) * 512;
    }

    return files;
}

describe('build-skills-site', function ()
{
    var out;
    var result;
    var index;

    beforeAll(function ()
    {
        out = fs.mkdtempSync(path.join(os.tmpdir(), 'phaser-skills-site-'));
        result = build(out);
        index = JSON.parse(fs.readFileSync(path.join(out, INDEX), 'utf8'));
    });

    afterAll(function ()
    {
        fs.rmSync(out, { recursive: true, force: true });
    });

    function artifactPath (entry)
    {
        return path.join(out, entry.url.slice(1));
    }

    it('should list every skill in the index, in the 0.2.0 discovery format', function ()
    {
        var folders = fs.readdirSync(SKILLS, { withFileTypes: true })
            .filter(function (entry) { return entry.isDirectory(); })
            .map(function (entry) { return entry.name; })
            .sort();

        expect(index.$schema).toBe('https://schemas.agentskills.io/discovery/0.2.0/schema.json');
        expect(index.skills.map(function (entry) { return entry.name; })).toEqual(folders);
    });

    it('should write the same index into the folder of the release', function ()
    {
        var versioned = fs.readFileSync(path.join(out, 'skills', 'v' + result.version, INDEX), 'utf8');

        expect(JSON.parse(versioned)).toEqual(index);
    });

    it('should point every entry at a file of its release, with the digest of that file', function ()
    {
        index.skills.forEach(function (entry)
        {
            expect(entry.url.indexOf('/skills/v' + result.version + '/')).toBe(0);
            expect(digest(fs.readFileSync(artifactPath(entry)))).toBe(entry.digest);
        });
    });

    it('should serve a skill with only a SKILL.md as that file, with LF line endings', function ()
    {
        var entry = index.skills.find(function (skill) { return skill.name === 'tweens'; });
        var served = fs.readFileSync(artifactPath(entry), 'utf8');

        expect(entry.type).toBe('skill-md');
        expect(served).toBe(readText(path.join(SKILLS, 'tweens', 'SKILL.md')));
        expect(served).not.toContain('\r\n');
    });

    it('should archive a skill with more files, with its SKILL.md at the top', function ()
    {
        var entry = index.skills.find(function (skill) { return skill.name === 'custom-rendering'; });
        var files = untar(fs.readFileSync(artifactPath(entry)));

        expect(entry.type).toBe('archive');
        expect(Object.keys(files).sort()).toEqual([ 'SKILL.md', 'references/REFERENCE.md' ]);
        expect(files['SKILL.md']).toBe(readText(path.join(SKILLS, 'custom-rendering', 'SKILL.md')));
        expect(files['references/REFERENCE.md']).toBe(readText(path.join(SKILLS, 'custom-rendering', 'references', 'REFERENCE.md')));
    });

    it('should make the same files each time, so the skills CLI sees no change to update', function ()
    {
        var again = fs.mkdtempSync(path.join(os.tmpdir(), 'phaser-skills-site-'));

        try
        {
            expect(build(again).entries).toEqual(result.entries);
        }
        finally
        {
            fs.rmSync(again, { recursive: true, force: true });
        }
    });

    it('should leave the folders of earlier releases alone', function ()
    {
        var earlier = path.join(out, 'skills', 'v0.0.1', 'tweens', 'SKILL.md');

        fs.mkdirSync(path.dirname(earlier), { recursive: true });
        fs.writeFileSync(earlier, 'earlier');

        build(out);

        expect(fs.readFileSync(earlier, 'utf8')).toBe('earlier');
    });
});
