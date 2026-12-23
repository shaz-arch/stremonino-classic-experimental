(function(){
'use strict';
// Browse, the Index and Search as Modern shows them on a stick. Browse: the lit title's band over your
// rows. The Index: your folders as tiles, a row opened as a detailed list. Which row goes where comes
// from StremoninoRows, by the arrangement on your account. Nothing is changed from here.
var kit=window.StremoninoKit,el=kit.el,make=kit.make,icon=kit.icon,move=kit.move,R=window.StremoninoRows,cat=window.StremoninoCatalogue,queue=window.StremoninoQueue,account=window.StremoninoAccount;
var home=el('browseHome'),scroll=el('browseScroll'),band=el('browseBand'),RECENT='stremonino-web-searches-v1'+(window.StremoninoSuffix||''),HOUR=3600000,SHELF=30;
var on=false,nav='browse',stacks=null,page=null,rows=[],made=null,madeFrom='',version=0,store=Object.create(null),want=false,marks=Object.create(null),marksFrom='',rest=null,bandTimers=[],banded='',drawn='',find=null;
function app(){return window.StremoninoApp;}
function reset(){stacks={browse:[{kind:'browse'}],index:[{kind:'folder',path:''}],search:[{kind:'search'}]};Object.keys(stacks).forEach(function(k){stacks[k].forEach(ready);});}
function ready(p){p.at={row:'',item:0};p.spots=Object.create(null);p.top=0;return p;}
function today(back){return queue.dayKey(new Date(Date.now()-(back||0)*86400000));}
var MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function nice(day){var p=(day||'').split('-');return p.length===3?Number(p[2])+' '+MONTHS[Number(p[1])-1]+' '+p[0]:'';}
function plural(n,w){return n+' '+w+(n===1?'':'s');}
function poster(m){var u=/^https:\/\//i.test(m.poster||'')?m.poster.replace('/large/','/medium/'):'';return u||(/^tt\d+$/.test(m.id)?'https://images.metahub.space/poster/medium/'+m.id+'/img':'');}
// ── Your rows ──────────────────────────────────────────────────────────
/** "loading" (nothing to show yet), "open" (not signed in: the public rows), "failed" (no add-ons came) or "yours". */
function where(){
 var s=cat.state(),a=account.state();if(s==='signed-out')return a.busy&&!a.pairing?'loading':a.connected?'failed':'open';
 return s==='loading'||cat.libraryState()==='loading'?'loading':'yours';
}
/** Arranged again only when the add-ons or your arrangement changed. */
function arrange(){
 var w=where();if(w==='loading')return;if(w==='failed'){made=null;madeFrom='';return;}var set=queue.ready()?queue.settings():{layout:'',hidden:[]},from=w+'|'+cat.stamp()+'|'+JSON.stringify([set.layout,set.hidden,set.rating||'']);
 if(from===madeFrom)return;var all=cat.addons();
 if(w==='yours'&&(R.comingLists(all,'movie').length||R.comingLists(all,'series').length))all=all.concat([R.coming()]);
 made=R.arrange(all,set);madeFrom=from;version++;store=Object.create(null);
}
function sources(e){return e.addon.id==='stremonino.coming'?'coming':'row';}
/** A row's first titles: asked for once, three rows at a time, the newest request first. */
var line=[],running=0;
function load(e){
 var s=store[e.key];if(s&&(s.state==='loading'||s.state==='ready'&&Date.now()-s.at<HOUR))return;
 store[e.key]={state:'loading',items:s?s.items:null,at:0};line.push({e:e,store:store});pump();
}
function pump(){while(running<3&&line.length)(function(job){
 running++;(sources(job.e)==='coming'?soon:function(e,cb){cat.page(e.addon,e.cat,0,cb);})(job.e,function(err,items){
  running--;var s=job.store[job.e.key];
  if(s){if(err&&!s.items)s.state='failed';else{s.state='ready';s.at=Date.now();if(!err)s.items=unique(items).slice(0,SHELF);}}
  if(job.store===store&&on)filled(job.e.key);pump();});}(line.pop()));}
function unique(a){var seen=Object.create(null);return a.filter(function(m){if(seen[m.id])return false;seen[m.id]=true;return true;});}
/** Coming soon, from your Releases lists in date order; a title sent without its day is looked up. */
function soon(e,cb){
 var type=e.cat.type,lists=R.comingLists(cat.addons(),type),got=[],left=lists.length*2,bad=0;if(!left)return cb(null,[]);
 lists.forEach(function(p,i){[0,20].forEach(function(skip,k){cat.page(p[0],p[1],skip,function(err,items){if(err)bad++;got[i*2+k]=items;if(--left)return;
  if(bad===lists.length*2)return cb(bad);var all=unique([].concat.apply([],got)).slice(0,60),todo=all.filter(function(m){return !m.released;}).slice(0,24),busy=0;
  (function next(){if(!todo.length&&!busy)return cb(null,R.byDay(all,today(),today(31)));while(busy<2&&todo.length){busy++;(function(m){cat.meta(m,function(d){busy--;var r=d&&String(d.released||'').slice(0,10);if(/^\d{4}-\d\d-\d\d$/.test(r))m.released=r;next();});}(todo.shift()));}}());});});});
}
// ── A title's marks and where it opens ─────────────────────────────────
function readMarks(){var from=queue.version()+'|'+window.StremoninoMedia.raw().length+'|'+today();if(from===marksFrom)return false;marksFrom=from;var d=queue.read(window.StremoninoMedia.raw(),Date.now());marks=d.marks;page_continue=d.folders.CONTINUE.slice(0,20);return true;}
var page_continue=[];
var MARK={watched:'watched','continue':'history',next:'next',ready:'ready',better:'better',waiting:'waiting',checkout:'basket',favourite:'heart'};
function open(m,b){
 if(m.collection||m.type!=='movie'&&m.type!=='series'){push({kind:'collection',title:m});return;}
 app().open(m,b,m.video||null);
}
/** The remote's Play button on a poster: into Checkout, or out again. */
function checkout(m){
 if(!m||!account.state().connected||!queue.ready()||m.type!=='movie'&&m.type!=='series')return;var was=queue.title(m.id,m.type).checkout,ui=window.StremoninoTitle;ui.say('Saving…');
 account.edit('checkout',{id:m.id,type:m.type,name:m.name,year:String(m.year||'').replace(/[–-]$/,'')},!was,function(err){ui.say(err||m.name+(was?': taken off Checkout':': in Checkout'));changed();});
}
// ── Pieces ─────────────────────────────────────────────────────────────
function addRow(key,node,items,extra){var r={key:key,el:node,items:items,strip:null};if(extra)Object.keys(extra).forEach(function(k){r[k]=extra[k];});wire(r);rows.push(r);return r;}
function wire(r){r.items.forEach(function(b,n){b.onfocus=function(){focused(r,n);};});}
function chip(text,act,glyph,cls){var b=make('button','bchip'+(cls?' '+cls:''));if(glyph)b.appendChild(icon(glyph));b.appendChild(make('span','',text));b.onclick=act;return b;}
function word(m){return m.released?m.released>today()?'OUT '+nice(m.released).split(' ').slice(0,2).join(' ').toUpperCase():m.released>today(30)?'NEW':'':'';}
function tile(m,n,named){
 var b=make('button','bp'),im=kit.picture(poster(m),'bp-img'),k=marks[m.id];im.setAttribute('data-n',n);b.setAttribute('aria-label',m.name+(m.year?' · '+m.year:''));b.setAttribute('data-id',m.id);
 b.appendChild(make('span','bp-name',m.name));b.appendChild(im);
 var foot=make('span','bp-foot'),w=word(m);foot.appendChild(make('span','bp-word'+(w==='NEW'?' new':''),w));var right=make('span','bp-kind');if(m.rating)right.appendChild(make('b','',m.rating));
 right.appendChild(document.createTextNode(m.type==='movie'?'FILM':m.type==='series'?'SHOW':''));foot.appendChild(right);b.appendChild(foot);
 if(k){var t=make('span','bp-mark');t.appendChild(icon(MARK[k]));t.appendChild(make('span','',k));b.appendChild(t);}
 b.onclick=function(){open(m,b);};b.title_=m;return b;
}
function note(text,act){var b=make('button','bp bp-note',text);b.onclick=act||function(){};return b;}
/** A row's titles by the rating filter; your own lists are left as they are. */
function sifter(e){return e&&queue.ready()&&!R.personal(e.cat)?window.StremoninoMore.rule(queue.settings().rating):null;}
function sifted(x,e){var r=x&&x.items&&sifter(e);return r?{state:x.state,items:window.StremoninoMore.sift(x.items,r)}:x;}
/** A row of posters, built only while it's near the remote. [src]: {state, items}; [all]: opens the whole row. */
function posterRow(key,name,tag,src,all,entry,named){
 var s=make('section','bshelf late'+(named?' named':'')),h=make('div','bhead'),strip=make('div','bstrip');h.appendChild(make('h2','',name));if(tag)h.appendChild(make('span','bcount',tag));s.appendChild(h);s.appendChild(strip);
 var r=addRow(key,s,[],{strip:strip,late:true,entry:entry||null});
 var built=0;
 function put(b,n){b.onfocus=function(){focused(r,n);};if(named&&b.title_){var w=make('div','bp-wrap');w.appendChild(b);w.appendChild(make('span','bp-under',b.title_.name));strip.appendChild(w);}else strip.appendChild(b);}
 /** Its posters up to the [to]th: the rest are made as the remote gets there. */
 function grow(to){
  if(built<0)return;for(;built<r.list.length&&built<=to;built++){var t=tile(r.list[built],built,named);r.items.push(t);put(t,built);}
  if(built>=r.list.length){built=-1;if(all){var b=make('button','bp bp-all');b.appendChild(make('strong','','All'));b.appendChild(make('span','',name));b.onclick=all;r.items.push(b);put(b,r.items.length-1);}}
 }
 r.fill=function(){
  if(r.full)return;r.full=true;r.grow=null;var x=sifted(src(),entry),had=strip.contains(document.activeElement);strip.textContent='';r.list=[];
  if(!x||x.state==='loading'&&!x.items)r.items=[note('Loading…')];else if(x.state==='failed')r.items=[note('Couldn\'t load this row. Press OK to try again.',function(){delete store[entry.key];load(entry);r.full=false;r.fill();})];
  else if(!x.items.length)r.items=[note('Nothing in this row right now.')];
  else{r.list=x.items;r.items=[];built=0;r.grow=grow;}
  if(r.grow)grow(Math.max(9,(page.spots[key]||0)+10));else r.items.forEach(function(b){put(b,r.items.indexOf(b));});
  var n=Math.min(page.spots[key]||0,r.items.length-1);if(n>0)strip.scrollLeft=Math.max(0,box(r.items[n]).offsetLeft-48);if(had)r.items[Math.max(0,n)].focus();
 };
 r.empty=function(){if(!r.full||strip.contains(document.activeElement))return;r.full=false;r.grow=null;r.items=[];strip.textContent='';};
 return r;
}
function box(b){return b.parentNode&&b.parentNode.className==='bp-wrap'?b.parentNode:b;}
function top(name,line_,chips,extra){
 var s=make('section','btop'),t=make('div','btop-line');t.appendChild(make('h1','',name));var c=make('div','btop-chips');chips.forEach(function(b){c.appendChild(b);});t.appendChild(c);s.appendChild(t);s.appendChild(make('p','bstatus dim',line_||' '));scroll.appendChild(s);
 return addRow('top',s,chips);
}
function notice(glyph,title,text,button,act){
 var h=make('section','bnotice'),stops=[];h.appendChild(icon(glyph));h.appendChild(make('h2','',title));h.appendChild(make('p','',text));if(button){var b=make('button','primary',button);b.onclick=act;h.appendChild(b);stops.push(b);}scroll.appendChild(h);addRow('notice',h,stops);
}
/** Nothing to show yet, or the account's add-ons didn't come. */
function waiting(what){if(where()==='failed')notice('rows','Couldn\'t get your add-ons','Stremio didn\'t send them. Your rows are safe on your account.','Try again',again);else notice('rows','Loading your '+what+'…','Getting your add-ons and your arrangement.');}
function again(){account.refresh(function(err){if(err)window.StremoninoTitle.say(err);changed();});changed();}
// ── Browse ─────────────────────────────────────────────────────────────
function drawBrowse(){
 band.hidden=!made;home.className='has-band';
 if(!made){home.className='';waiting('rows');return;}
 var open_=where()==='open';if(open_||!queue.ready()){var s=make('section','bopen');s.appendChild(make('span','',open_?'Popular right now. Sign in with Stremio for your own rows.':'Couldn\'t load your arrangement, so these are in your add-ons\' own order.'));var b=chip(open_?'Sign in':'Try again',open_?function(){app().settings();}:again);s.appendChild(b);scroll.appendChild(s);addRow('open',s,[b]);}
 if(page_continue.length){
  var c=make('section','bshelf'),h=make('div','bhead'),strip=make('div','bstrip');h.appendChild(make('h2','','Continue watching'));c.appendChild(h);
  var cards=page_continue.map(function(i,n){
   var x=make('button','bwide'),im=kit.picture(/^tt\d+$/.test(i.titleId)?'https://images.metahub.space/background/medium/'+i.titleId+'/img':i.poster,'bp-img');im.setAttribute('data-n',n);x.setAttribute('data-id',i.titleId);x.setAttribute('aria-label',i.name);x.appendChild(im);x.appendChild(make('span','bwide-veil'));
   var ep=/:(\d+):(\d+)$/.exec(i.video||''),t=i.badge?(i.progress&&ep?'S'+('0'+ep[1]).slice(-2)+'E'+('0'+ep[2]).slice(-2)+' · ':'')+(i.progress?'':'Next: ')+i.badge:'';if(t)x.appendChild(make('span','bp-badge',t));x.appendChild(make('strong','',i.name));
   if(i.progress){var bar=make('span','bp-bar'),f=make('i');f.style.width=Math.round(i.progress*100)+'%';bar.appendChild(f);x.appendChild(bar);}
   var m={id:i.titleId,type:i.type==='movie'?'movie':'series',name:i.name,year:i.year||'',poster:'',genres:[],video:i.video||null};x.title_=m;x.onclick=function(){open(m,x);};return x;});
  cards.forEach(function(x){strip.appendChild(x);});c.appendChild(strip);scroll.appendChild(c);addRow('continue',c,cards,{strip:strip});
 }
 if(!made.front.length)notice('rows','No rows on Browse','Your rows are all in the Index, or none of your add-ons has any. You can put rows on Browse from your phone.');
 made.front.forEach(function(e){var r=posterRow(e.key,e.name,e.tag,function(){return store[e.key];},function(){push({kind:'list',entry:e});},e);scroll.appendChild(r.el);});
 light(null);
}
/** The band follows the remote once it has rested a moment. */
function light(m){
 bandTimers.forEach(clearTimeout);bandTimers=[];if(nav!=='browse'||page.kind!=='browse')return;
 if(!m){if(!banded)words(null);return;}if(banded===m.id)return;
 bandTimers.push(setTimeout(function(){banded=m.id;words(m);},140),setTimeout(function(){picture(m);},380));
 if(!m.description||!m.genres.length)bandTimers.push(setTimeout(function(){app().full(m,function(d,bad){if(bad||banded!==m.id)return;['description','runtime','rating','background'].forEach(function(k){if(!m[k]&&d[k])m[k]=d[k];});if(!m.year&&d.year)m.year=d.year;if(!m.genres.length)m.genres=d.genres||[];words(m);});},750));
}
function words(m){
 el('bandName').textContent=m?m.name:'Browse';el('bandKind').textContent=m?m.type==='movie'?'Film':m.type==='series'?'Show':R.typeLabel(m.type):'';
 el('bandFacts').textContent=m?[m.year,m.runtime,m.rating?'★ '+m.rating:''].filter(Boolean).map(function(x){return '  ·  '+x;}).join(''):'';
 el('bandGenres').textContent=m?m.genres.slice(0,4).join(', '):'';el('bandStory').textContent=m?m.description||'':made?plural(made.front.length,'row'):'';
}
function picture(m){
 var root=el('bandPic'),url=m.background||(/^tt\d+$/.test(m.id)?'https://images.metahub.space/background/medium/'+m.id+'/img':'');if(root.getAttribute('data-for')===m.id)return;root.setAttribute('data-for',m.id);
 while(root.childNodes.length>1)root.removeChild(root.firstChild);if(!url){root.textContent='';return;}url=kit.small(url,'band');
 var im=make('img');im.alt='';im.onload=function(){im.className='in';setTimeout(function(){while(im.parentNode===root&&root.firstChild!==im)root.removeChild(root.firstChild);},450);};im.onerror=function(){if(im.parentNode===root)root.textContent='';};root.appendChild(im);im.src=url;
}
// ── The Index ──────────────────────────────────────────────────────────
function shownFrom(a){var n=a.name.split('|')[0].trim(),low;if(!/\(stick\)/i.test(n))return n;n=n.replace(/\s*\(stick\)\s*/ig,' ').trim();low=n.toLowerCase().replace(/ /g,'');return low.indexOf('aiometadata')>=0||low.indexOf('catalog')>=0?'Stremonino catalogue':n+' (Stremonino)';}
function drawFolder(){
 var root=page.path==='',n=made?R.find(made.tree,page.path):null;if(made&&!n){stacks.index=[ready({kind:'folder',path:''})];page=stacks.index[0];return drawFolder();}
 if(!made){top('Index','',[]);waiting('folders');return;}
 var folders=n.folders,entries=n.rows,open_=where()==='open';if(page.az){folders=R.stable(folders,function(a,b){return a.name.toLowerCase()<b.name.toLowerCase()?-1:1;});entries=R.stable(entries,function(a,b){return a.name.toLowerCase()<b.name.toLowerCase()?-1:1;});}
 var chips=root?open_?[chip('Sign in',function(){app().settings();})]:[]:[chip('Back',back),chip('Sort: '+(page.az?'A–Z':'your order'),function(){page.az=!page.az;page.at={row:'top',item:1};draw(true);})];
 top(root?'Index':R.parts(page.path).join(' › '),root?open_?'Sign in with Stremio to see your own folders.':folders.length?plural(folders.length,'folder')+' · '+plural(n.count,'row'):'No folders: every row is on Browse.':[folders.length?plural(folders.length,'folder'):'',entries.length||!folders.length?plural(entries.length,'row'):''].filter(Boolean).join(' · '),chips);
 var seen=Object.create(null),tiles=folders.map(function(f){return itile(f.name,plural(f.count,'row'),'folder','f:'+f.path,function(){push({kind:'folder',path:f.path});});}).concat(entries.filter(function(e){if(seen[e.key])return false;return seen[e.key]=true;}).map(function(e){return itile(e.name,shownFrom(e.addon).slice(0,22)+' · '+R.typeLabel(e.cat.type),'rows','r:'+e.key,function(){push({kind:'list',entry:e});});}));
 for(var i=0;i<tiles.length;i+=4){var s=make('section','igrid'),four=tiles.slice(i,i+4);four.forEach(function(b){s.appendChild(b);});scroll.appendChild(s);addRow('g'+i/4,s,four,{byPlace:true});}
}
function itile(name,detail,glyph,id,act){var b=make('button','itile');b.appendChild(icon(glyph));b.appendChild(make('strong','',name));b.appendChild(make('span','',detail));b.setAttribute('data-id',id);b.onclick=act;return b;}
// ── A row as a detailed list ───────────────────────────────────────────
function drawList(){
 var p=page,e=p.entry,hide=e&&queue.ready()&&queue.settings().hideWatched;if(!p.items){p.items=p.titles||[];p.sort=0;p.sent=0;p.seen=Object.create(null);p.ended=!!p.titles;}
 var name=e?e.name:p.name||p.title.name,line_=e?shownFrom(e.addon)+' · '+R.typeLabel(e.cat.type)+(hide?' · watched hidden':''):p.title?p.items.length?'Films in this collection: '+p.items.length:'Collection':plural(p.items.length,'title');
 top(name,line_,[chip('Back',back),chip('Sort: '+(p.sort?R.SORTS[p.sort]:p.title?'release order':p.entry?R.SORTS[0]:'best match'),function(){p.sort=(p.sort+1)%5;p.at={row:'top',item:1};draw(true);})]);
 var h=make('div','mheads');[['Title',''],['Out','c1'],['Score','c2'],['Type','c3']].forEach(function(x){h.appendChild(make('span',x[1],x[0]));});scroll.appendChild(h);
 p.lines=0;p.foot=make('p','mfoot','');scroll.appendChild(p.foot);lines(R.sort(window.StremoninoMore.sift(p.items,sifter(e)).filter(function(m){return !hide||marks[m.id]!=='watched';}),p.sort));foot();if(!p.items.length&&!p.busy&&!p.ended&&!p.error)more();
}
function lines(list){
 var f=document.createDocumentFragment();list.forEach(function(m){
  var b=make('button','mline'),im=kit.picture(poster(m),'brow-img'),t=make('span','mline-text'),s=make('strong'),k=marks[m.id],g=R.genreLine(m),run=m.type!=='movie'&&/[-–]\s*$/.test(m.year),n=nice(m.released);
  b.appendChild(im);if(k)s.appendChild(icon(MARK[k]));s.appendChild(make('span','',m.name));t.appendChild(s);if(g)t.appendChild(make('small','',g));b.appendChild(t);
  b.appendChild(make('span','c1',n?n+(run?'–':''):m.year));b.appendChild(make('span','c2',m.rating?'★ '+m.rating:''));b.appendChild(make('span','c3',m.type==='movie'?'Film':m.type==='series'?'Show':'Collection'));b.setAttribute('data-id',m.id);b.title_=m;b.onclick=function(){open(m,b);};
  f.appendChild(b);addRow('m'+page.lines++,b,[b],{one:true});});scroll.insertBefore(f,page.foot);
}
function foot(){var p=page;if(!p.foot)return;p.foot.textContent=p.busy?'Loading…':p.error?'Couldn\'t load '+(p.items.length?'more. Press down to try again.':'it. Press down to try again.'):!p.items.length?'Nothing in this row right now.':p.ended?'── end of list: '+plural(p.items.length,'title')+' ──':'';}
function more(){
 var p=page;if(p.busy||p.ended)return;p.busy=true;p.error=false;foot();
 function got(err,items,sent){
  p.busy=false;var was=p.items.length;if(err){p.error=true;p.failedAt=Date.now();}else{p.sent+=sent;var fresh=items.filter(function(m){if(p.seen[m.id])return false;p.seen[m.id]=true;return true;});p.items=p.items.concat(fresh);if(!sent||!fresh.length)p.ended=true;if(p.title)p.ended=true;}
  if(!on||page!==p)return;var hide=p.entry&&queue.ready()&&queue.settings().hideWatched;
  if(was&&!p.sort&&!(sifter(p.entry)||{}).sort)lines(window.StremoninoMore.sift(p.items.slice(was),sifter(p.entry)).filter(function(m){return !hide||marks[m.id]!=='watched';}));else draw(false);foot();near();
  if(!was&&p.items.length&&!p.moved){p.at={row:'m0',item:0};refocus();}
 }
 if(p.title)return cat.meta(p.title,function(d){var v=d&&Array.isArray(d.videos)?d.videos:[],items=v.filter(function(x){return x&&cat.validId(x.id);}).map(function(x){return {id:x.id,type:'movie',name:String(x.title||x.name||x.id),released:/^\d{4}-\d\d-\d\d/.test(x.released||'')?x.released.slice(0,10):'',year:'',rating:'',runtime:'',genres:[],description:String(x.overview||''),poster:'',background:''};});items=R.stable(items,function(a,b){var q=a.released||'9999',w=b.released||'9999';return q<w?-1:q>w?1:0;});got(!d,items,items.length);});
 if(sources(p.entry)==='coming')return soon(p.entry,function(err,items){got(err,items||[],items?items.length:0);p.ended=true;foot();});
 cat.page(p.entry.addon,p.entry.cat,p.sent,got);
}
// ── Search ─────────────────────────────────────────────────────────────
var KEYS=['1234567890','qwertyuiop','asdfghjkl\'','zxcvbnm-&:'];
function recent(){try{var a=JSON.parse(localStorage.getItem(RECENT)||'[]');return Array.isArray(a)?a.filter(function(x){return typeof x==='string';}).slice(0,8):[];}catch(e){return [];}}
function remember(q){try{localStorage.setItem(RECENT,JSON.stringify([q].concat(recent().filter(function(x){return x.toLowerCase()!==q.toLowerCase();})).slice(0,8)));}catch(e){}}
/** The box and its keys stay as they are while results come and go beneath them. */
function finder(){
 if(find)return find;var s=make('section','sfind'),form=make('form','sform'),input=make('input'),go=make('button','primary','Search'),fresh=chip('New search',function(){input.value='';page.q='';page.at={row:'box',item:0};run++;draw(true);}),keys=make('div','skeys'),board=[];
 input.type='text';input.readOnly=true;input.maxLength=80;input.placeholder='Film or show name';input.setAttribute('aria-label','Film or show name');input.setAttribute('autocomplete','off');input.setAttribute('enterkeyhint','search');go.type='submit';fresh.type='button';
 s.appendChild(make('h1','','Search'));form.appendChild(icon('search'));form.appendChild(input);form.appendChild(go);form.appendChild(fresh);s.appendChild(form);keys.hidden=true;
 function add(chars,wide){var r=make('div','skey-row'),stops=chars.map(function(c){var b=make('button','skey'+(wide?' wide':''),c[0]);b.type='button';b.onclick=function(){c[1]();};r.appendChild(b);return b;});keys.appendChild(r);board.push({key:'key'+board.length,el:r,items:stops,strip:null,byPlace:true});}
 KEYS.forEach(function(k){add(k.split('').map(function(c){return [c.toUpperCase(),function(){type(c);}];}));});add([['Space',function(){type(' ');}],['Delete',function(){input.value=input.value.slice(0,-1);}],['Clear',function(){input.value='';}],['Search',function(){start(input.value);}]],true);s.appendChild(keys);
 function type(c){input.value=(input.value+c).slice(0,80);}
 form.onsubmit=function(ev){ev.preventDefault();if(document.activeElement===input&&input.readOnly)keyboard(true);else start(input.value);};
 // A tap or a mouse gets the device's own keyboard; the remote's OK gets the keys below.
 input.onclick=function(ev){if(ev.detail>0&&input.readOnly){input.readOnly=false;input.blur();input.focus();}};input.onblur=function(){setTimeout(function(){if(document.activeElement!==input)input.readOnly=true;},0);};
 find={el:s,input:input,go:go,fresh:fresh,keys:keys,board:board,type:type};return find;
}
function keyboard(show){find.keys.hidden=!show;page.at=show?{row:'key1',item:0}:{row:'box',item:0};draw(true);}
var run=0;
function start(q){
 q=q.trim();if(q.length<2){window.StremoninoTitle.say('Type at least two letters');return;}var p=stacks.search[0],mine=++run;remember(q);find.input.value=q;find.keys.hidden=true;
 p.q=q;p.got=[];p.done=0;p.failed=0;p.fresh=true;p.spots=Object.create(null);p.at={row:'box',item:1};p.sources=[];
 R.rowAddons(cat.addons()).forEach(function(a){if(!a.local)a.rows.forEach(function(c){if(R.searchable(c)&&c.id!=='gemini.search')p.sources.push([a,c]);});});draw(true);
 p.sources.forEach(function(s,i){cat.search(s[0],s[1],q,function(err,items){
  if(mine!==run)return;p.done++;if(err)p.failed++;p.got[i]=items.map(function(m){m.collection=R.isCollection(m,s[0].name,s[1].type);return m;});
  clearTimeout(p.timer);p.timer=setTimeout(function(){if(on&&mine===run&&page===p)results(true);},p.done===p.sources.length?0:350);});});
}
function drawSearch(){var f=finder();while(scroll.firstChild)scroll.removeChild(scroll.firstChild);scroll.appendChild(f.el);results(false);}
function results(live){
 var p=page,f=find,had=live&&scroll.contains(document.activeElement)&&!f.el.contains(document.activeElement),id=had&&document.activeElement.getAttribute('data-id');while(scroll.lastChild!==f.el)scroll.removeChild(scroll.lastChild);
 rows=[];f.fresh.hidden=!p.q&&!f.input.value;addRow('box',f.el,[f.input,f.go].concat(f.fresh.hidden?[]:[f.fresh]));if(!f.keys.hidden)f.board.forEach(function(r){wire(r);rows.push(r);});
 if(!f.keys.hidden){if(!live)near();return;}
 if(!p.q){
  var old=recent();if(old.length){scroll.appendChild(make('h2','sgroup','Recent searches'));var bar=make('section','bbar wrap'),stops=old.map(function(q){return chip(q,function(){start(q);});}).concat([chip('Clear',function(){try{localStorage.removeItem(RECENT);}catch(e){}p.at={row:'box',item:0};draw(true);})]);stops.forEach(function(b){bar.appendChild(b);});scroll.appendChild(bar);addRow('recent',bar,stops);}
  near();return;
 }
 var seen=Object.create(null),all=[];p.got.forEach(function(a){(a||[]).forEach(function(m){var k=m.type+':'+m.id;if(!seen[k]){seen[k]=true;all.push(m);}});});
 var g=R.group(all,p.q),done=p.done>=p.sources.length,places=made?R.places(made,p.q):[];
 scroll.appendChild(make('p','sline',!p.sources.length?'None of your add-ons can search.':!done?'Searching '+plural(p.sources.length,'catalogue')+'… '+p.done+' done':(all.length?'Results for “'+p.q+'”':p.failed===p.sources.length?'Couldn\'t search just now. Press Search to try again.':'Nothing found for “'+p.q+'”')+(p.failed&&all.length?' · '+p.failed+' didn\'t answer':'')));
 [['best','Best matches',g.best],['films','Films',g.films],['shows','Shows',g.shows],['collections','Collections',g.collections]].forEach(function(x){
  if(!x[2].length)return;var r=posterRow(x[0],x[1],x[0]==='best'?'':String(x[2].length),function(){return {state:'ready',items:x[2].slice(0,20)};},x[0]==='best'?null:function(){push({kind:'titles',name:x[1],titles:x[2]});},null,true);scroll.appendChild(r.el);});
 if(places.length){scroll.appendChild(make('h2','sgroup','Folders & rows'));places.forEach(function(x,i){var b=make('button','splace');b.appendChild(icon(x.node?'folder':'rows'));b.appendChild(make('strong','',x.name));b.appendChild(make('span','',x.where+' ›'));b.onclick=function(){push(x.node?{kind:'folder',path:x.node.path}:{kind:'list',entry:x.row});};scroll.appendChild(b);addRow('p'+i,b,[b]);});}
 near();
 // The remote goes to the first result once there is one, unless it has moved on; mid-results it stays on its title.
 if(live&&p.fresh&&(all.length||done&&places.length)&&f.el.contains(document.activeElement)){p.fresh=false;p.at={row:all.length?'best':'p0',item:0};refocus();}
 else if(had){var r=rowOf(p.at.row);if(r&&r.fill)r.fill();if(r&&id)r.items.some(function(b,n){if(b.getAttribute('data-id')===id){p.at.item=n;return true;}return false;});refocus();}
}
// ── Drawing, moving and keeping the remote's place ─────────────────────
function push(p){page.top=scroll.scrollTop;ready(p);stacks[nav].push(p);draw(true);}
function back(){if(stacks[nav].length<2)return false;stacks[nav].pop();draw(true);return true;}
function draw(focus){
 var had=scroll.contains(document.activeElement),keep=page;page=stacks[nav][stacks[nav].length-1];arrange();readMarks();if(keep===page&&had)page.top=scroll.scrollTop;
 rows=[];swiped=-1;band.hidden=true;home.className='';if(page.kind!=='search')scroll.textContent='';
 if(page.kind==='browse')drawBrowse();else if(page.kind==='folder')drawFolder();else if(page.kind==='search')drawSearch();else drawList();
 scroll.scrollTop=page.top;near();drawn=signature();if(focus||had)want=!refocus();
}
function signature(){return where()+'|'+(made?version:'')+'|'+(where()==='yours'&&!queue.ready())+'|'+(page.kind==='browse'?JSON.stringify(page_continue):'');}
function rowOf(k){for(var i=0;i<rows.length;i++)if(rows[i].key===k)return rows[i];return null;}
function rowIndex(){for(var i=0;i<rows.length;i++)if(rows[i].key===page.at.row)return i;return -1;}
/** Rows around the remote are built and filled; far ones are emptied (an old TV holds little at once). */
var ahead=null;
function ripe(r){var s=page.spots[r.key]||0;r.fill();if(r.grow)r.grow(s+10);kit.fetchPictures(r.el,s-3,s+9);}
function near(){
 var n=swiped<0?Math.max(0,rowIndex()):Math.min(swiped,rows.length-1);
 var later=[];rows.forEach(function(r,i){
  var d=i-n;if(r.late){if(d>=-1&&d<=1)ripe(r);else if(d>=-2&&d<=3)later.push(r);else if(d<-4||d>6)r.empty();}
  else if(r.one){var im=r.el.querySelector('img');if(d>=-9&&d<=14){if(im.getAttribute('data-src')){im.src=im.getAttribute('data-src');im.removeAttribute('data-src');}}else if((d<-40||d>50)&&im.getAttribute('src')){im.setAttribute('data-src',im.getAttribute('src'));im.removeAttribute('src');}}
  else if(Math.abs(d)<3&&r.strip)kit.fetchPictures(r.el,(page.spots[r.key]||0)-3,(page.spots[r.key]||0)+7);});
 // The rows beyond the next: one at a time, once the remote has paused.
 clearTimeout(ahead);(function next(){if(later.length)ahead=setTimeout(function(){if(!on)return;ripe(later.shift());next();},110);}());
 clearTimeout(rest);rest=setTimeout(function(){if(!on)return;rows.slice(Math.max(0,n-1),n+4).reverse().forEach(function(r){if(r.entry&&!(store[r.entry.key]&&store[r.entry.key].state==='failed'))load(r.entry);});},120);
 if(page.lines&&!page.titles&&!page.ended&&n>rows.length-10&&!(page.failedAt&&Date.now()-page.failedAt<3000))more();
}
/** Swiped with a finger rather than the remote: what's on screen is what counts. */
var swipe=null,swiped=-1;
scroll.addEventListener('scroll',function(e){clearTimeout(swipe);var t=e.target;swipe=setTimeout(function(){
 if(!seenNow())return;if(t!==scroll){var w=t.querySelector('.bwide')?336:166,x=Math.floor(t.scrollLeft/w);rows.forEach(function(r){if(r.strip===t&&r.grow)r.grow(x+14);});kit.fetchPictures(t,x-3,x+10);return;}
 var y=scroll.scrollTop,h=scroll.clientHeight,a=rowOf(page.at.row);if(swiped<0&&a&&a.el.offsetTop+a.el.offsetHeight>y&&a.el.offsetTop<y+h)return;for(var i=0;i<rows.length;i++)if(rows[i].el.offsetTop+rows[i].el.offsetHeight>y){swiped=i+(rows[i].one?3:1);near();return;}
},90);},true);
function filled(k){if(page.kind!=='browse')return;var r=rowOf(k);if(r&&r.full){r.full=false;r.fill();kit.fetchPictures(r.el,(page.spots[k]||0)-3,(page.spots[k]||0)+9);}}
function focused(r,n){
 if(page.kind!=='search'&&page.lines!==undefined&&(r.key!=='top'||n))page.moved=true;page.at={row:r.key,item:n};page.spots[r.key]=n;want=false;swiped=-1;near();
 var b=r.items[n];place(r,b);if(page.kind==='browse'&&b.title_)light(b.title_);
}
function place(r,b){
 var view=scroll.clientHeight,y=r.el.offsetTop,h=r.el.offsetHeight,to=scroll.scrollTop;
 if(r.late||r.strip||r.key==='open')to=r===rows[0]||page.kind==='browse'?y-4:y-70;
 else if(r.key==='top'||r.key==='box'||r.key.indexOf('key')===0)to=0;
 else if(y<to+110)to=y-110;else if(y+h>to+view-70)to=y+h-view+70;
 move(scroll,'scrollTop',Math.max(0,Math.min(to,scroll.scrollHeight-view)));
 if(r.strip&&b)move(r.strip,'scrollLeft',Math.max(0,Math.min(box(b).offsetLeft-48,r.strip.scrollWidth-r.strip.clientWidth)));
}
function refocus(){
 if(!on||!page)return false;var r=rowOf(page.at.row);if(r&&r.late)r.fill();
 if(!r||!r.items.length){page.at.item=0;var first=page.kind==='browse'?['continue']:page.kind==='search'?['box']:page.kind==='folder'?['g0']:['m0'];r=null;first.some(function(k){r=rowOf(k);return !!r;});if(!r&&page.kind==='browse')r=rows.filter(function(x){return x.late;})[0];r=r||rows.filter(function(x){return x.items.length;})[0];if(r&&r.late)r.fill();}
 if(!r||!r.items.length)return false;r.items[Math.min(page.at.item,r.items.length-1)].focus();return true;
}
// ── The remote ─────────────────────────────────────────────────────────
function key(k,ev){
 var node=document.activeElement,isBack=k===8||k===27||k===461||k===10009;
 if(find&&node===find.input&&!node.readOnly){if(k===13||k!==38&&k!==40&&k!==27&&k!==461&&k!==10009)return false;}
 else if(page.kind==='search'&&ev&&ev.key&&ev.key.length===1&&/[\w'&:-]/.test(ev.key)&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&find.el.contains(node)){find.type(ev.key.toLowerCase());return true;}
 if(isBack){if(find&&page.kind==='search'&&!find.keys.hidden){keyboard(false);return true;}return back();}
 if(k===415||k===179||k===463){checkout(node.title_);return true;}
 var n=rowIndex(),r=rows[n];if(!r||!r.el.contains(node)){if(k>=37&&k<=40)return refocus();return false;}
 var i=r.items.indexOf(node);if(i<0)i=page.at.item;
 if(k===37){if(i>0){r.items[i-1].focus();return true;}return false;}
 if(k===39){if(i<r.items.length-1)r.items[i+1].focus();return true;}
 if(k===38||k===40){
  var by=k===38?-1:1,m=n+by;for(;rows[m];m+=by){if(rows[m].late)rows[m].fill();if(rows[m].items.length)break;}var to=rows[m];if(!to){if(page.error)more();return true;}var pick=0;
  if(to.byPlace){var x=node.getBoundingClientRect(),c=r.byPlace?x.left+x.width/2:0,best=Infinity;to.items.forEach(function(b,q){var a=b.getBoundingClientRect(),d=Math.abs(a.left+a.width/2-c);if(d<best){best=d;pick=q;}});}
  else pick=Math.min(page.spots[to.key]||0,to.items.length-1);
  to.items[pick].focus();return true;
 }
 return false;
}
// ── In and out ─────────────────────────────────────────────────────────
function seenNow(){return on&&home.getClientRects().length>0;}
function changed(){
 if(!seenNow())return;arrange();var fresh=readMarks();
 if(signature()!==drawn){draw(want&&document.activeElement&&document.activeElement.getAttribute('data-nav')===nav);return;}
 if(fresh)rows.forEach(function(r){if(r.late&&r.full){r.full=false;r.fill();}});if(fresh)near();
}
function show(which,focus,again_){
 if(!stacks)reset();var same=on&&nav===which;nav=which;on=true;home.hidden=false;if(same&&again_&&stacks[nav].length>1){var first=stacks[nav][0];stacks[nav]=[first];}
 banded='';page=null;draw(false);if(focus)want=!refocus();
}
function hide(){if(page&&on)page.top=scroll.scrollTop;on=false;home.hidden=true;bandTimers.forEach(clearTimeout);clearTimeout(rest);}
window.StremoninoBrowse={slim:function(){on=false;bandTimers.forEach(clearTimeout);clearTimeout(rest);clearTimeout(ahead);line=[];rows=[];made=null;madeFrom='';store=Object.create(null);marks=Object.create(null);page_continue=[];stacks=null;page=null;find=null;},counts:function(){return made?[made.front.length,made.tree.count]:null;},show:show,hide:hide,key:key,changed:changed,refocus:function(){if(seenNow())changed();return refocus();},forget:function(){reset();made=null;madeFrom='';store=Object.create(null);run++;if(find)find.input.value='';},loaded:function(){var a=[];Object.keys(store).forEach(function(k){a=a.concat(store[k].items||[]);});return a.slice(0,160);}};
}());
