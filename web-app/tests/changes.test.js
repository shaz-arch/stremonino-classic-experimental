'use strict';
// Basket changes: made from the account's records as they are now, never losing what's there.
const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path');
let server={},puts=[],calls=[],fail={},before=null;
class XHR{open(m,u){this.u=u;}setRequestHeader(){}abort(){}send(b){const q=JSON.parse(b),m=this.u.split('/').pop();calls.push([m,q]);
 setTimeout(()=>{let r;if(fail[m]){this.status=200;this.responseText=JSON.stringify({error:{message:'no'}});return this.onload();}
 if(m==='login')r={authKey:'K'};else if(m==='addonCollectionGet')r={addons:[]};else if(m==='datastoreGet'){if(!q.all&&before){before();before=null;}r=q.all?Object.values(server):q.ids.map(i=>server[i]).filter(Boolean);if(fail.lose)r=[];}
 else if(m==='datastorePut'){puts.push(q.changes);q.changes.forEach(c=>server[c._id]=c);r={success:true};}
 this.status=200;this.responseText=JSON.stringify({result:r});this.onload();},1);}}
const store={},v={XMLHttpRequest:XHR,setTimeout,clearTimeout,Date,JSON,console,atob,btoa,localStorage:{getItem:k=>store[k]||null,setItem:(k,x)=>store[k]=x,removeItem:k=>delete store[k]},document:{createElement:()=>({})}};
v.window={StremoninoMedia:{syncAccountAddons:()=>({}),clearAccountAddons(){}},StremoninoCatalogue:{setAddons(){},setLibrary(){},clear(){},updateRecord(r){this.last=r;},libraryState:()=>'ready'}};vm.createContext(v);
['queue','changes','account'].forEach(f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/'+f+'.js'),'utf8'),v));
const A=v.window.StremoninoAccount,Q=v.window.StremoninoQueue,rec=(id,b,o)=>server['stremiolite:'+id]=Object.assign({_id:'stremiolite:'+id,type:'other',name:JSON.stringify(b),removed:true,temp:false,_mtime:'2026-01-01T00:00:00.000Z',extra:'kept'},o);
const body=id=>JSON.parse(server['stremiolite:'+id].name),ids=id=>body(id).map(e=>e.id),edit=(op,t,x)=>new Promise(r=>A.edit(op,t,x,(e)=>r(e)));
const film={id:'tt1',type:'movie',name:'Film (2025)',year:'2025'},show={id:'tt9',type:'series',name:'Show',year:'2020'};
(async()=>{
 rec('basket',[{id:'tt5',type:'movie',name:'Other',year:'2024',future:'field'}]);rec('next',[]);
 rec('following',{follow:[{id:'tt8',name:'Kept',mode:'seasons',since:5}],unfollow:['tt9'],films:[{id:'tt1',name:'Film',year:'2025',note:'out 17 Jan'}],later:'kept'});
 rec('mylists',[{id:'a',type:'list',name:'Morning',year:'6-11'}]);rec('tiers',[{id:'tt1',type:'movie',name:'Film',year:'staple',show:'me'}]);
 server.tt1={_id:'tt1',type:'movie',name:'Film',removed:false,temp:false,poster:'p',state:{timeOffset:900,duration:5000,watched:null}};
 assert(await edit('checkout',film,true)); // not signed in: refused
 await new Promise(r=>A.login('a','b',r));await new Promise(r=>setTimeout(r,10));assert(Q.ready());
 assert.equal(await edit('checkout',film,true),null);assert.deepEqual(ids('basket'),['tt5','tt1']);assert.equal(body('basket')[0].future,'field');assert.equal(server['stremiolite:basket'].extra,'kept');
 assert(Q.title('tt1','movie').checkout);
 // Something added on the phone since: it stays
 before=()=>rec('basket',body('basket').concat([{id:'ttPHONE',type:'movie',name:'From phone',year:''}]));
 assert.equal(await edit('next',film,true),null);assert.deepEqual(ids('basket'),['tt5','ttPHONE']);assert.deepEqual(ids('next'),['tt1']);
 let n=puts.length;assert.equal(await edit('next',film,true),null);assert.equal(puts.length,n); // already so: nothing sent
 assert.equal(await edit('next',film,false),null);assert.deepEqual(ids('next'),[]);
 assert.equal(await edit('pin',film,true),null);assert.equal(body('pinned')[0].name,'Film');assert(server['stremiolite:pinned'].removed&&!server['stremiolite:pinned'].temp); // a list made for the first time
 // Following
 assert.equal(await edit('follow',show,'episodes'),null);let f=body('following');assert.deepEqual(f.unfollow,[]);assert.equal(f.later,'kept');assert.equal(f.follow[0].since,5);assert.equal(f.follow[1].mode,'episodes');const since=f.follow[1].since;assert(since>0);
 assert.equal(await edit('follow',show,'seasons'),null);f=body('following');assert.equal(f.follow.length,2);assert.equal(f.follow[1].since,since);assert.equal(Q.title('tt9','series').mode,'seasons');
 assert.equal(await edit('follow',show,''),null);f=body('following');assert.deepEqual(f.unfollow,['tt9']);assert.equal(f.follow.length,1);assert.equal(f.films.length,1);assert.equal(Q.title('tt9','series').mode,'');
 // A stream
 await edit('checkout',film,true);assert.equal(await edit('stream',film,true),null);assert.deepEqual(JSON.parse(JSON.stringify(body('waiting'))),[{id:'tt1',type:'movie',name:'Film (2025)',year:'2025',ready:0}]);assert(!ids('basket').includes('tt1'));
 assert.equal(await edit('stream',film,false),null);assert.deepEqual(ids('waiting'),[]);assert.equal(body('following').films.length,0);
 // Moments and shared switches: everything else in those records is kept
 rec('moments',[{id:'tt1@5000',type:'',name:'Film',year:'2026-12-01'},{id:'tt2@9000',type:'',name:'Two',year:'2026-12-01'}]);assert.equal(await edit('moment',film,{video:'tt1',at:7000,day:'2026-12-22'}),null);assert.deepEqual(ids('moments'),['tt2@9000','tt1@7000']);assert.equal(Q.moments('tt1')[0].at,7);
 assert.equal(await edit('moment',film,{video:'tt1',clear:true}),null);assert.deepEqual(ids('moments'),['tt2@9000']);
 assert.match(await edit('setting',film,{key:'autoFollow',on:true}),/aren't on your account/);
 rec('settings',{autoFollow:false,tmdbKey:'PRIVATE',layout:'{}',updated:5});assert.equal(await edit('setting',film,{key:'autoFollow',on:true}),null);let st=body('settings');assert(st.autoFollow===true&&st.tmdbKey==='PRIVATE'&&st.layout==='{}'&&st.updated>5);assert(Q.settings().autoFollow);assert.equal(await edit('setting',film,{key:'profileName',on:'Dad'}),null);st=body('settings');assert(st.profileName==='Dad'&&st.profileNameAt>5&&st.tmdbKey==='PRIVATE');assert.equal(Q.settings().name,'Dad');assert(await edit('setting',film,{key:'profileName',on:' '}));
 assert.match(await edit('setting',film,{key:'tmdbKey',on:true}),/can't be changed/);assert.equal(body('settings').tmdbKey,'PRIVATE');
 assert.equal(Q.settings().subLang,-1);assert.equal(await edit('setting',film,{key:'subLang',on:2}),null);assert.equal(body('settings').subLang,2);assert.equal(body('settings').tmdbKey,'PRIVATE');assert.equal(Q.settings().subLang,2);
 assert.match(await edit('setting',film,{key:'subLang',on:99}),/can't be changed/);assert.match(await edit('setting',film,{key:'subLang',on:true}),/can't be changed/);
 // Lists and playlists
 assert.equal(await edit('list',film,{list:'a',on:true}),null);assert.deepEqual(ids('mylist:a'),['tt1']);assert(Q.title('tt1','movie').lists[0].on);assert.match(await edit('list',film,{list:'gone',on:true}),/isn't on your account/);
 assert.equal(await edit('playlist',film,'main'),null);assert.equal(body('tiers')[0].year,'main');assert.equal(body('tiers')[0].show,'me');assert.equal(await edit('playlist',film,''),null);assert.deepEqual(body('tiers'),[]);
 // Off Favourites part-way through: it stays in Continue watching
 assert.equal(await edit('favourite',film,false),null);assert(server.tt1.removed&&server.tt1.temp);assert.equal(server.tt1.state.timeOffset,900);assert.equal(server.tt1.poster,'p');
 assert.equal(await edit('favourite',film,true),null);assert(!server.tt1.removed&&!server.tt1.temp);assert.equal(await edit('uncontinue',film),null);assert.equal(server.tt1.state.timeOffset,0);
 assert.match(await edit('favourite',{id:'tt1',type:'series',name:'x'},true),/doesn't match/);
 // Nothing is sent when it can't be sure
 n=puts.length;const was=JSON.stringify(server);fail.lose=true;assert.match(await edit('checkout',film,true),/didn't send that list/);fail.lose=false;
 before=()=>{server['stremiolite:basket'].name='broken';};assert.match(await edit('checkout',film,true),/nothing was changed/);assert.equal(puts.length,n);server=JSON.parse(was);
 fail.datastorePut=true;assert.match(await edit('checkout',film,true),/Not saved/);fail={};assert(!Q.title('tt1','movie').checkout); // never shown as saved when it wasn't
 // Quick presses go in order
 const r=await Promise.all([edit('checkout',film,true),edit('pin',film,false),edit('checkout',film,false),edit('checkout',show,true)]);assert.deepEqual(r,[null,null,null,null]);assert(!ids('basket').includes('tt1')&&ids('basket').includes('tt9'));assert(ids('basket').includes('ttPHONE'));
 console.log('PASS: Basket changes made from the account as it is now, phone changes kept, unknown fields kept, refusals send nothing, order kept');
})().catch(e=>{console.error(e);process.exit(1);});
