const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { performance } = require('node:perf_hooks');
const { execFileSync } = require('node:child_process');
const { create, all } = require('mathjs');
const repo = path.resolve(__dirname, '..');

// Execute the production functions directly from the shipped HTML. No duplicate algorithm.
function load(html) {
    const cut = (a,b) => {
        const from=html.indexOf(a), to=html.indexOf(b,from);
        assert(from >= 0 && to > from, a); return html.slice(from,to);
    };
    const math=create(all);
    const nodes = {rootX1: {addEventListener() {}}, rootX2: {addEventListener() {}}, 'root-list': { items: [], appendChild(e) { this.items.push(e); } }};
    const state = { rootTarget:'f', expr:{} };
    const values = ['A','B','C','D'];
    const matrixData = {};
    const document = { getElementById: key => nodes[key], createElement: () => ({}) };
    const katex = {render: (tex,target) => { target.tex = tex; }};
    const scope = new Map();
    const getCombinedScope = () => scope;
    const context = vm.createContext({math, state, document, katex, getCombinedScope, matrixNames:values, matrixData,
        matrixPreviousAnswer:0, Map, performance, setTimeout, syntaxGate:() => null, getEvalString:s=>s, xUndefinedErr:()=>false});
    const modern = html.includes('function* findRealRoots(');
    const main = cut('function evalWithLocalX(', '(function initVarsPanel()') + '\n'
        + cut('function cloneMatrix(', 'function formatMatrixNumber(') + '\n'
        + cut(modern ? 'function* findRealRoots(' : 'function brent(', 'function toggleTrace()');
    vm.runInContext(main + '\nthis.engine = { parseMatrixExpr, calculateRoots, ' + (modern ? 'findRealRoots, localEvaluator' : 'evalWithLocalX') + ' };', context);
    const e=context.engine;
    return {
        async roots(expr,a,b) {
            if (modern) {
                const f=e.localEvaluator(math.compile(expr),scope);
                const job=e.findRealRoots(f,a,b); let result, evals=0;
                do { result=job.next(); evals++; } while (!result.done);
                return { ...result.value, evals, residual: Math.max(0,...result.value.roots.map(x => Math.abs(f(x)))) };
            }
            nodes.rootX1.value = a; nodes.rootX2.value=b; nodes['root-list'].items=[]; state.expr.fx=expr;
            await e.calculateRoots();
            return {roots:nodes['root-list'].items.map(o=>Number(o.tex.split(' = ')[1]))};
        },
        math: expr => math.evaluate(expr,scope),
        matrix: (expr,data) => { Object.assign(matrixData, data); return e.parseMatrixExpr(expr); },
    };
}

let rng=0xFADE45DE;
function rand() { rng ^= rng<<13; rng ^= rng>>>17; rng ^= rng<<5; return (rng>>>0)/2**32; }
const fmt = x => x.toPrecision(15);
const par = x => `(${fmt(x)})`;
function dist(actual, expected) {
    if (Array.isArray(expected)) {
        if (!Array.isArray(actual) || expected.length !== actual.length) return Infinity;
        return actual.reduce((m,x,i) => Math.max(m,dist(x,expected[i])),0);
    }
    return Number.isFinite(actual) ? Math.abs(actual-expected)/Math.max(1,Math.abs(expected)) : Infinity;
}
function mat(values) { return {values, rows:values.length, cols:values[0].length}; }
const mul = (a,b) => a.map(row => b[0].map((_,c) => row.reduce((s,v,i) => s+v*b[i][c],0)));
const diag = xs => xs.map((x,r) => xs.map((_,c) => r===c?x:0));
function generate(i) {
    const bucket=i%4, j=(i/4)|0;
    if (bucket<2) {
        // Independent antiderivatives and derivatives for an 8–15 term trig/polynomial/exponential series.
        const a=Number(fmt(-0.5+rand())), b=Number(fmt(a+0.4+rand())), x=Number(fmt(-0.85+1.7*rand()));
        let integral=0, derivative=0; const terms=[];
        for (let k=0;k<8+j%8;k++) {
            const c=Number(fmt(0.01+rand()*0.55));
            const w=1+(k*19+j)%((j%16===0) ? 23 : 7), p=1+k%6;
            if (k%4===0) { terms.push(`${fmt(c)}*sin(${w}*x)`); integral+=c*(Math.cos(w*a)-Math.cos(w*b))/w; derivative+=c*w*Math.cos(w*x); }
            if (k%4===1) { terms.push(`${fmt(c)}*cos(${w}*x)`); integral+=c*(Math.sin(w*b)-Math.sin(w*a))/w; derivative-=c*w*Math.sin(w*x); }
            if (k%4===2) { terms.push(`${fmt(c)}*(x^${p})`); integral+=c*(b**(p+1)-a**(p+1))/(p+1); derivative+=c*p*x**(p-1); }
            if (k%4===3) { const d=w/10; terms.push(`${fmt(c)}*exp(${d}*x)`); integral+=c*(Math.exp(d*b)-Math.exp(d*a))/d; derivative+=c*d*Math.exp(d*x); }
        }
        let body=terms.join('+');
        if (j%20===0) {
            // Nested integration in both modes, with inner bounds independent of the dummy variable.
            const c=Number(fmt(rand()+0.1)); body=`(${body})+x*int(${fmt(c)}*x^2,0,1)`;
            integral+=(b*b-a*a)*c/6; derivative+=c/3;
        }
        if (bucket===0) {
            const reverse=j%5===0;
            return {kind:'integral',expr:`int(${body},${par(reverse?b:a)},${par(reverse?a:b)})`, expected:reverse?-integral:integral, tol:2e-8};
        }
        return {kind:'derivative',expr:`deriv(${body},${par(x)})`, expected:derivative, tol:2e-7};
    }
    if (bucket===2) {
        // Known factor roots, positive multivariate-looking factors, repeated roots, two endpoints,
        // scaled functions, and a close pair within a scan cell. Coefficients are in binary64.
        const r0=Number(fmt(-0.91+0.15*rand())), r1=Number(fmt(-0.45+0.75*rand()));
        const r2=Number(fmt(0.43+0.45*rand())), r3=Number(fmt(r2 + 0.000015 + 0.0002*rand()));
        const roots=j%12===0 ? [-1,r1,1] : j%7===0 ? [r0,r1,r2,r3] : [r0,r1,r2];
        const factors=roots.map((r,k)=>{
            const dx=`(x-${par(r)})`;
            const zero=j%4===1 ? `sin(${dx})` : j%4===2 ? `(exp(${dx})-1)` : dx;
            return zero+(k===1 && j%3===0 ? '^2' : '');
        });
        const weights=Array.from({length:8+j%5},(_,k)=>`(1+(${fmt(rand()*0.07)}*(1+sin(${k+1}*x)^2)))`);
        const scale=j%3===0 ? 1e-18 : j%3===1 ? 1e18 : 1;
        const expr=[scale,...factors,...weights].join('*');
        return {kind:'roots',expr,scale,expected:roots,tol:3e-10};
    }
    // Analytic triangular system and independent matrix product; asymmetric operands prevent a false pass on AB vs BA.
    const n=2+j%3, k=0.5+rand(), q=j%9===0? 1e-13 : 0.5+rand(), s=Number(fmt(k));
    const A=Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>r===c?q*(1+r/4):r<c?q*(rand()-0.5):0));
    const B=Array.from({length:n},()=>Array.from({length:n},()=>rand()-0.5));
    const C=diag(Array.from({length:n},(_,i)=>0.5+i/8));
    if (j%3===0) [A[0],A[n-1]]=[A[n-1],A[0]]; // pivot row is not always diagonal
    let expr, expected;
    if (j%2===0) {
        expr=`(${fmt(s)}*(inv(A)*(A*(B*C)))+((transpose(C)*transpose(B))^T)-B*C)+(B*C)*C^2-(B*C)*C^2+det(A)/det(A)*(B*C)-(B*C)`;
        expected=mul(B,C).map(row=>row.map(x=>s*x));
    } else {
        expr=`${fmt(s)}*(B*C^3+C*B^T)-(B*C-C*B)+inv(A)*(A*(B^T+B))+transpose(B*C)*C-C*B^T*C`;
        const BC=mul(B,C), CB=mul(C,B), Ct=diag(C.map((r,i)=>r[i]**3));
        const X=mul(B,Ct), Y=mul(C,B[0].map((_,i)=>B.map(r=>r[i])));
        expected=B.map((row,i)=>row.map((v,k)=>s*(X[i][k]+Y[i][k])-BC[i][k]+CB[i][k]+v+B[k][i]));
    }
    return {kind:'matrix',expr,expected,tol:2e-11,data:{A:mat(A),B:mat(B),C:mat(C)}};
}

async function run(api,t) {
    if (t.kind==='roots') {
        const {roots, residual} = await api.roots(t.expr,-1,1);
        if (residual !== undefined && !(residual/t.scale <= 3e-10)) throw new Error('scaled residual: ' + residual/t.scale);
        return roots;
    }
    if (t.kind==='matrix') return api.matrix(t.expr,t.data).values;
    return api.math(t.expr);
}
(async function() {
    const current=load(fs.readFileSync(path.join(repo,'www/index.html'),'utf8'));
    const baseline=process.argv.includes('--compare') ? load(execFileSync('git',['show','5a8e95c:www/index.html'],{encoding:'utf8',cwd:repo})) : null;
    const count=Number(process.env.CALC_STRESS_COUNT || 10000);
    assert(Number.isSafeInteger(count) && count>=4 && count%4===0);
    const bad=[], times={}, oldTimes={}, max={}, successes={}, lengths={}, keys=new Set();
    for (let i=0;i<count;i++) {
        const t=generate(i), k=t.kind, from=performance.now();
        assert(!keys.has(t.expr), `duplicate case ${i}`); keys.add(t.expr);
        lengths[k]=Math.max(lengths[k]||0,t.expr.length);
        let error, result;
        try { result=await run(current,t); error=dist(result,t.expected); } catch(e) { error=Infinity; result=e.message; }
        (times[k]||=[]).push(performance.now()-from);
        if (error<=t.tol) { successes[k]=(successes[k]||0)+1; max[k]=Math.max(max[k]||0,error); }
        else if (bad.length<3) bad.push({i,k,error,result,expected:t.expected,expr:t.expr});
        if (baseline && i<64) {
            const time=performance.now(); let ok=false;
            try { ok=dist(await run(baseline,t),t.expected)<=t.tol; } catch (_) { /* expected old failures */ }
            (oldTimes[k]||=[]).push({ms:performance.now()-time,ok});
        }
    }
    const percentile=(ts,p)=>ts.slice().sort((a,b)=>a-b)[Math.ceil(ts.length*p)-1].toFixed(3);
    for (const [k,ms] of Object.entries(times)) {
        const cmp=oldTimes[k];
        console.log(`${k}: ${successes[k]||0}/${ms.length}; max normalized error=${(max[k]||0).toExponential(3)}; lengths up to ${lengths[k]}; ms p50/p95/max ${percentile(ms,.5)}/${percentile(ms,.95)}/${percentile(ms,1)}`);
        if (cmp) console.log(`  first ${cmp.length} cases: old ${cmp.filter(v=>v.ok).length}/${cmp.length}; old/current p50 ${percentile(cmp.map(v=>v.ms),.5)}/${percentile(ms.slice(0,cmp.length),.5)} ms`);
    }
    for (const t of bad) console.error(JSON.stringify(t));
    const passed=Object.values(successes).reduce((a,b)=>a+b,0);
    console.log(`STRESS seed=0xFADE45DE ${passed}/${count} passed`);
    if (passed!==count) process.exitCode=1;
    for (const [expr,a,b,target] of [
        ['x-1',0,1,[1]], ['cbrt(x-0.123456789)',-1,1,[0.123456789]], ['sign(x-0.123456789)',-1,1,[]], ['1/(x-0.1234)',-1,1,[]], ['(x-0.123456789)^2',-1,1,[0.123456789]],
        ['(x-0.123456789)^2+1e-14',-1,1,[]], ['1e-30*(x-0.123456789)',-1,1,[0.123456789]],
        ['(x-0.123456789)*(x-0.123458789)',-1,1,[0.123456789,0.123458789]],
    ]) {
        const got=await current.roots(expr,a,b);
        assert(dist(got.roots,target)<=3e-11, `${expr}: ${got.roots}`);
    }
    assert((await current.roots('0',0,1)).allZero);
    assert.throws(() => current.matrix('1e999',{}), /数值范围/);
    assert.equal(current.matrix('det(A)',{A:mat([[1e-14,0],[0,2e-14]])}),2e-28);
    assert(Math.abs(current.math('int(sqrt(x),0,1)')-2/3)<2e-10, 'finite endpoint cusp');
    assert(Math.abs(current.math('int(sin(201.06192982974676*x)^2,0,1)')-0.5)<2e-8);
    assert(Math.abs(current.math('int(int(x,0,x),0,2)')-4/3)<2e-10, 'nested local x');
    assert(Math.abs(current.math('deriv(int(x,0,x),2)')-2)<2e-8, 'differentiate integral with moving limit');
    assert(Math.abs(current.math('int(int(int(x,0,x),0,x),0,1)')-1/24)<2e-11, 'triple integral fits budget');
    assert.throws(() => current.math('int(int(int(int(x,0,x),0,x),0,x),0,1)'), {code:'NUMERICAL_LIMIT'});
    assert(Math.abs(current.math('int(x,0,1)')-0.5)<2e-11, 'scope/budget restored after failure');
    console.log('TARGETED numeric boundaries passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
