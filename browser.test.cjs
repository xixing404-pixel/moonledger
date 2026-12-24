const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
 try{
 for(const name of ['moonledger']){
  const p=await browser.newPage({offline:true,viewport:{width:1200,height:900}});
  const errors=[];
  p.setDefaultTimeout(3000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(path.resolve(__dirname,'index.html')).href);
  await p.click('#run');assert(await p.isVisible('.error'));
  await p.click('#demo');assert(await p.isVisible('#report'));
  const download=p.waitForEvent('download');await p.click('#save');
  const obj=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
  assert.equal(obj.total,4110);
  assert.equal(await p.locator('.bar').count(),2);
  const csv=p.waitForEvent('download');
  await p.click('#csv');
  const contents=fs.readFileSync(await (await csv).path(),'utf8');
  assert(contents.includes('1,3210,3,3110,50,100,20'));
  assert(!contents.includes('demoA'));

  for(const width of [320,375,768,1200]){
   await p.setViewportSize({width,height:850});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+width);
  }
  await p.click('#reset');assert(!await p.isVisible('#report'));
  const upload=(id,s)=>p.setInputFiles(id,{name:'test.json',mimeType:'application/json',buffer:Buffer.from(s)});
  {
    await upload('#files',JSON.stringify({type:'event_msg',payload:{type:'token_count',info:{total_token_usage:{total_tokens:1234}}}}));
    await p.click('#run');await p.waitForSelector('#report:visible');assert.match(await p.innerText('.stats'),/1,234/);
  }
  assert.deepEqual(errors,[]);
  console.log(name+' passed browser tests');
  await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

