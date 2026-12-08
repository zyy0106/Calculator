// Recreate, not sample, the historical v3.2.0 generator without modifying it.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { runInNewContext } = require('node:vm');
const path = require('node:path');
const revision = '6589be0';
const file = execFileSync('git',['show',`${revision}:tools/numeric-stress.js`],{encoding:'utf8',cwd:path.join(__dirname,'..')});
const extract = (first,last) => {
    const a = file.indexOf(first), b=file.indexOf(last,a);
    assert(a>=0 && b>a && a===file.lastIndexOf(first),first);
    return file.slice(a,b).trim();
};
const generate = runInNewContext(extract('let rng=','async function run(api,t)')+'\ngenerate');
const cases = Array.from({length:10000},(_,i)=>({id:i+1,...generate(i)}));
const unique = new Set(cases.map(t=>t.expr));
assert.equal(unique.size,cases.length);
for (const kind of ['integral','derivative','roots','matrix']) assert.equal(cases.filter(t=>t.kind===kind).length,2500);
// Include the additional boundary examples that were not part of the 10,000-case loop.
const assertions = extract('    for (const [expr,a,b,target] of [',"    console.log('TARGETED numeric boundaries passed');");
const edge = [];
for (const line of assertions.split('\n')) {
    for (const m of line.matchAll(/\['([^']+)',-?\d+,\d+,\[[^\]]*\]\]/g)) edge.push(m[0]);
    for (const m of line.matchAll(/current\.(?:roots|matrix|math)\('([^']+)'/g)) edge.push(m[1]);
}
assert.equal(edge.length,18);
process.stdout.write(JSON.stringify({revision,seed:'0xFADE45DE',cases,edge}));
