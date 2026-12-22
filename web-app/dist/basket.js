(function(){
'use strict';
// The Basket as Modern shows it on a stick: a billboard, then a shelf for each part of the journey,
// the calendar, your lists, and the rest as icons. OK opens a title; in Checkout it asks where the title goes.
var queue=window.StremoninoQueue,home=el('basketHome'),scroll=el('basketScroll'),SHOWS='stremonino-web-shows-v1'+(window.StremoninoSuffix||''),SVG='http://www.w3.org/2000/svg';
var on=false,data=null,rows=[],at={row:'',item:0},spots=Object.create(null),folder=null,kind='',sort=0,limit=0,slide=0,held=false,turner=null,sign='',glide=null,loading=false,pulledAt=0,homeSpot=null,problem='';
var LONG=40,SHELF=20;
function el(id){return document.getElementById(id);}
function app(){return window.StremoninoApp;}
function make(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
/** One outline icon set, all the same weight. */
var PATHS={
 basket:'M4 10h16l-1.6 9H5.6z M8 10l4-6 4 6 M12 13.2v2.6',pin:'M9 4h6l-.8 6 2.8 3H7l2.8-3z M12 13v7',history:'M4.5 12a7.5 7.5 0 1 0 2.4-5.5 M4.5 4.5v3.8h3.8 M12 8v4.4l3 1.8',next:'M4 7h11 M4 12h7 M4 17h7 M15 12.2v6.6l5-3.3z',
 ready:'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17 M8.3 12.2l2.6 2.6 4.8-5',waiting:'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17 M12 7.5v5l3.2 1.9',calendar:'M4.5 6h15v14h-15z M4.5 10.2h15 M8.5 3.8V7 M15.5 3.8V7',
 show:'M4 7.5h16V19H4z M8.5 3.5L12 7.5l3.5-4',film:'M4 5h16v14H4z M8 5v14 M16 5v14 M4 9.6h4 M4 14.4h4 M16 9.6h4 M16 14.4h4',better:'M4 6h16v12H4z M7.6 9.5v5 M11 9.5v5 M7.6 12H11 M13.8 9.5v5h1.2a2.5 2.5 0 0 0 0-5z',
 list:'M6.5 4h11v16L12 16l-5.5 4z',playlist:'M5 5h6v6H5z M13.5 5h6v6h-6z M5 13.5h6v6H5z M13.5 13.5h6v6h-6z',all:'M4 8.5h16V20H4z M3.5 4.5h17v4h-17z M9.5 12h5',watched:'M2.8 12S6.2 6 12 6s9.2 6 9.2 6-3.4 6-9.2 6-9.2-6-9.2-6z M12 9.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6',
 heart:'M12 19.8S4 15 4 9.4A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 8 1.8C20 15 12 19.8 12 19.8z',refresh:'M19.5 12a7.5 7.5 0 1 1-2.4-5.5 M19.5 4.5v3.8h-3.8',tv:'M3.5 5.5h17v11h-17z M8.5 20h7'
};
function icon(name){var s=document.createElementNS(SVG,'svg'),p=document.createElementNS(SVG,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','ico');s.setAttribute('aria-hidden','true');p.setAttribute('d',PATHS[name]);s.appendChild(p);return s;}
function poster(i){
 var own=data?data.posters(i.titleId):'';own=own||i.poster||'';if(/^https:\/\//i.test(own))return own.replace('/large/','/medium/');
 return /^tt\d+$/.test(i.titleId)?'https://images.metahub.space/poster/medium/'+i.titleId+'/img':'';
}
/** A picture fetched only as the remote comes near it (an old TV holds few at once). */
function picture(url,cls){var im=make('img',cls);im.alt='';if(url)im.setAttribute('data-src',url);im.onerror=function(){this.style.visibility='hidden';};return im;}
function fetchPictures(root,from,to){var a=root.querySelectorAll('img[data-src]');for(var i=a.length-1;i>=0;i--){var n=Number(a[i].getAttribute('data-n')||0);if(n>=from&&n<=to){a[i].src=a[i].getAttribute('data-src');a[i].removeAttribute('data-src');}}}
function open(i,b){app().open({id:i.titleId,type:i.type==='movie'?'movie':'series',name:i.name,year:i.year||'',poster:poster(i)},b,i.video||null);}
// ── Building ───────────────────────────────────────────────────────────
function addRow(key,section,items,extra){var r={key:key,el:section,items:items,strip:null};if(extra)Object.keys(extra).forEach(function(k){r[k]=extra[k];});items.forEach(function(b,n){b.onfocus=function(){focused(r,n);};});rows.push(r);scroll.appendChild(section);return r;}
/** Checkout: one press on a title says where it goes, by what its last check found. */
function decide(i,b){
 var t={id:i.titleId,type:i.type,name:i.name,year:i.year||''},ui=window.StremoninoTitle,a=[];
 function go(op,on,said){return function(){ui.say('Saving…');window.StremoninoAccount.edit(op,t,on,function(err){ui.say(err||i.name+': '+said);if(on_())changed();});};}
 if(i.plays||!i.known)a.push({label:'Next watch',main:i.plays,go:go('next',true,'in Next watch')});
 if(!i.plays&&i.known)a.push({label:'Wait for a stream',main:true,go:go('stream',true,'waiting for a stream')});
 a.push({label:'Open the title',main:!i.known,go:function(){open(i,b);}});a.push({label:'Take out of Checkout',go:go('checkout',false,'taken out')});
 ui.panel(i.name,i.line,a,b);
}
function on_(){return on;}
function posterButton(i,n,choose){
 var b=make('button','bp'),im=picture(poster(i),'bp-img');im.setAttribute('data-n',n);
 b.setAttribute('aria-label',i.name+(i.line?' · '+i.line:''));b.setAttribute('data-id',i.id);
 b.appendChild(make('span','bp-name',i.name));b.appendChild(im);
 if(i.badge)b.appendChild(make('span','bp-badge'+(i.loud?' loud':''),i.badge));
 if(data.pins[i.titleId]){var p=make('span','bp-pin');p.appendChild(icon('pin'));b.appendChild(p);}
 if(i.progress){var bar=make('span','bp-bar'),x=make('i');x.style.width=Math.round(i.progress*100)+'%';bar.appendChild(x);b.appendChild(bar);}
 b.onclick=function(){if(choose&&i.known!==undefined)decide(i,b);else open(i,b);};return b;
}
function shelf(key,name,glyph,items,label,go,hours){
 if(!items.length)return false;
 var s=make('section','bshelf'+(hours?' framed':''));if(label)s.appendChild(make('p','blabel',label));
 var head=make('div','bhead');head.appendChild(icon(glyph));head.appendChild(make('h2','',name));head.appendChild(make('span','bcount',items.length));if(hours)head.appendChild(make('span','bhours',hours));
 var line=make('span','bline');head.appendChild(line);s.appendChild(head);
 var strip=make('div','bstrip'),buttons=items.slice(0,SHELF).map(function(i,n){return posterButton(i,n,key==='CHECKOUT');});
 var all=make('button','bp bp-all','See all ›');all.onclick=function(){openFolder(go);};buttons.push(all);
 buttons.forEach(function(b){strip.appendChild(b);});s.appendChild(strip);
 addRow(key,s,buttons,{strip:strip,line:line,list:items});return true;
}
function billboard(){
 var slides=queue.billboard(data.folders);if(!slides.length)return;
 var s=make('section','bboard-wrap');s.appendChild(make('p','blabel','On the billboard'));
 var b=make('button','bboard'),pic=make('span','bboard-pic'),copy=make('span','bboard-copy'),dots=make('span','bboard-dots');
 b.appendChild(pic);b.appendChild(make('span','bboard-veil'));b.appendChild(copy);b.appendChild(dots);s.appendChild(b);
 if(slide>=slides.length)slide=0;var shown='';
 function draw(){
  var x=slides[slide],i=x.item;if(shown!==i.titleId){shown=i.titleId;var im=make('img');im.alt='';im.onload=function(){im.className='in';while(pic.childNodes.length>1&&pic.firstChild!==im)pic.removeChild(pic.firstChild);};im.onerror=function(){if(im.parentNode)pic.removeChild(im);};if(pic.childNodes.length>1)pic.removeChild(pic.firstChild);pic.appendChild(im);im.src=/^tt\d+$/.test(i.titleId)?'https://images.metahub.space/background/medium/'+i.titleId+'/img':poster(i);}
  copy.textContent='';copy.appendChild(make('span','bp-badge loud',x.label));copy.appendChild(make('strong','',i.name));if(i.line)copy.appendChild(make('span','bboard-line',i.line));
  dots.textContent='';if(slides.length>1)slides.forEach(function(_,n){dots.appendChild(make('i',n===slide?'cur':''));});b.setAttribute('aria-label',x.label+': '+i.name);
 }
 b.onclick=function(){open(slides[slide].item,b);};draw();
 addRow('billboard',s,[b],{turn:function(by,hand){var to=slide+by;if(hand){held=true;if(to<0||to>=slides.length)return to>=slides.length;}slide=(to+slides.length)%slides.length;draw();return true;}});
}
function calendar(label){
 var s=make('section','bcal');s.appendChild(make('p','blabel',label));
 var box=make('div','bcal-box'),left=make('div','bcal-grid'),right=make('div','bcal-day');
 var head=make('div','bhead');head.appendChild(icon('calendar'));head.appendChild(make('h2','','Calendar'));left.appendChild(head);
 var names=make('div','bweek');['M','T','W','T','F','S','S'].forEach(function(d){names.appendChild(make('span','bday name',d));});left.appendChild(names);
 var now=new Date(),today=queue.dayKey(now),d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-(now.getDay()+6)%7),first=null,weeks=[];
 function show(day){var list=data.calendar[day]||[];right.textContent='';right.appendChild(make('h3','',(day<today?'Just out · ':'')+queue.dayName(day,now.getTime())));list.slice(0,4).forEach(function(i){var r=make('div','bcal-item'),im=picture(poster(i),'');r.appendChild(im);var t=make('div','bcal-text');t.appendChild(make('strong','',i.name));t.appendChild(make('span','',i.line));r.appendChild(t);right.appendChild(r);});if(list.length>4)right.appendChild(make('p','bcal-more','and '+(list.length-4)+' more'));fetchPictures(right,0,99);}
 for(var w=0;w<5;w++){var week=make('div','bweek'),stops=[];for(var n=0;n<7;n++){(function(day,num){
   var has=(data.calendar[day]||[]).length,c=make(has?'button':'span','bday'+(has?' has':'')+(day===today?' today':'')+(day<today?' past':''),num);
   if(has){c.setAttribute('data-id',day);c.setAttribute('aria-label',queue.dayName(day,now.getTime())+', '+has+' out');c.setAttribute('data-day',day);if(!first&&day>=today)first=day;c.onclick=function(){var l=data.calendar[day];if(l.length===1)open(l[0],c);else openFolder({key:'CALENDAR',name:'Calendar',day:day});};stops.push(c);}
   week.appendChild(c);})(queue.dayKey(d),d.getDate());d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);}left.appendChild(week);if(stops.length)weeks.push(stops);}
 box.appendChild(left);box.appendChild(right);s.appendChild(box);scroll.appendChild(s);
 if(first)show(first);else right.appendChild(make('p','bcal-more',loading?'Checking the shows you follow…':'Nothing out in these five weeks.'));
 weeks.forEach(function(stops,i){var r={key:'week'+i,el:s,items:stops,strip:null,byPlace:true};stops.forEach(function(b,n){b.onfocus=function(){show(b.getAttribute('data-day'));focused(r,n);};});rows.push(r);});
}
function icons(){
 var f=data.folders,s=make('section','bicons'),a=[['ALL','All','all',f.ALL.length],['CALENDAR','Calendar','calendar',0],['WATCHED','Watched','watched',f.WATCHED.length],['FAVOURITES','Favourites','heart',f.FAVOURITES.length]].map(function(x){
  var b=make('button','bicon'),c=make('span','bicon-ring');c.appendChild(icon(x[2]));if(x[3])c.appendChild(make('span','bicon-n',x[3]>99?'99+':x[3]));b.appendChild(c);b.appendChild(make('span','',x[1]));b.setAttribute('data-id',x[0]);b.onclick=function(){openFolder({key:x[0],name:x[1]});};s.appendChild(b);return b;});
 addRow('icons',s,a);
}
function head(name,status,back){
 var s=make('section','btop'),t=make('div','btop-line');t.appendChild(make('h1','',name));var b=make('button','bchip');b.setAttribute('data-id','top');
 if(back){b.appendChild(make('span','','Back'));b.onclick=closeFolder;}else{b.appendChild(icon('refresh'));b.appendChild(make('span','',pulling()?'Refreshing…':'Refresh'));b.onclick=function(){pull(true);};}
 t.appendChild(b);s.appendChild(t);if(status)s.appendChild(make('p','bstatus',status));return {el:s,button:b};
}
function pulling(){return window.StremoninoAccount.state().busy;}
function message(title,text,button,act){
 var h=make('section','bnotice');h.appendChild(icon('basket'));h.appendChild(make('h2','',title));h.appendChild(make('p','',text));var stops=[];
 if(button){var b=make('button','primary',button);b.onclick=act;h.appendChild(b);stops.push(b);}addRow('notice',h,stops);
}
function saved(){return app()?app().saved().map(function(m){return {id:m.id,type:m.type,name:m.name,year:m.year||'',line:'',titleId:m.id,poster:m.poster||''};}):[];}
function savedShelf(label){shelf('saved','Saved on this TV','tv',saved(),label,{key:'SAVED',name:'Saved on this TV'});}
function drawHome(){
 var state=window.StremoninoAccount.state(),lib=window.StremoninoCatalogue.libraryState(),f=data.folders,h=head('Basket',problem);
 if(!queue.ready()){
  if(state.connected||state.busy&&!state.pairing){if(lib==='unavailable'){addRow('top',h.el,[h.button]);message('Couldn\'t load your Basket','Stremio didn\'t send your library. Your lists are safe on your account.','Try again',function(){pull(true);});}else{scroll.appendChild(make('h1','bsolo','Basket'));message('Loading your Basket…','Getting your lists from your Stremio account.');}}
  else{scroll.appendChild(make('h1','bsolo','Basket'));message('Your Basket is on your account','Sign in with your Stremio account to see the same Basket as your phone and Fire Stick.','Sign in',function(){app().settings();});savedShelf('On this TV');}
  return;
 }
 addRow('top',h.el,[h.button]);billboard();
 function F(key,name){return {key:key,name:name};}
 shelf('PINNED','Pinned','pin',f.PINNED,'',F('PINNED','Pinned'));
 f.LISTS.filter(function(l){return l.now;}).forEach(function(l){shelf('l:'+l.key,l.name,'list',l.items,'',F('L:'+l.key,l.name),l.hours);});
 shelf('CONTINUE','Continue watching','history',f.CONTINUE,'Watching now',F('CONTINUE','Continue watching'));
 var label='Up next';[['NEXT','Next watch','next'],['READY','Ready','ready'],['CHECKOUT','Checkout','basket']].forEach(function(x){if(shelf(x[0],x[1],x[2],f[x[0]],label,F(x[0],x[1])))label='';});
 calendar('Coming soon');
 shelf('EPISODES','New episodes','show',f.EPISODES,'',F('WAITING','Waiting'));shelf('BETTER','Better versions','better',f.BETTER,'',F('WAITING','Waiting'));
 label='Following';if(shelf('STREAMS','New streams','film',f.STREAMS,label,F('WAITING','Waiting')))label='';shelf('SEASONS','Next seasons','show',f.SEASONS,label,F('WAITING','Waiting'));
 label='Lists';f.LISTS.filter(function(l){return !l.now;}).concat(f.PLAYLISTS).forEach(function(l){if(shelf('l:'+l.key,l.name,l.key.charAt(0)==='t'?'playlist':'list',l.items,label,F('L:'+l.key,l.name)))label='';});
 savedShelf(label);icons();
}
// ── A folder: Classic's list, with small posters ───────────────────────
function groupsOf(go){
 var f=data.folders;
 if(go.key==='WAITING')return [['Films: waiting for a stream',f.STREAMS],['Films: waiting for a better version',f.BETTER],['Shows: waiting for new episodes',f.EPISODES],['Shows: waiting for a new season',f.SEASONS]];
 if(go.key==='ALL')return [['Continue watching',f.CONTINUE],['Next watch',f.NEXT],['Ready',f.READY],['Waiting',f.WAITING],['Checkout',f.CHECKOUT]];
 if(go.key==='CALENDAR'){var today=queue.dayKey(new Date());return Object.keys(data.calendar).sort().map(function(d){return [(d<today?'Just out · ':'')+queue.dayName(d,Date.now()),data.calendar[d],d];});}
 if(go.key==='SAVED')return [['',saved()]];
 if(go.key.indexOf('L:')===0){var l=f.LISTS.concat(f.PLAYLISTS).filter(function(x){return 'L:'+x.key===go.key;})[0];return [['',l?l.items:[]]];}
 return [['',f[go.key]||[]]];
}
var EMPTY={PINNED:'Nothing pinned.',CONTINUE:'Nothing part-watched.',NEXT:'Nothing to play next.',READY:'Nothing ready.',WAITING:'Nothing waiting.',CHECKOUT:'Checkout is empty.',ALL:'Nothing on its way yet.',CALENDAR:'Nothing coming up.',WATCHED:'Nothing watched yet.',FAVOURITES:'No favourites yet.'};
function listRow(i,key){
 var b=make('button','brow'),im=picture(poster(i),'brow-img'),t=make('span','brow-text');b.setAttribute('data-id',i.id);b.appendChild(im);
 t.appendChild(make('strong','',i.name+(i.year?' ('+i.year+')':'')));if(i.line)t.appendChild(make('span','',i.line));b.appendChild(t);
 b.appendChild(icon(i.type==='movie'?'film':'show'));if(data.pins[i.titleId]){var p=icon('pin');p.setAttribute('class','ico amber');b.appendChild(p);}
 b.onclick=function(){if(folder&&folder.key==='CHECKOUT')decide(i,b);else open(i,b);};addRow(key,b,[b],{near:true});return b;
}
function drawFolder(){
 var g=groupsOf(folder),total=0;var films=0;g.forEach(function(x){x[1].forEach(function(i){total++;if(i.type==='movie')films++;});});
 var h=head(folder.name,['CALENDAR','ALL','SAVED'].indexOf(folder.key)>=0||folder.key.indexOf('L:')===0?total?total+(total===1?' title':' titles'):'':queue.status(folder.key,data.folders),true);
 addRow('top',h.el,[h.button]);
 if(films&&total-films||kind||total>8&&folder.key!=='CALENDAR'){
  var bar=make('section','bbar'),stops=[];
  function chip(id,text,active,act){var b=make('button','bchip'+(active?' on':''),text);b.setAttribute('data-id',id);b.onclick=act;bar.appendChild(b);stops.push(b);}
  function pick(k){return function(){kind=k;limit=LONG;draw(true);};}
  if(films&&total-films||kind){chip('k','Both',!kind,pick(''));chip('kmovie','Films · '+films,kind==='movie',pick('movie'));chip('kseries','Shows · '+(total-films),kind==='series',pick('series'));}
  if(folder.key!=='CALENDAR')chip('sort','Sort: '+['Your order','Name A–Z','Due soonest'][sort],false,function(){sort=(sort+1)%(folder.key==='WAITING'?3:2);limit=LONG;draw(true);});
  addRow('bar',bar,stops);
 }
 var shown=0,more=false;
 g.forEach(function(x,n){
  var list=x[1].filter(function(i){return !kind||(i.type==='movie')===(kind==='movie');}).slice();if(!list.length)return;
  if(sort===1)list.sort(function(a,b){return a.name.localeCompare(b.name);});else if(sort===2)list.sort(function(a,b){var p=a.day||'9999',q=b.day||'9999';return p<q?-1:p>q?1:0;});
  if(shown>=limit){more=true;return;}if(x[0])scroll.appendChild(make('h2','bgroup',x[0]));
  list.forEach(function(i){if(shown>=limit){more=true;return;}shown++;listRow(i,'i'+n+':'+i.id);});
 });
 if(!shown)scroll.appendChild(make('p','bempty',EMPTY[folder.key]||'Nothing here yet.'));
 rows.more=more;
}
function openFolder(go){homeSpot={row:at.row,item:at.item,top:scroll.scrollTop};folder=go;kind='';sort=0;limit=LONG;at={row:'',item:0};
 if(go.day){var n=0;groupsOf(go).some(function(x,k){if(x[2]>=go.day){at={row:'i'+k+':'+x[1][0].id,item:0};limit=Math.max(LONG,n+LONG);return true;}n+=x[1].length;return false;});}
 draw(true);}
function closeFolder(){folder=null;var s=homeSpot;homeSpot=null;at=s?{row:s.row,item:s.item}:{row:'',item:0};draw(true);}
// ── Drawing, keeping the remote's place ────────────────────────────────
function draw(focus){
 clearInterval(turner);turner=null;var had=scroll.contains(document.activeElement)||document.activeElement===document.body;
 rows.forEach(function(r){if(r.strip)spots[r.key]={left:r.strip.scrollLeft};});var top=scroll.scrollTop;
 data=queue.read(window.StremoninoMedia.raw(),Date.now());rows=[];scroll.textContent='';home.className=folder?'folder':'';
 if(folder&&!queue.ready()&&folder.key!=='SAVED')folder=null;
 if(folder)drawFolder();else drawHome();
 rows.forEach(function(r){if(r.strip&&spots[r.key])r.strip.scrollLeft=spots[r.key].left;});scroll.scrollTop=top;
 near();if(focus||had)refocus();
 if(!folder&&rowOf('billboard'))turner=setInterval(function(){var r=rowOf('billboard');if(on&&r&&!held&&home.getClientRects().length&&scroll.scrollTop<200)r.turn(1,false);},10000);
 sign=signature();
}
function signature(){return JSON.stringify([queue.ready(),window.StremoninoCatalogue.libraryState(),data&&data.folders,data&&data.calendar,saved().length,loading,problem]);}
function rowOf(key){for(var i=0;i<rows.length;i++)if(rows[i].key===key)return rows[i];return null;}
function rowIndex(){for(var i=0;i<rows.length;i++)if(rows[i].key===at.row)return i;return -1;}
/** Pictures for the rows around the remote. */
function near(){
 var r=rowOf(at.row),y=r?r.el.offsetTop:0;
 rows.forEach(function(x){var t=x.el.offsetTop;if(t>y-800&&t<y+1300)fetchPictures(x.el,0,(x===r?at.item:spots[x.key]&&spots[x.key].item||0)+9);});
}
function focused(r,n){
 at={row:r.key,item:n};spots[r.key]=spots[r.key]||{left:0};spots[r.key].item=n;if(r.key!=='billboard')held=false;
 if(r.line){var i=r.list[n];r.line.textContent=i&&n<SHELF?i.name+(i.line?' · '+i.line:''):'';}
 near();place(r,n);
 if(folder&&rows.more&&rowIndex()>rows.length-12){limit+=LONG;setTimeout(function(){if(on&&folder)draw(true);},0);}
}
function place(r,n){
 var view=scroll.clientHeight,to,top=r.el.offsetTop,h=r.el.offsetHeight;
 if(folder){to=scroll.scrollTop;if(rows.indexOf(r)<2)to=0;else if(top<to+90)to=top-90;else if(top+h>to+view-90)to=top+h-view+90;}
 else to=r.key==='top'||r.key==='billboard'||r.key==='notice'?0:top-14;
 move(scroll,'scrollTop',Math.max(0,Math.min(to,scroll.scrollHeight-view)));
 if(r.strip&&n<r.items.length){var b=r.items[n],pad=48;move(r.strip,'scrollLeft',Math.max(0,Math.min(b.offsetLeft-pad,r.strip.scrollWidth-r.strip.clientWidth)));}
}
/** One short glide for every move; a held key simply re-aims it. */
var moves=[];
function move(node,prop,to){
 to=Math.round(to);moves=moves.filter(function(m){return !(m.node===node&&m.prop===prop);});if(Math.abs(node[prop]-to)<2){node[prop]=to;return;}
 moves.push({node:node,prop:prop,from:node[prop],to:to,start:Date.now()});if(!glide)glide=requestAnimationFrame(step);
}
function step(){glide=null;var now=Date.now();moves=moves.filter(function(m){var t=Math.min(1,(now-m.start)/200),k=1-Math.pow(1-t,3);m.node[m.prop]=Math.round(m.from+(m.to-m.from)*k);return t<1;});if(moves.length)glide=requestAnimationFrame(step);}
function refocus(){
 if(!on)return false;var r=rowOf(at.row);
 if(!r||!r.items.length){r=null;['billboard','notice','bar'].some(function(k){var x=rowOf(k);if(x&&x.items.length)r=x;return !!r;});if(folder){r=rows.filter(function(x){return x.near;})[0]||rows[0];}r=r||rows.filter(function(x){return x.items.length;})[0];at.item=0;}
 if(!r)return false;r.items[Math.min(at.item,r.items.length-1)].focus();return true;
}
// ── The remote ─────────────────────────────────────────────────────────
function key(k){
 var n=rowIndex(),r=rows[n],node=document.activeElement;if(!r||!r.el.contains(node)){if(k>=37&&k<=40)return refocus();return false;}
 var i=r.items.indexOf(node);if(i<0)i=at.item;
 if(k===37){if(r.turn&&slide>0)return r.turn(-1,true);if(i>0){r.items[i-1].focus();return true;}return false;}
 if(k===39){if(r.turn)r.turn(1,true);else if(i<r.items.length-1)r.items[i+1].focus();return true;}
 if(k===38||k===40){
  var by=k===38?-1:1,m=n+by;while(rows[m]&&!rows[m].items.length)m+=by;var to=rows[m];if(!to)return true;var pick=0;
  if(to.byPlace||to.key==='icons'){var x=node.getBoundingClientRect(),c=x.left+x.width/2,best=Infinity;to.items.forEach(function(b,q){var a=b.getBoundingClientRect(),d=Math.abs(a.left+a.width/2-c);if(d<best){best=d;pick=q;}});}
  else if(to.strip&&spots[to.key])pick=Math.min(spots[to.key].item||0,to.items.length-1);
  else if(to.key==='bar')pick=Math.max(0,to.items.map(function(b){return b.className.indexOf(' on')>=0;}).indexOf(true));
  to.items[pick].focus();return true;
 }
 if((k===8||k===27||k===461||k===10009)&&folder){closeFolder();return true;}
 return false;
}
// ── Keeping it up to date ──────────────────────────────────────────────
function pull(hand){if(!window.StremoninoAccount.state().connected)return;pulledAt=Date.now();window.StremoninoAccount.pull(function(err){problem=err?'Couldn\'t refresh: '+err:'';if(on)changed();});if(hand&&on)draw(true);}
function changed(){if(!on||!home.getClientRects().length)return;var was=sign;data=queue.read(window.StremoninoMedia.raw(),Date.now());if(signature()!==was||rowOf('top')&&!folder)draw(false);dates();}
/** Followed shows' next episodes, from the public catalogue: two at a time, kept for a day. */
function dates(){
 if(loading||!on||!queue.ready()||!data)return;var now=Date.now(),keep={};
 try{keep=JSON.parse(localStorage.getItem(SHOWS)||'{}')||{};}catch(e){keep={};}
 var todo=[];data.follow.slice(0,80).forEach(function(f){if(!/^tt\d+$/.test(f.id))return;var k=queue.showDates(f.id)||keep[f.id];if(k&&Array.isArray(k.eps)&&now-k.at<(k.failed?3600000:86400000)){if(!queue.showDates(f.id))queue.showDates(f.id,k);}else todo.push(f.id);});
 function done(){loading=false;var out={};data.follow.forEach(function(f){var s=queue.showDates(f.id);if(s)out[f.id]=s;});try{localStorage.setItem(SHOWS,JSON.stringify(out));}catch(e){}if(on&&home.getClientRects().length)draw(false);}
 if(!todo.length){if(signature()!==sign){data=queue.read(window.StremoninoMedia.raw(),now);if(signature()!==sign)draw(false);}return;}
 loading=true;var run=0,n=0;(function next(){if(!run&&n>=todo.length){done();return;}while(run<2&&n<todo.length){run++;(function(id){app().request('meta/series/'+id+'.json',function(err,d){run--;queue.keepShow(id,!err&&d&&d.meta||null,Date.now());setTimeout(next,30);});}(todo[n++]));}}());
}
setInterval(function(){if(on&&home.getClientRects().length&&Date.now()-pulledAt>300000)pull(false);},60000);
function show(focus){on=true;home.hidden=false;held=false;if(folder&&!focus)folder=null;draw(!!focus);if(queue.ready()&&Date.now()-pulledAt>120000)pull(false);dates();}
function hide(){on=false;home.hidden=true;folder=null;clearInterval(turner);turner=null;}
window.StremoninoBasket={show:show,hide:hide,changed:changed,refocus:function(){if(on&&signature()){data=queue.read(window.StremoninoMedia.raw(),Date.now());if(signature()!==sign)draw(false);}return refocus();},key:key,loaded:function(){pulledAt=Date.now();}};
}());
