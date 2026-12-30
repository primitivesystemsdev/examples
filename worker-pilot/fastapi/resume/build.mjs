// Build the page with the same reader and download control as the FastAPI app.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const hash = text => createHash('sha256').update(text).digest('base64');
const root = '../../../python/postgres_reports/readings/';
const controlImport = "import { createReader } from './read-csv.mjs';\n";
const viewerImports = "import { mountDownload } from '../../../python/postgres_reports/readings/download.mjs';\n"
  + "import { makeExportDemo } from '../export-demo.mjs';\n";
function afterImports(path, imports) {
  const source = read(path);
  if (!source.startsWith(imports)) throw new Error('Review the imports in ' + path);
  return source.slice(imports.length);
}

function inline(path, name, imports = '') {
  const source = afterImports(path, imports).replace('export function ' + name, 'function ' + name);
  if (/^(?:export|import) /m.test(source)) throw new Error('Unexpected module in ' + path);
  return 'const ' + name + ' = (() => {\n' + source + '\nreturn ' + name + ';\n})();';
}

const script = [
  inline(root + 'read-csv.mjs', 'createReader'),
  inline(root + 'download.mjs', 'mountDownload', controlImport),
  inline('../export-demo.mjs', 'makeExportDemo'),
  afterImports('viewer.mjs', viewerImports),
].join('\n');
const style = read('page.css');
if (/<\/script/i.test(script) || /<\/style/i.test(style)) throw new Error('Unexpected closing tag.');
process.stdout.write(read('index.template.html')
  .replace('SCRIPT_HASH', () => hash(script))
  .replace('STYLE_HASH', () => hash(style))
  .replace('/* STYLES */', () => style)
  .replace('/* SCRIPT */', () => script));
