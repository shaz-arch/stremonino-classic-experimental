'use strict';
// The same made-up cases, answered by the shared core (Classic, Modern, Linux) and by the TV. The answers in
// best.fixture.json and basket.fixture.json are the core's own: tools/shared/make.sh writes them again.
const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path'),v={window:{}};vm.createContext(v);
for(const f of['best','queue','changes'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f+'.js'),'utf8'),v);
const B=v.window.StremoninoBest,Q=v.window.StremoninoQueue,C=v.window.StremoninoChanges,read=f=>JSON.parse(fs.readFileSync(path.join(__dirname,f+'.fixture.json'))),plain=x=>JSON.parse(JSON.stringify(x));
let bad=0;const kinds={};function same(got,want,kind,about){got=plain(got===undefined?null:got);if(JSON.stringify(got)===JSON.stringify(want))return;bad++;kinds[kind]=(kinds[kind]||0)+1;if(kinds[kind]<4)console.log('DIFFERENT',kind,about,'\n   core:',JSON.stringify(want),'\n   TV:  ',JSON.stringify(got));}
// ── Play best ──
let streams=0;const cases=read('best');
cases.forEach((c,n)=>{let best=-1,top=-Infinity;c.streams.forEach((s,i)=>{streams++;const o=s.say,h=o.behaviorHints||{},p=B.parse(o.name,o.title,o.description,h.filename,h.videoSize),w=s.read,about='case '+n+' '+JSON.stringify(o);
 for(const k of['quality','rank','tags','audio','provider','cached','group','source'])same(p[k],w[k],k,about);if(Math.abs(p.mb-w.mb)>1e-6)same(p.mb,w.mb,'size',about);
 const x=B.score(p,c.mins,c.device,c.link),m=B.match(p,c.last);if(x===null||s.score===null||Math.abs(x-s.score)>1e-6)same(x,s.score,'score',about);same(m,s.match,'match',about);if(x!==null&&x+m>top+1e-9){top=x+m;best=i;}});same(best,c.pick,'pick','case '+n);});
// ── The Basket ──
const MARK={watched:'●','continue':'◐',next:'◔',ready:'◆',better:'◇',waiting:'◷',checkout:'□',favourite:'♡'},basket=read('basket');
basket.cases.forEach((c,n)=>{const w=c.want,about='account '+n;Q.set(c.records);const r=Q.read([],basket.now),f=r.folders,row=(i,line)=>[i.id,i.titleId,i.type,i.name,i.year,line];
 same(f.CONTINUE.map(i=>row(i,i.line.split(' · ✓')[0])),w.CONTINUE,'Continue',about);same(f.NEXT.map(i=>row(i,'')),w.NEXT,'Next watch',about);same(f.READY.map(i=>row(i,i.line)),w.READY,'Ready',about);same(f.CHECKOUT.map(i=>row(i,'')),w.CHECKOUT,'Checkout',about);
 const sort=a=>a.map(x=>JSON.stringify(x)).sort();same(sort(f.STREAMS.concat(f.BETTER).map(i=>row(i,''))),sort(w.WAITING),'Waiting',about);
 const marks={};Object.keys(r.marks).forEach(k=>{if(r.marks[k])marks[k]=MARK[r.marks[k]];});const byKey=o=>Object.keys(o).sort().map(k=>k+o[k]);same(byKey(marks),byKey(w.marks),'marks',about);
 // One press on a title page: each list afterwards.
 const p=w.press,recs={};c.records.forEach(x=>{recs[x._id]=x;});C.make(p.op,p.title,p.on,recs,basket.now).forEach(x=>{recs[x._id]=x;});
 const list=(k,twice)=>{const seen={};return recs['stremiolite:'+k]?JSON.parse(recs['stremiolite:'+k].name).filter(e=>twice||!seen[e.id]&&(seen[e.id]=1)):[];},e=x=>[x.id,x.type,x.name,x.year,x.show||''];
 same(list('basket').map(e),p.basket,'press: Checkout',about+' '+p.op+' '+p.on);same(list('next').map(e),p.next,'press: Next watch',about+' '+p.op+' '+p.on);same(list('waiting',true).map(x=>[x.id,x.type,x.name,x.year,x.ready||0,!!x.better,x.have||'']),p.waiting.map(x=>x.slice(0,7)),'press: Waiting',about+' '+p.op+' '+p.on);
});
if(bad){console.log(bad+' different',kinds);process.exit(1);}
console.log('PASS: the TV agrees with the shared core on '+streams+' streams, '+cases.length+' picks and '+basket.cases.length+' Baskets');
