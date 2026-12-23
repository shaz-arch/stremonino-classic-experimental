(function(){
'use strict';
var prefs={quality:'Auto',audio:'Auto',captions:'English',seek:'10',subSeen:''},providers=[],history=[],PREF='stremonino-web-prefs-v1'+(window.StremoninoSuffix||''),HIST='stremonino-web-progress-v1'+(window.StremoninoSuffix||'');
var lab='https://stremonino-vidaa-lab.foxyhamster32.chatgpt.site/media/';
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')||fallback;}catch(e){return fallback;}}
function write(key,data){try{localStorage.setItem(key,JSON.stringify(data));}catch(e){}}
var saved=read(PREF,{});Object.keys(prefs).forEach(function(k){if(typeof saved[k]==='string')prefs[k]=saved[k];});
history=read(HIST,[]);if(!Array.isArray(history))history=[];history=history.filter(function(x){return x&&x.context&&typeof x.context.id==='string'&&isFinite(x.position)&&isFinite(x.duration)&&x.position>=0&&x.duration>0;}).slice(0,200);
function validURL(raw){try{if(typeof raw!=='string'||raw.length>4096||!/^https:\/\//i.test(raw.trim()))return '';var a=document.createElement('a');a.href=raw.trim();if(a.protocol!=='https:'||!a.hostname||a.username||a.password)return '';return a.href;}catch(e){return '';}}
function str(s,n){return typeof s==='string'?s.slice(0,n||160):'';}
/** [ms]: how long it may take (10 seconds unless said). */
function getJSON(url,done,ms){var x=new XMLHttpRequest(),finished=false;function end(err,data){if(finished)return;finished=true;done(err,data);}try{x.open('GET',url,true);x.timeout=ms||10000;x.onload=function(){if(x.status<200||x.status>=300)return end('HTTP '+x.status);if(x.responseText.length>1500000)return end('Response too large');try{end(null,JSON.parse(x.responseText));}catch(e){end('Invalid JSON');}};x.onerror=function(){end('Network/CORS error');};x.ontimeout=function(){end('Timed out');};x.send();}catch(e){end('Request failed');}return x;}
function add(manifestURL,done){var url=validURL(manifestURL);if(!url||!/\/manifest\.json$/i.test(url)){done('Use a credential-free HTTPS URL ending in /manifest.json.');return;}if(providers.filter(function(p){return !p.account;}).length>=6){done('Maximum six providers. Remove one first.');return;}if(providers.some(function(p){return p.url===url;})){done('This provider is already connected.');return;}getJSON(url,function(err,m){if(err||!m||!Array.isArray(m.resources)){done(err||'Invalid provider manifest');return;}var supported=m.resources.some(function(r){return r==='stream'||r==='subtitles'||r&&['stream','subtitles'].indexOf(r.name)>=0;});if(!supported){done('Manifest does not advertise streams or subtitles.');return;}providers.push({url:url,base:url.slice(0,-'manifest.json'.length),name:str(m.name)||'Media provider',resources:m.resources,types:Array.isArray(m.types)?m.types:[],prefixes:Array.isArray(m.idPrefixes)?m.idPrefixes:[]});done(null);});}
// Imported descriptors are used as-is for the user's authorised HTTPS add-ons.
function syncAccountAddons(addons){var imported=[],skipped=0,duplicates=0,catalogOnly=0;
 addons.forEach(function(a){var m=a&&a.manifest,url=validURL(a&&a.transportUrl);if(!m||!Array.isArray(m.resources)){skipped++;return;}
 if(!m.resources.some(function(r){return r==='stream'||r==='subtitles'||r&&['stream','subtitles'].indexOf(r.name)>=0;})){catalogOnly++;return;}
 if(!url||!/\/manifest\.json$/i.test(url)||imported.length>=30){skipped++;return;}
 if(imported.some(function(p){return p.url===url;})||providers.some(function(p){return !p.account&&p.url===url;})){duplicates++;return;}
 imported.push({url:url,base:url.slice(0,-'manifest.json'.length),name:str(m.name)||'Account add-on',resources:m.resources,types:Array.isArray(m.types)?m.types:[],prefixes:Array.isArray(m.idPrefixes)?m.idPrefixes:[],account:true});
 });
 providers=providers.filter(function(p){return !p.account;}).concat(imported);
 return {imported:imported.length,catalogOnly:catalogOnly,skipped:skipped,duplicates:duplicates,total:addons.length};
}
function clearAccountAddons(){providers=providers.filter(function(p){return !p.account;});}
function supports(p,res,ctx){return p.resources.some(function(r){var name=typeof r==='string'?r:r&&r.name;if(name!==res)return false;var types=r&&Array.isArray(r.types)?r.types:p.types;var prefixes=r&&Array.isArray(r.idPrefixes)?r.idPrefixes:p.prefixes;return (!types.length||types.indexOf(ctx.type)>=0)&&(!prefixes.length||prefixes.some(function(pre){return typeof pre==='string'&&ctx.id.indexOf(pre)===0;}));});}
function subtitle(s,provider){var url=validURL(s&&s.url);return url?{url:url,lang:str(s.lang||s.language,20)||'und',label:str(s.lang||s.language,20)||'Unknown',provider:provider}:null;}
function stream(s,p){var url=validURL(s&&s.url);if(!url||s.externalUrl||s.infoHash||s.behaviorHints&&(s.behaviorHints.notWebReady||s.behaviorHints.proxyHeaders))return null;var name=str(s.name)||str(s.title)||'Direct stream',desc=str(s.description||s.title,400),B=window.StremoninoBest,said=B?B.parse(str(s.name,300),str(s.title,900),str(s.description,900),str(s.behaviorHints&&s.behaviorHints.filename,300),Number(s.behaviorHints&&s.behaviorHints.videoSize)||0):null;return {url:url,name:name,desc:desc,said:said,file:str(s.behaviorHints&&s.behaviorHints.filename,200),provider:p.name,bytes:Number(s.behaviorHints&&s.behaviorHints.videoSize)||0,group:str(s.behaviorHints&&s.behaviorHints.bingeGroup,100),quality:said?[0,480,720,1080,2160][said.rank]:(/2160p|4k/i.test(name+' '+desc)?2160:/1080p/i.test(name+' '+desc)?1080:/720p/i.test(name+' '+desc)?720:0),subtitles:(Array.isArray(s.subtitles)?s.subtitles:[]).map(function(t){return subtitle(t,p.name);}).filter(Boolean).slice(0,10)};}
function demoContext(index){return {id:'demo:chapter:'+index,type:'series',title:'Stremonino demo series',episode:'Chapter '+index+' · Synthetic test',metaId:'demo',demo:true,chapter:index,poster:'',next:index===1?2:null};}
// ── Asking for streams ─────────────────────────────────────────────────
// As the stick does it (StreamFetch.kt): AIOStreams first, the others only when it gives nothing or is slow; and
// a title that's open is asked about before you press play, so the answers are usually in by then.
var runs=[],FRESH=90000,SLOW=6000,SUBS=30000,DOWN=600000,downUntil=0; // subtitle add-ons that ask many sites can take over 20 seconds
function isMain(p){return /aio\s*streams/i.test(p.name);}
function playable(list){return window.StremoninoCore?window.StremoninoCore.rank(list,null).length>0:list.length>0;}
/** One round of asking. Its [out] fills as answers come: [streamsIn] once no add-on is still looking for streams. */
function ask(ctx){
 var run={key:ctx.type+'/'+ctx.id,from:providers,at:Date.now(),listeners:[],kept:false,done:false,requests:[]},left=0,looking=0,main=[],rest=[],slow=null,all=false;
 var out=run.out={streams:[],subtitles:[],errors:[],count:providers.length,matched:0,returned:0,unsupported:0,streamsIn:false};
 function tell(){run.done=!left;out.streamsIn=!looking&&(all||!rest.length);run.listeners.slice().forEach(function(l){if(run.done){drop(l);l.done(out);}else if(l.progress)l.progress(out);});}
 function drop(l){run.listeners=run.listeners.filter(function(x){return x!==l;});}
 run.drop=drop;run.stop=function(){clearTimeout(slow);run.stopped=true;run.requests.forEach(function(x){try{x.abort();}catch(e){}});runs=runs.filter(function(r){return r!==run;});};
 function send(p,res){
  left++;if(res==='stream')looking++;
  run.requests.push(getJSON(p.base+res+'/'+encodeURIComponent(ctx.type)+'/'+encodeURIComponent(ctx.id)+'.json',function(err,d){
   if(run.stopped)return;left--;if(res==='stream')looking--;
   if(err)out.errors.push(p.name+' · '+res+': '+err);
   else if(res==='stream'&&d&&Array.isArray(d.streams)){out.returned+=d.streams.length;d.streams.slice(0,80).forEach(function(s){var item=stream(s,p);if(item&&out.streams.length<80)out.streams.push(item);else if(!item)out.unsupported++;});}
   else if(res==='subtitles'&&d&&Array.isArray(d.subtitles)){d.subtitles.slice(0,30).forEach(function(s){var item=subtitle(s,p.name);if(item&&out.subtitles.length<30)out.subtitles.push(item);});}
   else out.errors.push(p.name+' · invalid '+res+' response');
   if(res==='stream'&&tiered&&isMain(p))downUntil=playable(out.streams)?0:Date.now()+DOWN;
   if(res==='stream'&&!looking&&!all&&rest.length){if(playable(out.streams)){rest=[];clearTimeout(slow);}else others();}
   tell();},res==='subtitles'?SUBS:0));
 }
 function others(){if(all)return;all=true;clearTimeout(slow);rest.forEach(function(p){send(p,'stream');});}
 providers.forEach(function(p){if(supports(p,'stream',ctx))(isMain(p)?main:rest).push(p);});out.matched=main.length+rest.length;
 // AIOStreams gave nothing a few minutes ago: straight to the others for now (StreamParse.mainDown).
 var tiered=main.length>0&&rest.length>0;if(!main.length||tiered&&Date.now()<downUntil){main=rest;rest=[];}main.forEach(function(p){send(p,'stream');});providers.forEach(function(p){if(supports(p,'subtitles',ctx))send(p,'subtitles');});
 if(rest.length)slow=setTimeout(others,SLOW);else all=true;if(!left)run.done=out.streamsIn=true;return run;
}
/** A round for this title that can still be trusted: under 90 seconds old, and not one that failed. */
function current(ctx){
 var k=ctx.type+'/'+ctx.id,r=runs.filter(function(x){return x.key===k&&x.from===providers&&Date.now()-x.at<FRESH;})[0];
 if(r&&(!r.done||r.out.streams.length&&!r.out.errors.some(function(e){return / · stream: /.test(e);})))return r;
 r=ask(ctx);runs=runs.filter(function(x){return x.key!==k;}).concat([r]).slice(-4);return r;
}
/** Asks early, before anyone presses play. [ready]: once the streams are in. */
function early(ctx,ready){if(!ctx||ctx.demo)return;var r=current(ctx),said=false;r.kept=true;function look(out){if(!said&&(out.streamsIn||r.done)){said=true;if(ready)ready(out);}}if(r.done)look(r.out);else{r.listeners.push({done:look,progress:look});look(r.out);}}
/** Just the streams, as soon as they're in (subtitles may take longer). */
function streams(ctx,done){var said=false;function look(out){if(!said){said=true;done(out);}}resolve(ctx,look,function(out){if(out.streamsIn)look(out);});}
function forget(ctx){runs=runs.filter(function(r){return r.key!==ctx.type+'/'+ctx.id;});}
/** [progress]: called after each add-on's answer, with what there is so far. */
function resolve(ctx,done,progress){if(ctx.demo){done({streams:[{url:lab+'advanced/long-avc.mp4',name:'720p · AAC',desc:'90 seconds · generated test pattern',provider:'Built-in demo',quality:720,subtitles:[],captions:'test-long.vtt'},{url:lab+'advanced/hls/index.m3u8',name:'720p · HLS',desc:'90 seconds · native HLS',provider:'Built-in demo',quality:720,subtitles:[],captions:'test-long.vtt'}],subtitles:[{url:'test-long.vtt',lang:'eng',label:'English demo',provider:'Built-in demo',local:true}],errors:[],count:1});return function(){};}
 var r=current(ctx),me={done:done,progress:progress};if(r.done){done(r.out);return function(){};}
 r.listeners.push(me);if(progress&&(r.out.streams.length||r.out.subtitles.length))progress(r.out);
 return function(){r.drop(me);if(!r.kept&&!r.listeners.length)r.stop();};
}
/** Your subtitle language follows your account: these are its numbers there (Languages.kt), so the order must stay the same. */
var SUBS=['Off','English','Urdu','Hindi','Punjabi','Arabic','French','Spanish','German','Italian','Portuguese','Polish','Turkish','Dutch'];
/** Changed on another device since this TV last looked: take it. A choice made only here (Any language) stays until then. */
function follow(){var q=window.StremoninoQueue,n=q&&q.settings&&q.ready()?q.settings().subLang:-1;if(n>=0&&SUBS[n]&&prefs.subSeen!==String(n)){prefs.subSeen=String(n);prefs.captions=SUBS[n];write(PREF,prefs);}}
function pref(k){if(k==='captions')follow();return prefs[k];}
function set(k,v){prefs[k]=v;write(PREF,prefs);}
function cycle(k){var values={quality:['Auto','Highest first','Lowest first'],audio:['Auto'].concat(window.StremoninoCore?window.StremoninoCore.languages:['English']),captions:['Off','First available'].concat(window.StremoninoCore?window.StremoninoCore.languages:['English']),seek:['10','30','60']}[k];prefs[k]=values[(values.indexOf(prefs[k])+1)%values.length];write(PREF,prefs);return prefs[k];}
function order(items){var list=items.slice();if(prefs.quality!=='Auto')list.sort(function(a,b){if(!a.quality&&!b.quality)return 0;if(!a.quality)return 1;if(!b.quality)return -1;return prefs.quality==='Lowest first'?a.quality-b.quality:b.quality-a.quality;});return list;}
function combined(){var all=history.concat(window.StremoninoCatalogue?window.StremoninoCatalogue.progress():[]),seen=Object.create(null);return all.sort(function(a,b){return (b.updated||0)-(a.updated||0);}).filter(function(h){var k=h.context.id;if(seen[k])return false;seen[k]=true;return true;});}
function localProgress(ctx){return history.filter(function(h){return h.context.id===ctx.id;})[0]||null;}
function find(ctx){var best=null;history.concat(window.StremoninoCatalogue?window.StremoninoCatalogue.progress():[]).forEach(function(h){if(h.context.id===ctx.id&&(!best||(h.updated||0)>(best.updated||0)))best=h;});return best;}
function watched(id){var h=find({id:id});return !!(h&&h.completed);}
function selectedContext(ctx){return {id:str(ctx.id,200),type:ctx.type,title:str(ctx.title),episode:str(ctx.episode),metaId:str(ctx.metaId,200),poster:/^https:\/\/images\.metahub\.space\//i.test(ctx.poster||'')?validURL(ctx.poster):'',demo:!!ctx.demo,chapter:ctx.demo?ctx.chapter:null,next:ctx.demo?ctx.next:null};}
function save(ctx,position,duration,complete){if(!ctx||!isFinite(position)||!isFinite(duration)||duration<=0||position<0||(!complete&&position<5))return;var old=find(ctx);if(old&&old.completed&&!complete&&position<5)return;var now=Date.now();history=history.filter(function(h){return h.context.id!==ctx.id;});history.unshift({context:selectedContext(ctx),position:Math.min(position,duration),duration:duration,completed:!!complete,updated:now});if(complete&&ctx.type==='series'&&!ctx.demo&&typeof ctx.nextId==='string'&&ctx.nextId!==ctx.id){var priorNext=find({id:ctx.nextId});if(!priorNext||priorNext.nextUp){var next=selectedContext(ctx);next.id=ctx.nextId;next.episode=str(ctx.nextEpisode)||'Next episode';history=history.filter(function(h){return h.context.id!==next.id;});history.unshift({context:next,position:0,duration:1,completed:false,nextUp:true,updated:now+1});}}history=history.slice(0,200);write(HIST,history);}
function list(){var seen=Object.create(null);return combined().filter(function(h){var k=h.context.metaId||h.context.id;if(seen[k])return false;seen[k]=true;return !h.completed&&(h.nextUp||h.position>=5&&h.duration-h.position>2);}).slice(0,24);}
function localHistory(){return history.filter(function(h){return !h.nextUp&&!h.context.demo;}).slice();}
function removeLocal(id){history=history.filter(function(h){return h.context.id!==id;});write(HIST,history);}
window.StremoninoMedia={subtitleLanguages:SUBS,streams:streams,early:early,forget:forget,validURL:validURL,add:add,syncAccountAddons:syncAccountAddons,clearAccountAddons:clearAccountAddons,providers:function(){return providers.slice();},remove:function(i){providers.splice(i,1);},resolve:resolve,demoContext:demoContext,pref:pref,set:set,cycle:cycle,order:order,find:find,localProgress:localProgress,watched:watched,save:save,list:list,localHistory:localHistory,raw:function(){return history.slice();},removeLocal:removeLocal,clear:function(){history=[];write(HIST,history);}};
}());
