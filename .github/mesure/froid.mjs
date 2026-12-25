import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import puppeteer from 'puppeteer-core';
import lighthouse from 'lighthouse';

const root=path.resolve('dist');
const category=process.argv[2];
const routes=[["/","/politique-de-confidentialite","/formations/vitry-sur-seine","/blog/comment-devenir-chauffeur-taxi-2026","/formations/vtc/91","/formations/vmdtr/93"],["/formations/renouvellement","/formations/bagneux","/formations/le-kremlin-bicetre","/blog/formation-vmdtr-2026-devenir-conducteur-moto-taxi","/formations/vtc/92","/formations/vmdtr/94"],["/stage-recuperation-points","/formations/malakoff","/formations/arcueil","/blog/qu-est-ce-que-le-t3p","/formations/vtc/93","/formations/vmdtr/95"],["/renouvellement-carte-professionnelle","/formations/vanves","/formations/cachan","/blog/prix-formation-taxi-2026","/formations/vtc/94","/cgv"],["/formation-accessibilite-pmr","/formations/chatillon","/formations/fontenay-aux-roses","/blog/quel-statut-juridique-chauffeur-vtc-taxi-2026","/formations/vtc/95","/reglement-interieur"],["/accompagnement-gestion-activite","/formations/issy-les-moulineaux","/formations/meudon","/blog/maitrise-numerique-ia-chauffeur-vtc-taxi","/formations/taxi/75","/nos-chiffres"],["/aide-administrative-creation-entreprise","/formations/clamart","/formations/paris-13","/blog/anglais-chauffeur-vtc-taxi-clientele-internationale","/formations/taxi/77","/guide-formation/pdf"],["/formations/anglais-professionnel","/formations/antony","/formations/paris-15","/blog/renouvellement-carte-professionnelle-vtc-taxi-2026","/formations/taxi/78","/resultats"],["/formations/formule-soiree","/formations/boulogne-billancourt","/formations/bourg-la-reine","/blog/formation-continue-renouvellement-carte-professionnelle","/formations/taxi/91","/ma-carte-professionnelle"],["/paiement","/formations/paris-14","/formations/le-plessis-robinson","/blog/etapes-obtenir-carte-professionnelle-vtc","/formations/taxi/92","/unsubscribe"],["/calendrier-examens","/formations/longjumeau","/formations/nanterre","/blog/facilites-paiement-formation-taxi-vtc","/formations/taxi/93","/404"],["/audit-rentabilite","/formations/la-courneuve","/formations/colombes","/blog/formation-vmdtr-moto-taxi-scooter","/formations/taxi/94"],["/audit-rentabilite-chauffeur","/formations/conflans-sainte-honorine","/formations/vincennes","/blog/vtc-ou-taxi-quelle-formation-choisir","/formations/taxi/95"],["/guide-formation","/formations/sceaux","/formations/l-hay-les-roses","/blog/formation-taxi-carte-professionnelle-t3p","/formations/vmdtr/75"],["/formations/montrouge","/formations/creteil","/formations/chevilly-larue","/blog/devenir-chauffeur-vtc-guide-complet-2025","/formations/vmdtr/77"],["/formations/villes","/formations/villejuif","/formations/massy","/formations/vtc/75","/formations/vmdtr/78"],["/blog","/formations/gentilly","/blog/vtc-taxi-vmdtr-2026-quel-metier-choisir","/formations/vtc/77","/formations/vmdtr/91"],["/mentions-legales","/formations/ivry-sur-seine","/blog/comment-devenir-chauffeur-vtc-2026","/formations/vtc/78","/formations/vmdtr/92"]][Number(category)];
// Même lecture REST que la page, servie localement avec six dates de test.
// Le planning de production ne reçoit aucune requête.
const rows=['taxi','vtc','continue-vtc','passerelle-vmdtr','mobilite-taxi','continue-taxi'].map((type, i)=>{
  const future = days => new Date(Date.now()+days*86400000).toISOString().slice(0,10);
  return {id:'fictif-'+i, start_date:future(21+i*7), end_date:future(22+i*7),
    start_time:'09:30:00', end_time:'16:30:00', current_participants:i*2,max_participants:10,
    price_override:null,location:'Montrouge', web_mode:'sur_place',web_title:null,web_schedule:null,
    formations:{category:type,title:['Taxi en journée','VTC en journée','Formation continue VTC','Passerelle moto-taxi','Mobilité Taxi 75','Formation continue Taxi'][i],
      price:[990,990,170,665,440,250][i]}};
});
const mimes={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',ico:'image/x-icon',jpg:'image/jpeg',webp:'image/webp',png:'image/png',woff2:'font/woff2',txt:'text/plain'};
let requests=0;
const server=http.createServer((req,res)=>{
  requests++;
  if(req.url.startsWith('/rest/v1/formation_sessions?')) {
    if(req.method!=='GET')return res.writeHead(405).end();
    const buf=Buffer.from(JSON.stringify(rows));
    return setTimeout(()=>res.writeHead(200,{'Content-Type':'application/json','Content-Length':buf.length,'Cache-Control':'no-store'}).end(buf),150);
  }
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
await new Promise(ok=>server.listen(41731,'127.0.0.1',ok));
const site='http://127.0.0.1:'+server.address().port;
const scores=[];
try {
  for (const route of routes) for (let i=1;i<=5;i++){
    const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--disable-background-networking','--no-default-browser-check','--no-first-run','--disable-sync','--disable-component-update','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--no-sandbox','--lang=fr-FR']});
    try {
      const page=await browser.newPage();
      // Laisser Chrome terminer son démarrage à vide. Aucun accès au site avant Lighthouse.
      await new Promise(resolve=>setTimeout(resolve,2300));
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      page.on('request',req=>{ if (req.url().startsWith('http') && (!req.url().startsWith(site+'/') || req.method() !== 'GET')) errors.push('Appel inattendu'); });
      console.log('Requêtes au site avant la mesure', i, requests);
      if (!scores.length && requests!==0) throw Error("Accès prématuré");
      const {lhr}=await lighthouse(site+route,{logLevel:'error',onlyCategories:['performance','accessibility','seo'],formFactor:'mobile',locale:'fr'},undefined,page);
      const screen=await page.evaluate(()=>({
        h1:document.querySelector('h1')?.textContent.trim().slice(0,88),
        unique:document.querySelectorAll('h1').length===1,
        content:document.querySelector('main')?.innerText.length,
        header:!!document.querySelector('header button[aria-controls="menu-mobile"]'),
        footer:!!document.querySelector('footer'),
        path:document.querySelector('.public-site')?.dataset.page??(document.querySelector('.school-home')?'/':null),
        responsive:document.documentElement.scrollWidth<=window.innerWidth+1,
      }));
      const perf=lhr.categories.performance.score;
      const score=perf===null?null:Math.round(perf*100);
      const metric=name=>lhr.audits[name].numericValue;
      const valid=Boolean(score!==null && !lhr.runtimeError && !errors.length && screen.h1 && screen.path===route && screen.header && screen.footer && screen.unique && screen.content>150 && screen.responsive);
      if (score<90 || !valid) console.log('DIAGNOSTIC',JSON.stringify({route,i,longTasks:lhr.audits['long-tasks']?.details?.items?.slice(0,4),shifts:lhr.audits['layout-shifts']?.details?.items?.slice(0,3)}));
      console.log('MESURE',JSON.stringify({category,route,i,score,valid,accessibility:lhr.categories.accessibility.score,seo:lhr.categories.seo.score,lcp:metric('largest-contentful-paint'),tbt:metric('total-blocking-time'),cls:metric('cumulative-layout-shift'),bytes:metric('total-byte-weight'),lh:lhr.lighthouseVersion,bench:lhr.environment.benchmarkIndex,screen,errors,warnings:lhr.runWarnings}));
      scores.push(valid?score:null);
    } finally { await browser.close(); }
  }
} finally { server.close(); }
console.log('RESULTAT',JSON.stringify(scores));
// Aucun essai à éliminer, premier compris.
if(scores.length !== routes.length*5 || scores.some(n=>n===null||n<90)) process.exitCode=1;
