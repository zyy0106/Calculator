'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const math = require('../www/math.min.js');
const { points, cases } = require('../output/limits.json');
const html = fs.readFileSync(require.resolve('../www/index.html'), 'utf8');
const source = html.slice(html.indexOf('const decimalMemory'), html.indexOf('function getCombinedScope()'));
const scope = new Map();
const evaluate = new Function('math','getCombinedScope', source + '\nreturn evaluateScalar;')(math, () => scope);
assert.equal(new Set(cases.map(c => c.expr)).size, 1025);
const stats = points.map(x => ({x, failures:0, maxError:0, doubleFailures:0}));
function error(v, ref) {
    return Number.isFinite(v) ? Math.abs(v-ref)/Math.max(1,Math.abs(ref)) : Infinity;
}
for (const [id,c] of cases.entries()) {
    const old = math.compile(c.expr);
    for (const [i,s] of points.entries()) {
        const x = Number(s), ref = Number(c.expected[i]), row = stats[i];
        scope.set('x', x);
        const result = evaluate(c.expr);
        assert(math.isBigNumber(result), 'decimal fallback: ' + c.expr);
        const err = result.minus(c.expected[i]).abs().div(Math.max(1,Math.abs(ref))).toNumber();
        row.maxError = Math.max(err, row.maxError);
        if (!(err <= 1e-30)) {
            if (!row.failures++) console.error({id,x,ref,actual:result.toNumber(),expr:c.expr});
        }
        if (error(old.evaluate(scope), ref) > 1e-13) row.doubleFailures++;
        if (Math.abs(x) === 1e-12) assert(error(result.toNumber(),Number(c.limit)) < 1e-6, c.expr);
    }
}
console.table(stats);
assert(stats.every(r => r.failures === 0));
console.log(cases.length * points.length, 'point values passed');
