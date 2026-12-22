(function(){
'use strict';
// What you watch here, carried to your account, so your phone and stick can go on from there.
// Everything saved on this TV and not yet on the account is sent: when you leave the player, every
// couple of minutes while it plays, and when the app opens (for a TV switched off mid-film).
var SUFFIX=window.StremoninoSuffix||'',ON='stremonino-web-autosync-v1'+SUFFIX,KEY='stremonino-web-carry-v1'+SUFFIX,account=window.StremoninoAccount,media=window.StremoninoMedia;
var on=true,data={since:Date.now()-12*3600000,done:{}},rich=Object.create(null),running=false,timer=null,tries=0,told=false,tell=false;
try{on=localStorage.getItem(ON)!=='0';var was=JSON.parse(localStorage.getItem(KEY)||'null');if(was&&was.since>0&&was.done)data=was;}catch(e){}
function keep(){try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){}}
keep();
function waiting(){return media.raw().filter(function(h){var c=h.context;return !h.nextUp&&!c.demo&&c.metaId&&(c.type==='movie'||c.type==='series')&&h.updated>data.since&&!(data.done[c.id]>=h.updated);}).sort(function(a,b){return a.updated-b.updated;});}
function settle(h){data.done[h.context.id]=h.updated;var ids=Object.keys(data.done);if(ids.length>300)ids.sort(function(a,b){return data.done[a]-data.done[b];}).slice(0,100).forEach(function(k){data.since=Math.max(data.since,data.done[k]);delete data.done[k];});keep();}
function later(ms){clearTimeout(timer);timer=setTimeout(flush,ms);}
function say(t){if(window.StremoninoTitle)window.StremoninoTitle.say(t);}
/** A finished episode needs its show's episode list, to mark it watched and line up the next. */
function context(h,done){
 var c=h.context;if(rich[c.id])return done(rich[c.id]);if(c.type==='movie'||!h.completed)return done(c);
 window.StremoninoApp.full({id:c.metaId,type:c.type,name:c.title},function(m,bad){
  if(bad||!m.videos||!m.videos.length)return done(null);var v=m.videos.slice().sort(function(a,b){return a.season-b.season||a.episode-b.episode||String(a.released).localeCompare(String(b.released));}),ids=v.map(function(x){return x.id;}).filter(function(id,i,a){return a.indexOf(id)===i;}),i=ids.indexOf(c.id);
  if(i<0)return done(null);done({id:c.id,metaId:c.metaId,type:c.type,title:c.title,videoIds:ids,nextId:ids[i+1]||null});});
}
function flush(){
 if(running||!on||!account.state().connected)return;var list=waiting(),h=list[0];if(!h){tries=0;tell=false;return;}
 if(account.state().busy||window.StremoninoCatalogue.libraryState()!=='ready'){later(1500);return;}
 running=true;context(h,function(c){
  function end(err){
   running=false;
   if(!err||/Account playback is newer/.test(err)){settle(h);tries=0;told=false;if(!err&&tell)say('Saved to your account: carry on from any device');tell=false;later(50);return;}
   if(/busy|Wait for/i.test(err)){later(1500);return;}
   if(++tries>=3&&!told){told=true;say('Your place isn\'t on your account yet: '+err);}later(tries<3?5000:60000);
  }
  if(!c)return end('episode list unavailable');account.libraryChange(c,'progress',h,end);});
}
/** The player's own details for what's playing (its episode list, what's next). */
function playing(ctx){if(ctx&&!ctx.demo)rich[ctx.id]=ctx;}
function left(ctx){playing(ctx);tell=true;tries=0;flush();}
function set(v){on=!!v;try{localStorage.setItem(ON,on?'1':'0');}catch(e){}if(on)flush();}
/** Signing out: what's still here isn't the next account's. */
function forget(){data={since:Date.now(),done:{}};rich=Object.create(null);clearTimeout(timer);keep();}
setInterval(flush,120000);
window.StremoninoCarry={flush:flush,left:left,playing:playing,on:function(){return on;},set:set,forget:forget,waiting:function(){return waiting().length;}};
}());
