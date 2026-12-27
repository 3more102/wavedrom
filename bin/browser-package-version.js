'use strict';

const fs = require('fs');
const path = require('path');

const packagePath = path.resolve(__dirname, '../package.json');

// Browser entry points only use the WaveDrom version. Replace this package's
// metadata during bundling, not dependency package.json files or the Node API.
module.exports = {
    name: 'wavedrom-package-version',
    setup (build) {
        build.onLoad({filter: /package\.json$/}, args => {
            if (path.resolve(args.path) !== packagePath) { return; }
            const {version} = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
            return {
                contents: JSON.stringify({version}),
                loader: 'json',
                watchFiles: [packagePath]
            };
        });
    }
};
