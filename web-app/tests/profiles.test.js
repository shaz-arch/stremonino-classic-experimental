'use strict';
// Stremio's profiles on one sign-in: listed, opened (with a PIN or not), kept apart, and gone with the main login.
const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path');
let L={},S={},calls=[],down=false;
const box=o=>({getItem:k=>k in o?o[k]:null,setItem:(k,v)=>{o[k]=String(v);},removeItem:k=>{delete o[k];}});
const user={_id:'MAIN1',email:'a@b.c',premiumPrefs:{userProfiles:{KID22:{name:'Kids',hasPin:false},MAIN1:{name:'Sam'},ADULT3:{name:'Late <b>',hasPin:true},'../x':{name:'bad'}}}};
class XHR{open(m,u){this.u=u;}setRequestHeader(){}abort(){}send(b){const q=JSON.parse(b),m=this.u.split('/api/')[1];calls.push([m,q]);let r,e;
 if(down){this.onerror();return;}
 if(m==='login')r={authKey:'KEY_MAIN'};else if(m==='getUser'){assert.equal(q.authKey,'KEY_MAIN');r=user;}else if(m==='addonCollectionGet')r={addons:[]};else if(m==='datastoreGet')r=[];
 else if(m==='premiumPrefs/authenticateProfile'){assert.equal(q.authKey,'KEY_MAIN');assert.equal(q.type,'AuthenticateProfile');if(q.profileId==='ADULT3'&&q.pin!=='1234')e={message:'no'};else r={authKey:'KEY_'+q.profileId};}else throw Error(m);
 this.status=200;this.responseText=JSON.stringify(e?{error:e}:{result:r});this.onload();}}
/** The page loading. */
function load(){const v={XMLHttpRequest:XHR,localStorage:box(L),document:{createElement:()=>({})},setTimeout,clearTimeout,Date};v.window={sessionStorage:box(S),StremoninoMedia:{syncAccountAddons:()=>({total:0}),clearAccountAddons(){}}};vm.createContext(v);
 ['best','core','account'].forEach(f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/'+f+'.js'),'utf8'),v));return {c:v.window.StremoninoCore,a:v.window.StremoninoAccount,end:v.window.StremoninoSuffix};}
const closeApp=()=>{S={};},last=()=>calls.filter(x=>x[0]==='addonCollectionGet').pop()[1].authKey;
let t=load();assert.equal(t.c.slot,'1');t.a.login('a','b',e=>assert(!e));assert(t.a.remember(true));t.c.set('limit',1080);
let list;t.a.people((e,l)=>{assert(!e);list=l;});assert.deepEqual(list.map(p=>[p.name,p.pin,p.main]),[['Sam',false,true],['Late <b>',true,false],['Kids',false,false]]);
const kids=list[2],late=list[1];
// Without a PIN: stays signed in as the main login does, with this TV's choices to start from.
t.a.openPerson(kids,'',e=>assert(!e));t=load();assert.equal(t.c.slot,'1-KID22');assert.equal(t.end,'-profile-1-KID22');assert.equal(t.c.profile(t.c.slot),'Kids');assert.equal(t.c.get('limit'),1080);
assert(t.a.restore(e=>assert(!e)));assert.equal(last(),'KEY_KID22');t.c.set('limit',720);
closeApp();t=load();assert.equal(t.c.slot,'1-KID22');assert(t.a.restore(()=>{}));assert.equal(last(),'KEY_KID22');
t.a.people((e,l)=>{assert(!e);assert.equal(l.length,3);}); // still listed from inside one, by the main login
// With a PIN: a wrong one says so and changes nothing; the right one lasts until the app closes, and its key is never kept on the TV.
t.a.openPerson(late,'9',e=>assert.match(e,/PIN wasn't right/));assert.equal(load().c.slot,'1-KID22');
t.a.openPerson(late,'1234',e=>assert(!e));t=load();assert.equal(t.c.slot,'1-ADULT3');assert(t.a.restore(()=>{}));assert.equal(last(),'KEY_ADULT3');assert(!JSON.stringify(L).includes('KEY_ADULT3')&&!JSON.stringify([L,S]).includes('1234'));
closeApp();t=load();assert.equal(t.c.slot,'1');assert(t.a.restore(()=>{}));assert.equal(last(),'KEY_MAIN');assert.equal(t.c.get('limit'),1080);
// A bad connection keeps everything; signing out of the main login takes its profiles too.
down=true;t=load();t.a.restore(e=>assert(e));down=false;t=load();assert(t.a.restore(()=>{}));assert(L['stremonino-web-trusted-session-v1-profile-1-KID22']);
t.a.dropPeople();t.a.disconnect();assert(!/KEY_/.test(JSON.stringify([L,S])));assert.equal(t.c.subs().length,0);
// Not staying signed in: moving between profiles works while the app is open, and nothing is left on the TV.
t=load();t.a.login('a','b',()=>{});t.a.openPerson(kids,'',e=>assert(!e));assert(!/KEY_/.test(JSON.stringify(L)));t=load();assert(t.a.restore(()=>{}));assert.equal(last(),'KEY_KID22');
assert(t.a.openMain());t=load();assert.equal(t.c.slot,'1');assert(t.a.restore(()=>{}));assert.equal(last(),'KEY_MAIN');
closeApp();L['stw-slot']='"1-KID22"';t=load();assert(!t.a.restore(()=>{}));L['stw-slot']='"9-../../x"';assert.equal(load().c.slot,'1');
console.log('PASS: Stremio profiles: listed, opened, PINs, kept apart, and signed out together');

// A sign-in's name follows the account: the latest one wins, whichever device gave it.
{const vm=require('vm'),fs=require('fs'),assert=require('assert');
function tv(store){const s={document:{},window:{},localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=v;}}};s.window.document=s.document;vm.createContext(s);for(const n of ['best','core'])vm.runInContext(fs.readFileSync('dist/'+n+'.js','utf8'),s);return s.window.StremoninoCore;}
let st={},c=tv(st);
assert.equal(c.named({name:'Shaz',at:0}),null);assert.equal(c.profile('1'),'Shaz'); // none here: the account's
assert.equal(c.named({name:'Profile 2',at:0}),'Shaz');                                // the account has only a stand-in: this one goes
c.rename('Dad');assert.equal(c.named({name:'Shaz',at:5}),'Dad');                       // renamed here: sent
assert.equal(c.named({name:'Papa',at:Date.now()+1e6}),null);assert.equal(c.profile('1'),'Papa'); // renamed elsewhere since
assert.equal(c.named({name:'Papa',at:Date.now()+1e6}),null);
st['stw-slot']='"1-KID22"';st['stw-subs']='[{"s":"1-KID22","name":"Kids","pin":false}]';c=tv(st);assert.equal(c.named({name:'X',at:9e15}),null);assert.equal(c.profile('1-KID22'),'Kids');
console.log('PASS: names follow the account');}
