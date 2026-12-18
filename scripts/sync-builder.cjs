'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const folder = path.join(root, 'browser');
const files = fs.readdirSync(folder).filter(name => name.endsWith('.html'));
if (files.length !== 1) throw new Error('Keep one standalone builder HTML in the browser folder.');
const original = fs.readFileSync(path.join(folder, files[0]), 'utf8');
const csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; worker-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'";
const version = require('../package.json').version;
// Every replacement must find its target, so a markup change cannot silently drop a desktop edit.
function must(text, find, replacement) {
  if (!text.includes(find)) throw new Error('Desktop sync target not found: ' + find);
  return text.replace(find, replacement);
}
let desktop = original.replace(/<title>[^<]*<\/title>/, '<title>Frame Builder ' + version + '</title>');
desktop = must(desktop, '<head>', '<head>\n<meta http-equiv="Content-Security-Policy" content="' + csp + '">');
desktop = must(desktop, '<h1>Frame Builder</h1>', '<h1>Frame Builder</h1><span id="desktopVersion" class="chip appversion" title="Installed version" aria-label="Installed desktop version">v' + version + '</span>');
desktop = must(desktop, 'Files prepared. Check your browser downloads.', 'Choose where to save the exported file.');
desktop = must(desktop, 'The browser blocked the viewer window. Allow pop-ups for this file, then select Detach again.', 'The separate viewer could not open. Select Detach to try again.');
desktop = must(desktop, '</body>', '<script src="desktop-ui.js"></script>\n</body>');
fs.writeFileSync(path.join(root, 'app/index.html'), desktop);
console.log('Desktop HTML updated from ' + files[0]);
