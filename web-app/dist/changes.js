(function(){
'use strict';
// Changes to the Basket's account records, as the shared core makes them (Queue.kt, CheckOut.kt,
// Pinned.kt, Following.kt, MyLists.kt, Tiers.kt). Pure: given the records as the account has them
// NOW, returns the ones to send. Anything it can't read safely throws, and then nothing is sent.
var P='stremiolite:',ID={basket:P+'basket',next:P+'next',waiting:P+'waiting',following:P+'following',pinned:P+'pinned',lists:P+'mylists',tiers:P+'tiers',moments:P+'moments',settings:P+'settings',order:P+'listorder',shared:P+'sharedlists'};
function titles(list){return P+'mylist:'+list;}
function copy(o){return JSON.parse(JSON.stringify(o));}
function fresh(id,type,name,now){return {_id:id,name:name,type:type,poster:'',posterShape:'poster',removed:true,temp:true,_ctime:now,_mtime:now,state:{lastWatched:now,timeWatched:0,timeOffset:0,overallTimeWatched:0,timesWatched:0,flaggedWatched:0,duration:0,video_id:null,watched:null,noNotif:false},behaviorHints:{defaultVideoId:null,featuredVideoId:null,hasScheduledVideos:false}};}
function read(rec,empty){if(!rec)return empty;var v;try{v=JSON.parse(rec.name);}catch(e){v=undefined;}if(!v||typeof v!=='object'||Array.isArray(v)!==Array.isArray(empty))throw Error('Couldn\'t read that list, so nothing was changed.');return v;}
function write(rec,id,body,now){var r=rec?copy(rec):fresh(id,'other','[]',now);r.name=JSON.stringify(body);r.removed=true;r.temp=false;r._mtime=now;return r;}
function without(a,id){return a.filter(function(e){return !(e&&e.id===id);});}
function named(n){n=String(n||'').trim().slice(0,40);if(!n)throw Error('A list needs a name.');return n;}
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
  var good=v.key==='profileName'?typeof v.on==='string'&&!!v.on.trim()&&v.on.length<=40:v.key==='subLang'?typeof v.on==='number'&&v.on%1===0&&v.on>=0&&v.on<14:['autoFollow','hideWatched','hideSpoilers'].indexOf(v.key)>=0&&typeof v.on==='boolean';if(!good)throw Error('That setting can\'t be changed here.');if(!recs[ID.settings])throw Error('Your settings aren\'t on your account yet: open Stremonino on your phone once.');
  var o=read(recs[ID.settings],{});if(o[v.key]===v.on&&v.key!=='profileName')return;o[v.key]=v.on;if(v.key==='profileName')o.profileNameAt=now;o.updated=now;w.out.push(write(recs[ID.settings],ID.settings,o,new Date(now).toISOString()));}},
 // The rating filter: what's given of {min, where, mode} (RowRating.kt).
 rating:{ids:[ID.settings],go:function(w,t,v,now,recs){
  var o=read(recs[ID.settings],{});if(v.min!==undefined&&!/^\d(\.\d)?$/.test(v.min)||v.where!==undefined&&!/^[a-z,]{1,40}$/.test(v.where)||v.mode!==undefined&&['hide','sort'].indexOf(v.mode)<0)throw Error('That can\'t be changed here.');
  if(v.min!==undefined)o['rating.min']=v.min;if(v.where!==undefined)o['rating.where']=v.where;if(v.mode!==undefined)o['rating.all']=v.mode;o.updated=now;w.out.push(write(recs[ID.settings],ID.settings,o,new Date(now).toISOString()));}},
 // Your own lists (MyLists.kt): made, renamed or given hours, deleted; a title moved; and their places in the Basket.
 listMake:{ids:[ID.lists],go:function(w,t,v){if(!/^[a-z0-9]{4,20}$/.test(v.id))throw Error('That list can\'t be made.');w.list(ID.lists,function(a){return a.concat([{id:v.id,type:'list',name:named(v.name),year:''}]);});}},
 listChange:{ids:[ID.lists],go:function(w,t,v){w.list(ID.lists,function(a){if(!has(a,v.id))throw Error('That list isn\'t on your account any more.');var on=v.from>=0&&v.from<24&&v.to>=0&&v.to<=24&&v.from!==v.to;return a.map(function(e){if(!e||e.id!==v.id)return e;var b=copy(e);b.name=named(v.name);b.year=on?v.from+'-'+v.to:'';return b;});});}},
 listDelete:{ids:function(v){return [ID.lists,titles(v.id)];},go:function(w,t,v,now,recs){if(recs[titles(v.id)])w.list(titles(v.id),function(a){return a.length?[]:a;});w.off(ID.lists,v.id);}},
 listMove:{ids:function(v){return [titles(v.list)];},go:function(w,t,v){w.list(titles(v.list),function(a){var i=-1;a.forEach(function(e,n){if(e&&e.id===v.title)i=n;});var to=i+v.by;if(i<0||to<0||to>=a.length)return a;var b=a.slice();b.splice(to,0,b.splice(i,1)[0]);return b;});}},
 listPlace:{ids:[ID.order],go:function(w,t,v){w.list(ID.order,function(a){
  var off=a.filter(function(e){return e&&e.type==='hidden';}).map(function(e){return e.id;}),first=a.map(function(e){return e.id;}).filter(function(k){return v.keys.indexOf(k)>=0;}),all=first.concat(v.keys.filter(function(k){return first.indexOf(k)<0;})),i=all.indexOf(v.key),j=i+(v.by||0);if(i<0)return a;
  if(v.by&&j>=0&&j<all.length){all[i]=all[j];all[j]=v.key;}if(v.hide!==undefined){off=off.filter(function(k){return k!==v.key;});if(v.hide)off.push(v.key);}
  return all.map(function(k){return {id:k,type:off.indexOf(k)>=0?'hidden':'',name:'',year:''};});});}},
 // Which shared lists you're in (SharedLists.kt).
 sharedKeep:{ids:[ID.shared],go:function(w,t,m){if(!m.list||!m.token)throw Error('That list can\'t be kept.');w.list(ID.shared,function(a){return a.filter(function(x){return !(x&&x.list===m.list);}).concat([{list:m.list,member:m.member,token:m.token,name:m.name,me:m.me}]);});}},
 sharedForget:{ids:[ID.shared],go:function(w,t,v){w.list(ID.shared,function(a){var b=a.filter(function(x){return !(x&&x.list===v.list);});return b.length===a.length?a:b;});}},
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
