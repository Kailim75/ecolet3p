import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import puppeteer from 'puppeteer-core';
import lighthouse from 'lighthouse';

const root=path.resolve('dist');
const job = process.argv[2];
const offers = {
  vtc:{name:'examen VTC',price:189},
  taxi:{name:'taxi équipé',price:249},
  vmdtr:{name:'examen VMDTR',price:299},
};
const offer=offers[job];
if(!offer) throw Error("Fiche absente");
const route='/services/location-vehicule-examen/'+job;
const category='location-'+job;
const mimes={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',ico:'image/x-icon',jpg:'image/jpeg',webp:'image/webp',png:'image/png',woff2:'font/woff2',txt:'text/plain'};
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
      page.on('request',req=>{ if (req.url().startsWith('http') && (!req.url().startsWith(site+'/') || req.method() !== 'GET')) errors.push('Appel inattendu'); });
      console.log('Requêtes au site avant la mesure', i, requests);
      if (i===1 && requests!==0) throw Error("Accès prématuré");
      const {lhr}=await lighthouse(site+route,{logLevel:'error',onlyCategories:['performance','accessibility','seo'],formFactor:'mobile',locale:'fr'},undefined,page);
      const screen=await page.evaluate(()=>({
        h1:document.querySelector('h1')?.innerText.replace(/\s+/g,' '),
        rate:document.querySelector('.vr-fee strong')?.innerText,
        driving:document.querySelector('.vr-fee span')?.innerText,
        cta:document.querySelector('#sessions button')?.innerText,
        active:document.querySelector('#sessions button')?.dataset.rental,
        menu:document.querySelector('header button[aria-controls="menu-mobile"]')?.dataset.bound,
        image:!!document.querySelector('.vr-hero img')?.naturalWidth,
      }));
      const perf=lhr.categories.performance.score;
      const score=perf===null?null:Math.round(perf*100);
      const metric=name=>lhr.audits[name].numericValue;
      const valid=Boolean(score!==null && !lhr.runtimeError && !errors.length && screen.h1?.includes(offer.name)
        && screen.rate===offer.price+' €' && screen.driving?.includes('2 h de conduite')
        && screen.cta?.includes('Vérifier la disponibilité') && screen.active===job && screen.image && screen.menu==='true');
      console.log('DIAGNOSTIC',JSON.stringify({i,cpu:process.cpuUsage(),longTasks:lhr.audits['long-tasks']?.details?.items?.slice(0,5),main:lhr.audits['mainthread-work-breakdown']?.details?.items?.slice(0,5)}));
      console.log('MESURE',JSON.stringify({category,route,i,score,valid,accessibility:lhr.categories.accessibility.score,seo:lhr.categories.seo.score,lcp:metric('largest-contentful-paint'),tbt:metric('total-blocking-time'),cls:metric('cumulative-layout-shift'),bytes:metric('total-byte-weight'),lh:lhr.lighthouseVersion,bench:lhr.environment.benchmarkIndex,screen,errors,warnings:lhr.runWarnings}));
      scores.push(valid?score:null);
    } finally { await browser.close(); }
  }
} finally { server.close(); }
console.log('RESULTAT',JSON.stringify(scores));
// Aucun essai à éliminer, premier compris.
if(scores.length !== 5 || scores.some(n=>n===null||n<90)) process.exitCode=1;
