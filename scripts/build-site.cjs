const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const output = path.join(root, '.site');
if (fs.existsSync(output) && fs.readdirSync(output).length) throw new Error('The .site output must be empty. Preserve or move the existing output before rebuilding.');
const scope = { self: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'data/offline-assets.js'), 'utf8'), scope);
const files = [...new Set([...scope.self.GUIDE_ASSETS.filter((file) => file !== './'), './sw.js', './.nojekyll'])];
for (const file of files) {
  const source = path.resolve(root, file), destination = path.resolve(output, file);
  if (!source.startsWith(root + path.sep) || !destination.startsWith(output + path.sep)) throw new Error('Asset path leaves the site directory');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}
console.log(`Packaged ${files.length} public files. Research, tests and private journal files are excluded.`);
