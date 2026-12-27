'use strict';

const assert = require('node:assert/strict');
const renderAny = require('../lib/render-any.js');
const parseWaveLane = require('../lib/parse-wave-lane.js');
const waveSkin = require('../skins/default.js');

// Return only drawn wave brick references, excluding definitions and gap marks.
function laneBricks (wave, config) {
    const diagram = renderAny(0, {signal: [{name: 'state', wave}], config}, waveSkin);
    function find (node) {
        if (!Array.isArray(node)) { return; }
        if (node[1] && node[1].id === 'wavelane_draw_0_0') { return node; }
        for (const child of node) {
            const found = find(child);
            if (found) { return found; }
        }
    }
    const lane = find(diagram);
    return lane.slice(2).filter(e => e[0] === 'use').map(e => e[1]['xlink:href']);
}

describe('terminal subcycles', function () {
    it('does not synthesize an undefined/u state after the closing delimiter', function () {
        const expected = ['#xxx', '#xxx', '#xm1', '#111', '#1m0', '#000', '#0m1', '#1mx'];
        assert.deepEqual(laneBricks('x10<1x>'), expected);
    });
    it('does not add a state after a repeated or gap subcycle', function () {
        for (const repeater of ['.', '|']) {
            const expected = ['#xxx', '#xxx', '#xm1', '#111', '#1m0', '#000', '#0m1', '#111'];
            assert.deepEqual(laneBricks('x10<1' + repeater + '>'), expected);
        }
    });
    it('preserves the existing subcycle duration at different hscale and period', function () {
        for (const period of [0.5, 1, 2]) {
            for (const hscale of [1, 2, 3]) {
                const opts = {period, phase: 0};
                const extra = period * hscale - 1;
                const expected = parseWaveLane('x10<1x', extra, opts);
                assert.deepEqual(parseWaveLane('x10<1x>', extra, opts), expected);
            }
        }
    });
    it('keeps real post-subcycle states including explicit pull-up', function () {
        const base = ['#xxx', '#xxx', '#xm1', '#111', '#1m0', '#000', '#0m1', '#1mx'];
        assert.deepEqual(laneBricks('x10<1x>0'), base.concat('#xm0', '#000'));
        assert.deepEqual(laneBricks('x10<1x>u'), base.concat('#xmu', '#uuu'));
    });
    it('preserves ordinary wave duration and wave references', function () {
        assert.deepEqual(laneBricks('x101'), ['#xxx', '#xxx', '#xm1', '#111', '#1m0', '#000', '#0m1', '#111']);
    });
});
