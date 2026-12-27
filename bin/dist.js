#!/usr/bin/env node
'use strict';

const esbuild = require('esbuild');
const browserPackageVersion = require('./browser-package-version.js');
const {execFileSync} = require('child_process');
const path = require('path');

const minify = process.argv.includes('--minify');
const watch = process.argv.includes('--watch');
const options = {
    entryPoints: ['./lib/wave-drom.js'],
    bundle: true,
    format: 'iife',
    minify,
    plugins: [browserPackageVersion],
    outfile: minify ? 'wavedrom.min.js' : 'wavedrom.js',
    logLevel: 'info'
};

if (minify) {
    const header = execFileSync(process.execPath, [path.join(__dirname, 'header.js')], {input: '', encoding: 'utf8'});
    options.banner = {js: header.trim()};
}

if (watch) {
    esbuild.context(options).then(ctx => ctx.watch()).catch(() => { process.exitCode = 1; });
} else {
    esbuild.build(options).catch(() => { process.exitCode = 1; });
}
