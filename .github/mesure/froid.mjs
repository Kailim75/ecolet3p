import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import puppeteer from 'puppeteer-core';
import lighthouse, { desktopConfig } from 'lighthouse';

const root=path.resolve('dist');
const category=process.argv[2];
const profiles=['mobile','desktop'];
const routes=[["/","/formations/malakoff","/formations/fontenay-aux-roses","/blog/anglais-chauffeur-vtc-taxi-clientele-internationale","/formations/taxi/91","/404","/passerelles/vmdtr"],["/formations/renouvellement","/formations/vanves","/formations/meudon","/blog/renouvellement-carte-professionnelle-vtc-taxi-2026","/formations/taxi/92","/contact","/passerelles/taxi"],["/stage-recuperation-points","/formations/chatillon","/formations/paris-13","/blog/formation-continue-renouvellement-carte-professionnelle","/formations/taxi/93","/formations"],["/renouvellement-carte-professionnelle","/formations/issy-les-moulineaux","/formations/paris-15","/blog/etapes-obtenir-carte-professionnelle-vtc","/formations/taxi/94","/a-propos"],["/formation-accessibilite-pmr","/formations/clamart","/formations/bourg-la-reine","/blog/facilites-paiement-formation-taxi-vtc","/formations/taxi/95","/preparation-examen-en-ligne"],["/accompagnement-gestion-activite","/formations/antony","/formations/le-plessis-robinson","/blog/formation-vmdtr-moto-taxi-scooter","/formations/vmdtr/75","/passerelle-vtc-taxi"],["/aide-administrative-creation-entreprise","/formations/boulogne-billancourt","/formations/nanterre","/blog/vtc-ou-taxi-quelle-formation-choisir","/formations/vmdtr/77","/formations/vtc"],["/formations/anglais-professionnel","/formations/paris-14","/formations/colombes","/blog/formation-taxi-carte-professionnelle-t3p","/formations/vmdtr/78","/formations/continue-taxi"],["/formations/formule-soiree","/formations/longjumeau","/formations/vincennes","/blog/devenir-chauffeur-vtc-guide-complet-2025","/formations/vmdtr/91","/formations/continue-vmdtr"],["/paiement","/formations/la-courneuve","/formations/l-hay-les-roses","/formations/vtc/75","/formations/vmdtr/92","/formations/continue-vtc"],["/calendrier-examens","/formations/conflans-sainte-honorine","/formations/chevilly-larue","/formations/vtc/77","/formations/vmdtr/93","/formations/vmdtr"],["/audit-rentabilite","/formations/sceaux","/formations/massy","/formations/vtc/78","/formations/vmdtr/94","/formations/taxi"],["/audit-rentabilite-chauffeur","/formations/creteil","/blog/vtc-taxi-vmdtr-2026-quel-metier-choisir","/formations/vtc/91","/formations/vmdtr/95","/formations/mobilite"],["/guide-formation","/formations/villejuif","/blog/comment-devenir-chauffeur-vtc-2026","/formations/vtc/92","/cgv","/formations/mobilite/92"],["/formations/montrouge","/formations/gentilly","/blog/comment-devenir-chauffeur-taxi-2026","/formations/vtc/93","/reglement-interieur","/formations/mobilite/75"],["/formations/villes","/formations/ivry-sur-seine","/blog/formation-vmdtr-2026-devenir-conducteur-moto-taxi","/formations/vtc/94","/nos-chiffres","/services/location-vehicule-examen"],["/blog","/formations/vitry-sur-seine","/blog/qu-est-ce-que-le-t3p","/formations/vtc/95","/guide-formation/pdf","/services/location-vehicule-examen/vtc"],["/mentions-legales","/formations/le-kremlin-bicetre","/blog/prix-formation-taxi-2026","/formations/taxi/75","/resultats","/services/location-vehicule-examen/vmdtr"],["/politique-de-confidentialite","/formations/arcueil","/blog/quel-statut-juridique-chauffeur-vtc-taxi-2026","/formations/taxi/77","/ma-carte-professionnelle","/services/location-vehicule-examen/taxi"],["/formations/bagneux","/formations/cachan","/blog/maitrise-numerique-ia-chauffeur-vtc-taxi","/formations/taxi/78","/unsubscribe","/passerelles/vtc"]][Number(category)];
// Jeu synthétique de 14 sessions. Aucun identifiant de client ou de centre réel.
const rows=[
  {
    "id": "10000000-0000-4000-8000-000000000001",
    "start_date": "2027-01-11",
    "end_date": "2027-01-12",
    "start_time": "09:30:00",
    "end_time": "17:30:00",
    "current_participants": 2,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "continue-vtc",
      "title": "Formation continue VTC",
      "price": 170
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000002",
    "start_date": "2027-01-11",
    "end_date": "2027-01-22",
    "start_time": "18:00:00",
    "end_time": "21:30:00",
    "current_participants": 3,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "vtc",
      "title": "VTC soir",
      "price": 990
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000003",
    "start_date": "2027-01-18",
    "end_date": "2027-01-22",
    "start_time": "09:30:00",
    "end_time": "17:30:00",
    "current_participants": 4,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "mobilite-taxi",
      "title": "Mobilité Taxi 75",
      "price": 440
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000004",
    "start_date": "2027-01-21",
    "end_date": "2027-01-22",
    "start_time": "09:30:00",
    "end_time": "17:30:00",
    "current_participants": 5,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "continue-taxi",
      "title": "Formation continue Taxi",
      "price": 250
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000005",
    "start_date": "2027-01-25",
    "end_date": "2027-01-29",
    "start_time": "09:30:00",
    "end_time": "16:30:00",
    "current_participants": 6,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "taxi",
      "title": "Taxi journée",
      "price": 990
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000006",
    "start_date": "2027-01-25",
    "end_date": "2027-02-05",
    "start_time": "18:00:00",
    "end_time": "21:30:00",
    "current_participants": 7,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "taxi",
      "title": "Taxi soir",
      "price": 990
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000007",
    "start_date": "2027-01-28",
    "end_date": "2027-01-29",
    "start_time": "09:30:00",
    "end_time": "17:30:00",
    "current_participants": 8,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "continue-vmdtr",
      "title": "Formation continue Moto-taxi",
      "price": 250
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000008",
    "start_date": "2027-02-01",
    "end_date": "2027-02-02",
    "start_time": "09:30:00",
    "end_time": "16:30:00",
    "current_participants": 9,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "passerelle-taxi",
      "title": "Passerelle Taxi",
      "price": 665
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000009",
    "start_date": "2027-02-01",
    "end_date": "2027-02-05",
    "start_time": "09:30:00",
    "end_time": "16:30:00",
    "current_participants": 2,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "vmdtr",
      "title": "Moto-taxi journée",
      "price": 990
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000011",
    "start_date": "2027-02-08",
    "end_date": "2027-02-08",
    "start_time": "09:30:00",
    "end_time": "16:30:00",
    "current_participants": 4,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "passerelle-vtc",
      "title": "Passerelle VTC",
      "price": 665
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000010",
    "start_date": "2027-02-08",
    "end_date": "2027-02-19",
    "start_time": "18:00:00",
    "end_time": "21:30:00",
    "current_participants": 3,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "vtc",
      "title": "VTC soir",
      "price": 990
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000012",
    "start_date": "2027-02-10",
    "end_date": "2027-02-11",
    "start_time": "09:30:00",
    "end_time": "17:30:00",
    "current_participants": 5,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "mobilite-taxi",
      "title": "Mobilité Taxi 92",
      "price": 440
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000013",
    "start_date": "2027-02-11",
    "end_date": "2027-02-11",
    "start_time": "09:30:00",
    "end_time": "16:30:00",
    "current_participants": 6,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "passerelle-vmdtr",
      "title": "Passerelle Moto-taxi",
      "price": 665
    }
  },
  {
    "id": "10000000-0000-4000-8000-000000000014",
    "start_date": "2027-02-15",
    "end_date": "2027-02-19",
    "start_time": "09:30:00",
    "end_time": "16:30:00",
    "current_participants": 7,
    "max_participants": 15,
    "price_override": null,
    "location": "Montrouge",
    "web_mode": "sur_place",
    "web_title": null,
    "web_schedule": null,
    "formations": {
      "category": "vtc",
      "title": "VTC journée",
      "price": 990
    }
  }
];
const mimes={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',ico:'image/x-icon',jpg:'image/jpeg',webp:'image/webp',png:'image/png',woff2:'font/woff2',txt:'text/plain'};
let requests=0;
const server=http.createServer((req,res)=>{
  requests++;
  if(req.method!=='GET'||req.headers.host!=='127.0.0.1:41731')return res.writeHead(405).end();
  if(req.url.startsWith('/rest/v1/formation_sessions?')) {
    if(req.method!=='GET')return res.writeHead(405).end();
    const cat=new URL(req.url,'http://127.0.0.1').searchParams.get('formations.category');
    const buf=Buffer.from(JSON.stringify(rows.filter(r=>!cat||cat.includes(r.formations.category))));
    return setTimeout(()=>res.writeHead(200,{'Content-Type':'application/json','Content-Length':buf.length,'Cache-Control':'no-store'}).end(buf),150);
  }
  let file=path.resolve(root,'.'+new URL(req.url,'http://127.0.0.1').pathname);
  if ((file!==root && !file.startsWith(root+'/'))||!fs.existsSync(file)) return res.writeHead(404).end();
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
  for (const route of routes) for (const profile of profiles) for (let i=1;i<=5;i++){
    const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--disable-background-networking','--no-default-browser-check','--no-first-run','--disable-sync','--disable-component-update','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--no-sandbox','--lang=fr-FR']});
    try {
      const page=await browser.newPage();
      // Laisser Chrome terminer son démarrage à vide. Aucun accès au site avant Lighthouse.
      await new Promise(resolve=>setTimeout(resolve,2300));
      const errors=[];
      page.on('response', r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+new URL(r.url()).pathname)});
      page.on('requestfailed', r=>{if(r.url().startsWith('http')&&!r.url().endsWith('/favicon.ico')&&r.failure()?.errorText!=='net::ERR_ABORTED')errors.push('échec '+new URL(r.url()).pathname)});
      page.on('pageerror',err=>errors.push(err.message));
      page.on('request',req=>{ if (req.url().startsWith('http') && (!req.url().startsWith(site+'/') || req.method() !== 'GET')) errors.push('Appel inattendu'); });
      console.log('Requêtes au site avant la mesure', i, requests);
      if (!scores.length && requests!==0) throw Error("Accès prématuré");
      const {lhr}=await lighthouse(site+route,{logLevel:'error',onlyCategories:['performance'],locale:'fr'},profile==='desktop'?desktopConfig:undefined,page);
      if(lhr.runtimeError)throw Error(lhr.runtimeError.message);
      const {width,height,deviceScaleFactor,mobile}=lhr.configSettings.screenEmulation;
      if(await page.evaluate(()=>innerWidth)!==width) {
        const session=await page.createCDPSession();
        await session.send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      }
      const screen=await page.evaluate(()=>({
        h1:document.querySelector('h1')?.textContent.trim().slice(0,88),width:innerWidth,visible:!!document.querySelector('h1')?.offsetHeight,
        unique:document.querySelectorAll('h1').length===1,
        content:document.querySelector('main')?.innerText.length,
        header:!!document.querySelector('header button[aria-controls="menu-mobile"]'),
        footer:!!document.querySelector('footer'),
        path:document.querySelector('.public-site')?.dataset.page??(document.querySelector('.school-home')?'/':document.querySelector('link[rel="canonical"]')?.href?.slice("https://ecolet3p.fr".length)),
        responsive:document.documentElement.scrollWidth<=window.innerWidth+1,
      }));
      const perf=lhr.categories.performance.score;
      const score=perf===null?null:Math.round(perf*100);
      const metric=name=>lhr.audits[name].numericValue;
      const valid=Boolean(score!==null && lhr.finalDisplayedUrl===site+route && lhr.configSettings.formFactor===profile && screen.width===width && screen.visible && metric('largest-contentful-paint')>0 && !lhr.runtimeError && !errors.length && screen.h1 && screen.path===route && screen.header && screen.footer && screen.unique && screen.content>150 && screen.responsive);
      if (score<=90 || !valid) console.log('DIAGNOSTIC',JSON.stringify({route,profile,i,runtime:lhr.runtimeError,longTasks:lhr.audits['long-tasks']?.details?.items?.slice(0,4),shifts:lhr.audits['layout-shifts']?.details?.items?.slice(0,3)}));
      console.log('MESURE',JSON.stringify({category,route,profile,i,score,valid,lcp:metric('largest-contentful-paint'),tbt:metric('total-blocking-time'),cls:metric('cumulative-layout-shift'),bytes:metric('total-byte-weight'),lh:lhr.lighthouseVersion,bench:lhr.environment.benchmarkIndex,screen,errors,warnings:lhr.runWarnings}));
      scores.push(valid?score:null);
    } catch(err) {
      console.log('MESURE', JSON.stringify({category,route,profile,i,score:null,valid:false,errors:[err.message.slice(0,250)]}));
      scores.push(null);
    } finally { await browser.close(); }
  }
} finally { server.close(); }
console.log('RESULTAT',JSON.stringify(scores));
// Aucun essai à éliminer, premier compris.
if(scores.length !== routes.length*profiles.length*5 || scores.some(n=>n===null||n<=90)) process.exitCode=1;
