/* js/data/shopmap.js from an Overpass answer: node .claude/tools/shopmap.mjs <file>. The answer is [out:csv(::type,::id,::lat,::lon,name,brand,"addr:suburb","addr:street",branch;true;"|")]
   for shop=supermarket and shop=convenience in Australia (ways and relations with "out center"). A shop counts when its brand or name is one of the chains of js/shops.js. */
import { readFileSync, writeFileSync } from "node:fs";
const L = [["m", /\bwoolworths?\b.*\bmetro\b|\bmetro\b.*\bwoolworths?\b/i], ["w", /\bwoolworths?\b/i], ["c", /\bcoles\b(?!\s*express)/i], ["a", /\baldi\b/i], ["i", /\biga\b/i], ["o", /\bcostco\b/i], ["h", /\bharris\s*farm\b/i], ["f", /\bfood\s*works\b/i], ["l", /\bfoodland\b/i], ["d", /^drakes?\b/i], ["s", /\bspar\b/i]];
const rows = [], seen = new Set(); let read = 0;
for(const line of readFileSync(process.argv[2], "utf8").split(/\r?\n/)){ const [type, id, lat, lon, name, brand, suburb, street, branch] = line.split("|").map(x => (x||"").trim()); if(!/^(node|way|relation)$/.test(type)) continue; read++;
  const la = +lat, lo = +lon, full = name+" "+brand, hit = L.find(([, re]) => re.test(full)); if(!hit || !(la<-9 && la>-45 && lo>95 && lo<160)) continue;
  const clean = x => x.replace(hit[1], " ").replace(/\b(supermarkets?|metro|supa|x-?press|everyday|express|fresh|local|market)\b/ig, " ").replace(/[|"\\<>]/g, "").replace(/^[\s,()·–-]+|[\s,()·–-]+$/g, "").replace(/\s+/g, " ");
  const at = (clean(branch) || suburb || clean(name) || street).replace(/["\\<>]/g, "").slice(0, 40), a = Math.round(la*1e5), o = Math.round(lo*1e5), k = hit[0]+Math.round(a/60)+","+Math.round(o/60); if(seen.has(k)) continue; seen.add(k); rows.push([hit[0], a, o, at]); }
rows.sort((x, y) => x[1]-y[1] || x[2]-y[2]);
const out = new URL("../../js/data/shopmap.js", import.meta.url), head = readFileSync(out, "utf8").split("export const")[0];
writeFileSync(out, head+"export const SHOPMAP = [\n"+rows.map(r => JSON.stringify(r)).join(",\n")+"\n];\n"); const n = {}; rows.forEach(r => { n[r[0]] = (n[r[0]]||0)+1; }); console.log(read+" read, "+rows.length+" kept", n);
