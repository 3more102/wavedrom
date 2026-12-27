'use strict';

const assert = require('node:assert/strict');
const {execSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const pkg = require('../package.json');
const lib = require('../lib');

const root = path.join(__dirname, '..');
const buildVariants = [
    ['dist', 'wavedrom.js'],
    ['dist.min', 'wavedrom.min.js'],
    ['unpkg', 'wavedrom.unpkg.js'],
    ['unpkg.min', 'wavedrom.unpkg.min.js']
];

const waveform = {signal: [{name: 'clk', wave: 'p...'}, {name: 'data', wave: '01..'}]};
const nativeSvg = lib.onml.stringify(lib.renderAny(0, waveform, lib.waveSkin));

describe('browser bundles', function () {
    this.timeout(30000);
    for (const [script, file] of buildVariants) {
        it('exports the package version without embedding build scripts: ' + file, function () {
            execSync('npm run ' + script, {cwd: root, stdio: 'pipe'});
            const src = fs.readFileSync(path.join(root, file), 'utf8');
            const context = {window: {}};
            vm.runInNewContext(src, context);
            const api = context.wavedrom || context.window.WaveDrom;
            assert.equal(api.version, pkg.version);
            if (context.wavedrom) {
                // Browser UMD export must render exactly as the native entry point.
                const svg = api.onml.stringify(api.renderAny(0, waveform, api.waveSkin));
                assert.equal(svg, nativeSvg);
            } else {
                assert.equal(typeof api.ProcessAll, 'function');
                assert.equal(typeof api.RenderWaveForm, 'function');
            }
            for (const scriptText of ['watch.dist', 'npm run c8', 'fs.rmSync']) {
                assert.ok(!src.includes(scriptText), file + ' embeds ' + scriptText);
            }
        });
    }
    it('keeps the native package and CLI version', function () {
        assert.equal(lib.version, pkg.version);
        const cli = execSync('node bin/cli.js --version', {cwd: root, encoding: 'utf8'});
        assert.equal(cli.trim(), pkg.version);
    });
});
