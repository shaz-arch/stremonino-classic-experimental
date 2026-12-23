(function(){
'use strict';
// Playing, as Modern's own player does it on a stick: finding streams, the list to choose from, then the
// film full screen with the remote doing the work. Left and Right move, Up chooses a spot, Down opens
// sound, subtitles and more, Back undoes what's in hand and then closes.
var kit=window.StremoninoKit,el=kit.el,make=kit.make,core=window.StremoninoCore,media=window.StremoninoMedia,account=window.StremoninoAccount,carry=window.StremoninoCarry,skips=window.StremoninoSkips;
var drawer=el('streamScreen'),screen=el('playerScreen'),video=el('playerVideo');
var mode='',ctx=null,nextFn=null,found=[],subs=[],result=null,cancelFind=null,chain=false,tries=0,failed=Object.create(null),why=Object.create(null),serial=0,ticker=null,entered=false,only='',best=null,begun=0,early=null;
var active=null,ui=null,started=false,resumeAt=0,guard=0,lastSaved=0,startTimer=null,commitTimer=null,noteTimer=null,playedHere=0,retried=false;
var STEP=10,REPLACE=20,STILL=25;
function app(){return window.StremoninoApp;}
function say(t){if(window.StremoninoTitle)window.StremoninoTitle.say(t);}
function clock(n){return window.StremoninoQueue?window.StremoninoQueue.clock(Math.max(0,n)*1000):String(Math.floor(n));}
function two(n){return (n<10?'0':'')+n;}
function today(){var d=new Date();return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());}
function code(){var p=/:(\d+):(\d+)$/.exec(ctx&&ctx.id||'');return p?'S'+two(Number(p[1]))+'E'+two(Number(p[2])):'';}
function epLine(){return ctx?(ctx.episode||'').replace(/^S\d+ E\d+/,code()):'';}
// ── Opening ────────────────────────────────────────────────────────────
/** [context]: what to play; [next]: gives the episode after it; [auto]: Play best, else choose from the list. */
function open(context,origin,next,auto){
 if(mode)return;ctx=context;nextFn=next||null;chain=!!auto;rush=false;full();cover(true);look();
}
/** A test clip or a link of your own: no title, and nothing is remembered. */
function clip(item){if(mode)return;ctx=null;nextFn=null;chain=false;found=[];subs=[];failed=Object.create(null);full();cover(true);start(item);}
function cover(on){kit.rest(on);document.body.classList[on?'add':'remove']('playing');}
/** The whole screen, when the browser's own bars are showing. */
function full(){
 try{var d=document,r=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement||window.innerHeight>=window.screen.height-8)return;var fn=r.requestFullscreen||r.webkitRequestFullscreen||r.mozRequestFullScreen;if(!fn)return;var p=fn.call(r);entered=true;if(p&&p.catch)p.catch(function(){entered=false;});}catch(e){entered=false;}
}
function unfull(){if(!entered)return;entered=false;try{var d=document,fn=d.exitFullscreen||d.webkitExitFullscreen||d.mozCancelFullScreen,p=fn&&fn.call(d);if(p&&p.catch)p.catch(function(){});}catch(e){}}
function scene(){
 var im=el('sceneArt'),pic=media.validURL(ctx.background||ctx.poster||'');im.style.visibility='hidden';im.onload=function(){im.style.visibility='';};if(pic)im.src=kit.small(pic,'wide');else im.removeAttribute('src');
 el('findTitle').textContent=ctx.title;el('findEpisode').textContent=epLine();
}
function look(){
 if(cancelFind)cancelFind();dark();mode='finding';found=[];subs=[];result=null;best=null;failed=Object.create(null);why=Object.create(null);tries=0;only='';begun=Date.now();screen.hidden=true;drawer.hidden=false;scene();
 el('streamDrawer').hidden=chain;el('finding').hidden=!chain;el('findStatus').textContent='Finding streams…';if(!chain){mode='streams';drawStreams();}drawer.focus();
 var wanted=ctx,mine=++serial;
 function got(r,done){
  if(ctx!==wanted||mine!==serial&&!done&&mode!=='player')return;if(r.streamsIn)r.finished=true;result=r;found=r.streams.slice();subs=r.subtitles.slice();best=ranked()[0]||null;
  if(mode==='player'){if(ui)ui.panel&&drawPanel();lateSubtitle();return;}
  if(mode==='streams'){drawStreams();return;}if(mode!=='finding')return;
  el('findStatus').textContent=found.length?found.length+' found'+(done?'':' so far')+'…':done?'':'Finding streams…';
  // The count starts with the first stream worth playing, so a slow add-on doesn't hold the film up. The best so far opens behind it as soon as every add-on has answered, or a little way in.
  if(best&&!rush&&!under)lights();if(done||r.streamsIn)go();else if(best&&!early)early=setTimeout(go,rush?2500:PICK);
 }
 function go(){clearTimeout(early);early=null;if(mode!=='finding'||ctx!==wanted)return;if(!playBest())choose(found.length?'Play best left them all out. Choose one yourself, or change its limits in You › Streams.':'');}
 early=null;pickNow=go;var done=false;cancelFind=media.resolve(ctx,function(r){done=true;cancelFind=null;result=r;r.finished=true;got(r,true);},function(r){if(!done)got(r,false);})||null;if(done)cancelFind=null;
}
// ── The lights going down: 3, 2, 1, from the moment there's something to play ──
// The film opens behind them, so everything is loaded by the end of the count and it plays at once. Not there yet: the ring goes round until it is.
var COUNT=3000,PICK=900,counting=null,rush=false,under=null,pickNow=null;
/** OK: no waiting for the rest of the count, nor for more streams. */
function hurry(){under.hurry=true;if(mode==='finding'&&pickNow&&best)pickNow();}
function lights(){
 makeRoom();
 var box=el('lights'),shut=null;under={from:Date.now(),asked:false,hurry:false};shut=under;box.className='';box.hidden=false;box.offsetWidth;box.className='go';el('finding').style.visibility='hidden';
 function put(id,t){if(el(id).textContent!==t)el(id).textContent=t;}
 function tell(){
  if(under!==shut)return;var now=Date.now(),left=shut.hurry?0:shut.from+COUNT-now,late=left<=30;put('lightsNumber',late?'':String(Math.ceil(left/1000)));
  if(late){
   if(ui&&mode==='player'&&shut.asked!==serial){shut.asked=serial;quiet(video.play());if(under!==shut)return;}
   if(now-shut.from>COUNT+400||shut.hurry){if(box.className!=='go l-wait')box.className='go l-wait';put('lightsWord','Nearly ready');}
   if(now-shut.from>12000)put('lightsLine','Taking longer than usual · Back to stop');
  }
  counting=setTimeout(tell,late?100:Math.min(left,100));
 }
 put('lightsWord','Lights down');put('lightsLine','');tell();
}
function dark(){clearTimeout(counting);clearTimeout(early);counting=null;early=null;under=null;el('lights').hidden=true;el('lights').className='';el('finding').style.visibility='';if(mode==='player'){el('sceneArt').removeAttribute('src');drawer.hidden=true;}}
/** The running time: what the video says once it's open, else the title's. */
function mins(){return ui&&started&&length()?length()/60:ctx&&ctx.minutes||(ctx&&ctx.type==='series'?45:110);}
function ranked(){return core.rank(found,ctx&&ctx.metaId?core.release(ctx.metaId):null,mins()).filter(function(x){return !failed[x.url]&&!(ctx&&core.wrong(ctx.id,x));});}
/** Before play is pressed: the streams asked for, and the way to the best one's server opened. */
var linked='';
function warm(c){media.early(c,function(r){
 var x=core.rank(r.streams,c.metaId?core.release(c.metaId):null,c.minutes||(c.type==='series'?45:110)).filter(function(y){return !core.wrong(c.id,y);})[0],o=x&&/^https:\/\/[^\/]+/.exec(x.url);if(!o||o[0]===linked)return;linked=o[0];
 try{var l=make('link');l.setAttribute('rel','preconnect');l.setAttribute('href',linked);document.head.appendChild(l);}catch(e){}
});}
/** The best stream left, up to four before asking you. */
function playBest(){var a=ranked();if(!a.length||tries>=4)return false;tries++;chain=true;start(a[0]);return true;}
function choose(text){
 mode='streams';dark();chain=false;if(ctx&&!el('sceneArt').getAttribute('src'))scene();best=ranked()[0]||null;stops=[];screen.hidden=true;drawer.hidden=false;el('finding').hidden=true;el('streamDrawer').hidden=false;drawStreams(text);
}
// ── The list of streams ────────────────────────────────────────────────
var stops=[],spot=0,saidWhy='';
function drawStreams(text){
 if(text!==undefined)saidWhy=text;else if(!stops.length)saidWhy='';
 var list=el('streamList'),bar=el('streamChips'),was=stops[spot],keep=was&&was.getAttribute('data-id'),r=result,order=core.rank(found,ctx&&ctx.metaId?core.release(ctx.metaId):null,mins()),out=found.filter(function(x){return order.indexOf(x)<0&&core.out(x);}),names=[];
 found.forEach(function(x){if(names.indexOf(x.provider)<0)names.push(x.provider);});if(names.indexOf(only)<0)only='';
 el('streamTitle').textContent='Streams · '+(code()||(ctx?ctx.title:''));
 var asked=r?r.matched:0;el('streamHead').textContent=!r||!r.finished?(found.length?found.length+' so far · still looking…':'Finding streams…'):(found.length?found.length+' found from '+names.length+' add-on'+(names.length===1?'':'s'):'No streams that play in a TV browser')+(r.unsupported?' · '+r.unsupported+' more can\'t play here (torrents and the like)':'');
 el('streamNote').textContent=saidWhy||(r&&r.finished&&!found.length?!r.count?'Sign in under You › Logins to use your own add-ons.':!asked?'None of your stream add-ons covers this title.':r.errors.length?'Some add-ons didn\'t answer.':'':'');
 bar.textContent='';list.textContent='';stops=[];
 function stop(b,id){b.setAttribute('data-id',id);b.onfocus=function(){spot=stops.indexOf(b);reveal(b);};stops.push(b);return b;}
 if(names.length>1)[''].concat(names).forEach(function(n){var b=stop(make('button','bchip'+(n===only?' on':''),n||'All'),'p:'+n);b.onclick=function(){only=n;drawStreams();};bar.appendChild(b);});bar.hidden=names.length<2;
 function row(x,left){
  var b=stop(make('button','s-row'+(x===best&&!left?' best':'')+(left||failed[x.url]?' out':'')),x.url);if(active&&active.url===x.url&&ui)b.appendChild(make('span','bp-badge','PLAYING NOW'));else if(x===best&&!left)b.appendChild(make('span','bp-badge loud','PLAY BEST\'S PICK'));
  b.appendChild(make('strong','',core.summary(x)));b.appendChild(make('span','',failed[x.url]?'wouldn\'t play: '+why[x.url]:left?'left out: '+core.out(x):[ctx&&core.wrong(ctx.id,x)?'its name says '+core.wrong(ctx.id,x):'',core.blind(x)&&core.sees(x)!=='yes'?'this browser may not play it':'',core.silent(x)?'may have no sound here':'',core.breaks(x)?'this kind broke up here before':core.kind(x)==='dv'&&core.sees(x)!=='yes'?'Dolby Vision may break up here':'',core.heavy(x,mins())?'heavy for this TV ('+Math.round(core.mbps(x,mins()))+' Mb/s)':'',x.provider,(x.name+' '+x.desc).replace(/\s+/g,' ')].filter(Boolean).join(' · ')));b.onclick=function(){tries=0;chain=false;start(x);};list.appendChild(b);
 }
 function mine(x){return !only||x.provider===only;}order.filter(mine).forEach(function(x){row(x,false);});out=out.filter(mine);if(out.length){list.appendChild(make('h3','','Left out'));out.forEach(function(x){row(x,true);});}
 if(r&&r.finished){var again=stop(make('button','s-row small'),'again');again.appendChild(make('strong','','Look again'));again.onclick=function(){if(ui)return;stops=[];media.forget(ctx);look();};if(!ui)list.appendChild(again);else stops.pop();}
 r&&r.finished&&r.errors.forEach(function(e){list.appendChild(make('p','s-problem',e));});
 var at=-1;stops.forEach(function(b,i){if(b.getAttribute('data-id')===keep&&!failed[keep])at=i;});if(at<0){at=0;stops.some(function(b,i){if(/s-row/.test(b.className)&&(!/ out/.test(b.className)||i===stops.length-1)){at=i;return true;}return false;});}spot=at;if(stops[spot])stops[spot].focus();else drawer.focus();
}
function reveal(b){var l=el('streamList');if(b.parentNode!==l)return;var y=b.offsetTop,h=b.offsetHeight,v=l.clientHeight,to=l.scrollTop;if(y<to+60)to=y-60;else if(y+h>to+v-60)to=y+h-v+60;kit.move(l,'scrollTop',Math.max(0,Math.min(to,l.scrollHeight-v)));}
function streamKey(k){
 var b=stops[spot],chips=b&&b.parentNode===el('streamChips');
 if(isBack(k)||k===37&&!(chips&&spot>0)){if(ui)resumeFilm();else leave();return;}
 if(k===13){if(b)b.click();return;}if(!b)return;
 var n=spot;if(chips&&(k===37||k===39))n+=k===37?-1:1;else if(k===38){n--;if(!chips&&n>=0&&stops[n].parentNode===el('streamChips'))stops.some(function(x,i){if(/ on/.test(x.className)){n=i;return true;}return false;});else if(chips)n=spot;}
 else if(k===40){n++;while(chips&&stops[n]&&stops[n].parentNode===el('streamChips'))n++;}else return;
 if(stops[n])stops[n].focus();
}
function resumeFilm(){drawer.hidden=true;drawer.className=drawer.className.replace(' over','');mode='player';screen.focus();video.play&&quiet(video.play());showBar();}
function quiet(p){if(p&&p.catch)p.catch(function(e){if(mode==='player'){if(under){if(e&&e.name==='AbortError')return;dark();}note('press OK to play');showBar();}});}
// ── Starting a stream ──────────────────────────────────────────────────
function start(item){
 var same=ui&&active&&mode!=='finding',at=same&&isFinite(video.currentTime)?video.currentTime:0;if(same)save(false);
 clearMedia();if(!under){el('sceneArt').removeAttribute('src');drawer.hidden=true;}drawer.className='s-screen';screen.hidden=false;mode='player';active=item;started=false;retried=false;lastSaved=0;var h=ctx&&!ctx.demo&&!item.test?media.find(ctx):null;
 resumeAt=at||(h&&!h.completed&&!h.nextUp&&h.duration-h.position>3?h.position:0);guard=resumeAt;
 ui={from:resumeAt>0?resumeAt:-1,target:null,undo:null,undoUntil:0,choosing:false,visible:true,shownAt:Date.now(),panel:false,at:0,places:[],segs:[],skip:null,skipAt:0,shut:{},next:0,nextShut:false,still:false,early:false,away:false,delay:0,sub:null,audio:false,loading:true,stream:item,lastT:-1,lastTick:0,stuck:0,stalls:[],calmUntil:0,reopened:0,light:null,lightAt:0,lightShut:false,t0:Date.now(),t1:0,warmed:false};
 el('pTitle').textContent=ctx?ctx.title:item.name;el('pFacts').textContent=ctx&&ctx.facts||'';el('pLine').textContent=ctx?[epLine(),core.summary(item)+(item.provider?'  ·  '+item.provider:'')].filter(Boolean).join('   '):item.desc||'';
 el('pPanel').hidden=true;el('pBlack').className='p-black';screen.focus();
 makeRoom();var mine=++serial;pickSubtitle(item);
 try{video.src=item.url;video.playbackRate=1;fit();video.preload='auto';video.load();if(!under)quiet(video.play());}catch(e){broke('this browser can\'t open it');return;}
 clearTimeout(startTimer);startTimer=setTimeout(function(){if(serial===mine&&mode==='player'&&video.readyState<2)broke('it never started');},30000);
 clearInterval(ticker);ticker=setInterval(tick,500);
 if(ctx&&ctx.type==='series'&&!ctx.demo&&skips)skips.find(ctx.id,function(a){if(serial===mine&&ui){ui.segs=a;draw();}});draw();
}
function clearMedia(){keepSmooth();dropLive();clearTimeout(startTimer);clearTimeout(commitTimer);clearInterval(ticker);ticker=null;serial++;active=null;ui=null;dropFile();try{video.pause();video.removeAttribute('src');video.load();}catch(e){}}
/** It wouldn't play: once more from the same spot if it had been, then the next best, then your choice. */
function broke(text){
 if(mode!=='player'||!active)return;clearTimeout(startTimer);var item=active,at=video.currentTime||lastSaved;
 if(started&&!retried&&playedHere&&Date.now()-playedHere>10000){save(false);var u=ui;resumeAt=at||resumeAt;started=false;retried=true;u.reopened=Date.now();u.stuck=0;u.loading=true;try{video.src=item.url;video.load();quiet(video.play());}catch(e){}var mine=serial;startTimer=setTimeout(function(){if(serial===mine&&video.readyState<2)broke('it stopped');},20000);draw();return;}
 save(false);failed[item.url]=true;why[item.url]=text;
 if(!ctx||item.test){leave();say('That wouldn\'t play: '+text);return;}
 if(chain&&tries<4&&ranked().length){playBest();note('that one wouldn\'t play, trying another');return;}
 clearMedia();choose('That stream wouldn\'t play: '+text+'. Choose another.');
}
/** A debrid service sends a little "no playable video" clip in place of a file it can't give. A browser may not read the file's size, so its length says. */
function placeholder(){
 var d=length()/60;if(!d||!real()||!chain&&failed[active.url])return false; // picked by hand again: you know best
 return ctx.minutes>=15?d<ctx.minutes*0.25:d<(ctx.type==='series'?2:12);
}
/** How long each part of starting took, for You › Checks. */
function timed(){
 if(retried||!ui.t1||!active||active.test)return;var now=Date.now(),o={name:ctx?ctx.title+(code()?' '+code():''):'',find:begun?Math.max(0,ui.t0-begun):0,open:ui.t1-ui.t0,go:under?Math.max(0,now-under.from-(under.hurry?0:COUNT)):now-ui.t1,under:!!under,from:ui.from>0,what:core.summary(active)};begun=0;
 try{localStorage.setItem('stw-started',JSON.stringify(o));}catch(e){}
}
function played(){
 if(mode!=='player'||!ui)return;if(under&&under.asked!==serial)return;clearTimeout(startTimer);ui.loading=false;if(!started){started=true;rests(true);timed();dark();el('pBlack').className='p-black off';ui.shownAt=Date.now();}
 if(!playedHere)playedHere=Date.now();if(active&&!active.test&&ctx){carry.playing(ctx);if(ctx.metaId&&!ctx.demo&&active.provider)core.release(ctx.metaId,active);}draw();
}
// ── Your place ─────────────────────────────────────────────────────────
function real(){return !!(ctx&&!ctx.demo&&active&&!active.test);}
function rests(on){var c=window.StremoninoCatalogue;if(c&&c.rest)c.rest(on);}
function save(done){if(!ctx||!active||active.test||!isFinite(video.duration)||!started)return;if(!done&&guard>0&&video.currentTime<guard-2)return;guard=0;media.save(ctx,video.currentTime,video.duration,done);lastSaved=video.currentTime;}
function sendPlace(){if(playedHere&&real())carry.left(ctx);playedHere=0;}
function changed(){if(window.StremoninoRefreshContinue)window.StremoninoRefreshContinue();}
function room(){return window.StremoninoRoom;}
/** As the lights go down, so what's behind has gone by the time the film needs its place. Your place is read first. */
function makeRoom(){if(ctx&&!ctx.demo&&room()&&!(active&&active.test))room().clear();}
function leave(text){
 if(!mode)return;var fresh=room()&&room().cleared()&&ctx&&{id:ctx.metaId||ctx.id,type:ctx.type,name:ctx.title,poster:ctx.poster||'',year:''};if(ui&&!ui.done)save(false);sendPlace();if(cancelFind)cancelFind();cancelFind=null;dark();clearMedia();mode='';screen.hidden=true;drawer.hidden=true;drawer.className='s-screen';found=[];subs=[];stops=[];saidWhy='';ctx=null;nextFn=null;if(fresh){el('lights').className='going';el('lights').hidden=false;drawer.hidden=false;el('streamDrawer').hidden=true;el('finding').hidden=true;drawer.className='s-screen going';room().back(fresh,text);return;}cover(false);unfull();rests(false);changed();if(app())app().refocus();if(text)say(text);
}
// ── Moving through it ──────────────────────────────────────────────────
function length(){return isFinite(video.duration)&&video.duration>0?video.duration:0;}
function scrub(by){
 var d=length();if(!d)return;var t=Math.max(0,Math.min(d-1,(ui.target===null?video.currentTime:ui.target)+by));ui.target=t;showBar();clearTimeout(commitTimer);if(!ui.choosing)commitTimer=setTimeout(commit,700);
}
function commit(){
 clearTimeout(commitTimer);if(!ui||ui.target===null)return;var to=ui.target,from=video.currentTime;ui.target=null;
 if(Math.abs(to-from)>REPLACE){ui.undo=from;ui.undoUntil=Date.now()+12000;ui.places=[{at:from,when:Date.now()}].concat(ui.places.filter(function(p){return Math.abs(p.at-from)>30;})).slice(0,6);}
 jump(to);ui.shownAt=Date.now()+4000;draw();
}
function jump(to){guard=0;ui.calmUntil=Date.now()+8000;ui.stuck=0;ui.nextShut=false;try{video.currentTime=to;}catch(e){note('this stream can\'t move yet');}if(video.ended)quiet(video.play());}
function goTo(t){closePanel();ui.target=t;commit();showBar();}
function toggle(){if(video.paused||video.ended){if(video.ended)jump(0);quiet(video.play());}else video.pause();showBar();}
function note(t){el('pNote').textContent=t;clearTimeout(noteTimer);noteTimer=setTimeout(function(){el('pNote').textContent='';},2500);}
function showBar(){if(!ui)return;ui.visible=true;ui.shownAt=Date.now();draw();}
// ── Every half second ──────────────────────────────────────────────────
function tick(){
 if(mode!=='player'||!ui)return;var now=Date.now(),t=video.currentTime,d=length(),paused=video.paused&&started;smooth(now,t,paused);if(!paused)noteLive(now);
 if(started&&!paused&&Math.abs(t-lastSaved)>=20)save(false);keepUp(now,t,paused);if(!ui||mode!=='player')return;
 if(ui.undo!==null&&now>ui.undoUntil)ui.undo=null;
 if(ui.visible&&started&&!paused&&ui.target===null&&!ui.choosing&&now-ui.shownAt>4500)ui.visible=false;
 // A recap or intro: OK skips it, or it goes by itself if you've set that.
 var s=started&&skips?skips.at(ui.segs,t):null;if(s&&ui.shut[s.start])s=null;
 if(s!==ui.skip){ui.skip=s;ui.skipAt=s&&core.get('intros')==='On'?now+3000:0;}if(s&&ui.skipAt&&!paused&&now>=ui.skipAt)skipNow();
 nextCheck(now,t,d,paused);if(mode!=='player'||!ui)return;
 // Nothing on screen but the film: nothing to redraw.
 var bare=!ui.visible&&!ui.panel&&!ui.skip&&!ui.next&&!ui.still&&!ui.loading&&!ui.light&&ui.undo===null&&ui.target===null;if(!bare||!wasBare)draw();wasBare=bare;
}
// ── Smoothness: measured only, for You › Checks ────────────────────────
/** The browser's own count of pictures shown and skipped, or null where it doesn't keep one. */
function frames(){
 try{if(video.getVideoPlaybackQuality){var q=video.getVideoPlaybackQuality();return {all:q.totalVideoFrames,lost:q.droppedVideoFrames};}}catch(e){}
 return typeof video.webkitDecodedFrameCount==='number'?{all:video.webkitDecodedFrameCount,lost:video.webkitDroppedFrameCount||0}:null;
}
/** Adds up steady playing only: the few seconds after a start, a jump or a wait don't count. */
function smooth(now,t,paused){
 var s=ui.smooth||(ui.smooth={secs:0,all:0,lost:0,worst:0,late:0,stops:0}),f=frames(),was=s.was;s.was={now:now,t:t,f:f};
 if(!was)return;var gone=(now-was.now)/1000,moved=(t-was.t)/(video.playbackRate||1);
 if(!started||paused||ui.loading||video.seeking||moved<=0||Math.abs(moved-gone)>1.5||gone>5){s.calm=now+4000;return;}if(now<s.calm)return;
 s.secs+=gone;if(gone>0.75)s.late++;if(!f||!was.f||f.all<was.f.all)return;var a=f.all-was.f.all,l=Math.max(0,f.lost-was.f.lost);s.all+=a;s.lost+=l;s.worst=Math.max(s.worst,l);
}
/** "0.4% of pictures skipped", for the panel. */
function smoothWord(){var s=ui&&ui.smooth;return !s||s.secs<20?'measuring…':!s.all?'this TV doesn\'t count them':(s.lost/s.all*100).toFixed(1)+'% of pictures skipped';}
function keepSmooth(){
 var s=ui&&ui.smooth;if(!s||s.secs<20||!real())return;
 try{localStorage.setItem('stw-smooth',JSON.stringify({name:ctx.title+(code()?' '+code():''),what:core.summary(active),mbps:Math.round(core.mbps(active,mins())*10)/10,secs:Math.round(s.secs),all:s.all,lost:s.lost,worst:s.worst,late:s.late,stops:s.stops,w:video.videoWidth,h:video.videoHeight}));}catch(e){}
}
// ── If the TV closes the app mid-film ──────────────────────────────────
// A TV short of memory just shuts it, with no warning to the page. So a note is kept while a film plays and thrown
// away when it ends in any ordinary way: one still here next time means it was cut short.
var LIVE='stw-live'+(window.StremoninoSuffix||''),liveAt=0;
function noteLive(now){
 if(now-liveAt<10000||!real()||!started)return;liveAt=now;
 try{localStorage.setItem(LIVE,JSON.stringify({at:now,id:ctx.id,meta:ctx.metaId,type:ctx.type,name:ctx.title,code:code(),t:video.currentTime,ran:Math.round((now-ui.t0)/1000),mbps:Math.round(core.mbps(active,mins())*10)/10,what:core.summary(active)}));}catch(e){}
}
function dropLive(){liveAt=0;try{localStorage.removeItem(LIVE);}catch(e){}}
/** At the start: offers the film that was cut short, in a lighter copy. The TV switched off looks the same, so it asks. */
function cutShort(){
 var x=null,tries=0;try{x=JSON.parse(localStorage.getItem(LIVE)||'null');}catch(e){}dropLive();
 if(!x||!x.meta||Date.now()-x.at>1200000||!(x.t>30))return;core.closed(true);try{localStorage.setItem('stw-cut',JSON.stringify({name:x.name+(x.code?' '+x.code:''),what:x.what,mbps:x.mbps,t:x.t,ran:x.ran||0}));}catch(e){}
 (function ready(){
  if(mode)return;var a=window.StremoninoAccount;if(a&&a.state().busy&&++tries<40){setTimeout(ready,500);return;}
  function on(){window.StremoninoApp.open({id:x.meta,type:x.type,name:x.name},null,x.type==='series'?x.id:null,true);}
  window.StremoninoTitle.panel(x.name+(x.code?' '+x.code:'')+' was cut short','It had got to '+clock(x.t)+'. If the TV closed it, a lighter copy needs less of the TV\'s memory.'+(x.mbps?' That one was '+x.what+', '+x.mbps+' Mb/s.':''),[
   {label:'Carry on with a lighter copy',main:true,go:function(){core.ceiling(x.mbps>0?Math.min(x.mbps*0.6,12):8);on();}},
   {label:'Carry on with the same one',go:on}]);
 }());
}
// ── Keeping up ─────────────────────────────────────────────────────────
var wasBare=false;
/** Notices a film that keeps stopping. A long stop opens it again at the same spot; several mean it's too heavy for this TV. */
function keepUp(now,t,paused){
 var gone=ui.lastTick?Math.min(2,(now-ui.lastTick)/1000):0;ui.lastTick=now;
 if(retried&&started&&!ui.loading&&now-ui.reopened>60000)retried=false; // it has settled: a later drop gets its own second go
 if(!started||paused||video.ended||video.seeking||ui.target!==null){ui.lastT=t;return;}
 if(Math.abs(t-ui.lastT)<0.05){ui.stuck+=gone;if(ui.stuck>=25){ui.stalls.push({at:now,s:8});ui.stuck=0;if(!retried)broke('it stopped');else if(!lighten())broke('it kept stopping');return;}}
 else{if(ui.stuck>=1.5&&now>ui.calmUntil){ui.stalls.push({at:now,s:ui.stuck});ui.stalls=ui.stalls.filter(function(x){return now-x.at<300000;});}ui.stuck=0;}
 ui.lastT=t;var sum=ui.stalls.reduce(function(n,x){return n+x.s;},0);
 if(!ui.light&&!ui.lightShut&&(ui.stalls.length>=4||sum>=20)){ui.light=lighter();ui.lightShut=!ui.light;if(ui.light)ui.lightAt=now+(chain?10000:20000);}
 if(ui.light&&now>=ui.lightAt){if(chain)lighten();else{ui.light=null;ui.lightShut=true;}}
}
/** The best stream that asks clearly less of the TV than this one. */
function lighter(){
 if(!active||!ctx||active.test)return null;var m=mins(),r=core.mbps(active,m);
 return ranked().filter(function(x){var y=core.mbps(x,m);return x.url!==active.url&&(r?y>0&&y<r*0.7:y>0&&y<10||x.quality&&x.quality<active.quality);})[0]||null;
}
/** The picture is scrambled. The TV reports nothing wrong, so you say: that kind of video is avoided from now on, and another plays from here. */
function scrambled(){
 core.report(active);failed[active.url]=true;why[active.url]='the picture broke up';var x=ranked()[0];
 if(!x){note('there isn\'t another copy to try');return;}start(x);note('another copy, from where you were');
}
function lighten(){var r=core.mbps(active,mins());if(r)core.ceiling(r*0.8);var x=lighter();if(!x)return false;start(x);note('a lighter copy, from where you were');return true;}
function skipNow(){var s=ui.skip;if(!s)return;ui.shut[s.start]=true;ui.skip=null;ui.skipAt=0;ui.undo=video.currentTime;ui.undoUntil=Date.now()+12000;jump(s.end);draw();}
function hasNext(){return !!(ctx&&ctx.next&&(nextFn||ctx.demo)&&active&&!active.test&&!(ctx.nextReleased&&ctx.nextReleased>today()));}
/** Up next, from the credits (or the last 25 seconds): counts down if you like that, else waits for OK. */
function nextCheck(now,t,d,paused){
 if(!hasNext()||d<300)return;var end=skips&&skips.credits(ui.segs)||d-STILL,inEnd=t>=end;
 if(ui.next&&paused){ui.nextShut=true;ui.next=0;}if(inEnd&&!ui.next&&!ui.nextShut&&!paused&&core.get('binge')==='Auto')ui.next=now+10000;
 if(!ui.warmed&&t>=end-60&&ctx.nextId&&!ctx.demo){ui.warmed=true;media.early({id:ctx.nextId,type:ctx.type});}
 if(!inEnd)ui.next=0;ui.still=inEnd&&!ui.next&&!ui.away;ui.early=!inEnd&&t>=end-Math.min(480,end*0.15);if(ui.next&&now>=ui.next)goNext();
}
function goNext(){
 if(!hasNext())return;var d=length(),done=ui.done||video.ended||ui.still||ui.next>0||ui.early||d&&d-video.currentTime<STILL,n=ctx.demo?media.demoContext(ctx.next):nextFn(ctx);if(!ui.done)save(!!done);sendPlace();if(!n){leave();return;}
 clearMedia();ctx=n;if(n.demo)nextFn=null;chain=true;rush=true;look();
}
function finished(){
 if(mode!=='player'||!ui)return;save(true);ui.done=true;ui.visible=true;
 if(!hasNext()){leave(real()?'Watched ✓':'');return;}
 ui.away=false;ui.still=false;if(core.get('binge')==='Auto'&&!ui.nextShut){ui.next=ui.next||Date.now()+10000;}else{ui.next=0;ui.still=true;}
 clearInterval(ticker);ticker=setInterval(function(){if(mode!=='player'||!ui)return;if(ui.next&&Date.now()>=ui.next)goNext();else draw();},500);draw();
}
// ── Subtitles and sound ────────────────────────────────────────────────
var file=null,fileCall=null,shifted=null;
function lists(kind){try{return video[kind]||[];}catch(e){return [];}}
function dropFile(){if(fileCall)try{fileCall.abort();}catch(e){}fileCall=null;if(file){if(file.node&&file.node.parentNode)file.node.parentNode.removeChild(file.node);if(file.blob)try{URL.revokeObjectURL(file.blob);}catch(e){}}file=null;shifted=null;}
function subtitleFiles(){
 var want=wantSub(),from=(chosen()||{}).a,seen=Object.create(null),n=Object.create(null),a=subs.concat(active&&active.subtitles||[]).filter(function(s){if(!s||!s.url||seen[s.url])return false;seen[s.url]=true;return true;});
 a=(window.StremoninoRows?window.StremoninoRows.stable:function(l,f){return l.sort(f);})(a,function(x,y){return (core.matches(want,x.lang)?0:1)-(core.matches(want,y.lang)?0:1)||(from?(x.provider===from?0:1)-(y.provider===from?0:1):0);});
 return a.map(function(s){var l=core.language(s.lang)+(s.provider?'  ·  '+s.provider:'');n[l]=(n[l]||0)+1;return {url:s.url,lang:s.lang,from:s.provider,local:s.local,name:l+(n[l]>1?'  ·  '+n[l]:'')};});
}
/** Your language from a subtitle file when an add-on has one, otherwise the video's own. */
/** What this title's subtitles should be: chosen for it, else your usual. */
function chosen(){return ctx&&!ctx.demo?core.subtitles(ctx.metaId||ctx.id):null;}
function wantSub(){var c=chosen();return c&&!(active&&active.test)?c.v:media.pref('captions');}
function keepSub(v,from){if(ctx&&!ctx.demo&&active&&!active.test&&v)core.subtitles(ctx.metaId||ctx.id,{v:v,a:from});}
function pickSubtitle(item){
 var want=wantSub();ui.sub={kind:want==='Off'?'off':'own',i:-1};if(want==='Off'||want==='own'||item.test&&!item.captions)return;
 if(item.captions)return useFile({url:item.captions,local:true,name:'English'});
 var s=subtitleFiles().filter(function(x){return want==='First available'||core.matches(want,x.lang);})[0];if(s)useFile(s);
}
function lateSubtitle(){if(!ui||ui.sub.kind!=='own'||ui.sub.i>=0||ui.sub.chosen||/^(Off|own)$/.test(wantSub())||!active)return;var s=subtitleFiles().filter(function(x){return core.matches(wantSub(),x.lang);})[0];if(s)useFile(s);}
function useFile(s){
 dropFile();ui.sub={kind:'file',url:s.url,name:s.name};var mine=serial;file={url:s.url};
 function add(url,blob){
  if(mine!==serial||!ui||ui.sub.url!==s.url)return;var t=document.createElement('track');t.kind='subtitles';t.label=s.name;t.srclang='en';t.src=url;file={url:s.url,node:t,blob:blob};
  t.onload=function(){if(mine===serial){showSubtitles();if(ui.delay)delay(0);}};t.onerror=function(){bad();};video.appendChild(t);showSubtitles();
 }
 function bad(){if(mine===serial&&ui&&ui.sub.url===s.url){ui.sub={kind:'own',i:-1,chosen:true};note('that subtitle file couldn\'t be opened');showSubtitles();}}
 if(s.local){add(s.url,null);return;}
 var x=new XMLHttpRequest();fileCall=x;try{x.open('GET',s.url,true);x.timeout=12000;x.onload=function(){
  fileCall=null;var c=x.responseText.replace(/^\uFEFF/,'').replace(/\r/g,'');if(x.status<200||x.status>=300||c.length>1500000)return bad();
  if(!/^WEBVTT/.test(c)){if(!/\d{1,2}:\d{2}:\d{2}[,.]\d{1,3}\s*-->/.test(c))return bad();c='WEBVTT\n\n'+c.replace(/(\d{1,2}:\d{2}:\d{2}),(\d{1,3})/g,'$1.$2');}
  try{var b=URL.createObjectURL(new Blob([c],{type:'text/vtt'}));add(b,b);}catch(e){bad();}};x.onerror=x.ontimeout=bad;x.send();}catch(e){bad();}
}
function showSubtitles(){
 if(!ui)return;var a=lists('textTracks'),i,own=[],mineTrack=file&&file.node&&file.node.track;for(i=0;i<a.length;i++)if(a[i]!==mineTrack&&/^(subtitles|captions)?$/.test(a[i].kind||''))own.push(a[i]);
 if(ui.sub.kind==='own'&&ui.sub.i<0&&own.length&&!ui.sub.chosen){var want=wantSub();if(want==='own'){want=media.pref('captions');if(want==='Off')want='First available';}own.some(function(t,n){if(want==='First available'||core.matches(want,t.language||t.label)){ui.sub={kind:'own',i:n};return true;}return false;});}
 for(i=0;i<a.length;i++)try{a[i].mode=ui.sub.kind==='file'&&a[i]===mineTrack||ui.sub.kind==='own'&&own[ui.sub.i]===a[i]?'showing':'disabled';}catch(e){}
 ui.own=own;if(ui.panel)drawPanel();
}
/** Subtitles early or late: every line moved, from where it was. */
function delay(by){
 ui.delay=Math.max(-30,Math.min(30,Math.round((ui.delay+by)*4)/4));var t=ui.sub.kind==='file'?file&&file.node&&file.node.track:ui.own&&ui.own[ui.sub.i],c=t&&t.cues,i;if(!c||!c.length||c.length>15000)return;
 if(!shifted||shifted.track!==t){shifted={track:t,items:[]};for(i=0;i<c.length;i++)shifted.items.push([c[i],c[i].startTime,c[i].endTime]);}
 shifted.items.forEach(function(r){var a=Math.max(0,r[1]+ui.delay),b=Math.max(a+0.01,r[2]+ui.delay);try{if(b>r[0].endTime){r[0].endTime=b;r[0].startTime=a;}else{r[0].startTime=a;r[0].endTime=b;}}catch(e){}});
}
function pickSound(){var a=lists('audioTracks'),want=media.pref('audio'),i;if(!ui||ui.audio||!a.length||a.length<2||want==='Auto')return;for(i=0;i<a.length;i++)if(core.matches(want,a[i].language||a[i].label)){sound(i);return;}}
function sound(n){ui.audio=true;var a=lists('audioTracks'),i;try{a[n].enabled=true;for(i=0;i<a.length;i++)if(i!==n)a[i].enabled=false;}catch(e){note('this browser can\'t change the sound');}}
function fit(){video.style.objectFit={Fit:'contain',Fill:'cover',Stretch:'fill'}[core.get('fit')];}
// ── Moments ────────────────────────────────────────────────────────────
function shared(){return account.state().connected&&window.StremoninoQueue&&window.StremoninoQueue.ready();}
function moments(){return !real()?[]:shared()?window.StremoninoQueue.moments(ctx.id):core.marks(ctx.id).map(function(m){return {at:m.at,day:''};}).sort(function(a,b){return a.at-b.at;});}
function momentTitle(){return {id:ctx.metaId||ctx.id,type:ctx.type,name:ctx.title+(code()?' · '+code():''),year:''};}
function addMoment(){
 if(!real())return;var at=video.currentTime;function said(err){note(err||'moment saved · '+clock(at));draw();if(ui&&ui.panel)drawPanel();}
 if(shared())account.edit('moment',momentTitle(),{video:ctx.id,at:Math.round(at*1000),day:today()},said);else said(core.mark(ctx.id,at)?null:'couldn\'t save that moment');
}
function clearMoments(){function said(err){note(err||'moments cleared');draw();if(ui&&ui.panel)drawPanel();}if(shared())account.edit('moment',momentTitle(),{video:ctx.id,clear:true},said);else{core.marks(ctx.id).forEach(function(m){core.unmark(m.id,m.at);});said();}}
// ── The panel: sound, subtitles and more ───────────────────────────────
var rows=[];
function openPanel(){ui.panel=true;ui.visible=false;ui.at=-1;drawPanel();draw();}
function closePanel(){if(!ui||!ui.panel)return;ui.panel=false;el('pPanel').hidden=true;draw();}
function panelRows(){
 var out=[],i;function head(t){out.push({head:t});}function pick(t,on,act){out.push({text:t,on:on,act:act});}function stepper(t,v,dec,inc){out.push({text:t,value:v,dec:dec,inc:inc});}
 if(ctx&&!active.test){head('This '+(ctx.type==='series'?'episode':'film'));if(hasNext())pick('Next episode ›',null,goNext);if(ranked().some(function(x){return x.url!==active.url;}))pick('Picture broken up? Play another copy ›',null,function(){closePanel();scrambled();});if(lighter())pick('Play a lighter copy from here ›',null,function(){closePanel();lighten();});pick('Choose another stream ›',null,function(){closePanel();save(false);video.pause();mode='streams';drawer.className='s-screen over';drawer.hidden=false;el('finding').hidden=true;el('streamDrawer').hidden=false;stops=[];drawStreams('');});}else head('Playing');
 pick('Start from the beginning',null,function(){goTo(0);});
 if(real()){head('Moments');pick('save this moment ('+clock(video.currentTime)+')',null,addMoment);var m=moments();m.forEach(function(x){var d=x.day.split('-');pick(clock(x.at)+(x.day?'  ·  saved '+Number(d[2])+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(d[1])-1]:''),null,function(){goTo(x.at);});});if(m.length)pick('clear these moments',null,clearMoments);}
 if(ui.places.length){head('Places you\'ve been');ui.places.forEach(function(p){var a=Math.floor((Date.now()-p.when)/60000);pick(clock(p.at)+'  ·  '+(a<1?'just now':a+' min ago'),null,function(){goTo(p.at);});});}
 head('Subtitles');pick('off',ui.sub.kind==='off',function(){keepSub('Off');ui.sub={kind:'off'};showSubtitles();});
 (ui.own||[]).forEach(function(t,n){pick((t.label||core.language(t.language))+'  ·  in the video',ui.sub.kind==='own'&&ui.sub.i===n,function(){keepSub('own');ui.sub={kind:'own',i:n,chosen:true};shifted=null;ui.delay=0;showSubtitles();});});
 subtitleFiles().slice(0,24).forEach(function(s){pick(s.name,ui.sub.kind==='file'&&ui.sub.url===s.url,function(){var l=core.language(s.lang);if(core.languages.indexOf(l)>=0)keepSub(l,s.from);ui.delay=0;useFile(s);drawPanel();});});
 head('Subtitle look');stepper('size',{80:'small',100:'normal',125:'large',150:'largest'}[core.get('scale')],function(){core.step('scale',-1);look_();},function(){core.step('scale',1);look_();});
 if(ui.sub.kind!=='off')stepper('out of time?',!ui.delay?'early · late':ui.delay<0?Math.abs(ui.delay)+' s sooner':ui.delay+' s later',function(){delay(0.25);},function(){delay(-0.25);});
 head('Picture');if(real())out.push({text:'smoothness: '+smoothWord(),dim:true});var F=['Fit','Fill','Stretch'],S=[0.75,1,1.25,1.5,1.75,2],f=F.indexOf(core.get('fit')),s=S.indexOf(video.playbackRate);if(s<0)s=1;
 stepper('size',core.get('fit').toLowerCase(),function(){core.set('fit',F[(f+2)%3]);fit();},function(){core.set('fit',F[(f+1)%3]);fit();});
 function speed(n){try{video.playbackRate=S[Math.max(0,Math.min(S.length-1,n))];}catch(e){note('speed can\'t be changed here');}}stepper('speed',S[s]===1?'normal':S[s]+'×',function(){speed(s-1);},function(){speed(s+1);});
 var a=lists('audioTracks');head('Languages');if(a.length>1)for(i=0;i<a.length;i++)(function(n){pick(a[n].label||core.language(a[n].language),a[n].enabled,function(){sound(n);});}(i));else out.push({text:a.length?a[0].label||core.language(a[0].language):'The TV\'s browser picks the sound',dim:true});
 return out;
}
function look_(){document.documentElement.style.setProperty('--cc-size',core.get('scale')+'%');}
function drawPanel(){
 var p=el('pPanel'),was=rows[ui.at],key=was&&was.key,h='';rows=panelRows();rows.forEach(function(r){if(r.head)h=r.head;r.key=h+'/'+(r.text||'').replace(/\(.*\)/,'');});
 if(ui.at>=0&&key)rows.some(function(r,i){if(r.key===key){ui.at=i;return true;}return false;});if(ui.at<0||!rows[ui.at]||!can(rows[ui.at]))ui.at=rows.map(can).indexOf(true);
 p.textContent='';p.hidden=false;rows.forEach(function(r,i){
  if(r.head){p.appendChild(make('h3','',r.head));return;}var b=make('div','p-row'+(i===ui.at?' lit':'')+(r.dim?' dim':''));
  if(r.value!==undefined){b.appendChild(make('span','p-name',r.text));var l=make('span','p-by','‹'),v=make('span','p-value',r.value),g=make('span','p-by','›');l.onclick=function(){ui.at=i;r.dec();drawPanel();};g.onclick=function(){ui.at=i;r.inc();drawPanel();};b.appendChild(l);b.appendChild(v);b.appendChild(g);}
  else{if(r.on!==null&&!r.dim)b.appendChild(make('span','p-dot'+(r.on?' on':''),r.on?'●':'○'));b.appendChild(make('span','p-name',r.text));if(r.act)b.onclick=function(){ui.at=i;r.act();if(ui&&ui.panel)drawPanel();};}
  r.node=b;p.appendChild(b);});
 var n=rows[ui.at]&&rows[ui.at].node;if(n){var y=n.offsetTop,v=p.clientHeight,to=p.scrollTop;if(y<to+110)to=y-110;else if(y+n.offsetHeight>to+v-110)to=y+n.offsetHeight-v+110;kit.move(p,'scrollTop',Math.max(0,Math.min(to,p.scrollHeight-v)));}
}
function can(r){return !!(r&&(r.act||r.inc));}
function panelKey(k){
 var r=rows[ui.at];if(isBack(k)||k===93||k===457){closePanel();showBar();return;}
 if(k===38||k===40){var n=ui.at;do n+=k===38?-1:1;while(rows[n]&&!can(rows[n]));if(rows[n]){ui.at=n;drawPanel();}return;}
 if(r&&r.inc&&(k===37||k===39||k===13)){(k===37?r.dec:r.inc)();if(ui&&ui.panel)drawPanel();return;}
 if(k===13&&r&&r.act){r.act();if(ui&&ui.panel)drawPanel();return;}if(k===37){closePanel();showBar();return;}mediaKey(k);
}
// ── The screen ─────────────────────────────────────────────────────────
function hm(ms){var d=new Date(ms);return d.getHours()+':'+two(d.getMinutes());}
function pie(node,f){f=Math.max(0,Math.min(0.998,f));var a=f*2*Math.PI;node.setAttribute('d',f<=0?'':'M8 8V2A6 6 0 '+(f>0.5?1:0)+' 1 '+(8+6*Math.sin(a)).toFixed(2)+' '+(8-6*Math.cos(a)).toFixed(2)+'Z');}
function width(node,f){node.style.width=(Math.max(0,Math.min(1,f))*100).toFixed(2)+'%';}
var marked='';
function draw(){
 if(mode!=='player'||!ui)return;var d=length(),t=video.currentTime||0,at=ui.target===null?t:ui.target,f=d?at/d:0,paused=video.paused&&started&&!video.ended,now=Date.now(),b;
 var bar=ui.visible&&!ui.panel;screen.className='p-screen'+(bar?' bar':'')+(ui.target!==null?' moving':'')+(ui.panel?' panelled':'');
 el('pLoad').textContent=started||retried?'buffering…':(ui.t1?ui.from>0?'going to '+clock(ui.from)+'…':'starting…':'opening the film…')+(now-ui.t0>3000?' '+Math.round((now-ui.t0)/1000)+' s':'');el('pLoad').hidden=!ui.loading;
 if(bar){
  el('pState').textContent=ui.choosing?'choose a spot · OK plays from it, Back keeps your place':paused?'paused':'';width(el('pPlayed'),f);width(el('pMark'),1);
  try{b=video.buffered;width(el('pBuffered'),d&&b.length?b.end(b.length-1)/d:0);}catch(e){}
  el('pWas').hidden=!(d&&(ui.target!==null||ui.undo!==null));el('pWas').style.left=(d?(ui.target!==null?t:ui.undo||0)/d*100:0)+'%';el('pFromMark').hidden=!(d&&ui.from>=0);el('pFromMark').style.left=(d?ui.from/d*100:0)+'%';
  el('pAt').textContent=clock(at);el('pOf').textContent=d?'  ·  '+clock(d):'';el('pFrom').textContent=ui.from>=0?clock(ui.from):'';el('pLeft').textContent=d?'-'+clock(d-at):'';pie(el('pPie'),f);
  var rate=video.playbackRate||1;el('pEnds').hidden=!d;el('pNow').textContent=hm(now);pie(el('pNowPie'),f);el('pHalfBox').hidden=!(t<d/2);el('pHalf').textContent=hm(now+(d/2-t)/rate*1000);el('pEnd').textContent=hm(now+(d-t)/rate*1000);
  var m=moments(),sign=JSON.stringify([d,ui.segs,m]);if(d&&sign!==marked){marked=sign;var box=el('pMark');box.textContent='';ui.segs.forEach(function(s){var x=make('i','p-seg'),z=s.end<0?d:s.end;if(z<=s.start)return;x.style.left=s.start/d*100+'%';x.style.width=Math.min(100,(z-s.start)/d*100)+'%';box.appendChild(x);});m.forEach(function(x){var q=make('i','p-moment');q.style.left=x.at/d*100+'%';box.appendChild(q);});}
 }
 el('pUndo').hidden=ui.undo===null||ui.panel;el('pUndoText').textContent='back to '+clock(ui.undo||0)+'  ·  Back';
 var s=ui.skip,sk=el('pSkip');sk.hidden=!s||ui.panel||ui.next>0||ui.still;if(s){var w=s.kind==='recap'?'recap':'intro';sk.textContent=ui.skipAt?'skipping '+w+'…':'Skip '+w+' ›';sk.className='p-skip'+(ui.skipAt?' auto':'');}
 if(ui.light&&!ui.panel&&!s&&!(ui.next>0||ui.still)){sk.hidden=false;sk.className='p-skip';sk.textContent='Too heavy for this TV? OK plays a lighter copy'+(chain?' ('+Math.max(1,Math.ceil((ui.lightAt-now)/1000))+' s, Back keeps this one)':'  ·  Back keeps this one');}
 var up=ui.next>0||ui.still;el('pNext').hidden=!up||ui.panel;if(up){el('pNextName').textContent=ctx.title+(ctx.nextEpisode?' · '+ctx.nextEpisode.replace(/^S(\d+) E(\d+)/,function(_,x,y){return 'S'+two(Number(x))+'E'+two(Number(y));}):'');el('pNextLine').textContent=ui.next?'Starting in '+Math.max(1,Math.ceil((ui.next-now)/1000))+' s  ·  OK plays it now, Back stops':'OK plays it, Back stays here';}
 el('pHint').textContent=ui.early&&!up&&hasNext()?'▼  next episode, sound, subtitles':'▼  sound, subtitles and more';
}
// ── The remote ─────────────────────────────────────────────────────────
function isBack(k){return k===8||k===27||k===461||k===10009;}
var held=0,wasPaused=false,backAt=0;
function mediaKey(k){
 if(k===179||k===10252||k===463)toggle();else if(k===415){quiet(video.play());showBar();}else if(k===19){video.pause();showBar();}else if(k===413)leave();else if(k===412)scrub(-30);else if(k===417)scrub(30);else return false;return true;
}
function playerKey(k,repeat){
 held=repeat?held+1:0;if(ui.panel){panelKey(k);return;}ui.away=false;
 var up=ui.next>0||ui.still;
 if(k===13||k===32){
  if(ui.choosing){if(repeat)return;ui.choosing=false;commit();quiet(video.play());return;}if(ui.target!==null&&!repeat){commit();return;}
  if(up){if(!repeat)goNext();return;}if(ui.skip&&!repeat){skipNow();return;}if(ui.light&&!repeat){lighten();return;}
  if(!repeat){wasPaused=video.paused;toggle();}else if(held===6&&real()){addMoment();if(!wasPaused&&video.paused)quiet(video.play());}return; // OK held: a moment saved
 }
 if(k===37||k===39){scrub((k===37?-1:1)*(held>=30?60:held>=10?30:STEP));return;}
 if(k===38){if(repeat)return;if(ui.visible&&ui.target===null&&!ui.choosing&&length()){ui.choosing=true;ui.target=video.currentTime;draw();}else showBar();return;}
 if(k===40){if(repeat)return;if(ui.choosing){endChoosing();return;}if(ui.visible)openPanel();else showBar();return;}
 if(k===93||k===18||k===406){openPanel();return;}if(k===457){showBar();return;}
 if(isBack(k)){
  if(repeat)return;if(ui.choosing||ui.target!==null){endChoosing();return;}if(ui.next>0||ui.still){ui.nextShut=true;ui.next=0;ui.still=false;ui.away=true;if(ui.done){leave('Watched ✓');return;}draw();return;}
  if(ui.skip&&ui.skipAt){ui.shut[ui.skip.start]=true;ui.skip=null;ui.skipAt=0;draw();return;}
  if(ui.light){ui.light=null;ui.lightShut=true;draw();return;}
  if(ui.undo!==null){var to=ui.undo;ui.undo=null;jump(to);showBar();return;}
  if(!started||Date.now()-backAt<2500){backAt=0;leave();return;}backAt=Date.now();note('press Back again to close');showBar();return;
 }
 mediaKey(k);
}
function endChoosing(){clearTimeout(commitTimer);ui.choosing=false;ui.target=null;draw();}
document.addEventListener('keydown',function(e){
 if(!mode||e.defaultPrevented)return;var k=e.keyCode||e.which;if(k>=112&&k<=123||e.ctrlKey||e.metaKey||k>=173&&k<=175&&k!==179)return;
 e.preventDefault();if(under){if(e.repeat)return;if(isBack(k)||k===413)leave();else if(k===13||k===32||k===415||k===179)hurry();else if(k===40||k===39||k===38){clearMedia();choose('');}return;}
 if(mode==='player')playerKey(k,!!e.repeat);else if(mode==='streams'){if(k!==13||!e.repeat)streamKey(k);}
 else if(mode==='finding'){if(isBack(k))leave();else if(k===40||k===39)choose('');}
});
// ── A finger or a mouse ────────────────────────────────────────────────
var track=el('pTrack');
function spotOf(e){var r=track.getBoundingClientRect(),x=e.touches&&e.touches[0]?e.touches[0].clientX:e.clientX;return Math.max(0,Math.min(1,(x-r.left)/r.width))*length();}
['touchstart','touchmove'].forEach(function(n){track.addEventListener(n,function(e){if(!ui||!length())return;e.preventDefault();ui.target=spotOf(e);clearTimeout(commitTimer);showBar();});});track.addEventListener('touchend',function(e){e.preventDefault();commit();});
track.addEventListener('click',function(e){e.stopPropagation();if(ui&&length()){ui.target=spotOf(e);commit();showBar();}});
screen.addEventListener('click',function(e){if(!ui||el('pPanel').contains(e.target))return;if(ui.panel){closePanel();return;}if(ui.visible){ui.visible=false;draw();}else showBar();});
el('lights').addEventListener('click',function(){if(under)hurry();});
function tap(id,fn){el(id).addEventListener('click',function(e){e.stopPropagation();if(ui)fn();});}
tap('pBack',function(){leave();});tap('pToggle',toggle);tap('pMore',openPanel);tap('pUndo',function(){var to=ui.undo;ui.undo=null;jump(to);showBar();});tap('pSkip',function(){if(ui.skip)skipNow();else if(ui.light)lighten();});tap('pNext',goNext);
screen.addEventListener('touchstart',function(){document.body.classList.add('touch');});drawer.addEventListener('click',function(e){if(mode==='streams'&&e.target===drawer){if(ui)resumeFilm();else leave();}});el('findBack').onclick=function(){leave();};
// ── What the video says ────────────────────────────────────────────────
video.addEventListener('loadedmetadata',function(){if(mode!=='player'||!ui)return;if(!ui.t1)ui.t1=Date.now();if(placeholder()){broke('a short placeholder clip, not the real thing');return;}if(resumeAt>0){var to=resumeAt;resumeAt=0;try{video.currentTime=to;}catch(e){}}fit();pickSound();showSubtitles();draw();});
video.addEventListener('playing',played);video.addEventListener('canplay',function(){if(mode==='player'&&ui){ui.loading=false;showSubtitles();if(video.paused&&!started&&!under)note('press OK to play');draw();}});
video.addEventListener('waiting',function(){if(mode==='player'&&ui){if(started&&!video.seeking&&ui.smooth)ui.smooth.stops++;ui.loading=true;draw();}});
video.addEventListener('pause',function(){if(mode==='player'&&ui&&!video.ended){save(false);showBar();}});
video.addEventListener('seeked',function(){if(mode==='player'&&ui)draw();});
video.addEventListener('ended',finished);
video.addEventListener('timeupdate',function(){if(mode==='player'&&ui&&ui.loading&&started&&video.readyState>2){ui.loading=false;draw();}});
video.addEventListener('error',function(){if(mode==='player'&&video.error&&active)broke({2:'the connection dropped',3:'the TV couldn\'t decode it',4:'this TV\'s browser can\'t play that kind of file'}[video.error.code]||'it stopped');});
['audioTracks','textTracks'].forEach(function(k){var l=lists(k);if(l&&l.addEventListener)l.addEventListener('addtrack',function(){if(mode==='player'&&ui){if(k==='audioTracks')pickSound();else showSubtitles();}});});
window.addEventListener('pagehide',function(){if(mode==='player')save(false);dropLive();});
// Gone to another app or input: closed from there isn't the film's doing.
document.addEventListener('visibilitychange',function(){if(document.hidden)dropLive();});
window.StremoninoPlayer={cutShort:cutShort,warm:warm,open:open,clip:clip,isOpen:function(){return mode!=='';}};
}());
