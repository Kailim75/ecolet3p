import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import puppeteer from 'puppeteer-core';
import lighthouse from 'lighthouse';

const root=path.resolve('dist');
const job = process.argv[2];
if (!['taxi','vmdtr','75','92'].includes(job)) throw new Error('Choisir un métier');
const zone=['75','92'].includes(job);
const category = zone?'mobilite-taxi':'passerelle-'+job;
const route=zone?'/formations/mobilite/'+job:'/passerelles/'+job;
const mimes={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',ico:'image/x-icon',jpg:'image/jpeg',webp:'image/webp',png:'image/png',woff2:'font/woff2',txt:'text/plain'};
const start='2027-03-08';
const end=job==='75'?'2027-03-12':job==='92'?'2027-03-09':job==='taxi'?'2027-03-09':start;
const title=zone?'Mobilité Taxi '+job:'Passerelle '+({taxi:"Taxi",vtc:"VTC",vmdtr:"moto-taxi"})[job];
const session={id:'a1111111-1111-4111-8111-111111111111',start_date:start,end_date:end,start_time:'09:30:00',end_time:'17:30:00',max_participants:8,current_participants:0,location:'3 rue Corneille, 92120 Montrouge',price_override:null,web_mode:'presentiel',web_title:title,web_schedule:'09:30 – 12:30 / 13:30 – 17:30',formations:{title,category,price:zone?440:665}};
const otherZone = {...session,id:'a2222222-2222-4222-8222-222222222222',web_title:'Mobilité Taxi '+(job==='75'?'92':'75'),current_participants:5,formations:{...session.formations,title:'Mobilité Taxi'}};

let requests=0;
const server=http.createServer((req,res)=>{
  requests++;
  let file=path.resolve(root,'.'+new URL(req.url,'http://127.0.0.1').pathname);
  if (!file.startsWith(root+'/')||!fs.existsSync(file)) return res.writeHead(404).end();
  if (fs.statSync(file).isDirectory()) file=path.join(file,'index.html');
  if (!fs.existsSync(file)) return res.writeHead(404).end();
  const ext=path.extname(file).slice(1);
  const compress=['html','js','css','json','svg','txt'].includes(ext)&&req.headers['accept-encoding']?.includes('gzip');
  let buf=fs.readFileSync(file);
  if (compress) buf=zlib.gzipSync(buf);
  res.writeHead(200,{'Content-Type':mimes[ext]||'application/octet-stream','Content-Length':buf.length,'Cache-Control':ext==='html'?'no-cache':'public, max-age=31536000',...(compress?{'Content-Encoding':'gzip'}:{})});
  res.end(buf);
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const site='http://127.0.0.1:'+server.address().port;
const scores=[];
try {
  for (let i=1;i<=5;i++){
    const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--disable-background-networking','--no-default-browser-check','--no-first-run','--disable-sync','--disable-component-update','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--no-sandbox','--lang=fr-FR']});
    try {
      const page=await browser.newPage();
      // Laisser Chrome terminer son démarrage à vide. Aucun accès au site avant Lighthouse.
      await new Promise(resolve=>setTimeout(resolve,5000));
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      const cdp=await page.createCDPSession();
      let reads=0;
      await cdp.send('Fetch.enable',{patterns:[{urlPattern:'*/rest/v1/formation_sessions*'}]});
      cdp.on('Fetch.requestPaused', async({request,requestId})=>{
        const url=new URL(request.url);
        if (!['GET','OPTIONS'].includes(request.method)||url.pathname!='/rest/v1/formation_sessions'||url.searchParams.get('formations.category')!=='eq.'+category){
          errors.push('Requête imprévue');
          return cdp.send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
        }
        if (request.method==='GET') reads++;
        const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'GET,OPTIONS','Access-Control-Allow-Headers':'*'};
        await cdp.send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:Object.entries(headers).map(([name,value])=>({name,value})),body:Buffer.from(JSON.stringify(zone?[otherZone,session]:[session])).toString('base64')});
      });
      console.log('Requêtes au site avant la mesure', i, requests);
      if (i===1 && requests!==0) throw Error("Accès prématuré");
      const {lhr}=await lighthouse(site+route,{logLevel:'error',onlyCategories:['performance','accessibility','seo'],formFactor:'mobile',locale:'fr'},undefined,page);
      const screen=await page.evaluate(()=>({
        quiz:document.querySelector('#programme')?.textContent.includes('quiz'),
        cutoff:document.querySelector('main')?.textContent.includes('jusqu’à la veille'),
        count:document.querySelectorAll('#sessions .vr-available').length,
        h1:document.querySelector('h1')?.innerText.replace(/\s+/g,' '),
        date:document.querySelector('#sessions h2')?.innerText,
        available:document.querySelector('#sessions .vr-available')?.innerText,
        cta:document.querySelector('#sessions button')?.innerText,
        image:!!document.querySelector('.vr-hero img')?.naturalWidth,
      }));
      const perf=lhr.categories.performance.score;
      const score=perf===null?null:Math.round(perf*100);
      const metric=name=>lhr.audits[name].numericValue;
      const valid=score!==null && !lhr.runtimeError && !errors.length && reads>0 && screen.h1?.includes(title) && screen.available?.includes('8 places') && screen.cta?.includes('Demander une place') && screen.date && screen.count===1 && screen.image && (!zone || (screen.quiz && screen.cutoff));
      console.log('DIAGNOSTIC',JSON.stringify({i,cpu:process.cpuUsage(),longTasks:lhr.audits['long-tasks']?.details?.items?.slice(0,5),main:lhr.audits['mainthread-work-breakdown']?.details?.items?.slice(0,5)}));
      console.log('MESURE',JSON.stringify({category,route,i,score,valid,accessibility:lhr.categories.accessibility.score,seo:lhr.categories.seo.score,lcp:metric('largest-contentful-paint'),tbt:metric('total-blocking-time'),cls:metric('cumulative-layout-shift'),bytes:metric('total-byte-weight'),lh:lhr.lighthouseVersion,bench:lhr.environment.benchmarkIndex,screen,errors,warnings:lhr.runWarnings}));
      scores.push(valid?score:null);
    } finally { await browser.close(); }
  }
} finally { server.close(); }
console.log('RESULTAT',JSON.stringify(scores));
// Aucun essai à éliminer, premier compris.
if(scores.length !== 5 || scores.some(n=>n===null||n<90)) process.exitCode=1;
