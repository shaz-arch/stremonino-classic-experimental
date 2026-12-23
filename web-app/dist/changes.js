(function(){
'use strict';
// Changes to the Basket's account records, as the shared core makes them (Queue.kt, CheckOut.kt,
// Pinned.kt, Following.kt, MyLists.kt, Tiers.kt). Pure: given the records as the account has them
// NOW, returns the ones to send. Anything it can't read safely throws, and then nothing is sent.
var P='stremiolite:',ID={basket:P+'basket',next:P+'next',waiting:P+'waiting',following:P+'following',pinned:P+'pinned',lists:P+'mylists',tiers:P+'tiers',moments:P+'moments',settings:P+'settings'};
function titles(list){return P+'mylist:'+list;}
function copy(o){return JSON.parse(JSON.stringify(o));}
function fresh(id,type,name,now){return {_id:id,name:name,type:type,poster:'',posterShape:'poster',removed:true,temp:true,_ctime:now,_mtime:now,state:{lastWatched:now,timeWatched:0,timeOffset:0,overallTimeWatched:0,timesWatched:0,flaggedWatched:0,duration:0,video_id:null,watched:null,noNotif:false},behaviorHints:{defaultVideoId:null,featuredVideoId:null,hasScheduledVideos:false}};}
function read(rec,empty){if(!rec)return empty;var v;try{v=JSON.parse(rec.name);}catch(e){v=undefined;}if(!v||typeof v!=='object'||Array.isArray(v)!==Array.isArray(empty))throw Error('Couldn\'t read that list, so nothing was changed.');return v;}
function write(rec,id,body,now){var r=rec?copy(rec):fresh(id,'other','[]',now);r.name=JSON.stringify(body);r.removed=true;r.temp=false;r._mtime=now;return r;}
function without(a,id){return a.filter(function(e){return !(e&&e.id===id);});}
function has(a,id){return a.some(function(e){return e&&e.id===id;});}
function entry(t){return {id:t.id,type:t.type,name:t.name,year:String(t.year||'')};}
function plain(t){var e=entry(t);e.name=e.name.replace(/\s*\(\d{4}[^)]*\)$/,'');return e;}
/** [recs]: the account's records by id. [out] collects what changed. */
function work(recs,now){
 var out=[],at=new Date(now).toISOString();
 return {out:out,list:function(id,change){var a=read(recs[id],[]),b=change(a);if(b&&b!==a)out.push(write(recs[id],id,b,at));},
 on:function(id,e){this.list(id,function(a){return has(a,e.id)?a:a.concat([e]);});},off:function(id,t){this.list(id,function(a){return has(a,t)?without(a,t):a;});},
 follow:function(change){var o=read(recs[ID.following],{}),b=copy(o);['follow','unfollow','films'].forEach(function(k){if(!Array.isArray(b[k]))b[k]=[];});change(b);out.push(write(recs[ID.following],ID.following,b,at));},
 title:function(t,change){var r=recs[t.id]?copy(recs[t.id]):fresh(t.id,t.type,t.name,at);if(r.type!==t.type)throw Error('That title doesn\'t match your account, so nothing was changed.');if(!r.state||typeof r.state!=='object')r.state={};change(r);r._mtime=at;out.push(r);}};
}
/** Each change: the records it needs, and what it does with them. [t]: {id,type,name,year}. */
var OPS={
 // One press in, one press out.
 checkout:{ids:[ID.basket],go:function(w,t,on){if(on)w.on(ID.basket,entry(t));else w.off(ID.basket,t.id);}},
 // Into Next watch: it's decided, so it leaves Checkout.
 next:{ids:[ID.next,ID.basket],go:function(w,t,on){if(on){w.on(ID.next,entry(t));w.off(ID.basket,t.id);}else w.off(ID.next,t.id);}},
 pin:{ids:[ID.pinned],go:function(w,t,on){if(on)w.on(ID.pinned,plain(t));else w.off(ID.pinned,t.id);}},
 // Off the library, a title part-way through stays in your history (Continue watching).
 favourite:{title:true,ids:[],go:function(w,t,on){w.title(t,function(r){r.removed=!on;r.temp=!on&&Number(r.state.timeOffset)>0;});}},
 uncontinue:{title:true,ids:[],go:function(w,t){w.title(t,function(r){r.state.timeOffset=0;});}},
 // A stream, or stop waiting for one (or for a better one, or for a film to come out).
 stream:{ids:[ID.waiting,ID.basket,ID.following],go:function(w,t,on){
  if(on){w.list(ID.waiting,function(a){var e=entry(t);e.ready=0;return without(a,t.id).concat([e]);});w.off(ID.basket,t.id);return;}
  w.off(ID.waiting,t.id);w.film=t.id;}},
 // A show: 'episodes', 'seasons', or '' to stop (it stays stopped however much you watch).
 follow:{ids:[ID.following,ID.waiting],go:function(w,t,mode,now){
  w.off(ID.waiting,t.id);
  w.follow(function(o){var was=o.follow.filter(function(e){return e&&e.id===t.id;})[0];
   if(!mode){o.follow=without(o.follow,t.id);if(o.unfollow.indexOf(t.id)<0)o.unfollow.push(t.id);return;}
   o.unfollow=o.unfollow.filter(function(x){return x!==t.id;});var e=was?copy(was):{id:t.id};e.name=t.name;e.mode=mode;if(!(e.since>0))e.since=now;
   if(was)o.follow=o.follow.map(function(x){return x&&x.id===t.id?e:x;});else o.follow.push(e);});}},
 // [value]: {list, on}
 list:{ids:function(v){return [ID.lists,titles(v.list)];},go:function(w,t,v,now,recs){if(!has(read(recs[ID.lists],[]),v.list))throw Error('That list isn\'t on your account any more.');if(v.on)w.on(titles(v.list),entry(t));else w.off(titles(v.list),t.id);}},
 // A spot saved in a film or episode (Moments.kt). [value]: {video, at (ms), day}, or {video, clear}.
 moment:{ids:[ID.moments],go:function(w,t,v){w.list(ID.moments,function(a){
  function near(e){var i=e&&typeof e.id==='string'?e.id.lastIndexOf('@'):-1;return i>0&&e.id.slice(0,i)===v.video&&(v.clear||Math.abs(Number(e.id.slice(i+1))-v.at)<5000);}
  var b=a.filter(function(e){return !near(e);});if(v.clear)return b.length===a.length?a:b;b.push({id:v.video+'@'+Math.round(v.at),type:'',name:t.name,year:v.day});return b.slice(-400);});}},
 // One of your shared switches; everything else in that record (private keys too) is left as it is.
 setting:{ids:[ID.settings],go:function(w,t,v,now,recs){
  var good=v.key==='profileName'?typeof v.on==='string'&&!!v.on.trim()&&v.on.length<=40:v.key==='subLang'?typeof v.on==='number'&&v.on%1===0&&v.on>=0&&v.on<14:['autoFollow','hideWatched'].indexOf(v.key)>=0&&typeof v.on==='boolean';if(!good)throw Error('That setting can\'t be changed here.');if(!recs[ID.settings])throw Error('Your settings aren\'t on your account yet: open Stremonino on your phone once.');
  var o=read(recs[ID.settings],{});if(o[v.key]===v.on&&v.key!=='profileName')return;o[v.key]=v.on;if(v.key==='profileName')o.profileNameAt=now;o.updated=now;w.out.push(write(recs[ID.settings],ID.settings,o,new Date(now).toISOString()));}},
 // One playlist at a time; who it's for is kept.
 playlist:{ids:[ID.tiers],go:function(w,t,tier){w.list(ID.tiers,function(a){var was=a.filter(function(e){return e&&e.id===t.id;})[0];if(!tier)return was?without(a,t.id):a;var e=entry(t);e.year=tier;if(was&&was.show)e.show=was.show;return without(a,t.id).concat([e]);});}}
};
function known(op,t,value){var o=OPS[op];if(!o)throw Error('Unknown change');var ids=typeof o.ids==='function'?o.ids(value):o.ids;return o.title?ids.concat([t.id]):ids.slice();}
function make(op,t,value,recs,now){
 if(!t||typeof t.id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._:~-]{0,199}$/.test(t.id)||typeof t.name!=='string'||!t.name||['movie','series'].indexOf(t.type)<0)throw Error('This title can\'t be saved.');
 var w=work(recs,now);OPS[op].go(w,t,value,now,recs);
 if(w.film&&recs[ID.following]&&has(read(recs[ID.following],{}).films||[],w.film))w.follow(function(o){o.films=without(o.films,w.film);});
 return w.out;
}
window.StremoninoChanges={ids:known,make:make};
}());
