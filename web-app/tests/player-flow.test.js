'use strict';
const vm=require('vm'),fs=require('fs'),assert=require('assert');
const nodes={},storage={},writes=[],timers=new Map();
let seq=0;
function node(){return {hidden:false,style:{setProperty(){}},classList:{remove(){},add(){}},children:[],querySelector(){return this.children[0];},handlers:{},appendChild(x){this.children.push(x);},addEventListener(k,fn){this.handlers[k]=fn;},setAttribute(){},removeAttribute(){},click(){this.onclick();},focus(){},getAttribute(){return null;},play(){},pause(){},load(){},contains(){return true;}};}
const el=k=>nodes[k]||(nodes[k]=node());
const document={body:node(),documentElement:node(),getElementById:el,querySelector:el,createElement:node,addEventListener(k,f){if(k==='keydown'&&!this.key)this.key=f;}};
const window={addEventListener(){},StremoninoAccount:{state:()=>({connected:true}),libraryChange:(ctx,action,h,done)=>{writes.push([ctx.id,action,h.position]);done(null);}},StremoninoCalendar:{today:()=> '2026-12-21'}};
const scope={window,document,localStorage:{getItem:k=>storage[k],setItem:(k,s)=>storage[k]=s},setInterval(fn,n){timers.set(++seq,{fn,n});return seq;},clearInterval(i){timers.delete(i);},setTimeout(){},clearTimeout(){}};
vm.createContext(scope);
window.StremoninoCatalogue={progress:()=>[],libraryState:()=>'ready'};for(const n of ['core','media','carry','player'])vm.runInContext(fs.readFileSync('dist/'+n+'.js','utf8'),scope);
const p=window.StremoninoPlayer,m=window.StremoninoMedia,v=el('playerVideo'),c=window.StremoninoCore;
const film={id:'tt1234567',type:'movie',metaId:'tt1234567',title:'Test'};
m.resolve=(ctx,done)=>{done({streams:[720,1080,2160].map(q=>({provider:'demo',quality:q,url:ctx.id+'/'+q,name:String(q)})),subtitles:[],errors:[]});return ()=>{};};
function play(){p.open(film,node(),null,true);assert.equal(v.src,film.id+'/2160');}
function error(){v.error={code:4};v.handlers.error();v.error=null;}
function started(){v.duration=90;v.currentTime=20;v.handlers.playing();}
function leave(){el('playerBack').onclick();el('sourceBack').onclick();}
play();error();assert.equal(v.src,film.id+'/1080');error();assert.equal(v.src,film.id+'/720');started();leave();assert.deepEqual(writes,[[film.id,'progress',20]]);
el('autoSync').onclick();play();started();leave();assert.equal(writes.length,1);assert.equal(storage['stremonino-web-autosync-v1'],'0');c.cycle('binge');c.cycle('binge');
const first={...film,type:'series',id:'one',next:true,nextId:'two'},second={...first,id:'two',next:false};
p.open(first,node(),()=>second,true);started();v.ended=true;v.currentTime=90;v.handlers.ended();
const timer=()=>Array.from(timers.values()).find(t=>t.n===1000);
assert(timer());document.key({preventDefault(){},stopImmediatePropagation(){}});assert(!timer());assert.equal(v.src,'one/2160');
v.handlers.ended();for(let i=0;i<10;i++)timer().fn();assert.equal(v.src,'two/2160');assert(!timer());leave();
p.open({...first,nextReleased:'2027-01-01'},node(),()=>second,true);started();v.handlers.ended();assert(!timer());leave();
console.log('PASS: Play best retries, watching sent by default and not when turned off, countdown cancellation, next episode and future-release guard');
