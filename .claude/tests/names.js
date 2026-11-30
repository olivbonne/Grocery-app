/* Market List — the name check (v3.27): what the syntax gate cannot see, and what would only break when a button is tapped.

   node .claude/tests/names.js

   For every module under js/ (parsed as an ES module, with scope analysis by espree + eslint-scope):
   1. no undefined names — every name a module reads is declared in it, imported into it, or a browser global
      (.claude/tests/browser-globals.json, recorded from Chromium's window; an unknown name there is a typo or a missing
      import, which the browser only reports when that line runs);
   2. no write to an imported name — an imported binding is read-only, and assigning it throws only when it runs;
   3. a module started with boot(A) (js/look.js, js/lookpage.js… — see CLAUDE.md, v3.25) reads only names its app object
      offers: every `A.x` must be a getter in the <NAME>_APP object js/app.js hands it, and every `A.x = …` a setter.
   It proves itself first: a canary copy of js/app.js with one undefined name must fail, or the check is vacuous.
   The parser comes from the repo's node_modules, else /opt/node-tools (the sessions), else CI installs it (tests.yml). */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const need = n => { for(const p of [path.join(ROOT, 'node_modules'), '/opt/node-tools/node_modules', process.cwd() + '/node_modules']){ try{ return require(require.resolve(n, { paths: [p] })); }catch(e){} }
  console.log(`NAMES_FAIL — ${n} is not installed (npm install --no-save ${n})`); process.exit(1); };
const espree = need('espree'), escope = need('eslint-scope');
const GLOBALS = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'browser-globals.json'), 'utf8')));
/* real globals the recording (Chromium's about:blank) lacks: `caches` exists only on secure pages (the app is https),
   BarcodeDetector only on phones (platform.js checks for it before use). Add a name here only with its reason. */
['caches', 'BarcodeDetector'].forEach(n => GLOBALS.add(n));

function analyse(src){ const ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true });
  return { ast, sm: escope.analyze(ast, { ecmaVersion: 2022, sourceType: 'module' }) }; }

function check(file, src){ const out = [];
  const { ast, sm } = analyse(src); const glob = sm.globalScope, mod = sm.scopes.find(s => s.type === 'module');
  /* 1. undefined names: references that resolve nowhere (they pass through the module to the global scope) */
  const seen = new Set();
  for(const r of glob.through){ const n = r.identifier.name; if(GLOBALS.has(n) || seen.has(n)) continue; seen.add(n);
    out.push(`${file}:${r.identifier.loc.start.line} "${n}" is not defined (not declared, not imported, not a browser global)`); }
  /* 2. writes to imported names */
  for(const v of mod.variables){ if(!v.defs.some(d => d.type === 'ImportBinding')) continue;
    for(const r of v.references) if(r.isWrite()) out.push(`${file}:${r.identifier.loc.start.line} assigns "${v.name}", which is imported (read-only)`); }
  return { out, ast }; }

/* 3. A.x against the app object */
function appObjects(appSrc){ const { ast } = analyse(appSrc); const objs = {};
  const imports = {}; ast.body.filter(s => s.type === 'ImportDeclaration').forEach(s => s.specifiers.forEach(sp => {
    if(sp.imported && sp.imported.name === 'boot') imports[sp.local.name] = s.source.value.replace(/^\.\//, 'js/').replace(/\?.*$/, ''); }));
  const decls = {}; ast.body.filter(s => s.type === 'VariableDeclaration').forEach(s => s.declarations.forEach(d => { if(d.id.type === 'Identifier' && d.init && d.init.type === 'ObjectExpression') decls[d.id.name] = d.init; }));
  (function walk(n){ if(!n || typeof n.type !== 'string') return;
    if(n.type === 'CallExpression' && n.callee.type === 'Identifier' && imports[n.callee.name] && n.arguments[0] && n.arguments[0].type === 'Identifier'){
      const o = decls[n.arguments[0].name]; if(o){ const get = new Set(), set = new Set();
        o.properties.forEach(p => { const k = p.key && (p.key.name || p.key.value); if(p.kind === 'get') get.add(k); else if(p.kind === 'set') set.add(k); else get.add(k); });
        objs[imports[n.callee.name]] = { name: n.arguments[0].name, get, set }; } }
    for(const k in n){ const c = n[k]; if(Array.isArray(c)) c.forEach(walk); else if(c && typeof c.type === 'string') walk(c); } })(ast);
  return objs; }
function checkA(file, ast, obj){ const out = [];
  (function walk(n, parent){ if(!n || typeof n.type !== 'string') return;
    if(n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && n.object.name === 'A'){
      const k = n.property.name, write = parent && ((parent.type === 'AssignmentExpression' && parent.left === n) || (parent.type === 'UpdateExpression'));
      if(write ? !obj.set.has(k) : !obj.get.has(k)) out.push(`${file}:${n.loc.start.line} uses A.${k}${write ? ' = …' : ''}, but ${obj.name} in js/app.js has no ${write ? 'setter' : 'getter'} for it`); }
    for(const k in n){ const c = n[k]; if(Array.isArray(c)) c.forEach(x => walk(x, n)); else if(c && typeof c.type === 'string') walk(c, n); } })(ast, null);
  return out; }

const files = [];
(function list(d){ for(const f of fs.readdirSync(path.join(ROOT, d))){ const p = path.join(d, f); if(fs.statSync(path.join(ROOT, p)).isDirectory()) list(p); else if(f.endsWith('.js')) files.push(p); } })('js');
const appSrc = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');

/* the canary: the check must catch a planted undefined name */
const canary = check('js/app.js (canary)', appSrc + '\nfunction __canaryNames(){ return __noSuchName42 + 1; }\n').out;
if(!canary.some(x => x.includes('__noSuchName42'))){ console.log('NAMES_FAIL — the canary was not caught: the check is vacuous'); process.exit(1); }

const objs = appObjects(appSrc); let problems = [];
for(const f of files){ const src = fs.readFileSync(path.join(ROOT, f), 'utf8'); let r;
  try{ r = check(f, src); }catch(e){ problems.push(`${f}: cannot parse — ${e.message}`); continue; }
  problems = problems.concat(r.out);
  const usesA = /\bA\.\w/.test(src) && /^let A = null;/m.test(src);
  if(usesA){ if(!objs[f]) problems.push(`${f} reads A.* but js/app.js never hands it an object through boot()`); else problems = problems.concat(checkA(f, r.ast, objs[f])); } }
if(problems.length){ problems.forEach(p => console.log('FAIL  ' + p)); console.log(`\nNAMES_FAIL — ${problems.length} problem(s)`); process.exit(1); }
console.log(`NAMES_OK — ${files.length} modules: every name defined, no imported name assigned, ${Object.keys(objs).length} app objects complete (canary caught)`);
