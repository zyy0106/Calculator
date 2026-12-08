const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { setTimeout: wait } = require('node:timers/promises');
const assert = require('node:assert/strict');
if (process.env.PW_NODE_MODULES) {
    process.env.NODE_PATH = [process.env.PW_NODE_MODULES, process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
    require('node:module')._initPaths();
}
const { chromium } = require('playwright-core');
const file = pathToFileURL(path.resolve(__dirname, '../www/index.html')).href;
const keys = { AC: 'clearAll()', '=': 'calculate()', R:'moveCursor(1)', L:'moveCursor(-1)' };
const funcs = {
    sinh: ['sin', 1], asinh: ['sin', 2], cosh: ['cos', 1], acosh: ['cos', 2],
    tanh: ['tan', 1], atanh: ['tan', 2], exp: ['e', 0], asin: ['sin', 0], acos: ['cos', 0], atan: ['tan', 0], deriv: ['int', 0],
};
const cases = [], representative = [];
for (const name of ['sinh','cosh','tanh','asinh','acosh','atanh','exp']) {
    for (let i=0; i<48; i++) {
        const x = Number((name==='atanh' ? (i-24)/25 : name==='acosh' ? 1+i/8 : (i-24)/8).toFixed(3));
        const seq = [name, ...String(x), name==='exp' ? 'R' : ')'];
        const tail = i%3===1 ? ['+','2'] : i%3===2 ? ['*','3'] : [];
        const base = Math[name](x);
        const test = {name:`${name}(${x})${tail.join('')}`, seq:[...seq,...tail], expected:i%3===1 ? base+2 : i%3===2 ? base*3 : base};
        cases.push(test);
        if (i === 0) representative.push(test);
    }
}
for (let i=1;i<=24;i++) {
    const x=Number((i/10).toFixed(1));
    for (const [f,g] of [['sinh','asinh'],['cosh','acosh'],['tanh','atanh']]) {
        cases.push({name:`${g}(${f}(${x}))`, seq:[g,f,...String(x),')',')'], expected:x});
    }
}
const targeted = [
    {name:'short e',seq:['e'],expected:Math.E},
    {name:'short sin',seq:['sin','1',')'],expected:Math.sin(1)},
    {name:'short cos',seq:['cos','1',')'],expected:Math.cos(1)},
    {name:'short tan',seq:['tan','1',')'],expected:Math.tan(1)},
    {name:'legacy asin',seq:['asin','1',')'],expected:Math.asin(1)},
    {name:'legacy acos',seq:['acos','1',')'],expected:Math.acos(1)},
    {name:'legacy atan',seq:['atan','1',')'],expected:Math.atan(1)},
    {name:'exp(2^3)',seq:['exp','2','expPower','3','R','R'],expected:Math.exp(8)},
    {name:'2 * exp(1)',seq:['2','exp','1','R'],expected:2*Math.E},
    {name:'e^empty',seq:['exp'],error:'有未填写的方框'},
    {name:'sinh empty',seq:['sinh'],error:'函数缺少参数'},
    {name:'e^1000 overflow',seq:['exp','1','0','0','0','R'],error:'数学错误'},
    {name:'atanh(1) divergent',seq:['atanh','1',')'],error:'数学错误'},
    {name:'atanh(-1) divergent',seq:['atanh','-','1',')'],error:'数学错误'},
    {name:'edit exponent',seq:['exp','1','DEL','2','R'],expected:Math.exp(2)},
];
cases.push(...targeted);

// All seven new operations in the same expression, under both numerical kernels.
const mixed = ['asinh','sinh','x',')',')','+','acosh','cosh','x',')',')','+',
    'atanh','tanh','x',')',')','+','exp','x','R'];
const calculus = [];
for (let i=2;i<=7;i++) {
    const x=i/10, digits=[...String(x)];
    calculus.push({name:`mixed integral to ${x}`,seq:['int',...mixed,'R','0','R',...digits,'R'],
        expected:1.5*x*x+Math.expm1(x),tol:2e-8});
    calculus.push({name:`mixed derivative at ${x}`,seq:['deriv',...mixed,'R',...digits,'R'],
        expected:3+Math.exp(x),tol:2e-7});
}
cases.push(...calculus);

async function play(page, test, counters) {
    const kb = page.locator('#keyboard-area');
    const center = async loc => {
        const b = await loc.boundingBox(); assert(b && b.width>0 && b.height>0, 'key is not visible');
        assert(b.x>=0 && b.y>=0 && b.x+b.width<=page.viewportSize().width+1 && b.y+b.height<=page.viewportSize().height+1, 'key is out of view');
        return [b.x+b.width/2,b.y+b.height/2];
    };
    for (const key of ['AC',...test.seq,'=']) {
        const pick = funcs[key] || (key==='expPower' ? ['sq',1] : null);
        if (pick) {
            const [id,i] = pick;
            await page.mouse.move(...await center(kb.locator('#key-'+id)));
            await page.mouse.down();
            try {
                const option = page.locator('.lpb:visible .lpb-item').nth(i);
                await option.waitFor({state:'visible',timeout:4000});
                const expected = {sinh:'sinh', cosh:'cosh', tanh:'tanh', asinh:'sinh−1', acosh:'cosh−1', atanh:'tanh−1', exp:'ex', asin:'sin−1', acos:'cos−1', atan:'tan−1',expPower:'xy',deriv:'d/dx'}[key];
                assert.equal((await option.textContent()).trim(),expected);
                const [x,y] = await center(option);
                await page.mouse.move(x,y,{steps:3});
            } finally { await page.mouse.up(); }
            await page.locator('.lpb:visible').waitFor({state:'hidden',timeout:4000});
            counters.holds++;
        } else {
            const handler = keys[key] || (key==='DEL' ? 'deleteLast()' : `append('${key}')`);
            const btn= ['sin','cos','tan','e','int'].includes(key) ? kb.locator('#key-'+key) : kb.locator(`button[onclick="${handler}"]`);
            await page.mouse.click(...await center(btn)); counters.taps++;
        }
    }
    const result = await page.locator('#calc-res-val').innerText();
    if (test.error) assert.equal(result,test.error);
    else {
        assert.match(result,/^=\s*-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i);
        const n=Number(result.slice(1).trim());
        assert(Math.abs(n-test.expected)<= (test.tol || 8e-10)*Math.max(1,Math.abs(test.expected)),`${n} != ${test.expected}`);
    }
    // Check the actual rendered TeX, in addition to the displayed answer, for every selected function.
    const tex = (await page.locator('#single-line-display annotation').allTextContents()).join(' ');
    for (const key of test.seq) {
        if (key==='exp') assert.match(tex,/e\^\{/);
        else if (/h$/.test(key)) {
            const isInverse=key.startsWith('a');
            assert(tex.includes('\\'+(isInverse?key.slice(1)+'^{-1}':key)),`missing ${key} in ${tex}`);
        }
    }
}
(async()=>{
    const browser=await chromium.launch({headless:true,executablePath:process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
    const smoke=process.argv.includes('--smoke');
    const plan=process.argv.includes('--calculus') ? calculus : smoke
        ? [...representative, ...targeted] : cases;
    let next=0, pass=0; const fail=[], errors=[], counters={taps:0,holds:0};
    try {
        await Promise.all(Array.from({length:smoke?2:6},async(_,i)=>{
            const page=await browser.newPage({viewport:i%2===0 ? {width:360,height:640} : {width:420,height:860}});
            page.on('pageerror', e=>errors.push(e.message));
            try {
                await page.goto(file);
                await page.locator('#key-sin').waitFor();
                const tab=i%3===0?'main':i%3===1?'vars':'funcs';
                await page.locator('#nav-'+tab).click();
                // The new keys are shared by all three tabs; calculation assertions use main mode.
                for (const id of ['sin','cos','tan','e']) assert(await page.locator('#key-'+id).isVisible());
                await page.locator('#nav-main').click();
                while(next<plan.length) {
                    const test=plan[next++];
                    try { await play(page,test,counters); pass++; }
                    catch(e) { fail.push(test.name+': '+String(e.message).split('\n').slice(0,4).join(' ')); }
                }
            } finally { await page.close(); }
        }));
    } finally { await browser.close(); }
    console.log(`BUTTONS ${pass}/${plan.length} passed; ${counters.taps} real clicks / ${counters.holds} long-press drag selections; ${errors.length} page errors`);
    [...fail,...errors].slice(0,3).forEach(s=>console.error(s));
    if (fail.length || errors.length) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
