// Graph layout and geometry through the real keyboard, toggles, canvas and touch inputs.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
if (process.env.PW_NODE_MODULES) {
    process.env.NODE_PATH = [process.env.PW_NODE_MODULES,process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
    require('node:module')._initPaths();
}
const {chromium} = require('playwright-core');
const file = pathToFileURL(path.join(__dirname,'../www/index.html')).href;
const near = (a,b,t=1e-6) => assert(Math.abs(a-b)<=t, `${a} not within ${t} of ${b}`);
const annotation = (page, sel) => page.locator(`${sel} annotation`).textContent();
const range = page => Promise.all(['xMin','xMax','yMin','yMax'].map(k=>page.locator(`#${k}`).inputValue().then(Number)));
async function expression(page,target,keys) {
    await page.click('#nav-funcs');
    await page.click('#func-target-'+target);
    const tap = key => page.locator('#keyboard-area').locator(key.startsWith('#')?key:`button[onclick="${key}"]`).click();
    await tap('clearAll()');
    for (const key of keys) await tap(key==='R'?'moveCursor(1)':key.startsWith('#')?key:`append('${key}')`);
    await tap('calculate()');
    assert(!/错误|不能|未填写/.test(await page.locator('#calc-res-val').textContent()));
}
async function lineSize(page,key) {
    return page.locator('#line-'+key).evaluate(e=>{
        const r=e.getBoundingClientRect(), k=e.querySelector('.katex').getBoundingClientRect();
        return {height:r.height, font:parseFloat(getComputedStyle(e).fontSize),
            sx:e.scrollLeft, sy:e.scrollTop, dx:e.scrollWidth-e.clientWidth, dy:e.scrollHeight-e.clientHeight,
            dyCenter:(k.top+k.bottom-r.top-r.bottom)/2};
    });
}
async function shape(page,expected,which) {
    const {canvas, origin, hasInk} = await page.evaluate(({which,expected})=>{
        const map=makeMappers(), points=expected.map(([x,y])=>[map.mX(x),map.mY(y)]);
        const graph=document.getElementById('plotCanvas');
        const ctx=graph.getContext('2d');
        const sx=graph.width/map.w, sy=graph.height/map.h;
        const checks=points.map(([x,y])=>{
            const pixels=ctx.getImageData(Math.round(x*sx)-3,Math.round(y*sy)-3,7,7).data;
            for(let i=0;i<pixels.length;i+=4) {
                const [r,g,b,a]=pixels.subarray(i,i+4);
                if(a>150 && (which==='blue' ? b-r>70 && g-r>50 : r-g>60 && r-b>60)) return true;
            }
            return false;
        });
        return {canvas:[map.w,map.h],origin:[map.mX(0),map.mY(0)],hasInk:checks};
    },{expected,which});
    assert(hasInk.every(Boolean),`${which} ink missing: ${JSON.stringify({canvas,origin,expected,hasInk})}`);
}
async function main() {
    const browser=await chromium.launch({headless:true,executablePath:process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
    const errors=[];
    let groups=0;
    try {
        const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true,deviceScaleFactor:2.625});
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(file);
        await page.evaluate(()=>document.fonts.ready);
        await expression(page,'f',['2']);
        await expression(page,'g',['-','3']);
        await page.tap('#nav-plot');
        for(const [width,height] of [[320,568],[360,640],[420,860],[480,760]]) {
            await page.setViewportSize({width,height});
            const d=await page.evaluate(()=>{
                const r=s=>document.querySelector(s).getBoundingClientRect();
                return {screen:r('#main-screen').height, nav:r('#nav-main').toJSON(), toggle:r('#plot-coords').toJSON(),
                    f:r('#line-fx').toJSON(),g:r('#line-gx').toJSON(), trace:r('#btn-trace').toJSON(),
                    screenBox:r('#main-screen').toJSON(),canvas:r('#plotCanvas').height};
            });
            near(d.screen,132);
            near(d.nav.height,d.toggle.height);
            near(d.nav.width,d.toggle.width,0.05);
            near(d.toggle.right+5,d.trace.left);
            near(d.toggle.top+d.toggle.bottom,d.trace.top+d.trace.bottom);
            assert(d.toggle.top > d.screenBox.bottom);
            near(d.f.width,d.screenBox.width-30);
            near(d.f.width,d.g.width);
            near(d.f.height,d.g.height);
            assert(d.canvas>100);
            assert.equal((await lineSize(page,'fx')).font,17);
        }
        assert.equal(await annotation(page,'#plot-coords'),'(x,y)');
        await shape(page,[[-5,2],[0,2],[5,2]],'blue');
        await shape(page,[[-5,-3],[0,-3],[5,-3]],'orange');
        groups++;

        await page.locator('#xMin').fill('-12');
        await page.locator('#xMin').press('Tab');
        const cart=await range(page);
        assert.deepEqual(cart,[-12,10,-6,6]);
        await page.tap('#plot-coords');
        assert.equal(await annotation(page,'#plot-coords'),'(r,\\theta)');
        assert.equal(await page.getAttribute('#plot-coords','aria-pressed'),'true');
        await shape(page,[[2,0],[0,2],[-2,0],[0,-2]],'blue');
        await shape(page,[[3,0],[0,3],[-3,0],[0,-3]],'orange');
        const equalScale=async()=>{
            const [sx,sy]=await page.evaluate(()=>{const m=makeMappers();return [m.scaleX,m.scaleY];});
            near(sx,sy);
        };
        await equalScale();
        await page.locator('#yMax').fill('12');
        await page.locator('#yMax').press('Tab');
        await equalScale();
        assert.equal((await range(page))[3],12);
        await page.locator('#xMin').fill('999');
        await page.locator('#xMin').press('Tab');
        assert((await range(page))[0]<0);
        const box=await page.locator('#plotCanvas').boundingBox();
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
        let before=await range(page);
        await page.mouse.wheel(0,-100);
        await page.waitForFunction(old=>config.xMax<old,before[1]);
        await equalScale();
        const cdp=await page.context().newCDPSession(page);
        const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],i)=>({x,y,id:i}))});
        const {x,y,width:w,height:h}=box;
        before=await range(page);
        await touch('touchStart',[[x+w*.45,y+h*.45]]);
        await touch('touchMove',[[x+w*.60,y+h*.54]]);
        await touch('touchEnd',[]);
        assert((await range(page))[0]<before[0]);
        await equalScale();
        before=await range(page);
        await touch('touchStart',[[x+w*.40,y+h*.45],[x+w*.60,y+h*.55]]);
        await touch('touchMove',[[x+w*.25,y+h*.37],[x+w*.75,y+h*.63]]);
        await touch('touchEnd',[]);
        const polar=await range(page);
        assert(polar[1]-polar[0]<before[1]-before[0]);
        await equalScale();
        await page.tap('#plot-coords');
        assert.deepEqual(await range(page),cart);
        await page.tap('#plot-coords');
        (await range(page)).forEach((v,i)=>near(v,polar[i]));
        groups++;

        // Rose and spiral assert that the same x input now supplies an angle, not a screen x.
        await expression(page,'f',['x']);
        await expression(page,'g',['2','*','#key-cos','2','*','x',')']);
        await page.tap('#nav-plot');
        assert.equal(await annotation(page,'#plot-coords'),'(r,\\theta)');
        // Widen the polar view to include the end of the spiral.
        await page.tap('#nav-main');
        await page.setViewportSize({width:360,height:640});
        await page.tap('#nav-plot');
        await page.locator('#xMin').fill('-10'); await page.locator('#xMin').press('Tab');
        await page.locator('#xMax').fill('10'); await page.locator('#xMax').press('Tab');
        await page.locator('#yMax').fill('13'); await page.locator('#yMax').press('Tab');
        await shape(page,[[0,Math.PI/2],[-Math.PI,0],[0,-3*Math.PI/2],[2*Math.PI,0]],'blue');
        await shape(page,[[2,0],[0,-2],[-2,0],[0,2]],'orange');
        await page.evaluate(()=>{
            window.trackerText=[];
            const orig=ctx.fillText;
            ctx.fillText=function(text,...args){trackerText.push(text);return orig.call(this,text,...args);};
        });
        await page.tap('#btn-trace');
        const trace=await page.evaluate(()=>{const r=canvas.getBoundingClientRect(),m=makeMappers();return [r.x+m.mX(0),r.y+m.mY(-2)];});
        await page.touchscreen.tap(...trace);
        const text=await page.evaluate(()=>trackerText);
        assert(text.some(line=>/^g: θ = 1\.57\d*, r = -2$/.test(line)),text.join('; '));
        await page.tap('#btn-trace');
        if (process.env.PLOT_SCREENSHOT) await page.screenshot({path:process.env.PLOT_SCREENSHOT});
        groups++;

        await expression(page,'f',[...'1234567890123456789012345678']);
        await page.tap('#nav-plot');
        const medium=await lineSize(page,'fx');
        assert(medium.font<17 && medium.font>12 && medium.dx<=1,JSON.stringify(medium));
        // Both axes can overflow; one formula does not resize or scroll the other.
        await expression(page,'f',Array.from({length:34},(_,i)=>i%2?'+':'2').slice(0,-1));
        const deep=[...Array(11).fill('frac('),'1',...Array.from({length:11},()=>['R','2','R']).flat()];
        await expression(page,'g',deep);
        await page.tap('#nav-plot');
        await page.waitForTimeout(120);
        const f=await lineSize(page,'fx'),g=await lineSize(page,'gx');
        assert(f.dx>15 && f.sx>=f.dx-1 && f.dy<=1 && f.font===12,JSON.stringify(f));
        assert(g.dy>15 && g.sy>0 && g.sy<g.dy && g.font===12,JSON.stringify(g));
        near(g.dyCenter,0,1.5);
        // On a mobile touch scroll, moving the long line back leaves the tall line alone.
        const fbox=await page.locator('#line-fx').boundingBox();
        const {x:fx,y:fy,width:fw,height:fh}=fbox;
        await touch('touchStart',[[fx+fw*.20,fy+fh*.55]]);
        for (const ratio of [.3,.43,.56,.69,.82]) await touch('touchMove',[[fx+fw*ratio,fy+fh*.55]]);
        await touch('touchEnd',[]);
        assert((await lineSize(page,'fx')).sx < f.sx);
        near((await lineSize(page,'gx')).sy,g.sy);
        assert.equal(await page.locator('#main-screen').evaluate(e=>e.offsetHeight),132);
        if (process.env.PLOT_FORMULA_SCREENSHOT) await page.screenshot({path:process.env.PLOT_FORMULA_SCREENSHOT});
        groups++;
        assert.deepEqual(errors,[]);
    } finally { await browser.close(); }
    console.log(`PLOT OK ${groups}/4 scenario groups, 0 page errors`);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
