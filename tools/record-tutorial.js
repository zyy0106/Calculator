// Node 24, playwright-core, sharp >= 0.35 and Edge. Run from the project root.
// The browser omits the system cursor in screencasts. Mirror real pointer events above the UI.
const { chromium } = require('playwright-core');
const sharp = require('sharp');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const url = pathToFileURL('www/index.html').href;
const keys = {R:'moveCursor(1)', L:'moveCursor(-1)', DEL:'deleteLast()', AC:'clearAll()', '=':'calculate()'};
const lessons = [
 ['fraction','分式积分', 1-Math.PI/4, [
 ['点 ∫，在被积函数里插入分数','int frac'],
 ['分子输入 x²，按 → 进入分母','x sq R'],
 ['分母输入 1 + x²','1 + x sq'],
 ['按 → 退出分数，再按 → 进入下限','R R'],
 ['下限填 0，按 → 后上限填 1','0 R 1'],
 ['按 =，结果为 1 − π/4','=']]],
 ['exponential','指数与正弦的乘积',(1+Math.exp(-Math.PI))/2,[
 ['插入积分，长按 e，滑到 eˣ 后松开','int e:0'],
 ['输入 −x，按 → 退出指数','- x R'],
 ['乘以 sin(x)，记得补右括号','* sin x )'],
 ['按 →，在积分下限填 0','R 0'],
 ['再按 →，在积分上限填 π','R pi'],
 ['按 = 查看积分结果','=']]],
 ['derivative','复合函数求导',1,[
 ['长按 ∫，滑到 d/dx 后松开','int:0'],
 ['输入 ln(1 + x²)','ln 1 + x sq )'],
 ['按 →，在求导点填 1','R 1'],
 ['按 =，查看 x = 1 处的导数','=']]],
 ['powers','根式与乘方',15,[
 ['输入 √9，按 → 离开根号','sqrt 9 R'],
 ['加上 2 的 3 次方，按 → 退出指数','+ 2 pow 3 R'],
 ['再加一项，长按 √ 选择 ⁿ√','+ sqrt:1'],
 ['先填 16，按 → 后填根指数 2','1 6 R 2'],
 ['按 =，核对 3 + 8 + 4','=']]],
 ['logs','三种对数',6,[
 ['输入自然对数 ln(e)','ln e )'],
 ['按 +，长按 ln，滑到 lg','+ ln:0'],
 ['输入 100 和右括号','1 0 0 )'],
 ['按 +，长按 ln，选择自定义底数','+ ln:1'],
 ['先填真数 8，按 → 后填底数 2','8 R 2'],
 ['按 =，核对 1 + 2 + 3','=']]],
 ['trig','反三角与双曲函数',1,[
 ['输入 tan，长按 tan 选择反正切','tan tan:0'],
 ['填入 1，补齐两层括号','1 ) )'],
 ['按 +，长按 sin，滑到 sinh','+ sin:1'],
 ['输入 0，再按 +，长按 cos 选 cosh','0 ) + cos:1'],
 ['输入 0，再减去 cos(0)','0 ) - cos 0 )'],
 ['按 = 核对结果','=']]],
 ['memory','科学计数与纠错',0.005,[
 ['输入 2.5，点科学计数键','2 . 5 sci'],
 ['输入 −2，按 → 退出指数','- 2 R'],
 ['先按 =，记住 0.025','='],
 ['按 AC 清屏，再调用 Ans','AC Ans'],
 ['先输入 ÷ 6，演示怎样改成 ÷ 5','/ 6'],
 ['按 DEL 删除 6，改填 5','DEL 5'],
 ['按 = 查看结果','=']]],
 ['variables','变量与光速',299792.458,[
 ['进入变量页，选中 a','#nav-vars #var-row-a'],
 ['打开物理常数，选择真空中光速','#btn-const .const-cell[data-id=c0]'],
 ['返回键盘，按 = 把光速保存到 a','.const-back ='],
 ['回到计算页，调用 a','#nav-main a'],
 ['除以 1000，换算为千米每秒','/ 1 0 0 0'],
 ['按 = 查看结果','=']]],
 ['functions','定义与调用双函数',13,[
 ['进入函数页，保存 f(x) = x²','#nav-funcs x sq ='],
 ['切换到 g(x)，保存 g(x) = x + 1','#func-target-g x + 1 ='],
 ['回到计算页，输入 f(3)','#nav-main f 3 )'],
 ['加上 g(3)，按 = 求和','+ g 3 ) =']]],
 ['plot','绘制三叶玫瑰线',async f=>assert.equal(await f.locator('#plot-coords').getAttribute('aria-pressed'),'true'),[
 ['进入函数页，输入 4cos(3x)','#nav-funcs 4 cos 3 x )'],
 ['按 = 保存，打开绘图页','= #nav-plot'],
 ['点击坐标按钮，切换为极坐标','#plot-coords'],
 ['开启追踪，沿曲线移动指针','#btn-trace trace']]],
 ['roots','求区间内的实根',async f=>assert.equal(await f.locator('.root-katex-item').count(),2),[
 ['在函数页输入 x² − 4','#nav-funcs x sq - 4'],
 ['保存函数，切换到求根页','= #nav-roots'],
 ['保留区间 [−10, 10]，点执行求根','#root-btn-alg']]],
 ['statistics','从数据到拟合',async f=>assert.equal(Number(await f.locator('#stats-x-mean').innerText()),2),[
 ['打开统计，依次点击数据格输入数字','#nav-fit'],
 ['第一行输入 x = 1，y = 2','F0=1 F1=2'],
 ['第二行输入 x = 2，y = 4','F3=2 F4=4'],
 ['第三行输入 x = 3，y = 6','F6=3 F7=6'],
 ['点拟合，查看直线 y = 2x','#fit-target-graph'],
 ['点取 Log₁₀，查看双对数拟合','#btn-log-fit'],
 ['打开变量统计，查看均值与标准差','#fit-target-stats']]],
 ['matrix','二阶行列式',async f=>assert.equal(await f.locator('#matrix-answer annotation').textContent(),'-2'),[
 ['打开矩阵，进入定义页','#nav-matrix #matrix-target-def'],
 ['行、列各选 2，建立二阶矩阵 A','#matrix-rows=2 #matrix-cols=2'],
 ['依次点击第一行两格，输入 1 和 2','D0=1 D1=2'],
 ['第二行输入 3 和 4','D2=3 D3=4'],
 ['回到矩阵计算，点行列式，选 A','#matrix-target-calc M行列式 MA'],
 ['补右括号，按 =，得到 −2','M) M=']]],
 ['cube','立方与立方根',10,[
 ['长按 x² 选择立方','2 sq:0'],
 ['输入加号并长按根号，选择立方根','+ sqrt:0 8 R'],
 ['用左右键检查根号内的数字','L R =']]],
 ['substitution','多变量代入',31,[
 ['进入变量页，依次保存 b 和 c','#nav-vars #var-row-b 2 = #var-row-c 3 ='],
 ['保存 y 和 z','#var-row-y 5 = #var-row-z 7 ='],
 ['回到计算页，输入 by + cz','#nav-main b * y + c * z =']]],
 ['inverse','反双曲函数',1,[
 ['长按 sin，依次选反双曲正弦和双曲正弦','sin:2 sin:1 1 ) )'],
 ['加上反双曲余弦在 1 处的值','+ cos:2 1 )'],
 ['加上反双曲正切在 0 处的值','+ tan:2 0 ) =']]],
 ['angles','反三角函数',Math.PI/2,[
 ['长按 sin，选择反正弦','sin:0 0 . 5 )'],
 ['长按 cos，选择反余弦','+ cos:0 0 . 5 ) =']]],
 ['tangent','双曲正切',Math.tanh(1),[
 ['长按 tan，选择 tanh','tan:1 1 ) =']]],
];
async function record(browser, [slug,title,want,steps],index) {
 const page=await browser.newPage({viewport:{width:400,height:760}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(3500);
 try {
 await page.goto(url);
 const f=page;
 await page.evaluate(async()=>{
   await document.fonts.ready;
   const arrow=document.createElement('div');
   arrow.style.cssText='position:fixed;top:0;left:0;z-index:2147483647;pointer-events:none;display:none;filter:drop-shadow(0px 1px 1px #0005)';
   arrow.innerHTML='<svg width="21" height="26"><path d="M1 1L2 21L7 16L11 24L15 22L11 14L19 14Z" fill="#132033" stroke="white" stroke-width="1.5" stroke-linejoin="round"/></svg>';
   document.body.append(arrow);
   for(const event of ['pointermove','pointerdown','pointerup']){
     window.addEventListener(event,e=>{
       arrow.style.display='block';
       arrow.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)';
       arrow.firstChild.style.transformOrigin='0 0';
       arrow.firstChild.style.transform=e.buttons?'scale(.84)':'';
       arrow.firstChild.firstChild.style.fill=e.buttons?'#1166da':'#132033';
     },true);
   }
 });
 const client=await page.context().newCDPSession(page);
 const frames=[],times=[];
 client.on('Page.screencastFrame',({data,metadata,sessionId})=>{
   client.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
   const ms=Math.round(metadata.timestamp*100)*10;
   if(times.length && ms-times.at(-1)<50)return;
   frames.push(Buffer.from(data,'base64'));times.push(ms);
 });
 await client.send('Page.startScreencast',{format:'png',everyNthFrame:1});
 let x=321,y=254;
 const wait=ms=>page.waitForTimeout(ms);
 await page.mouse.move(x,y);
 await wait(520);
 async function glide(tx,ty,drag=false){
   const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
   const n=Math.ceil((drag?350:125+Math.min(340,d*.75))/32);
   const bend=Math.min(20,d*.09)*(dx>0?1:-1);
   const start=Date.now();
   for(let j=1;j<=n;j++){
     const t=j/n,u=t*t*(3-2*t),off=4*u*(1-u)*bend;
     await page.mouse.move(x+dx*u+off,y+dy*u-off*.5);
     await wait(Math.max(0,Math.round(start+j*32-Date.now())));
   }
   x=tx;y=ty;
 }
 function lookup(k){
   if(k.startsWith('#')||k.length>1&&k.startsWith('.'))return f.locator(k);
   if(k.startsWith('M'))return f.locator('.matrix-keypad').getByText(k.slice(1),{exact:true});
   if(['int','sin','cos','tan','sqrt','sq','pow','ln','e'].includes(k))return f.locator('#key-'+k);
   const action=keys[k]||"append('"+({frac:'frac(',sci:'*10^{}',f:'f(',g:'g('}[k]||k)+"')";
   return f.locator(`button[onclick="${action}"]:visible`);
 }
 async function point(loc){
   await loc.waitFor({state:'visible'});
   const b=await loc.boundingBox();
   assert(b && b.y>=0 && b.y+b.height<=761 && b.x>=0 && b.x+b.width<=401,JSON.stringify(b));
   return [b.x+b.width/2,b.y+b.height/2];
 }
 for(const [,seq] of steps){
   for(const token of seq.split(' ')){
     if(token==='trace'){
       const [cx,cy]=await point(f.locator('#plotCanvas'));
       await glide(cx+65,cy);
       await wait(450);
       await glide(cx+35,cy-8,true);
       await wait(550);
       await glide(cx-29,cy-48,true);
       continue;
     }
     const input=token.match(/^(F|D)(\d+)=(\d+)$/);
     const size=token.match(/^(#matrix-\w+)=(\d)$/);
     const [k,pick]=token.split(':');
     const loc=input?f.locator(input[1]==='F'?'.fit-input-cell':'.matrix-cell').nth(+input[2]):lookup(size?size[1]:k);
     const [cx,cy]=await point(loc);
     await glide(cx+Math.random()*8-2,cy+Math.random()*6);
     await wait(55+Math.random()*55);
     await page.mouse.down();
     await wait(115+Math.random()*40);
     if(pick!=null){
       const option=f.locator('.lpb:visible .lpb-item').nth(+pick);
       await option.waitFor({state:'visible'});
       await wait(290);
       await glide(...await point(option),true);
       await wait(260);
     }
     await page.mouse.up();
     if(input){
       await wait(140);
       await page.keyboard.press('Control+a');
       await page.keyboard.type(input[3],{delay:90});
       assert.equal(await loc.inputValue(),input[3]);
     }else if(size){
       await wait(180);
       await page.keyboard.press('ArrowDown');
       await wait(160);
       await page.keyboard.press('Enter');
       assert.equal(await loc.inputValue(),size[2]);
     }
     await wait(100+Math.random()*80);
   }
   await wait(slug==='statistics'||slug==='plot'?820:360);
 }
 await wait(500);
 await client.send('Page.stopScreencast');
 const delay=times.map((t,i)=>i+1<times.length?times[i+1]-t:2300);
 const result=await f.locator('#calc-res-val').innerText();
 console.log(slug,result);
 assert.deepEqual(errors,[]);
 if(typeof want==='number')assert(Math.abs(Number(result.replace(/^=\s*/,''))-want)<1e-7, result);
 else await want(f);
 const file='docs/tutorial/'+slug+'.gif';
 await sharp(frames,{join:{animated:true}}).gif({delay,loop:0,dither:0,effort:4}).toFile(file);
 const meta=await sharp(file).metadata();
 assert(meta.pages>=steps.length*2);
 console.log(file,meta.pages,meta.delay.reduce((a,b)=>a+b)/1000);
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
 for(const [i,lesson] of lessons.entries()){
   if(process.argv.length>2&&!process.argv.slice(2).includes(lesson[0]))continue;
   try{await record(browser,lesson,i)}catch(e){console.error(lesson[0],e);process.exitCode=1}
 }
 }finally{await browser.close()}
})();
