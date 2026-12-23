(function(){
'use strict';
// You, as Modern shows it on a stick: its sections down the left, the lit one's settings on the right.
var kit=window.StremoninoKit,el=kit.el,make=kit.make,core=window.StremoninoCore,media=window.StremoninoMedia,account=window.StremoninoAccount,carry=window.StremoninoCarry,queue=window.StremoninoQueue,cat=window.StremoninoCatalogue,personal=window.StremoninoPersonal,ask=window.StremoninoAsk.ask;
var VERSION='Stremonino Web 5.5',LAB='https://stremonino-vidaa-lab.foxyhamster32.chatgpt.site/media/',TEST={id:'tt0111161',name:'The Shawshank Redemption'};
var home=el('youHome'),tabsBox=el('youTabs'),pane=el('youPane'),on=false,tab='Logins',inside=false,at=0,tabs=[],stops=[],spots=Object.create(null),status='',pairing=null,sure='',health=null,round=0,timer=null;
function app(){return window.StremoninoApp;}
function ui(){return window.StremoninoTitle;}
function say(t){ui().say(t);}
// ── The look, the menu's name and clock ────────────────────────────────
function look(){
 document.body.setAttribute('data-theme',core.get('theme'));document.documentElement.style.setProperty('--cc-size',core.get('scale')+'%');var d=new Date(),who=name(core.slot);
 el('whoName').textContent=who;el('whoLetter').textContent=who.charAt(0).toUpperCase();el('tvClock').textContent=core.get('clock')==='On'?d.getHours()+':'+('0'+d.getMinutes()).slice(-2):'';
}
/** The name follows the account: the latest one, from whichever device. */
var sending=false;
function names(){
 if(sending||!account.state().connected||!queue.ready())return;var s=queue.settings(),mine=core.named({name:s.name,at:s.nameAt});if(!mine)return;sending=true;
 account.edit('setting',{id:'settings',type:'movie',name:'Settings'},{key:'profileName',on:mine},function(){setTimeout(function(){sending=false;},5000);});
}
function name(i){var n=core.profile(i);return /^Profile \d$/.test(n)&&String(i)===core.base?'Stremonino':n;}
// ── Lines ──────────────────────────────────────────────────────────────
function add(node){pane.appendChild(node);return node;}
function stop(b,id,act){b.setAttribute('data-id',id);b.onclick=act;b.onfocus=function(){at=stops.indexOf(b);inside=true;spots[tab]=at;if(sure&&sure!==id){sure='';setTimeout(draw,0);}var y=b.offsetTop,to=pane.scrollTop,v=pane.clientHeight;if(at===0)to=0;else if(y<to+80)to=y-80;else if(y+b.offsetHeight>to+v-80)to=y+b.offsetHeight-v+80;kit.move(pane,'scrollTop',Math.max(0,Math.min(to,pane.scrollHeight-v)));};stops.push(b);return b;}
/** A line: its name, and what it is now (a value, a switch, or a chevron). */
function line(label,value,act,o){
 o=o||{};var b=make(act?'button':'div','y-line'+(o.hot?' hot':'')+(o.pick?' pick':''));b.appendChild(make('span','y-name',label));
 if(o.toggle!==undefined){var s=make('span','y-switch'+(o.toggle?' on':''));s.appendChild(make('i'));b.appendChild(s);b.setAttribute('aria-pressed',String(!!o.toggle));}
 else if(value)b.appendChild(make('span','y-value',value));if(o.more)b.appendChild(make('span','y-more','›'));if(act)stop(b,o.id||label,act);return add(b);
}
function toggle(label,is,act){return line(label,'',act,{toggle:is});}
function choice(label,value,act){return line(label,value,act,{pick:true});}
function head(t){add(make('h3','y-head',t));}
function note(t,cls){return add(make('p','y-note'+(cls?' '+cls:''),t));}
/** Pressed twice for something that can't be undone. */
function twice(id,label,value,act){var hot=sure===id;line(hot?'Yes, '+label.charAt(0).toLowerCase()+label.slice(1):label,hot?'press again':value,function(){if(sure===id){sure='';act();}else{sure=id;draw();}},{id:id,hot:hot});}
function pickFrom(title,text,list,now,done){ui().panel(title,text,list.map(function(x){return {label:(x[0]===now?'✓  ':'')+x[1],main:x[0]===now,go:function(){done(x[0]);draw();}};}));}
// ── Logins ─────────────────────────────────────────────────────────────
function result(err,stats){
 pairing=null;status=err?/expired/i.test(err)?'The code ran out. Choose the QR code again for a new one.':err:'';
 if(!err){say('Signed in: your Basket and rows are loading');if(!account.state().remembered)status='Signed in until this app closes. Turn on Stay signed in to keep it.';}draw();
}
function phone(){
 status='Getting a code…';pairing={};account.pair(function(url,code){pairing={url:url,code:code};status='Waiting for you to approve it…';draw();},result);draw();
}
function email(){
 ask({title:'Your Stremio email',value:'',ok:'Next',most:254},function(mail){mail=mail.trim();if(!mail)return;setTimeout(function(){ask({title:'Your Stremio password',line:'For '+mail+'. It goes to Stremio only, and isn\'t kept.',secret:true,ok:'Sign in',most:512},function(pass){if(!pass)return;status='Signing in…';account.login(mail,pass,result);draw();});},0);});
}
function drawLogins(){
 var s=account.state(),lib=cat.libraryState(),here=core.sub(core.slot);if(s.connected||here)drawFolk();
 if(s.connected){
  line(here?here.name:'Stremio account',s.busy?'loading…':lib==='unavailable'?'signed in, but your lists didn\'t load':'signed in ✓'+(s.stats?'  ·  '+s.stats.total+' add-on'+(s.stats.total===1?'':'s'):''));
  if(here&&here.pin)note('This profile has a PIN, so it\'s asked for each time, and the app opens as the main login.');
  else toggle('Stay signed in on this TV',s.remembered,function(){var want=!s.remembered,ok=account.remember(want);status=!ok?'This TV wouldn\'t keep the sign-in.':want?'Anyone using this TV can open your account here. It\'s kept until you sign out, or the app isn\'t opened for a week.':'';draw();});
  line('Refresh your add-ons and lists','',function(){status='Refreshing…';folk=null;account.refresh(function(err){status=err||'Refreshed ✓';draw();});draw();});
  if(here)twice('out','Take '+here.name+' off this TV','back to the main login',function(){carry.forget();account.disconnect();core.select(core.base);window.location.reload();});
  else twice('out','Sign out of this TV',core.subs().some(function(x){return x.s.charAt(0)===core.base;})?'and its profiles':'',function(){carry.forget();account.dropPeople();account.disconnect();folk=null;status='Signed out.';draw();});
 }else if(here){
  note(here.name+' isn\'t open. Choose it above to open it again.');line('Back to the main login','',function(){account.openMain();window.location.reload();},{hot:true,more:true});
 }else if(s.pairing){
  var box=make('div','y-qr'),c=make('canvas'),t=make('div');box.appendChild(c);t.appendChild(make('strong','','Scan this with your phone'));t.appendChild(make('p','','Then approve it on Stremio\'s page, signed in to your account there.'));if(pairing&&pairing.code)t.appendChild(make('p','y-code',pairing.code));box.appendChild(t);add(box);
  if(pairing&&pairing.url)try{window.StremoninoQR(c,pairing.url);}catch(e){status='Couldn\'t draw the code. Use your email instead.';}else c.style.visibility='hidden';
  line('Cancel','',function(){account.cancelPair();pairing=null;status='';draw();});
 }else{
  note('Sign in with the Stremio account you use on your phone and Fire Stick. Your Basket, rows and Continue watching come with it, and so do its profiles.');
  line('Sign in with your phone','QR code',phone,{hot:true,more:true});line('Sign in with email and password','',email,{more:true});
 }
 if(status)note(status,'amber');
 head('Other sign-ins on this TV');var row=add(make('div','y-people'));
 [1,2,3,4].forEach(function(i){circle(row,i,name(i),String(i)===core.base,'p'+i,function(){if(String(i)===core.slot){say('You\'re using '+name(i));return;}if(busy())return;if(String(i)===core.base?account.openMain():core.select(i))window.location.reload();else say('This TV wouldn\'t switch');});});
 line('Rename '+name(core.base),'',function(){ask({title:'Name for this sign-in',value:/^Profile \d$/.test(core.profile(core.base))?'':core.profile(core.base),most:24,ok:'Save'},function(v){if(v.trim()&&!core.rename(v))say('This TV wouldn\'t keep the name');names();look();draw();});},{more:true});
 note('For a different Stremio account. Anyone using this TV can switch between them.');
}
function busy(){if(account.state().busy)say('One moment: your account is still loading');return account.state().busy;}
function circle(row,n,label,here,id,act){var b=make('button','y-person t'+((n-1)%4+1)+(here?' here':'')),r=make('span','y-ring',label.charAt(0).toUpperCase());b.appendChild(r);b.appendChild(make('span','',label));stop(b,id,act);row.appendChild(b);}
// Who's on this Stremio sign-in: asked for once when Logins opens, and again after a refresh.
var folk=null,folkBad='',asking=false;
function drawFolk(){
 if(!folk&&!asking&&!folkBad){asking=true;account.people(function(err,list){asking=false;folkBad=err||'';folk=list||null;if(on&&tab==='Logins')draw();});}
 if(!folk){if(folkBad)note('Couldn\'t get the profiles on this sign-in: '+folkBad);return;}
 if(folk.length<2){note('Profiles you add to this login on your phone or Fire Stick show here.');return;}
 head('Profiles on this login');var row=add(make('div','y-people'));
 folk.forEach(function(p,i){var at=p.main?core.base:core.base+'-'+p.id;circle(row,i+1,p.name,at===core.slot,'f'+p.id,function(){
  if(at===core.slot&&account.state().connected){say('You\'re using '+p.name);return;}if(busy())return;
  if(p.main){account.openMain();window.location.reload();return;}
  function go(pin){say('Opening '+p.name+'…');account.openPerson(p,pin,function(err){if(err)say(err);else window.location.reload();});}
  if(p.pin)ask({title:'PIN for '+p.name,value:'',secret:true,most:8,ok:'Open'},function(v){if(v.trim())go(v.trim());});else go('');
 });});
}
// ── The other sections ─────────────────────────────────────────────────
function shared(key,want){say('Saving…');account.edit('setting',{id:'settings',type:'movie',name:'Settings'},{key:key,on:want},function(err){say(err||'Saved for all your devices');draw();});}
function filter(v){say('Saving…');account.edit('rating',{id:'settings',type:'movie',name:'Settings'},v,function(err){say(err||'Saved for all your devices');draw();});}
function languages(first){return first.concat(core.languages.map(function(l){return [l,l];}));}
function drawWatching(){
 var c=media.pref('captions'),a=media.pref('audio'),ok=account.state().connected&&queue.ready(),set=queue.settings();
 line('Subtitles',c==='First available'?'any':c,function(){pickFrom('Subtitles','A subtitle file in this language when your add-ons have one, otherwise the video\'s own.',languages([['Off','Off']]).concat([['First available','Any language']]),c,function(v){media.set('captions',v);var i=media.subtitleLanguages.indexOf(v);if(ok&&set.subLang>=0&&i>=0&&i!==set.subLang)shared('subLang',i);});},{more:true});
 choice('Subtitle size',{80:'small',100:'normal',125:'large',150:'largest'}[core.get('scale')],function(){core.cycle('scale');look();draw();});
 line('Sound',a==='Auto'?'the video\'s own':a,function(){pickFrom('Sound','Chosen when a video has more than one language and the TV\'s browser lets it be changed.',languages([['Auto','The video\'s own']]),a,function(v){media.set('audio',v);});},{more:true});
 toggle('Autoplay next episode',core.get('binge')==='Auto',function(){core.set('binge',core.get('binge')==='Auto'?'Off':'Auto');draw();});
 toggle('Skip intros and recaps',core.get('intros')==='On',function(){core.set('intros',core.get('intros')==='On'?'Off':'On');draw();});
 choice('Picture',{Fit:'fit the screen',Fill:'fill the screen',Stretch:'stretch'}[core.get('fit')],function(){core.cycle('fit');draw();});
 toggle('Carry on from any device',carry.on(),function(){carry.set(!carry.on());draw();});
 if(ok){head('For all your devices');toggle('Follow shows I start',set.autoFollow,function(){shared('autoFollow',!set.autoFollow);});toggle('Show watched films',!set.hideWatched,function(){shared('hideWatched',!set.hideWatched);});
  toggle('Hide spoilers',set.hideSpoilers,function(){shared('hideSpoilers',!set.hideSpoilers);});var more=window.StremoninoMore,rule=more.rule(set.rating);
  choice('Rating filter on rows',more.label(rule),function(){filter(more.next(set.rating));});if(rule)choice('Titles under it',rule.sort?'shown last':'left out',function(){filter({mode:rule.sort?'hide':'sort'});});}
}
function drawStreams(){
 head('Play best on this TV');var q=core.get('limit'),z=core.get('size');
 choice('Best quality to pick',q?q===2160?'4K':q+'p':'any',function(){core.cycle('limit');draw();});choice('Biggest file to pick',z?z+' GB':'any',function(){core.cycle('size');draw();});
 line('Release groups you like',core.groups()||'none',function(){ask({title:'Release groups you like',line:'Separate them with spaces or commas. Play best puts these first.',value:core.groups(),most:80,ok:'Save'},function(v){core.groups(v.trim().replace(/\s*[, ]\s*/g,', '));draw();});},{more:true});
 window.StremoninoCheck.lines({head:head,line:line,note:note,twice:twice,draw:draw});
 var list=media.providers();head('Add-ons that find streams');if(!list.length)note(account.state().connected?'None of your add-ons finds streams.':'Sign in under Logins to use your own.');
 list.forEach(function(p,i){if(p.account)line(p.name,'from your account');else twice('r'+i,'Remove '+p.name,'added here',function(){media.remove(i);draw();});});
 line('Add one until the app closes','by its link',function(){ask({title:'The add-on\'s link',line:'It ends in /manifest.json',value:'https://',most:4096,ok:'Add'},function(v){say('Looking…');media.add(v,function(err){say(err||'Added until the app closes');draw();});});},{more:true});
 note('A TV\'s browser plays direct links, such as those from a debrid service. It can\'t play torrents.');
}
function drawCatalogue(){
 var n=window.StremoninoBrowse.counts();line('Your rows',n?n[0]+' on Browse  ·  '+n[1]+' in the Index':'not loaded yet');
 choice('Start on',personal.startup()==='browse'?'Browse':'Basket',function(){personal.startup(personal.startup()==='browse'?'basket':'browse');draw();});
 note('Rows, folders and combined rows are arranged on your phone or Fire Stick, and show here the same way.');
}
function drawApp(){
 choice('Colour',core.get('theme'),function(){core.cycle('theme');look();draw();});choice('Sliding',{Auto:'when the TV keeps up',On:'always',Off:'never'}[core.get('slide')],function(){core.cycle('slide');draw();});toggle('Clock in the menu',core.get('clock')==='On',function(){core.cycle('clock');look();draw();});choice('Clear the app away during films',{Auto:window.StremoninoRoom.on()?'automatic: on':'automatic: off',On:'always',Off:'never'}[core.get('room')],function(){core.cycle('room');draw();});note('A film gets more of the TV\'s memory this way. When it ends, the app takes a moment to open again.');line('Version',VERSION);
}
var CLIPS=[['720p MP4, H.264 and AAC','advanced/long-avc.mp4','test-long.vtt'],['MP4 with Dolby Digital Plus','avc-eac3.mp4','test-short.vtt'],['MKV with two sounds','advanced/multi.mkv',''],['4K, H.265','advanced/4k-hevc.mp4','test-short.vtt'],['HLS, 720p','advanced/hls/index.m3u8','test-long.vtt'],['MKV with Dolby Digital','mkv-ac3.mkv','test-short.vtt']];
function secs(n){return n<950?'under a second':(n/1000).toFixed(1)+' s';}
function drawChecks(){
 var done=health&&health.every(function(h){return h.text;});line(health?'Check again':'Is everything working?',health?done?'':'checking…':'',check,{id:'check'});
 if(health)health.forEach(function(h){var l=line((h.text?h.ok===null?'–  ':h.ok?'✓  ':'✗  ':'…  ')+h.name,h.text||'checking…');if(h.ok===false)l.className+=' bad';});
 var v=make('video'),can=function(t){try{return v.canPlayType(t)?'yes':'no';}catch(e){return '?';}};
 head('What this TV\'s browser says it plays');line('H.264',can('video/mp4; codecs="avc1.640028"'));line('HEVC (most 4K)',can('video/mp4; codecs="hvc1.1.6.L150.B0"')==='yes'?'yes':can('video/mp4; codecs="hev1.1.6.L150.B0"'));line('AV1',can('video/mp4; codecs="av01.0.08M.08"'));line('Dolby Digital Plus',can('audio/mp4; codecs="ec-3"'));line('MKV files',can('video/x-matroska')==='yes'?'yes':can('video/webm; codecs="vp9"')==='yes'?'not said':'no');
 head('Test the player');CLIPS.forEach(function(c){line(c[0],'',function(){window.StremoninoPlayer.clip({name:c[0],desc:'test clip',url:LAB+c[1],captions:c[2]||null,subtitles:[],test:true});},{more:true});});
 line('Play a link of your own','',function(){ask({title:'A video\'s link',line:'It starts with https://',value:'https://',most:4096,ok:'Play'},function(u){u=media.validURL(u);if(!u){say('That isn\'t a link this TV can open');return;}setTimeout(function(){window.StremoninoPlayer.clip({name:'Your link',desc:'',url:u,subtitles:[],test:true});},0);});},{more:true});
 line('Long film test','whole file or small pieces',filmTest,{more:true});
 line('Memory this browser says the TV has',navigator.deviceMemory?navigator.deviceMemory+' GB':'not said');var cut=null;try{cut=JSON.parse(localStorage.getItem('stw-cut')||'null');}catch(e){}if(cut&&cut.name)line('Last film the TV closed',cut.name+'  ·  '+cut.what+(cut.mbps?'  ·  '+cut.mbps+' Mb/s':'')+'  ·  after '+Math.max(1,Math.round((cut.ran||0)/60))+' min');
 var last=null;try{last=JSON.parse(localStorage.getItem('stw-started')||'null');}catch(e){}
 if(last&&last.open>=0){head('The last film to start');line(last.name||'A link',last.what);line('Finding a stream',secs(last.find));line('The TV opening it',secs(last.open));line(last.under?'Waited after the count':last.from?'Getting to your place':'Getting the first pictures',secs(last.go));}
 var sm=null;try{sm=JSON.parse(localStorage.getItem('stw-smooth')||'null');}catch(e){}
 if(sm&&sm.secs>0){head('How smoothly the last film played');line(sm.name||'A film',sm.what);line('Size of the picture',sm.w+' × '+sm.h+(sm.mbps?'  ·  '+sm.mbps+' Mb/s':''));line('Measured for',sm.secs<90?sm.secs+' s':Math.round(sm.secs/60)+' min');
  line('Pictures skipped',sm.all?sm.lost+' of '+sm.all+'  ·  '+(sm.lost/sm.all*100).toFixed(1)+'%':'this TV doesn\'t count them');if(sm.all)line('Pictures a second',(sm.all/sm.secs).toFixed(1)+'  ·  most skipped at once '+sm.worst);line('App held up',sm.late+' time'+(sm.late===1?'':'s'));line('Stopped to load',sm.stops+' time'+(sm.stops===1?'':'s'));}
 head('This TV');twice('clear','Clear what this TV remembers playing','your account keeps its own',function(){media.clear();if(window.StremoninoRefreshContinue)window.StremoninoRefreshContinue();say('Cleared on this TV');draw();});
}
// ── The long film test (filmtest.html): one copy of one film, played two ways on a bare page ──
function filmTest(){
 var had=null,list=[],seen={};try{had=JSON.parse(localStorage.getItem('stw-filmtest')||'null');}catch(e){}
 function go(){window.location.href='filmtest.html';}
 if(had&&had.name)list.push({label:'Carry on with '+had.name,main:true,go:go});
 media.list().map(function(h){return h.context;}).filter(function(c){return c.type==='movie'&&!c.demo;}).slice(0,5).concat([{id:TEST.id,type:'movie',title:TEST.name}]).forEach(function(c){
  if(seen[c.id])return;seen[c.id]=true;list.push({label:c.title,go:function(){setTimeout(function(){testCopies(c,go);},0);}});});
 ui().panel('Long film test','Plays one film two ways with nothing else open, to see which the TV can keep up for 30 minutes.',list);
}
function testCopies(c,go){
 say('Looking for copies…');media.streams({id:c.id,type:'movie',title:c.title,metaId:c.id},function(r){
  if(!on)return;var list=core.rank(r.streams,null).filter(function(x){return /\.mkv\b/i.test(x.file+' '+x.url+' '+x.desc)&&!(x.quality>1080);}).slice(0,6);
  if(!list.length){say(r.streams.length?'None of its copies are 1080p MKV files. Try another film.':'No copies found. Try another film.');return;}
  ui().panel(c.title,'Choose a copy like the ones the TV has been closing. Both tests use the same one.',list.map(function(x){var what=core.summary(x);
   return {label:what,go:function(){try{localStorage.setItem('stw-filmtest',JSON.stringify({name:c.title,url:x.url,what:what}));localStorage.removeItem('stw-filmruns');}catch(e){say('This TV wouldn\'t keep the choice');return;}go();}};}));
 });
}
/** Each link in the chain, as Health.kt. */
function check(){
 var mine=++round,s=account.state(),list=media.providers().filter(function(p){return p.resources.some(function(r){return (r&&r.name||r)==='stream';});});
 health=[{name:'Stremio account'},{name:'Your lists'},{name:'Streams, with '+TEST.name},{name:'Intro and credits times'}];draw();
 function set(i,ok,text){if(mine!==round||!health)return;health[i].ok=ok;health[i].text=text;if(on&&tab==='Checks')draw();}
 if(!s.connected){set(0,false,'not signed in');set(1,false,'not signed in');}else account.pull(function(err){set(0,!err||/busy/.test(err)?true:false,err&&!/busy/.test(err)?err:'signed in');set(1,cat.libraryState()==='ready',cat.libraryState()==='ready'?'loaded':'didn\'t load');});
 if(!list.length)set(2,false,'no add-ons that find streams');else media.streams({id:TEST.id,type:'movie'},function(r){var bad=r.errors.filter(function(e){return / stream/.test(e);});set(2,r.streams.length>0,r.streams.length?r.streams.length+' that play here'+(bad.length?'  ·  '+bad.length+' add-on didn\'t answer':''):bad.length?bad[0]:'found, but none that a TV browser plays');});
 window.StremoninoSkips.find('tt0903747:1:2',function(a){var r=window.StremoninoSkips.reach();set(3,r==='blocked'?null:true,r==='blocked'?'not reachable from a browser, so no skip button':a.length?'working':'working, none known for the test');});
}
var SECTIONS=[['Logins',drawLogins],['Watching',drawWatching],['Streams',drawStreams],['Catalogue',drawCatalogue],['App',drawApp],['Checks',drawChecks]];
// ── Drawing and the remote ─────────────────────────────────────────────
function draw(){
 if(!on)return;var f=document.activeElement,had=pane.contains(f),id=had&&f.getAttribute('data-id'),onTab=tabsBox.contains(f),top=pane.scrollTop,s=account.state();
 el('youLine').textContent=name(core.slot)+(s.connected?'  ·  signed in':'');tabsBox.textContent='';tabs=SECTIONS.map(function(x){var b=make('button','y-tab'+(x[0]===tab?' on':''),x[0]);b.onfocus=function(){inside=false;if(tab===x[0])return;tab=x[0];sure='';clearTimeout(timer);tabs.forEach(function(t){t.className='y-tab'+(t===b?' on':'');});timer=setTimeout(body,110);};b.onclick=function(){if(tab!==x[0]){tab=x[0];}clearTimeout(timer);body();enter();};tabsBox.appendChild(b);return b;});
 body();pane.scrollTop=top;if(had){var to=stops.filter(function(b){return b.getAttribute('data-id')===id;})[0]||stops[Math.min(at,stops.length-1)];if(to)to.focus();else focusTab();}else if(onTab)focusTab();
}
function body(){pane.textContent='';stops=[];pane.scrollTop=0;add(make('h2','',tab));SECTIONS.filter(function(x){return x[0]===tab;})[0][1]();tabs.forEach(function(t){t.className='y-tab'+(t.textContent===tab?' on':'');});}
function focusTab(){inside=false;var t=tabs.filter(function(b){return b.textContent===tab;})[0];if(t)t.focus();return !!t;}
function enter(){clearTimeout(timer);if(!pane.querySelector('h2')||pane.querySelector('h2').textContent!==tab)body();if(!stops.length)return false;stops[Math.min(spots[tab]||0,stops.length-1)].focus();return true;}
function key(k){
 var f=document.activeElement,back=k===8||k===27||k===461||k===10009,i=tabs.indexOf(f);
 if(i>=0){if(k===38||k===40){var t=tabs[i+(k===38?-1:1)];if(t)t.focus();return true;}if(k===39){spots[tab]=0;enter();return true;}return false;}
 var n=stops.indexOf(f);if(n<0){if(k>=37&&k<=40)return refocus();return false;}
 var people=f.className.indexOf('y-person')>=0;function person(b){return b&&b.className.indexOf('y-person')>=0;}
 if(k===37){if(people&&person(stops[n-1]))stops[n-1].focus();else focusTab();return true;}if(back){focusTab();return true;}
 if(k===39){if(people&&person(stops[n+1]))stops[n+1].focus();return true;}
 if(k===38||k===40){var by=k===38?-1:1,m=n+by;if(people)while(person(stops[m]))m+=by;if(!people&&person(stops[m])){var h=m;while(person(stops[h])){if(/ here/.test(stops[h].className))m=h;h+=by;}}if(stops[m])stops[m].focus();return true;}
 return false;
}
function refocus(){if(!on)return false;if(!tabs.length)draw();return inside&&stops.length?(stops[Math.min(at,stops.length-1)].focus(),true):focusTab();}
function show(focus){on=true;folkBad='';home.hidden=false;sure='';draw();if(focus)focusTab();}
function hide(){if(account.state().pairing){account.cancelPair();pairing=null;}on=false;home.hidden=true;status='';sure='';}
look();setInterval(look,30000);
setTimeout(function(){if(account.restore(function(err){status=err?'Couldn\'t sign in just now: '+err:'';if(err)say('Couldn\'t reach your Stremio account: '+err);draw();}))draw();},0);
window.StremoninoYou={show:show,hide:hide,key:key,refocus:refocus,changed:function(){names();look();if(on&&home.getClientRects().length)draw();},at:function(t){tab=t;inside=false;}};
}());
