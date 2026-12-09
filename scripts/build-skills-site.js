//  Builds the agent skills in skills/ into the files phaser.io serves, so that
//  `npx skills add phaser.io` installs them from phaser.io.
//
//  Usage: node scripts/build-skills-site.js [output folder]
//  The folder defaults to build/skills-site. Its contents go at the root of phaser.io.
//
//  For Phaser version <v> it writes:
//
//  .well-known/agent-skills/index.json               The latest skills, for `npx skills add phaser.io`
//  skills/v<v>/.well-known/agent-skills/index.json   The skills of one release, for `npx skills add https://phaser.io/skills/v<v>`
//  skills/v<v>/<skill>/                              Each skill's files, as they are in skills/
//  skills/v<v>/<skill>.tar.gz                        A skill with more files than its SKILL.md, in one archive
//
//  The indexes are in version 0.2.0 of the Agent Skills discovery format, which the skills CLI
//  (vercel-labs/skills, src/sources/wellknown.ts) reads. Each entry points to the skill's SKILL.md,
//  or its archive, with the SHA-256 digest of that file. The CLI checks the digest, and compares it
//  with the one it installed to see if a skill needs updating, so a build of the same skills gives
//  the same bytes wherever it runs.

var crypto = require('crypto');
var fs = require('fs');
var path = require('path');
var zlib = require('zlib');

var ROOT = path.resolve(__dirname, '..');
var SKILLS = path.join(ROOT, 'skills');

var SCHEMA = 'https://schemas.agentskills.io/discovery/0.2.0/schema.json';
var INDEX = '.well-known/agent-skills/index.json';

//  The skills CLI leaves out an entry whose name or description breaks these rules.
var NAME_PATTERN = /^(?!.*--)[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
var MAX_DESCRIPTION = 1024;

var TAR_BLOCK = 512;

//  Git can check files out with CRLF line endings on Windows. Text files are written with LF,
//  as Git stores them, so the files and their digests don't depend on the checkout.
function readFile (file)
{
    var bytes = fs.readFileSync(file);

    if (bytes.indexOf(0) !== -1)
    {
        return bytes;
    }

    return Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
}

//  The paths of a skill's files, relative to its folder, with forward slashes, sorted.
function listFiles (dir, prefix, results)
{
    if (results === undefined) { results = []; }

    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry)
    {
        if (entry.name.charAt(0) === '.')
        {
            return;
        }

        var relative = prefix ? prefix + '/' + entry.name : entry.name;

        if (entry.isDirectory())
        {
            listFiles(path.join(dir, entry.name), relative, results);
        }
        else if (entry.isFile())
        {
            results.push(relative);
        }
    });

    return results.sort();
}

//  The skills use a small, fixed subset of YAML in their frontmatter, as tests/skills/Skills.test.js
//  checks, so this reads it without a parser. The descriptions are double-quoted strings.
function readFrontmatter (text)
{
    var match = (/^---\n([\s\S]*?)\n---\n/).exec(text);

    if (!match)
    {
        return null;
    }

    var name = (/^name:\s*(.+)$/m).exec(match[1]);
    var description = (/^description:\s*(.+)$/m).exec(match[1]);
    var version = (/^\s+phaser-version:\s*(.+)$/m).exec(match[1]);

    return {
        name: name ? unquote(name[1]) : null,
        description: description ? unquote(description[1]) : null,
        version: version ? unquote(version[1]) : null
    };
}

function unquote (value)
{
    value = value.trim();

    if (value.charAt(0) === '"')
    {
        return JSON.parse(value);
    }

    if (value.charAt(0) === '\'')
    {
        return value.slice(1, -1).replace(/''/g, '\'');
    }

    return value;
}

function digest (bytes)
{
    return 'sha256:' + crypto.createHash('sha256').update(bytes).digest('hex');
}

function octal (value, length)
{
    return value.toString(8).padStart(length, '0');
}

//  A ustar header for a plain file. Every file gets the same mode, owner and time (0), so the
//  archive depends only on the files' paths and contents.
function tarHeader (name, size)
{
    var header = Buffer.alloc(TAR_BLOCK);

    header.write(name, 0, 100, 'utf8');
    header.write('0000644\0', 100);
    header.write('0000000\0', 108);
    header.write('0000000\0', 116);
    header.write(octal(size, 11) + '\0', 124);
    header.write(octal(0, 11) + '\0', 136);
    header.write('        ', 148);
    header.write('0', 156);
    header.write('ustar\0', 257);
    header.write('00', 263);

    var sum = 0;

    for (var i = 0; i < TAR_BLOCK; i++)
    {
        sum += header[i];
    }

    header.write(octal(sum, 6) + '\0 ', 148);

    return header;
}

//  A .tar.gz of the files, with their paths relative to the skill folder, so SKILL.md is at its top,
//  where the skills CLI looks for it.
function archive (files)
{
    var blocks = [];

    files.forEach(function (file)
    {
        blocks.push(tarHeader(file.path, file.bytes.length), file.bytes);

        var padding = (TAR_BLOCK - (file.bytes.length % TAR_BLOCK)) % TAR_BLOCK;

        if (padding > 0)
        {
            blocks.push(Buffer.alloc(padding));
        }
    });

    blocks.push(Buffer.alloc(TAR_BLOCK * 2));

    var gzip = zlib.gzipSync(Buffer.concat(blocks), { level: 9 });

    //  The gzip header names the OS it was made on (10 on Windows, 3 on Linux and macOS).
    //  It's set to 255, unknown, so the digest is the same on all of them.
    gzip[9] = 255;

    return gzip;
}

//  Reads and checks every skill. Returns the skills, or throws with every problem found.
function readSkills (version)
{
    var problems = [];

    var skills = fs.readdirSync(SKILLS, { withFileTypes: true })
        .filter(function (entry) { return entry.isDirectory(); })
        .map(function (entry) { return entry.name; })
        .sort()
        .map(function (name)
        {
            var dir = path.join(SKILLS, name);

            if (!fs.existsSync(path.join(dir, 'SKILL.md')))
            {
                problems.push(name + ': no SKILL.md');

                return null;
            }

            var files = listFiles(dir, '').map(function (file)
            {
                var bytes = readFile(path.join(dir, file));

                if (Buffer.byteLength(file) > 100)
                {
                    problems.push(name + ': ' + file + ' has a path over 100 bytes, too long for the archive');
                }

                return { path: file, bytes: bytes };
            });

            var skillMd = files.find(function (file) { return file.path === 'SKILL.md'; });
            var frontmatter = readFrontmatter(skillMd.bytes.toString('utf8'));

            if (!frontmatter)
            {
                problems.push(name + ': no frontmatter');

                return null;
            }

            if (frontmatter.name !== name)
            {
                problems.push(name + ': name is ' + frontmatter.name);
            }

            if (!NAME_PATTERN.test(name))
            {
                problems.push(name + ': the skills CLI doesn\'t take this name');
            }

            if (!frontmatter.description || frontmatter.description.length > MAX_DESCRIPTION)
            {
                problems.push(name + ': needs a description of 1 to ' + MAX_DESCRIPTION + ' characters');
            }

            if (frontmatter.version !== version)
            {
                problems.push(name + ': phaser-version is ' + frontmatter.version + ', not ' + version);
            }

            return { name: name, description: frontmatter.description, files: files };
        });

    if (problems.length > 0)
    {
        throw new Error('The skills can\'t be built:\n  ' + problems.join('\n  '));
    }

    return skills;
}

function writeFile (file, bytes)
{
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, bytes);
}

//  Builds the skills into the output folder. Only its version folder is replaced, so the folders
//  of earlier releases, and anything else in it, are left alone.
function build (out)
{
    var version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
    var skills = readSkills(version);

    var base = 'skills/v' + version;
    var versionDir = path.join(out, base);

    fs.rmSync(versionDir, { recursive: true, force: true });

    var entries = skills.map(function (skill)
    {
        skill.files.forEach(function (file)
        {
            writeFile(path.join(versionDir, skill.name, file.path), file.bytes);
        });

        var single = skill.files.length === 1;
        var artifact = single ? skill.files[0].bytes : archive(skill.files);
        var url = single ? skill.name + '/SKILL.md' : skill.name + '.tar.gz';

        if (!single)
        {
            writeFile(path.join(versionDir, url), artifact);
        }

        return {
            name: skill.name,
            type: single ? 'skill-md' : 'archive',
            description: skill.description,
            url: '/' + base + '/' + url,
            digest: digest(artifact)
        };
    });

    var index = JSON.stringify({ $schema: SCHEMA, skills: entries }, null, 4) + '\n';

    writeFile(path.join(out, INDEX), index);
    writeFile(path.join(versionDir, INDEX), index);

    return { version: version, entries: entries };
}

module.exports = build;

if (require.main === module)
{
    var out = path.resolve(process.argv[2] || path.join(ROOT, 'build', 'skills-site'));

    try
    {
        var result = build(out);

        console.log('Built ' + result.entries.length + ' skills for Phaser ' + result.version + ' in ' + out);
    }
    catch (error)
    {
        console.error(error.message);
        process.exit(1);
    }
}
