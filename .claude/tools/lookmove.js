/* Market List — move a contiguous block of js/app.js into a module of its own, keeping its behaviour (v3.25, js/look.js).

   node .claude/tools/lookmove.js <from-line> <to-line> <module-name> [--write] [--what "one line: what the module holds"]
   (v3.26: any module name — look.js in v3.25, lookpage.js in v3.26; the app's object is <NAME>_APP, its start <name>Boot)

   Without --write it only reports. The block must start and end on whole top-level statements. What it does:
   - every top-level statement in the block moves, in order, into js/<module-name>.js;
   - a name the block uses from the rest of the app becomes `A.name`: the app hands the module one object, A, whose getters
     (and setters, for the names the block assigns) reach the app's own bindings — so a value is read when it is used,
     exactly as before, and nothing is copied;
   - a declaration whose initial value is pure (a literal, a function, or built only from other pure names and safe
     globals) stays at the module's top; every other initial value, and every loose statement, runs inside
     `boot(A)` in the original order — and the app calls boot at the very spot the block used to be, so start-up runs
     the same code in the same order as before;
   - the app imports every name of the block it uses (imports are live: it sees each reassignment); a name the app itself
     assigns gets a setter in the module (`set_<name>`) and the app's `name = v` becomes `set_<name>(v)`;
   - it refuses (and says why) when the app's own top level would use a block name before the block ran, when a
     declaration destructures, or when an assignment it would have to rewrite is not a plain `name = value`. */
const fs = require('fs'), path = require('path');
const espree = require('/opt/node-tools/node_modules/espree'), escope = require('/opt/node-tools/node_modules/eslint-scope');
const ROOT = path.resolve(__dirname, '..', '..'), APP = path.join(ROOT, 'js', 'app.js');
const [lo, hi, modName, flag] = [+process.argv[2], +process.argv[3], process.argv[4], process.argv[5]];
const whatI = process.argv.indexOf('--what'), WHAT = whatI > 0 ? process.argv[whatI + 1] : 'moved code';
const OBJ = modName.toUpperCase() + '_APP', BOOT = modName + 'Boot';
if(!lo || !hi || !modName){ console.log('usage: lookmove.js <from-line> <to-line> <module-name> [--write]'); process.exit(2); }
const src = fs.readFileSync(APP, 'utf8');
const ast = espree.parse(src, { ecmaVersion:'latest', sourceType:'module', range:true, loc:true });
const sm = escope.analyze(ast, { ecmaVersion:2022, sourceType:'module' });
const mod = sm.scopes.find(s => s.type === 'module');
const die = m => { console.log('REFUSED: ' + m); process.exit(1); };
if(fs.existsSync(path.join(ROOT, 'js', modName + '.js')) && flag === '--write') die(`js/${modName}.js exists — the tool writes a new module, it never overwrites one`);

/* the block: whole lines lo..hi, which must hold only whole top-level statements */
const lineStart = n => { let i = 0; for(let k = 1; k < n; k++) i = src.indexOf('\n', i) + 1; return i; };
const B0 = lineStart(lo), B1 = lineStart(hi + 1);
const top = ast.body;
const inB = st => st.range[0] >= B0 && st.range[1] <= B1;
top.forEach(st => { if(st.range[0] < B1 && st.range[1] > B0 && !inB(st)) die(`a statement crosses the block's edge (line ${st.loc.start.line})`); });
const blk = top.filter(inB);
const declNames = st => st.type === 'FunctionDeclaration' ? [st.id.name]
  : st.type === 'VariableDeclaration' ? st.declarations.map(d => { if(d.id.type !== 'Identifier') die(`destructuring at line ${d.loc.start.line}`); return d.id.name; })
  : st.type === 'ClassDeclaration' ? [st.id.name] : [];
const Cn = new Set(blk.flatMap(declNames));
const isInB = r => r[0] >= B0 && r[1] <= B1;

/* references */
const ext = new Map();          // app name → { write:bool }, used inside the block
const outUse = new Set(), outWrite = [];   // block names used / assigned outside it
const early = [];               // block names the app's top level uses before the block
const blkStartLine = lo;
for(const v of mod.variables){ const mine = Cn.has(v.name);
  for(const r of v.references){ const inside = isInB(r.identifier.range);
    if(inside && !mine){ const e = ext.get(v.name) || { write:false }; if(r.isWrite() && !r.init) e.write = true; ext.set(v.name, e); }
    if(!inside && mine){ outUse.add(v.name);
      if(r.isWrite() && !r.init) outWrite.push(r);
      if(r.from === mod && r.identifier.loc.start.line < blkStartLine) early.push(`${v.name} (line ${r.identifier.loc.start.line})`); } } }
/* a block name used by the app's top level BEFORE the block, directly or through a function called there, would now run before boot */
if(early.length) die('the app uses these before the block runs: ' + early.join(', '));
/* globals the block reads at its top level (not inside functions) */
const SAFE = new Set(['Math','Object','JSON','Array','String','Number','Boolean','Set','Map','WeakMap','parseInt','parseFloat','isFinite','isNaN','Infinity','NaN','undefined','RegExp','Symbol','Date']);

/* which declarator inits are pure: no app name, no unsafe global, only other pure block names — evaluated directly */
const directRefs = node => { const out = []; const walk = s => { s.references.forEach(r => { if(r.identifier.range[0] >= node.range[0] && r.identifier.range[1] <= node.range[1]) out.push(r); }); };
  walk(mod); return out; };
const pure = new Set();
const fnInit = n => n && (n.type === 'ArrowFunctionExpression' || n.type === 'FunctionExpression');
let changed = true; const decls = [];
blk.forEach(st => { if(st.type === 'VariableDeclaration') st.declarations.forEach(d => decls.push({ st, d })); });
while(changed){ changed = false;
  for(const { d } of decls){ const n = d.id.name; if(pure.has(n)) continue;
    let ok = !d.init || fnInit(d.init);
    if(!ok){ ok = true; for(const r of directRefs(d.init)){ const nm = r.identifier.name;
        if(r.resolved && r.resolved.scope === mod){ if(!Cn.has(nm) || !pure.has(nm)) { ok = false; break; } }
        else if(!r.resolved && !SAFE.has(nm)){ ok = false; break; } } }
    if(ok){ pure.add(n); changed = true; } } }
blk.forEach(st => { if(st.type === 'FunctionDeclaration') pure.add(st.id.name); });

/* rewrite the block's text: external names → A.name (shorthand properties keep their key) */
const shorthand = new Set();
(function walk(n){ if(!n || typeof n.type !== 'string') return;
  if(n.type === 'Property' && n.shorthand && n.value.type === 'Identifier') shorthand.add(n.value.range[0]);
  for(const k in n){ const c = n[k]; if(Array.isArray(c)) c.forEach(walk); else if(c && typeof c.type === 'string' && k !== 'parent') walk(c); } })(ast);
const edits = [];   // [start, end, text] in app-source offsets, inside the block
for(const v of mod.variables){ if(Cn.has(v.name)) continue;
  for(const r of v.references){ const id = r.identifier; if(!isInB(id.range)) continue;
    edits.push([id.range[0], id.range[1], shorthand.has(id.range[0]) ? `${v.name}:A.${v.name}` : `A.${v.name}`]); } }
const rewrite = (a, b) => { let s = '', at = a; edits.filter(e => e[0] >= a && e[1] <= b).sort((x, y) => x[0] - y[0]).forEach(([x, y, t]) => { s += src.slice(at, x) + t; at = y; }); return s + src.slice(at, b); };

/* the module: pure declarations at top; the rest as `let` + an assignment in boot(), loose statements in boot(), in order */
let topText = '', bootText = '';
let cursor = B0;   // keep comments/whitespace between statements with the statement that follows them
for(const st of blk){ const lead = src.slice(cursor, st.range[0]); cursor = st.range[1];
  if(st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration'){ topText += lead + rewrite(st.range[0], st.range[1]); continue; }
  if(st.type === 'VariableDeclaration'){
    const kw = st.kind === 'var' ? 'var' : (st.declarations.every(d => pure.has(d.id.name)) ? st.kind : 'let');
    const keep = [], later = [];
    st.declarations.forEach(d => { if(pure.has(d.id.name)) keep.push(rewrite(d.range[0], d.range[1])); else { keep.push(d.id.name); if(d.init) later.push(`${d.id.name} = ${rewrite(d.init.range[0], d.init.range[1])};`); } });
    topText += lead + `${kw} ${keep.join(', ')};`;
    if(later.length) bootText += `\n  ${later.join('\n  ')}`;
    continue; }
  /* a loose statement: it runs in boot(), at the same point of start-up as before */
  topText += lead.replace(/\S[\s\S]*$/, '');   // keep its leading comment out of the top (it travels with the statement)
  bootText += '\n  ' + (lead.trim() ? lead.trim() + '\n  ' : '') + rewrite(st.range[0], st.range[1]); }
topText += src.slice(cursor, B1);

const extNames = [...ext.keys()].sort();
const used = [...outUse].sort();
const setters = [...new Set(outWrite.map(r => r.identifier.name))].sort();
const header = `/* Market List — ${WHAT}. Moved from js/app.js (its lines ${lo}–${hi}) by .claude/tools/lookmove.js, statement for
   statement, in the same order. What it needs from the app comes through A — one object (${OBJ}) the app hands to
   boot(A) at the very point of start-up where this code used to run. Its getters reach the app's own bindings (A.render,
   A.state, A.t…), so values are read when used. Names the app assigns have a setter here (set_<name>), because an
   imported binding cannot be assigned. */
let A = null;   // the app's side: set by boot() before anything here runs
`;
const out = header + topText.replace(/^\n+/, '') + `

/* start-up: the initial values that read the phone or the app, and the loose statements, in their original order */
export function boot(app){ A = app;${bootText}
}
${setters.map(n => `export function set_${n}(v){ ${n} = v; }`).join('\n')}
export { ${used.join(', ')} };
`;
/* the app: the block becomes the A object and the boot call; the import goes after the last import; app writes → setters */
const AObj = `/* ${WHAT} lives in js/${modName}.js (moved by .claude/tools/lookmove.js); this is the app's side it reaches through,
   and the point of start-up where its code used to run */
const ${OBJ} = { ${extNames.map(n => `get ${n}(){ return ${n}; }${ext.get(n).write ? `, set ${n}(v){ ${n} = v; }` : ''}`).join(', ')} };
${BOOT}(${OBJ});
`;
let app = src.slice(0, B0) + AObj + src.slice(B1);
/* app-side assignments to block names → setters (after the splice, offsets after B1 shift by delta) */
const delta = AObj.length - (B1 - B0);
const aEdits = [];
(function walk(n){ if(!n || typeof n.type !== 'string') return;
  if(n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && setters.includes(n.left.name) && !isInB(n.range)){
    const ref = outWrite.find(r => r.identifier.range[0] === n.left.range[0]);
    if(ref){ if(n.operator !== '=') die(`"${src.slice(n.range[0], n.range[1])}" is not a plain assignment (line ${n.loc.start.line})`);
      aEdits.push([n.range[0], n.range[1], `set_${n.left.name}(${src.slice(n.right.range[0], n.right.range[1])})`]); } }
  for(const k in n){ const c = n[k]; if(Array.isArray(c)) c.forEach(walk); else if(c && typeof c.type === 'string') walk(c); } })(ast);
if(aEdits.length !== outWrite.length) die(`${outWrite.length} app-side writes to block names, ${aEdits.length} rewritten`);
aEdits.sort((x, y) => y[0] - x[0]).forEach(([x, y, t]) => { const off = x >= B1 ? delta : 0; app = app.slice(0, x + off) + t + app.slice(y + off); });
const lastImport = top.filter(s => s.type === 'ImportDeclaration').pop();
const ver = (src.match(/\.\/tile\.js\?v=([0-9.]+)/) || [])[1];
const imp = `\nimport { boot as ${BOOT}, ${[...used, ...setters.map(n => 'set_' + n)].join(', ')} } from "./${modName}.js?v=${ver}";   /* ${WHAT} — see ${OBJ} */`;
const li = app.indexOf('\n', lastImport.range[1]);
app = app.slice(0, li) + imp + app.slice(li);

console.log(`block lines ${lo}–${hi}: ${blk.length} statements, ${Cn.size} names, ${(B1 - B0)} bytes`);
console.log(`stay at the top (pure): ${pure.size}; start in boot(): ${Cn.size - pure.size} values + ${blk.filter(s => !declNames(s).length).length} loose statements`);
console.log(`the app's names it reaches through A (${extNames.length}): ${extNames.map(n => n + (ext.get(n).write ? '(w)' : '')).join(' ')}`);
console.log(`names the app imports: ${used.length}; setters: ${setters.join(' ') || 'none'}`);
if(flag === '--write'){ fs.writeFileSync(path.join(ROOT, 'js', modName + '.js'), out); fs.writeFileSync(APP, app); console.log('written: js/' + modName + '.js and js/app.js'); }
