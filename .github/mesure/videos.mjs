import http from 'node:http';
import fs from 'node:fs';
import {resolve, sep, extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';

const opts = process.argv.slice(2);
const port = Number(process.env.QA_PORT || 4179);
const base = 'http://127.0.0.1:' + port;
const root = resolve(process.env.QA_DIST || fileURLToPath(new URL('../../dist', import.meta.url)));
const api = '/rest/v1/formation_sessions';
const date = d => new Date(Date.now() + d * 86400000).toISOString().slice(0,10);
const planning = [
  ['continue-vtc',170], ['mobilite-taxi',440,'Mobilité Taxi 75'], ['continue-taxi',250],
  ['vtc',990], ['taxi',990], ['vmdtr',990], ['passerelle-taxi',500],
  ['passerelle-vtc',500], ['continue-vmdtr',250], ['vtc',990,'Formation VTC soir'], ['mobilite-taxi',440,'Mobilité Taxi 92'],
].map(([category,price,title],i) => ({
  id: '00000000-0000-4000-8000-' + String(i+1).padStart(12, '0'),
  start_date: date(17 + 3*i), end_date: date(17 + 3*i + (category.startsWith('continue-') ? 1 : i === 9 ? 11 : 4)),
  start_time: i===9 ? '18:00' : '09:30', end_time: i===9 ? '21:30' : '17:30',
  max_participants: 15, current_participants: i+1, location:'Montrouge', price_override: null,
  web_mode:'sur_place', web_title:title ?? null, web_schedule:null,
  formations:{title:title || 'Formation '+ category, category, price}
}));
const mime = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf',
  '.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.avif':'image/avif',
  '.ico':'image/x-icon','.gif':'image/gif','.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt','.pdf':'application/pdf','.txt':'text/plain'
};
const files = new Map();
const server = http.createServer((req,res)=>{
  const finish = (status,headers={},data) => {res.writeHead(status,headers);res.end(req.method==='HEAD'?undefined:data)};
  try {
    if (!['GET','HEAD'].includes(req.method)) return finish(405);
    const url = new URL(req.url, base);
    const name=decodeURIComponent(url.pathname);
    if(url.origin!==base || !name.startsWith('/') || name.split('/').some(s=>s.startsWith('.')))return finish(403);
    let ext, body, zipped;
    if(name===api){
      const cat=url.searchParams.get('formations.category')?.replace(/^eq\./,'');
      const id=url.searchParams.get('id')?.replace(/^eq\./,'');
      body=Buffer.from(JSON.stringify(planning.filter(row => (!cat || row.formations.category===cat) && (!id || row.id===id))));
      zipped=gzipSync(body);
      ext='.json';
    } else {
      let file=resolve(root,'.'+name);
      if(file!==root && !file.startsWith(root+sep))return finish(403);
      if(fs.statSync(file,{throwIfNoEntry:false})?.isDirectory())file=join(file,'index.html');
      if(!fs.existsSync(file))return finish(404);
      ext=extname(file).toLowerCase();
      if(!mime[ext])return finish(404);
      const stat=fs.statSync(file);
      if(!files.has(file) || files.get(file).time!==stat.mtimeMs){
        const src=fs.readFileSync(file);
        files.set(file,{time:stat.mtimeMs,body:src,zipped:/^\.(html|js|css|json|svg|txt|vtt|webmanifest)$/.test(ext)?gzipSync(src,{level:6}):null});
      }
      ({body,zipped}=files.get(file));
    }
    const headers={'Content-Type':mime[ext],'Cache-Control':name===api?'no-store':'no-cache','Vary':'Accept-Encoding'};
    if(ext==='.mp4'||ext==='.webm'){
      headers['Accept-Ranges']='bytes';
      if(req.headers.range) {
        const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        if(!match || !match[1]&&!match[2])return finish(416,{'Content-Range':'bytes */'+body.length});
        const start=match[1]?+match[1]:Math.max(0,body.length-Number(match[2]));
        const end=match[1]&&match[2]?Math.min(+match[2],body.length-1):body.length-1;
        if(start>end)return finish(416,{'Content-Range':'bytes */'+body.length});
        return finish(206,{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+body.length,'Content-Length':end-start+1},body.subarray(start,end+1));
      }
    }
    if(zipped && /\bgzip\b/.test(req.headers['accept-encoding']||'')){headers['Content-Encoding']='gzip';body=zipped}
    return finish(200,{...headers,'Content-Length':body.length},body);
  }catch(err){console.error(err.message);finish(500)}
});
if(!opts.includes('--external-server')){
  await new Promise((ok,fail)=>server.once('error',fail).listen(port,'127.0.0.1',ok));
  console.error('Serving '+root+' on '+base+' • '+planning.length+' simulated dates');
}
if(!opts.includes('--serve')){
  try {
    const {default:lighthouse, desktopConfig}=await import('lighthouse');
    const {default:puppeteer}=await import('puppeteer-core');
    const n=Number(process.env.RUNS||5);
    const pages = process.env.QA_ROUTE?[process.env.QA_ROUTE]:['/','/a-propos'];
    const profiles = process.env.PROFILE?[process.env.PROFILE]:['mobile','desktop'];
    if(!pages.every(x=>['/','/a-propos'].includes(x)) || !profiles.every(x=>['mobile','desktop'].includes(x)) || !Number.isInteger(n) || n<=0)throw Error('Invalid settings');
    for (const path of pages){
      const r=await fetch(base+path,{redirect:'error'});
      if(!r.ok||!(await r.text()).includes('<h1'))throw Error('Missing built page '+path);
    }
    const all={base,conditions:'Local production build, gzip, 11 simulated dates, new Chromium profile for each run, Lighthouse default simulated throttling',results:[]};
    const save=()=>fs.writeFileSync(process.env.QA_REPORT||fileURLToPath(new URL('results.json',import.meta.url)),JSON.stringify(all,null,2)+'\n');
    for(const path of pages)for(const profile of profiles)for(let attempt=1;attempt<=n;attempt++){
      const row={path,profile,attempt};
      const browser=await puppeteer.launch({
        executablePath:process.env.CHROME_PATH,headless:true,defaultViewport:null,
        args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-component-update',
          '--proxy-server=http://127.0.0.1:9','--proxy-bypass-list=127.0.0.1','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
      });
      try{
        const page=await browser.newPage();
        const errors=[], requests=[];
        page.on('pageerror', e=>errors.push(String(e).slice(0,150)));
        page.on('request',req=>{if(/^https?:/.test(req.url())) requests.push(new URL(req.url()))});
        page.on('response',resp=>{if(resp.status()>=400 && !resp.url().endsWith('/favicon.ico')) errors.push(resp.status()+' '+resp.url().split('?')[0])});
        page.on('requestfailed',req=>{if(/^https?:/.test(req.url()) && !req.url().endsWith('/favicon.ico') && req.failure()?.errorText!=='net::ERR_ABORTED')errors.push(req.failure()?.errorText+' '+req.url().split('?')[0])});
        // Laisser finir le démarrage du navigateur neuf, sans navigation préalable.
        await new Promise(resolve => setTimeout(resolve,2300));
        const {lhr}=await lighthouse(base+path,{onlyCategories:['performance'],logLevel:'error',output:'json'},profile==='desktop'?desktopConfig:undefined,page);
        if(lhr.runtimeError)throw Error(lhr.runtimeError.message);

        all.lighthouse=lhr.lighthouseVersion;
        all.chromium=await browser.version();
        all.viewport??={};
        const {width,height}=lhr.configSettings.screenEmulation;
        const viewport=await page.evaluate(()=>[innerWidth,innerHeight]);
        if(viewport[0]!==width || viewport[1]!==height) {
          const session=await page.createCDPSession();
          await session.send('Emulation.setDeviceMetricsOverride',{width,height,mobile:profile==='mobile',deviceScaleFactor:lhr.configSettings.screenEmulation.deviceScaleFactor});
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        }
        const checks=await page.evaluate((path,selector)=>{
          const hero=document.querySelector(path==='/'?'.v52-classroom img':'.vr-hero img');
          const h=document.querySelector('main h1');
          return {

            title:!!h?.offsetHeight && (path==='/'?/Devenez chauffeur/i:/École T3P/i).test(h.textContent),
            hero:!!hero?.offsetHeight && hero.complete && hero.naturalWidth>0,
            fitting:document.documentElement.scrollWidth <= innerWidth+1,
            page:path==='/'?!!document.querySelector('#planning .calendar-slot-info') && !!document.querySelector('#ecole'):!!document.querySelector('#visite')&&!!document.querySelector('#photos'),
            player:document.querySelectorAll(selector).length===1 && !!document.querySelector(selector)?.getBoundingClientRect().width
          };
        },path,process.env.PLAYER_SELECTOR||".class-film a[href$='.mp4']" );

        all.viewport[profile]=[width,height];
        for(const [name,value] of Object.entries(checks))if(!value)errors.push(name);
        if(lhr.finalDisplayedUrl!==base+path||lhr.configSettings.formFactor!==profile)errors.push('navigation');
        if(path==='/' && !requests.some(u=>u.pathname===api))errors.push('schedule');
        if(requests.some(u=>u.origin!==base))errors.push('external');
        const val=id=>lhr.audits[id]?.numericValue;
        const totalBytes=val('total-byte-weight')??lhr.audits['network-requests']?.details?.items?.reduce((s,r)=>s+r.transferSize,0);
        const score=lhr.categories.performance.score;
        if(!Number.isFinite(score) || !val('largest-contentful-paint'))errors.push('metrics');
        Object.assign(row,{score:Math.round(100*score),fcpMs:Math.round(val('first-contentful-paint')),lcpMs:Math.round(val('largest-contentful-paint')),
          tbtMs:Math.round(val('total-blocking-time')),cls:+val('cumulative-layout-shift')?.toFixed(4),bytes:totalBytes,
          media:requests.filter(u=>/\.(?:mp4|webm)$/i.test(u.pathname)).length});
        row.posters=requests.filter(u=>u.pathname.startsWith('/videos/')&&u.pathname.endsWith('.webp')).length;
        if(row.media!==0)errors.push('media');
        if(errors.length)row.errors=errors;
        if(lhr.runWarnings.length)row.warnings=lhr.runWarnings;
        row.valid=errors.length===0;
      }catch(e){row.valid=false;row.errors=[e.message]}
      finally{await browser.close()}
      all.results.push(row);save();console.log(JSON.stringify(row));
      if(!row.valid)throw Error('Invalid measurement: '+JSON.stringify(row));
    }
    all.summary=pages.flatMap(path=>profiles.map(profile=>{
      const scores=all.results.filter(r=>r.path===path&&r.profile===profile).map(r=>r.score);
      return {path,profile,scores,min:Math.min(...scores),max:Math.max(...scores)};
    }));
    all.pass=all.summary.every(group=>group.min>90);
    save();console.log(JSON.stringify(all.summary));
    if(!all.pass)process.exitCode=2;
  }finally{if(server.listening)server.close()}
}
