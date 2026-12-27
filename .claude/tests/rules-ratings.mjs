/* The rules of likes, dislikes and saves (firebase/firestore.rules: lists/{code}/social and ratings/{key}), run in Firebase's own emulator.
   By hand, not in CI: it needs Java and firebase-tools. It never talks to a real project (demo- names have none).
     mkdir /tmp/fb && cd /tmp/fb && npm init -y && npm i firebase-tools@13 @firebase/rules-unit-testing@3 firebase@10.12.2
     echo '{"firestore":{"rules":"firestore.rules"},"emulators":{"firestore":{"port":8085},"ui":{"enabled":false}}}' > firebase.json
     cp <repo>/firebase/firestore.rules <repo>/.claude/tests/rules-ratings.mjs .
     npx firebase emulators:exec --only firestore --project demo-ml "node rules-ratings.mjs firestore.rules" */
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, setDoc, getDoc, getDocs, deleteDoc, writeBatch, runTransaction, collection, query, where, documentId, limit, setLogLevel } from 'firebase/firestore';
setLogLevel('silent');
const env = await initializeTestEnvironment({ projectId: 'demo-ml', firestore: { rules: readFileSync(process.argv[2] || 'firestore.rules', 'utf8'), host: '127.0.0.1', port: 8085 } });
let n = 0, bad = 0; const t = async (name, p) => { try { await p; n++; console.log('PASS', name); } catch (e) { bad++; console.log('FAIL', name, String(e.message).slice(0, 300)); } };
const db = u => env.authenticatedContext(u, { firebase: { sign_in_provider: 'anonymous' } }).firestore(), out = env.unauthenticatedContext().firestore();
const F = ['u','d','s','a','b','c','e','f'], Z = o => Object.assign(Object.fromEntries(F.map(k => [k, 0])), o), K = 'w-0123456789abcdef';
const vote = (D, u, v, key = K) => runTransaction(D, async tx => { const A = doc(D, 'ratings', key), V = doc(D, 'ratings', key, 'votes', u), a = await tx.get(A), o = await tx.get(V), ad = a.exists() ? a.data() : Z({}), od = o.exists() ? o.data() : Z({}), nv = Z(v);
  const r = {}; F.forEach(k => r[k] = (ad[k] || 0) + nv[k] - (od[k] || 0)); tx.set(A, r); tx.set(V, nv); return r; });
const raw = async (D, u, sum, v) => { const b = writeBatch(D); if (sum) b.set(doc(D, 'ratings', K), sum); if (v) b.set(doc(D, 'ratings', K, 'votes', u), v); await b.commit(); };
const A = db('ana'), L = db('leo'), X = db('eve');
await t('first like', assertSucceeds(vote(A, 'ana', { u: 1, s: 1, a: 1 })));
await t('second person dislikes', assertSucceeds(vote(L, 'leo', { d: 1 })));
await t('sums are 1 1 1', (async () => { const d = (await getDoc(doc(L, 'ratings', K))).data(); if (JSON.stringify(F.map(k=>d[k])) !== '[1,1,1,1,0,0,0,0]') throw new Error(JSON.stringify(d)); })());
await t('change of mind', assertSucceeds(vote(A, 'ana', { d: 1, s: 1 })));
await t('…moves both sums', (async () => { const d = (await getDoc(doc(L, 'ratings', K))).data(); if (d.u !== 0 || d.d !== 2 || d.a !== 0) throw new Error(JSON.stringify(d)); })());
await t('sum alone refused', assertFails(raw(X, 'eve', Z({ u: 99, d: 2, s: 1 }))));
await t('vote alone refused', assertFails(raw(X, 'eve', null, Z({ u: 1 }))));
await t('two for one refused', assertFails(raw(X, 'eve', Z({ u: 2, d: 2, s: 1 }), Z({ u: 1 }))));
await t("taking someone's away refused", assertFails(raw(X, 'eve', Z({ u: 1, d: 1, s: 1 }), Z({ u: 1 }))));
await t('a vote of 5 refused', assertFails(raw(X, 'eve', Z({ u: 5, d: 2, s: 1 }), Z({ u: 5 }))));
await t('a vote of -1 refused', assertFails(raw(X, 'eve', Z({ u: -1, d: 2, s: 1 }), Z({ u: -1 }))));
await t('like and dislike at once refused', assertFails(vote(X, 'eve', { u: 1, d: 1 })));
await t('words without a like refused', assertFails(vote(X, 'eve', { d: 1, a: 1 })));
await t('voting as someone else refused', assertFails(vote(X, 'leo', { u: 1 })));
await t("someone else's vote can't be read", assertFails(getDoc(doc(X, 'ratings', K, 'votes', 'leo'))));
await t('votes cannot be listed', assertFails(getDocs(query(collection(X, 'ratings', K, 'votes'), limit(5)))));
await t('bad key refused', assertFails(vote(X, 'eve', { u: 1 }, 'butter-chicken')));
await t('extra field refused', assertFails(raw(X, 'eve', { ...Z({ u: 1, d: 2, s: 1 }), n: 'x' }, Z({ u: 1 }))));
await t('signed out cannot read', assertFails(getDoc(doc(out, 'ratings', K))));
await t('signed out cannot vote', assertFails(vote(out, 'z', { u: 1 })));
await t('thirty keys in one question', assertSucceeds(getDocs(query(collection(X, 'ratings'), where(documentId(), 'in', [K, ...Array.from({ length: 29 }, (_, i) => 'w-none000000' + i)]), limit(30)))).then(s => { if (s.size !== 1) throw new Error(s.size); }));
await t('everything at once refused', assertFails(getDocs(collection(X, 'ratings'))));
await t('a counting vote cannot be deleted', assertFails(deleteDoc(doc(L, 'ratings', K, 'votes', 'leo'))));
await t('taken back', assertSucceeds(vote(L, 'leo', {})));
await t('…then deleted', assertSucceeds(deleteDoc(doc(L, 'ratings', K, 'votes', 'leo'))));
await t('the sum cannot be deleted', assertFails(deleteDoc(doc(A, 'ratings', K))));
await t('ten people at once, each asking again when refused as js/social.js does', (async () => { const k = 'w-many0000000001'; await Promise.all(Array.from({ length: 10 }, (_, i) => (async () => { for (let n = 0; ; n++) try { return await vote(db('p' + i), 'p' + i, { u: 1 }, k); } catch (e) { if (n > 12) throw e; await new Promise(r => setTimeout(r, 200 + Math.random() * 500 * (n + 1))); } })())); const d = (await getDoc(doc(A, 'ratings', k))).data(); if (d.u !== 10) throw new Error(JSON.stringify(d)); })());
await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'access', 'L1'), { acl: { ana: true, leo: true, gone: false }, names: {}, joinKey: 'x'.repeat(20) }); });
const S = (D, id) => doc(D, 'lists', 'L1', 'social', id), R = o => ({ k: 'r', r: K, uid: 'ana', by: 'Ana', v: 1, at: 1, ...o });
await t('list: own rating', assertSucceeds(setDoc(S(A, 'r_' + K + '__ana'), R())));
await t('list: another member reads it', assertSucceeds(getDocs(collection(L, 'lists', 'L1', 'social'))));
await t('list: a stranger cannot', assertFails(getDocs(collection(X, 'lists', 'L1', 'social'))));
await t('list: someone taken off cannot', assertFails(getDocs(collection(db('gone'), 'lists', 'L1', 'social'))));
await t('list: a stranger cannot write', assertFails(setDoc(S(X, 'r__eve'), R({ uid: 'eve' }))));
await t("list: cannot change another's", assertFails(setDoc(S(L, 'r_' + K + '__ana'), R({ uid: 'leo' }))));
await t("list: cannot write in another's name", assertFails(setDoc(S(L, 'q__ana'), R())));
await t("list: cannot delete another's", assertFails(deleteDoc(S(L, 'r_' + K + '__ana'))));
await t('list: comment', assertSucceeds(setDoc(S(L, 'c1__leo'), { k: 'c', r: K, uid: 'leo', by: 'Leo', x: 'Make double', at: 2 })));
await t('list: comment too long', assertFails(setDoc(S(L, 'c2__leo'), { k: 'c', r: K, uid: 'leo', by: 'Leo', x: 'x'.repeat(601), at: 2 })));
await t('list: like a comment', assertSucceeds(setDoc(S(A, 'l_c1__leo__ana'), { k: 'l', r: K, c: 'c1__leo', uid: 'ana', by: 'Ana', v: 1, at: 3 })));
await t('list: a rating of 3 refused', assertFails(setDoc(S(A, 'z__ana'), R({ v: 3 }))));
await t('list: delete own', assertSucceeds(deleteDoc(S(L, 'c1__leo'))));
console.log(n, 'passed', bad, 'failed'); await env.cleanup(); process.exit(bad ? 1 : 0);
