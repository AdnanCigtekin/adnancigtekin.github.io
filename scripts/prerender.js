process.env.NODE_ENV = 'production';

const fs = require('fs');
const path = require('path');
const React = require('react');
const { renderToString } = require('react-dom/server');
const { addHook } = require('pirates');
const ts = require('typescript');

const build = path.resolve(process.env.BUILD_PATH || 'build');
const index = path.join(build, 'index.html');
const html = fs.readFileSync(index, 'utf8');
const placeholder = '<div id="root"></div>';
if (!html.includes(placeholder)) throw new Error('Expected an empty #root in index.html');

// Load the same components in Node. CRA has already bundled the styles.
addHook((code, fileName) => ts.transpileModule(code, {
  fileName,
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2019,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
}).outputText, { exts: ['.ts', '.tsx', '.js'] });
addHook(() => '', { exts: ['.css'] });

// CRA emits static/media/name.hash.ext and records its public URL in the manifest.
const { files } = require(path.join(build, 'asset-manifest.json'));
const media = new Map();
for (const [file, url] of Object.entries(files)) {
  if (file.startsWith('static/media/')) {
    media.set(path.basename(file).replace(/\.[a-f0-9]{8}\./, '.'), url);
  }
}
addHook((_, fileName) => {
  let url = media.get(path.basename(fileName));
  // CRA inlines small JPEGs instead of listing them in the manifest.
  if (!url && fileName.endsWith('.jpg')) {
    url = `data:image/jpeg;base64,${fs.readFileSync(fileName, 'base64')}`;
  }
  if (!url) throw new Error(`Missing built asset for ${fileName}`);
  return `module.exports = ${JSON.stringify(url)};`;
}, { exts: ['.jpg', '.svg', '.webp'] });

const App = require('../src/App').default;
const markup = renderToString(React.createElement(App));
fs.writeFileSync(index, html.replace(placeholder, () => `<div id="root">${markup}</div>`));
