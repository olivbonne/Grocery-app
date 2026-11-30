/* Market List — gather top-level functions of js/app.js into one block (v3.27), the step before lookmove.js moves a feature
   that is spread through the file into a module of its own.

   node .claude/tools/gather.js <names.json> [--write]

   names.json: a JSON array of function names. Each must be a top-level `function` declaration (the tool refuses anything
   else: a `const`/`let` is not hoisted, and moving it would change when it runs). Function declarations are hoisted, so
   where they sit in the file changes nothing — this is what makes the gather safe. Each moves with the comment lines
   directly above it (no blank line between), in its original relative order, to just after the last `import` line,
   wrapped in two marker comments. It prints the block's line range for lookmove.js. */
const fs = require('fs'), path = require('path');
const espree = require('/opt/node-tools/node_modules/espree');
const ROOT = path.resolve(__dirname, '..', '..'), APP = path.join(ROOT, 'js', 'app.js');
const [file, flag] = process.argv.slice(2);
if(!file){ console.log('usage: gather.js <names.json> [--write]'); process.exit(2); }
const names = new Set(JSON.parse(fs.readFileSync(file, 'utf8')));
const src = fs.readFileSync(APP, 'utf8');
const ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true, comment: true });
const top = ast.body, picked = [];
for(const n of names){ const st = top.find(s => s.type === 'FunctionDeclaration' && s.id.name === n);
  if(!st){ console.log(`REFUSED: "${n}" is not a top-level function declaration`); process.exit(1); } picked.push(st); }
picked.sort((a, b) => a.range[0] - b.range[0]);
/* each piece: the function plus the comment lines directly above it, back to the previous statement's end */
const lineStart = i => src.lastIndexOf('\n', i - 1) + 1;
const pieces = picked.map(st => { let s = lineStart(st.range[0]);
  const prevEnd = Math.max(0, ...top.filter(x => x.range[1] <= st.range[0]).map(x => x.range[1]));
  // take the comments directly above (from the parser: whole comments only), chained while only line breaks separate them
  // — one blank line ends the chain, and nothing before the previous statement's end is taken
  for(;;){ const c = ast.comments.filter(c => c.range[1] <= s && c.range[0] >= prevEnd).pop(); if(!c) break;
    const gap = src.slice(c.range[1], s); if(!/^[ \t]*\n?[ \t]*$/.test(gap)) break;
    const cs = lineStart(c.range[0]); if(src.slice(cs, c.range[0]).trim()) break;   // a comment after code on its line stays
    s = cs; }
  let e = st.range[1]; const nl = src.indexOf('\n', e); const rest = src.slice(e, nl < 0 ? src.length : nl);
  if(/^\s*(\/\/.*|\/\*.*\*\/\s*)?$/.test(rest)) e = nl < 0 ? src.length : nl + 1;   // keep a trailing same-line comment
  /* the piece must not cut another statement */
  for(const x of top){ if(x === st) continue; if(x.range[0] < e && x.range[1] > s){ console.log(`REFUSED: "${st.id.name}" shares its lines with another statement (line ${x.loc.start.line})`); process.exit(1); } }
  return { s, e, name: st.id.name }; });
const lastImport = top.filter(s => s.type === 'ImportDeclaration').pop();
const at = src.indexOf('\n', lastImport.range[1]) + 1;
if(pieces.some(p => p.s < at)){ console.log('REFUSED: a picked function sits above the last import'); process.exit(1); }
const block = '/* ==== gathered by .claude/tools/gather.js: ' + pieces.length + ' functions (moved here unchanged; declarations are hoisted) ==== */\n'
  + pieces.map(p => src.slice(p.s, p.e).replace(/\n*$/, '\n')).join('')
  + '/* ==== end of the gathered functions ==== */\n';
let out = src; for(const p of pieces.slice().reverse()) out = out.slice(0, p.s) + out.slice(p.e);
out = out.slice(0, at) + block + out.slice(at);
const l0 = out.slice(0, at).split('\n').length, l1 = l0 + block.split('\n').length - 2;
console.log(`${pieces.length} functions, ${block.length} bytes → lines ${l0}–${l1} (after the last import)`);
if(flag === '--write'){ fs.writeFileSync(APP, out); console.log('written: js/app.js'); }
