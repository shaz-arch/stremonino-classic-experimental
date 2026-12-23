(function(){
'use strict';
// Your Basket, read from the Stremio account by the shared core's rules (Queue.kt, WaitingList.kt,
// Following.kt, NextStatus.kt, MyLists.kt, Tiers.kt). READ ONLY: nothing here writes or sends.
var KEEP=6*3600000,DAY=86400000;
var hidden=Object.create(null),infos=[],byId=Object.create(null),ready=false,version=0,shows=Object.create(null);
var TYPES={movie:1,series:1};
function num(v){v=Number(v);return isFinite(v)?v:0;}
function text(v,n){return typeof v==='string'?v.slice(0,n||200):'';}
function time(v){var t=Date.parse(v||'');return isFinite(t)?t:0;}
function two(n){return (n<10?'0':'')+n;}
function json(s){try{return JSON.parse(s);}catch(e){return null;}}
/** A hidden record's contents: they're kept as JSON text in its name. */
function body(id){var r=hidden[id];return r?json(r.name):null;}
/** [twice]: a title there twice stays twice (Waiting: its last entry is the one that counts, as in the core). */
function entries(id,twice){var a=body(id),seen=Object.create(null);if(!Array.isArray(a))return [];return a.filter(function(e){if(!e||typeof e.id!=='string'||!e.id||seen[e.id]&&!twice)return false;seen[e.id]=true;return true;}).map(function(e){return {id:e.id,type:text(e.type,20),name:text(e.name),year:text(String(e.year===undefined||e.year===null?'':e.year),40),show:text(e.show),ready:num(e.ready),better:e.better===true,have:text(e.have),found:text(e.found)};});}
function info(r){
 var s=r.state&&typeof r.state==='object'?r.state:{},type=r.type,offset=num(s.timeOffset),video=typeof s.video_id==='string'&&s.video_id&&s.video_id!=='null'?s.video_id:r._id;
 return {id:r._id,type:type,name:text(r.name),poster:text(r.poster,600),removed:!!r.removed,temp:!!r.temp,offset:offset,duration:num(s.duration),videoId:video,updated:time(s.lastWatched)||time(r._mtime),added:time(r._ctime),
 inLibrary:!r.removed&&!r.temp,continuing:(!r.removed||!!r.temp)&&offset>0,
 filmWatched:type==='movie'&&(num(s.flaggedWatched)===1||num(s.timesWatched)>0),
 anyWatched:num(s.timesWatched)>0||!!(s.watched&&s.watched!=='null')};
}
function set(records){
 hidden=Object.create(null);infos=[];byId=Object.create(null);ready=Array.isArray(records);version++;
 if(!ready)return;
 records.forEach(function(r){if(!r||typeof r._id!=='string')return;if(r._id.indexOf('stremiolite:')===0){hidden[r._id]=r;return;}if(TYPES[r.type]!==1||typeof r.name!=='string')return;var i=info(r);infos.push(i);byId[i.id]=i;});
}
function update(r){if(!ready||!r||TYPES[r.type]!==1)return;var i=info(r);infos=infos.filter(function(x){return x.id!==i.id;});infos.push(i);byId[i.id]=i;version++;}
/** Records just read or saved, taken in without fetching everything again. */
function absorb(recs){if(!ready)return;recs.forEach(function(r){if(r&&typeof r._id==='string'&&r._id.indexOf('stremiolite:')===0)hidden[r._id]=r;else update(r);});version++;}
/** Only your settings and saved moments are kept while a film plays. */
function slim(){last=null;lastFor='';var keep=Object.create(null);['stremiolite:settings','stremiolite:moments'].forEach(function(k){if(hidden[k])keep[k]=hidden[k];});hidden=keep;infos=[];byId=Object.create(null);shows=Object.create(null);version++;}
function known(id){return !!hidden[id]||!!byId[id];}
/** Where one title sits: what the title page's buttons say. */
function title(id,type,now){
 now=now||Date.now();function has(rec){return entries('stremiolite:'+rec).some(function(e){return e.id===id;});}
 var i=byId[id],w=entries('stremiolite:waiting').filter(function(e){return e.id===id;})[0],c=choices(),mode='';
 if(type==='series')followed(infos).forEach(function(f){if(f.id===id)mode=f.mode;});
 var film=c.films.filter(function(f){return f.id===id;})[0],tier=entries('stremiolite:tiers').filter(function(e){return e.id===id;})[0];
 return {next:has('next'),checkout:has('basket'),pinned:has('pinned'),favourite:!!(i&&i.inLibrary),wait:w?{better:w.better,ready:w.ready,have:w.have}:null,film:film?text(film.note)||'not out yet':'',mode:mode,
 lists:entries('stremiolite:mylists').map(function(l){return {id:l.id,name:l.name,on:has('mylist:'+l.id)};}),tier:tier?tier.year:'',info:i||null,checks:checks(now)};
}
function clear(){set(null);shows=Object.create(null);}
/** What was played on this TV since the account last heard about it, laid over the account's own. */
function merged(local){
 var out=Object.create(null);infos.forEach(function(i){out[i.id]=i;});
 (local||[]).slice().sort(function(a,b){return (a.updated||0)-(b.updated||0);}).forEach(function(h){
  var c=h&&h.context,id=c&&(c.metaId||c.id);if(!id||c.demo||TYPES[c.type]!==1)return;var was=out[id];
  if(was&&was.updated>=(h.updated||0))return;
  if(h.completed&&c.type==='series')return; // the next episode's own entry follows
  var n={};if(was)Object.keys(was).forEach(function(k){n[k]=was[k];});else{n={id:id,type:c.type,name:text(c.title),poster:'',added:0,inLibrary:false,filmWatched:false,anyWatched:false};}
  n.updated=h.updated||0;n.videoId=c.id;n.duration=num(h.duration)*1000;n.offset=h.completed?0:h.nextUp?1:Math.max(1,Math.round(num(h.position)*1000));n.continuing=n.offset>0;if(h.completed)n.filmWatched=true;out[id]=n;
 });
 return out;
}
function label(video){var p=String(video||'').split(':');if(p.length<3)return '';var s=parseInt(p[p.length-2],10),e=parseInt(p[p.length-1],10);return isNaN(s)||isNaN(e)?'':'S'+two(s)+'E'+two(e);}
function clock(ms){var s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?h+':'+two(m)+':'+two(x):m+':'+two(x);}
function left(i){if(!(i.duration>0&&i.offset>1))return '';var m=Math.floor(Math.max(0,i.duration-i.offset)/60000);return (m>=60?Math.floor(m/60)+'h '+m%60+'m':m+'m')+' left';}
function continueLine(i){var ep=label(i.videoId);if(i.offset===1)return ep?'Next: '+ep:'Next episode';return i.duration>0&&i.offset>0?(ep?ep+' · ':'')+clock(Math.max(0,i.duration-i.offset))+' left':ep;}
/** The stream checks your phone and stick keep on the account (each good for six hours). */
function checks(now){
 var o=body('stremiolite:checks'),out=Object.create(null);if(!o||typeof o!=='object')return out;
 Object.keys(o).forEach(function(id){var e=o[id];if(!e||now-num(e.at)>=KEEP||['READY','SOON','WAITING'].indexOf(e.g)<0)return;var n=num(e.n),best=text(e.b);out[id]={group:e.g,detail:text(e.d),key:num(e.k),found:n>0?n+' stream'+(n===1?'':'s')+(best?' · best '+best:''):'',best:best,at:num(e.at)};});
 return out;
}
function choices(){var o=body('stremiolite:following');o=o&&typeof o==='object'&&!Array.isArray(o)?o:{};function list(k){return Array.isArray(o[k])?o[k]:[];}
 return {follow:list('follow').filter(function(x){return x&&x.id;}),unfollow:list('unfollow'),films:list('films').filter(function(x){return x&&x.id;})};}
/** Every show you follow: favourites, ones chosen on purpose, started ones if that's switched on; minus stopped. */
function followed(all){
 var c=choices(),set=body('stremiolite:settings'),auto=!!(set&&set.autoFollow===true),stop=Object.create(null),seen=Object.create(null),out=[];c.unfollow.forEach(function(id){stop[id]=true;});
 function add(id,name,mode){if(stop[id]||seen[id])return;seen[id]=true;out.push({id:id,name:text(name),mode:mode});}
 var modes=Object.create(null);c.follow.forEach(function(f){modes[f.id]=f.mode==='seasons'?'seasons':'episodes';});
 var list=all.filter(function(i){return i.type==='series';}).sort(function(a,b){return b.updated-a.updated;});
 if(auto)list.forEach(function(i){if(i.anyWatched||i.offset>0||i.videoId!==i.id)add(i.id,i.name,modes[i.id]||'seasons');});
 list.forEach(function(i){if(i.inLibrary)add(i.id,i.name,modes[i.id]||'seasons');});
 c.follow.forEach(function(f){add(f.id,f.name,modes[f.id]);});
 return out;
}
var MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],WEEK=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function dayKey(d){return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());}
function dayName(day,now){var t=new Date(now);if(day===dayKey(t))return 'Today';t.setDate(t.getDate()+1);if(day===dayKey(t))return 'Tomorrow';var p=day.split('-'),d=new Date(Number(p[0]),Number(p[1])-1,Number(p[2]));return WEEK[d.getDay()]+' '+d.getDate()+' '+MONTHS[d.getMonth()];}
/** A date in a line ("out 17 Dec 2026", "Netflix 23 Dec"), as yyyy-mm-dd, or ''. */
function lineDay(line,now){
 var m=/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?: (\d{4}))?/.exec(line||'');if(!m)return '';
 var n=new Date(now),y=m[3]?Number(m[3]):n.getFullYear(),d=new Date(y,MONTHS.indexOf(m[2]),Number(m[1]));if(!m[3]&&d.getTime()<now-60*DAY)d.setFullYear(y+1);return dayKey(d);
}
/** Keeps a show's episode dates (from its page), for the calendar and "next episode" lines. */
function keepShow(id,meta,now){
 if(!meta||!Array.isArray(meta.videos)){shows[id]={at:now,failed:true,eps:[],ended:false};version++;return shows[id];}
 var from=dayKey(new Date(now-45*DAY)),today=dayKey(new Date(now)),seen=Object.create(null);
 var eps=meta.videos.map(function(v){return v&&{id:text(v.id),s:num(v.season),e:num(v.episode===undefined?v.number:v.episode),day:text(v.released||v.firstAired,10),title:text(v.title||v.name,120)};}).filter(function(v){if(!v||!v.id||v.s<1||v.day.length!==10||v.day<from||seen[v.id])return false;seen[v.id]=true;return true;}).sort(function(a,b){return a.day<b.day?-1:a.day>b.day?1:a.s-b.s||a.e-b.e;});
 var old=eps.filter(function(v){return v.day<=today;}).slice(-40),next=eps.filter(function(v){return v.day>today;}).slice(0,40);
 shows[id]={at:now,eps:old.concat(next),ended:/^ended$/i.test(meta.status||'')&&!next.length};version++;return shows[id];
}
function showDates(id,value){if(value){shows[id]=value;version++;}return shows[id]||null;}
function nextEpisode(id,now){var s=shows[id],today=dayKey(new Date(now));return s?s.eps.filter(function(v){return v.day>today;})[0]||null:null;}
function item(id,type,name,year,line,title,extra){var o={id:id,type:type,name:name,year:year||'',line:line||'',titleId:title||id};if(extra)Object.keys(extra).forEach(function(k){o[k]=extra[k];});return o;}
function clockHour(h){h=(h%24+24)%24;return h===0?'midnight':h===12?'noon':h<12?h+'am':h-12+'pm';}
/** Everything the Basket shows. [local]: this TV's own playback history. */
/** The whole Basket put together, once: the screens all ask for it, and a big library is a lot to go through each time. */
var last=null,lastFor='';
function read(local,now){
 now=now||Date.now();var l=local||[],n=0;l.forEach(function(h){n+=(h.updated||0)%1e9;});var s=window.StremoninoShared,k=[version,s&&s.stamp?s.stamp():0,l.length,n,Math.floor(now/60000)].join('|');
 if(k!==lastFor){last=null;last=gather(local,now);lastFor=k;}return last;
}
function gather(local,now){
 now=now||Date.now();var map=merged(local),all=Object.keys(map).map(function(k){return map[k];}),st=checks(now);
 var going=all.filter(function(i){return i.continuing;}).sort(function(a,b){return b.updated-a.updated;}),cont=Object.create(null),seen=Object.create(null);
 going.forEach(function(i){cont[i.id]=true;});all.forEach(function(i){if(i.filmWatched)seen[i.id]=true;});
 var waiting=entries('stremiolite:waiting',true).filter(function(e){var i=map[e.id],played=i?i.updated:0,on=cont[e.id]||seen[e.id];return !(e.better?e.ready>0&&on&&played>e.ready:on);});
 var next=entries('stremiolite:next').filter(function(e){if(e.id.indexOf(':')>=0){var p=e.id.split(':'),show=map[p.slice(0,-2).join(':')];return !(show&&show.videoId===e.id&&show.offset>1);}return !cont[e.id]&&!seen[e.id];});
 var lined=Object.create(null);next.forEach(function(e){lined[e.id]=true;});
 var waits=Object.create(null);waiting.forEach(function(e){waits[e.id]=e;});
 // Each title's one mark, the first that applies (Marks.kt).
 var marks=Object.create(null),decide=Object.create(null);entries('stremiolite:basket').forEach(function(e){decide[e.id]=true;});
 function mark(id){if(marks[id])return;var w=waits[id],i=map[id];marks[id]=seen[id]?'watched':cont[id]?'continue':lined[id]?'next':w&&w.ready>0?'ready':w&&w.better?'better':w?'waiting':decide[id]?'checkout':i&&i.inLibrary?'favourite':'';}
 Object.keys(map).concat(Object.keys(waits),Object.keys(lined),Object.keys(decide)).forEach(mark);
 /** What Waiting says comes first, unless it has since found one (NextStatus.effective). */
 function effective(id){if(id.indexOf(':')>=0)return {group:'READY',detail:'new episode'};var s=st[id],w=waits[id];if(!w)return s||null;if(w.ready>0)return {group:'READY',detail:w.better?'better version found':'ready'};if(s&&s.group==='SOON')return s;if(w.better&&s&&s.group==='READY')return {group:'READY',detail:'ready · watching for better'};return {group:'WAITING',detail:w.better?'waiting for a better version':'no streams yet'};}
 var out={};
 out.CONTINUE=going.map(function(i){
  var s=st[i.type==='movie'?i.id:i.videoId],line=continueLine(i),state=!s?'':s.group==='READY'?'✓ plays'+(s.best?' · '+s.best:''):'✗ doesn\'t play now: '+s.detail;
  return item(i.id,i.type,i.name,'',[line,state].filter(Boolean).join(' · '),i.id,{badge:left(i)||(i.offset===1?label(i.videoId):''),loud:!!left(i),dead:!!s&&s.group!=='READY',plays:!!s&&s.group==='READY',progress:i.duration>0&&i.offset>1?Math.min(1,i.offset/i.duration):0,video:i.type==='series'?i.videoId:'',day:''});
 });
 var nextSeen=Object.create(null);
 out.NEXT=next.filter(function(e){var k=e.show||e.id;if(nextSeen[k])return false;nextSeen[k]=true;return true;}).map(function(e){var s=effective(e.id),plays=!!s&&s.group==='READY';return item(e.id,e.show?'series':e.type,e.name,e.year,s?s.detail:'lined up',e.show||e.id,{badge:plays?'plays':'',loud:plays,plays:plays,video:e.show?e.id:''});});
 function once(){var got=Object.create(null);return function(e){if(got[e.id])return false;got[e.id]=true;return true;};}
 out.READY=waiting.filter(function(e){return e.ready>0&&!lined[e.id];}).sort(function(a,b){return b.ready-a.ready;}).filter(once()).map(function(e){return item(e.id,e.type,e.name,e.year,(e.better?'◇ better version found':'✓ a stream turned up')+(e.found?': '+e.found:''),e.id,{badge:'plays',loud:true,plays:true});});
 out.CHECKOUT=entries('stremiolite:basket').map(function(e){var s=st[e.id];return item(e.id,e.type,e.name,e.year,s?(s.group==='READY'?s.found||s.detail:s.detail):'not checked lately',e.id,{badge:s?(s.group==='READY'?'plays':s.group==='SOON'&&lineDay(s.detail,now)?short(s.detail):'no stream yet'):'',loud:!!s&&s.group==='READY',plays:!!s&&s.group==='READY',known:!!s});});
 function short(line){var m=/out (\d{1,2} \w{3})/.exec(line);if(m)return 'out '+m[1];m=/(S\d+E\d+)\s+(?:\w{3}\s+(\d{1,2} \w{3})|(Today|Tomorrow))/.exec(line);if(m)return m[1]+' · '+(m[2]||m[3]);return line.split(' · ')[0].slice(0,16);}
 var c=choices(),notes=Object.create(null);c.films.forEach(function(f){notes[f.id]=f;});
 var open=waiting.filter(function(e){return !e.ready;}).filter(once()),openIds=Object.create(null);open.forEach(function(e){openIds[e.id]=true;});
 function film(id,type,name,year,line){return item(id,type,name,year,line,id,{badge:short(line),day:lineDay(line,now)});}
 out.STREAMS=open.filter(function(e){return !e.better;}).map(function(e){return film(e.id,e.type,e.name,e.year,notes[e.id]&&text(notes[e.id].note)||'no stream yet');}).concat(c.films.filter(function(f){return !openIds[f.id];}).map(function(f){return film(f.id,'movie',text(f.name),text(f.year,10),text(f.note)||'not out yet');}));
 out.BETTER=open.filter(function(e){return e.better;}).map(function(e){return item(e.id,e.type,e.name,e.year,'have: '+(e.have||'what\'s out now'),e.id,{badge:('have: '+(e.have||'')).slice(0,18)});});
 var follow=followed(all);out.EPISODES=[];out.SEASONS=[];
 follow.forEach(function(f){var s=shows[f.id];if(s&&s.ended)return;var n=nextEpisode(f.id,now),line=n?'S'+two(n.s)+'E'+two(n.e)+' '+dayName(n.day,now):s?'no date yet':'';(f.mode==='seasons'?out.SEASONS:out.EPISODES).push(item(f.id,'series',f.name,'',line,f.id,{badge:line&&n?short(line):'',day:n?n.day:''}));});
 function soon(a){return a.map(function(x,i){return [x,i];}).sort(function(a,b){var p=a[0].day||'9999',q=b[0].day||'9999';return p<q?-1:p>q?1:a[1]-b[1];}).map(function(x){return x[0];});}
 out.STREAMS=soon(out.STREAMS);out.SEASONS=soon(out.SEASONS);out.EPISODES=soon(out.EPISODES);
 function unique(list){var u=Object.create(null);return list.filter(function(i){if(u[i.titleId])return false;u[i.titleId]=true;return true;});}
 out.WAITING=unique(out.STREAMS.concat(out.BETTER,out.EPISODES,out.SEASONS));
 var parts=[['CONTINUE','Continue watching'],['NEXT','Next watch'],['READY','Ready'],['WAITING','Waiting'],['CHECKOUT','Checkout']];
 out.ALL=unique(parts.reduce(function(a,p){return a.concat(out[p[0]]);},[]));
 out.PINNED=entries('stremiolite:pinned').map(function(e){var where='',found=null;parts.some(function(p){var i=out[p[0]].filter(function(x){return x.titleId===e.id;})[0];if(!i)return false;found=i;where=p[1]+(i.line?' · '+i.line:'');return true;});return item(e.id,e.type,e.name,e.year,where||(seen[e.id]?'Watched':''),e.id,found?{badge:found.badge,loud:found.loud,progress:found.progress}:null);});
 out.WATCHED=all.filter(function(i){return i.filmWatched||i.type==='series'&&i.anyWatched;}).sort(function(a,b){return b.updated-a.updated;}).map(function(i){var d=i.updated?new Date(i.updated):null;return item(i.id,i.type,i.name,'',[i.type==='series'?label(i.videoId):'',d?d.getDate()+' '+MONTHS[d.getMonth()]+' '+d.getFullYear():''].filter(Boolean).join('   '),i.id);});
 out.FAVOURITES=all.filter(function(i){return i.inLibrary;}).sort(function(a,b){return Math.max(b.added,b.updated)-Math.max(a.added,a.updated);}).map(function(i){return item(i.id,i.type,i.name,'',i.type==='movie'?'Film':'Show',i.id);});
 // Kept at the front first, wherever they are.
 var front=entries('stremiolite:front').map(function(e){return e.id;});
 if(front.length)Object.keys(out).forEach(function(k){var a=out[k].filter(function(i){return front.indexOf(i.titleId)>=0;}).sort(function(x,y){return front.indexOf(x.titleId)-front.indexOf(y.titleId);});out[k]=a.concat(out[k].filter(function(i){return front.indexOf(i.titleId)<0;}));});
 // Your own lists, in your order, without the hidden ones; those in their hours are "now".
 var order=entries('stremiolite:listorder'),off=Object.create(null),place=Object.create(null);order.forEach(function(e,i){place[e.id]=i;if(e.type==='hidden')off[e.id]=true;});
 var hour=new Date(now).getHours();
 out.LISTS=entries('stremiolite:mylists').map(function(e,i){var h=e.year.split('-').map(function(x){return parseInt(x,10);}),a=h[0],b=h[1],timed=a>=0&&a<=23&&b>=0&&b<=24&&a!==b,key='p:'+e.id;return {key:key,id:e.id,name:e.name,hours:timed?clockHour(a)+'–'+clockHour(b):'',now:timed&&(a<b?hour>=a&&hour<b:hour>=a||hour<b),at:key in place?place[key]:1000+i,items:entries('stremiolite:mylist:'+e.id).map(function(t){return item(t.id,t.type,t.name,t.year,'',t.id);})};}).concat(memberships().map(function(m,i){var v=window.StremoninoShared&&window.StremoninoShared.view(m.list),key='s:'+m.list;
  return {key:key,shared:m.list,name:m.name,hours:'',now:false,at:key in place?place[key]:2000+i,items:(v?v.toWatch:[]).map(function(t){var n=t.votes?t.votes+(t.votes===1?' vote':' votes'):'';return item(t.title,t.type,t.name,t.year,['added by '+t.byName,n].filter(Boolean).join(' · '),t.title,{badge:n});})};})).filter(function(l){return !off[l.key]&&l.items.length;}).sort(function(a,b){return a.at-b.at;});
 // The playlists (On repeat, My thing, Big night); a title's playlist is kept in the year field.
 var tiers=entries('stremiolite:tiers');out.PLAYLISTS=[['staple','On repeat'],['speciality','My thing'],['main','Big night'],['taster','To try']].map(function(t){return {key:'t:'+t[0],name:t[1],hours:'',now:false,items:tiers.filter(function(e){return e.year===t[0];}).reverse().map(function(e){return item(e.id,e.type,e.name,'','',e.id);})};}).filter(function(l){return l.items.length;});
 var pins=Object.create(null);out.PINNED.forEach(function(i){pins[i.titleId]=true;});
 return {folders:out,pins:pins,marks:marks,calendar:calendar(follow,out.STREAMS,now),follow:follow,posters:function(id){return map[id]?map[id].poster:'';}};
}
/** What comes out on each day ("yyyy-mm-dd" to titles). */
function calendar(follow,films,now){
 var days=Object.create(null);function add(day,i){(days[day]=days[day]||[]).push(i);}
 follow.forEach(function(f){var s=shows[f.id];if(!s)return;s.eps.forEach(function(v){add(v.day,item(v.id,'series',f.name,'','S'+two(v.s)+'E'+two(v.e)+(v.e===1?' · new season':'')+(v.title&&!/^episode \d+$/i.test(v.title)?' · '+v.title:''),f.id,{video:v.id}));});});
 films.forEach(function(i){if(i.day)add(i.day,item(i.id,i.type,i.name,i.year,'Film · '+i.line,i.titleId));});
 return days;
}
/** The billboard: the first of each part, in the order you'd watch them. */
function billboard(f){
 var out=[],seen=Object.create(null);[['CONTINUE','CONTINUE WATCHING'],['NEXT','NEXT WATCH'],['READY','READY TO WATCH'],['WAITING','COMING BACK'],['CHECKOUT','IN CHECKOUT']].forEach(function(p){var i=f[p[0]][0];if(i&&!seen[i.titleId]){seen[i.titleId]=true;out.push({label:p[1],item:i});}});return out;
}
/** One of your keys, for the one service it's for. */
function key(name){var s=body('stremiolite:settings')||{};return ['tmdbKey','mdblistKey'].indexOf(name)>=0&&typeof s[name]==='string'?s[name].trim().slice(0,600):'';}
/** Which shared lists you're in (SharedLists.memberships). */
function memberships(){var a=body('stremiolite:sharedlists'),seen=Object.create(null);return (Array.isArray(a)?a:[]).filter(function(m){if(!m||typeof m.list!=='string'||!m.list||typeof m.token!=='string'||!m.token||seen[m.list])return false;return seen[m.list]=true;}).map(function(m){return {list:m.list,member:text(m.member),token:m.token,name:text(m.name,40),me:text(m.me,40)};});}
/** Your own lists, all of them, with what's on each. */
function lists(){return entries('stremiolite:mylists').map(function(e){var h=e.year.split('-').map(function(x){return parseInt(x,10);}),a=h[0]>=0?h[0]:-1,b=h[1]>=0?h[1]:-1;return {id:e.id,name:e.name,from:a,to:b,hours:a>=0&&a<=23&&b>=0&&b<=24&&a!==b?clockHour(a)+'–'+clockHour(b):'',titles:entries('stremiolite:mylist:'+e.id)};});}
/** Every list's key in your order, and which are hidden (MyLists.arranged). */
function listOrder(){var o=entries('stremiolite:listorder'),all=lists().map(function(l){return 'p:'+l.id;}).concat(memberships().map(function(m){return 's:'+m.list;})),first=o.map(function(e){return e.id;}).filter(function(k){return all.indexOf(k)>=0;});
 return {keys:first.concat(all.filter(function(k){return first.indexOf(k)<0;})),hidden:o.filter(function(e){return e.type==='hidden';}).map(function(e){return e.id;})};}
/** The shared settings the rows need, and only those (the record holds private keys too). */
function settings(){var s=body('stremiolite:settings')||{};return {layout:typeof s.layout==='string'?s.layout:'',hidden:Array.isArray(s.hiddenRows)?s.hiddenRows:[],hideWatched:s.hideWatched===true,autoFollow:s.autoFollow===true,hideSpoilers:s.hideSpoilers===true,rating:{min:text(s['rating.min'],10),where:text(s['rating.where'],60),mode:text(s['rating.all'],10)},ratings:{order:text(s.ratingsOrder,200),votes:s.ratingsVotes===true,percent:s.ratingsPercent===true},name:typeof s.profileName==='string'?s.profileName:'',nameAt:Number(s.profileNameAt)||0,subLang:typeof s.subLang==='number'&&s.subLang>=0?s.subLang:-1};}
/** Spots you saved in this film or episode: [{at (seconds), day}]. */
function moments(video){return entries('stremiolite:moments').map(function(e){var i=e.id.lastIndexOf('@');return {video:e.id.slice(0,i),at:Number(e.id.slice(i+1))/1000,day:e.year};}).filter(function(m){return m.video===video&&isFinite(m.at);}).sort(function(a,b){return a.at-b.at;});}
/** Each folder's status, as Modern words it. */
function status(k,f){
 var a=f[k]||[],n=a.length;function plural(c,w){return c+' '+w+(c===1?'':'s');}function count(fn){return a.filter(fn).length;}
 if(!n)return '';
 if(k==='CONTINUE'){var films=count(function(i){return i.type==='movie';}),dead=count(function(i){return i.dead;}),plays=count(function(i){return i.plays;});return [dead?dead+' don\'t play now':'',films?plural(films,'film'):'',n-films?plural(n-films,'show'):'',plays?plays+' play now':''].filter(Boolean).join(' · ');}
 if(k==='WAITING'){var s=count(function(i){return i.type==='series';});return [n-s?plural(n-s,'film'):'',s?plural(s,'show'):''].filter(Boolean).join(' · ');}
 if(k==='NEXT'){var r=count(function(i){return i.plays;});return r?r+' ready'+(n-r?' · '+(n-r)+' on the way':''):plural(n,'title');}
 if(k==='CHECKOUT'){var ok=count(function(i){return i.plays;}),known=count(function(i){return i.known;});return [ok?ok+' play now':'',known-ok?(known-ok)+' to wait for':'',n-known?(n-known)+' not checked lately':''].filter(Boolean).join(' · ');}
 return plural(n,'title');
}
window.StremoninoQueue={slim:slim,settings:settings,key:key,memberships:memberships,lists:lists,listOrder:listOrder,moments:moments,set:set,absorb:absorb,known:known,title:title,left:left,clock:clock,update:update,clear:clear,ready:function(){return ready;},version:function(){return version;},read:read,billboard:billboard,status:status,keepShow:keepShow,showDates:showDates,dayKey:dayKey,dayName:dayName};
}());
