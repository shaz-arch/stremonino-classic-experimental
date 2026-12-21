'use strict';
const assert=require('assert'),fs=require('fs'),vm=require('vm');
let requests=[],storageWrites=[],storage={};
const origin='https://api.strem.io/api/';
const accountUrl='https://example.invalid/private-config/manifest.json';
const film='tt1234567',episode=film+':2:3';
const addons=[
 {transportUrl:'https://metadata.invalid/manifest.json',manifest:{name:'Metadata',resources:['catalog','meta'],types:['movie','series'],catalogs:[{id:'feed',type:'movie',name:'Feed',extra:[{name:'skip'},{name:'genre',options:['Drama','Comedy']},{name:'search'}]}]}},
 {transportUrl:accountUrl,manifest:{name:'Authorised sample',resources:[{name:'stream',types:['movie','series'],idPrefixes:['tt']},'subtitles'],types:['movie','series']}},
 {transportUrl:'http://invalid.example/manifest.json',manifest:{name:'HTTP',resources:['stream']}}
];
const v={setTimeout,clearTimeout,atob,btoa,window:{},document:{createElement:function(){let u;return {set href(s){u=new URL(s)},get href(){return u.href},get protocol(){return u.protocol},get hostname(){return u.hostname},get username(){return u.username},get password(){return u.password}}}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>{storage[k]=v;storageWrites.push(v)},removeItem:k=>delete storage[k]},XMLHttpRequest:function(){this.open=(method,url)=>{this.method=method;this.url=url};this.setRequestHeader=()=>{};this.send=(raw)=>{requests.push({method:this.method,url:this.url,body:raw});setImmediate(()=>{
 if(this.aborted)return;this.status=200;let result;
 if(this.url===origin+'login'){result={result:{authKey:'TEST_SESSION_ONLY',user:{email:'test@example.invalid'}}};assert.equal(JSON.parse(raw).password,'TEST_PASSWORD');}
 else if(this.url===origin+'addonCollectionGet'){assert.equal(JSON.parse(raw).authKey,'TEST_SESSION_ONLY');result={result:{addons}};}
 else if(this.url===origin+'datastoreGet'&&!JSON.parse(raw).all){assert.deepEqual(JSON.parse(raw),{authKey:'TEST_SESSION_ONLY',collection:'libraryItem',ids:[film],all:false});result={result:[{_id:film,type:'movie',name:'Film',removed:false,temp:false,state:{duration:120000,timeOffset:30000,custom:7},custom:'keep'}]};}
 else if(this.url===origin+'datastorePut'){let p=JSON.parse(raw);assert.equal(p.authKey,'TEST_SESSION_ONLY');assert.equal(p.changes.length,1);assert.equal(p.changes[0].custom,'keep');assert.equal(p.changes[0].state.custom,7);assert.equal(p.changes[0].state.flaggedWatched,1);result={result:{success:true}};}
 else if(this.url===origin+'datastoreGet'){assert.deepEqual(JSON.parse(raw),{authKey:'TEST_SESSION_ONLY',collection:'libraryItem',ids:[],all:true});result={result:[{_id:film,type:'movie',name:'Film',removed:false,temp:false,state:{duration:120000,timeOffset:30000}},{_id:'tt1234568',type:'movie',name:'Watched',state:{flaggedWatched:1}},{_id:'tt1234569',type:'series',name:'Next',temp:true,removed:true,state:{video_id:'tt1234569:1:2',timeOffset:1,duration:60000}}]};}
 else if(this.url==='https://metadata.invalid/manifest.json'){result=addons[0].manifest;}
 else if(this.url===accountUrl){result=addons[1].manifest;}
 else if(this.url.includes('/catalog/')){assert(this.url.startsWith('https://metadata.invalid/catalog/movie/feed/'));result={metas:[{id:film,name:'Film'}]};}
 else if(this.url.includes('/meta/')){result={meta:{id:film,name:'Film'}};}
 else if(this.url.includes('/stream/')){assert(!raw);result={streams:[{name:'720p sample',url:'https://example.invalid/clip.mp4'},{name:'Unsupported',infoHash:'dummy'},{name:'Headers',url:'https://example.invalid/video.mp4',behaviorHints:{proxyHeaders:{request:{}}}}]};}
 else if(this.url.includes('/subtitles/')){result={subtitles:[{lang:'eng',url:'https://example.invalid/sample.vtt'}]};}
 else if(this.url==='https://manual.invalid/manifest.json'){result={name:'Manual',resources:['stream'],types:['movie','series']};}
 else throw Error(this.url);
 this.responseText=JSON.stringify(result);this.onload();
 });};this.abort=()=>{this.aborted=true}}};
vm.createContext(v);for(const file of ['media','watchstate','catalogue','account']) vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),v);
const media=v.window.StremoninoMedia,account=v.window.StremoninoAccount;
function login(){return new Promise((resolve,reject)=>account.login('test@example.invalid','TEST_PASSWORD',(e,r)=>e?reject(Error(e)):resolve(r)))}
function lookup(ctx){return new Promise(resolve=>media.resolve(ctx,resolve))}
(async()=>{await new Promise((resolve,reject)=>media.add('https://manual.invalid/manifest.json',e=>e?reject(Error(e)):resolve()));const stats=await login();assert.equal(stats.imported,1);assert.equal(stats.catalogOnly,1);assert.equal(stats.skipped,1);assert.equal(media.providers().length,2);
for(const [type,id] of [['movie',film],['series',episode]]){let r=await lookup({type,id});assert.equal(r.streams.length,2);assert.equal(r.returned,6);assert.equal(r.unsupported,4);assert.equal(r.subtitles.length,1);assert(requests.some(x=>x.url==='https://example.invalid/private-config/stream/'+type+'/'+encodeURIComponent(id)+'.json'));}
const cat=v.window.StremoninoCatalogue;assert.equal(cat.state(),'ready');assert.equal(cat.libraryState(),'ready');assert.equal(cat.library().length,2);assert.equal(media.find({id:film}).position,30);assert(media.watched('tt1234568'));assert(media.list().some(h=>h.nextUp));const row=cat.rows()[0];assert(row.skip&&row.searchable);row.genre='Drama';await new Promise(resolve=>cat.load(row,16,'a b',(e,items)=>{assert(!e);assert.equal(items[0].id,film);resolve()}));assert(requests.some(x=>x.url.includes('search=a%20b&genre=Drama&skip=16.json')));await new Promise(resolve=>cat.meta({id:film,type:'movie'},(m)=>{assert.equal(m.id,film);resolve()}));assert(!storageWrites.length);await new Promise((resolve,reject)=>account.libraryChange({id:film,metaId:film,type:'movie',title:'Film'},'watched',true,(e)=>e?reject(Error(e)):resolve()));assert(media.watched(film));assert.equal(requests.filter(x=>x.url===origin+'datastorePut').length,1);assert(account.remember(true));assert(account.state().remembered);assert(!JSON.stringify(storage).includes('TEST_PASSWORD'));assert(!requests.some(x=>!x.url.startsWith(origin)&&x.body));account.disconnect();assert(!account.state().connected);assert.equal(media.providers().length,1);assert(!media.providers().some(p=>p.account));assert.equal(cat.library().length,0);assert.equal(cat.progress().length,0);assert.equal(cat.rows().length,0);assert(!account.state().remembered);assert(!Object.keys(storage).length);console.log('PASS: account login, add-on import, film + episode streams/subtitles, filtering, request isolation, no storage and disconnect');})().catch(e=>{console.error(e);process.exitCode=1});
