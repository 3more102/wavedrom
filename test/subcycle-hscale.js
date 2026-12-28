'use strict';

const assert = require('node:assert/strict');
const renderAny = require('../lib/render-any.js');
const parseWaveLane = require('../lib/parse-wave-lane.js');
const waveSkin = require('../skins/default.js');

function findGroup(node, id) {
    if (!Array.isArray(node)) { return; }
    if (node[1] && node[1].id === id) { return node; }
    for (const child of node) {
        const found = findGroup(child, id);
        if (found) { return found; }
    }
}
function render(wave, period, hscale, hbounds) {
    return renderAny(0, {
        signal: [{name: 'state', wave, period}, {name: 'clk', wave: 'P..........'}],
        config: {hscale, ...(hbounds ? {hbounds} : {})}
    }, waveSkin);
}
function uses(diagram, lane) {
    return findGroup(diagram, 'wavelane_draw_' + lane + '_0').slice(2)
        .filter(e => e[0] === 'use').map(e => e[1]['xlink:href']);
}
function gaps(diagram) {
    return findGroup(diagram, 'wavegap_0_0').slice(2).map(e =>
        Number(e[1].transform.match(/translate\(([^, )]+)/)[1]));
}
function wave(wave, period, hscale) {
    // parseWaveLane is also exercised directly without hscale in legacy tests.
    return parseWaveLane(wave, period * hscale - 1, {period, phase: 0})[0];
}

describe('sub-cycle hscale (#387)', function () {
    it('scales the issue reproducer without shortening the data block', function () {
        for (const scale of [1, 2, 3, 4]) {
            const d = render('x74...<5|>5..9x', 1, scale);
            const b = uses(d, 0);
            assert.equal(b.length, 24 * scale);
            assert.equal(b.indexOf('#vmv-5-5'), 14 * scale);
            assert.deepEqual(gaps(d), [14 * scale * 20]);
            assert.equal(uses(d, 1).length, 22 * scale);
        }
    });
    it('counts each repeated sub-cycle symbol as one scaled half-cycle', function () {
        for (const period of [0.5, 1, 2, 3]) {
            for (const scale of [2, 4]) {
                for (const repeat of ['.', '|']) {
                    for (let count = 1; count <= 5; count++) {
                        const b = wave('1<0' + repeat.repeat(count - 1) + '>1', period, scale);
                        const full = 2 * period * scale;
                        assert.equal(b.length, 2 * full + count * scale);
                        assert.equal(b[full], '1m0');
                        assert.equal(b[full + count * scale], '0m1');
                        assert.ok(b.slice(full + 1, full + count * scale).every(e => e === '000'));
                    }
                }
            }
        }
    });
    it('retains the expected half-cycle geometry for adjacent different data states', function () {
        for (const scale of [1, 2, 3, 4]) {
            const b = wave('x<35>7', 1, scale);
            assert.equal(b.length, 6 * scale);
            assert.equal(b[2 * scale], 'xmv-3');
            assert.equal(b[3 * scale], 'vmv-3-5');
            assert.equal(b[4 * scale], 'vmv-5-7');
        }
    });
    it('preserves phase/crop indices while the sub-cycle grows with hscale', function () {
        const full = render('x74...<5|>5..9x', 1, 2);
        const cropped = render('x74...<5|>5..9x', 1, 2, [1, 12]);
        assert.deepEqual(uses(cropped, 0), uses(full, 0).slice(2));
        assert.deepEqual(gaps(cropped), gaps(full).map(x => x - 40));
    });
    it('keeps a clock half-cycle and uses its actual ending level', function () {
        assert.deepEqual(wave('0<p>0', 1, 2),
            ['000','000','000','000','pclk','111','1m0','000','000','000']);
        assert.deepEqual(wave('1<n>1', 1, 2),
            ['111','111','111','111','nclk','000','0m1','111','111','111']);
        assert.deepEqual(wave('0<P.>0', 1, 2),
            ['000','000','000','000','Pclk','111','nclk','000','0m0','000','000','000']);
        assert.deepEqual(wave('1<N.>1', 1, 2),
            ['111','111','111','111','Nclk','000','pclk','111','1m1','111','111','111']);
    });
    it('does not change ordinary waveforms', function () {
        assert.deepEqual(wave('01.0', 1, 2), ['000','000','000','000','0m1','111','111','111','111','111','111','111','1m0','000','000','000']);
        assert.equal(wave('p..', 2, 3).length, 36);
    });
});
