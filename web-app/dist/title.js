(function(){
'use strict';
// The title page as Modern lays it out: Play best, then Basket, Checkout, Lists, Follow and More,
// with a show's episodes a step below. Also the side panel and the one short message, which the
// Basket uses too. Changes go through StremoninoAccount.edit (read first, then saved).
var page=el('detail'),panelBox=el('sidePanel'),toast=el('toast'),SVG='http://www.w3.org/2000/svg';
var kit=window.StremoninoKit,core=window.StremoninoCore,account=window.StremoninoAccount,queue=window.StremoninoQueue,media=window.StremoninoMedia,cat=window.StremoninoCatalogue,extra=window.StremoninoMore,shared=window.StremoninoShared;
var m=null,token=0,failed=false,loaded=false,groups={},seasons=[],season='',picked='',lit='',at='play',act=0,card=0,origin=null,panel=null,toastTimer=null,finding=null,busy=false,eps=false,about=false,liked=[],like=0,scores=null,likeNote='';
var PATHS={basket:'M4 10h16l-1.6 9H5.6z M8 10l4-6 4 6 M12 13.2v2.6',checkout:'M3 4.5h2.4l2.2 10.2h9.8l2-7.2H6.2 M9 19.2h.01 M16.4 19.2h.01 M11 9.6l1.7 1.7 3-3.2',lists:'M6.5 4h11v16L12 16l-5.5 4z',follow:'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z M10 20.3h4',more:'M6 12h.01 M12 12h.01 M18 12h.01',play:'M8 5.5v13l10.5-6.5z',tv:'M3.5 5.5h17v11h-17z M8.5 20h7'};
var PLAYLISTS=[['staple','On repeat'],['speciality','My thing'],['main','Big night']],MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function el(id){return document.getElementById(id);}
function app(){return window.StremoninoApp;}
function make(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function icon(name){var s=document.createElementNS(SVG,'svg'),p=document.createElementNS(SVG,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','ico'+(name==='more'?' dots':''));s.setAttribute('aria-hidden','true');p.setAttribute('d',PATHS[name]);s.appendChild(p);return s;}
function two(n){return (n<10?'0':'')+n;}
function code(v){return 'S'+two(v.season)+'E'+two(v.episode);}
function nice(day){var p=String(day||'').split('-');return p.length===3?Number(p[2])+' '+MONTHS[Number(p[1])-1]+' '+p[0]:'';}
function today(){return queue.dayKey(new Date());}
// ── The one short message ──────────────────────────────────────────────
function say(text){clearTimeout(toastTimer);toast.textContent=text;toast.hidden=!text;if(text)toastTimer=setTimeout(function(){toast.hidden=true;},4200);}
// ── The side panel ─────────────────────────────────────────────────────
/** [actions]: {label, main, on, go, head}. A press runs it and closes, unless it's a tick in a list ([on] set). */
function openPanel(title,line,actions,back){
 panelBox.textContent='';panel={back:back||document.activeElement,buttons:[],title:title};
 panelBox.appendChild(make('h2','',title));if(line)panelBox.appendChild(make('p','',line));
 actions.concat([{label:'Close',go:function(){}}]).forEach(function(a){
  if(a.head){panelBox.appendChild(make('h3','',a.head));return;}
  var b=make('button',(a.main?'main':'')+(a.on?' on':''),(a.on?'✓  ':'')+a.label);b.onclick=function(){if(a.on===undefined)closePanel();a.go(b);};panelBox.appendChild(b);panel.buttons.push(b);});
 panelBox.hidden=false;document.body.classList.add('panelled');(panelBox.querySelector('.main')||panel.buttons[0]).focus();
}
function closePanel(){if(!panel)return;var back=panel.back;panel=null;panelBox.hidden=true;document.body.classList.remove('panelled');if(back&&document.body.contains(back)&&back.getClientRects().length)back.focus();else if(!page.hidden)refocus();else app().refocus();}
function panelKey(k){
 if(!panel)return false;var i=panel.buttons.indexOf(document.activeElement);
 if(k===38||k===40){var n=i+(k===38?-1:1);if(n>=0&&n<panel.buttons.length)panel.buttons[n].focus();return true;}
 if(k===8||k===27||k===461||k===10009||k===37){closePanel();return true;}
 return k===39;
}
// ── What the page knows ────────────────────────────────────────────────
function entry(){return {id:m.id,type:m.type,name:m.name,year:String(m.year||'').replace(/[–-]$/,'')};}
function videos(){return (m&&m.videos||[]).slice().sort(function(a,b){return a.season-b.season||a.episode-b.episode;});}
function videoIds(){return (m&&m.videos||[]).slice().sort(function(a,b){return a.season-b.season||a.episode-b.episode||String(a.released).localeCompare(String(b.released));}).map(function(v){return v.id;}).filter(function(id,i,a){return cat.validId(id)&&a.indexOf(id)===i;});}
function find(id){return videos().filter(function(v){return v.id===id;})[0]||null;}
function after(v){var all=videos().filter(function(x){return x.season>0||v.season===0;});for(var i=0;i<all.length-1;i++)if(all[i].id===v.id)return all[i+1];return null;}
function aired(v){return !v.released||v.released<=today();}
function marks(){var ids=videoIds(),a=cat.watched(m.id,ids),out=Object.create(null);ids.forEach(function(id){if(a[id]||media.watched(id))out[id]=true;});return out;}
function latest(){return media.raw().concat(cat.progress()).filter(function(h){return !h.context.demo&&(h.context.metaId||h.context.id)===m.id;}).sort(function(a,b){return (b.updated||0)-(a.updated||0);})[0]||null;}
function going(h){return h&&!h.completed&&!h.nextUp&&h.position>=5&&h.duration-h.position>2;}
/** What Play would play: what you picked, else where you're up to, else the start. */
function target(){
 if(m.type==='movie'){var h=media.find({id:m.id}),i=queue.title(m.id,'movie').info;if(going(h))return {kind:'resume',at:h.position,of:h.duration};return {kind:h&&h.completed||i&&i.filmWatched?'watched':'start'};}
 var all=videos();if(!all.length)return {kind:'none'};
 var p=picked&&find(picked);if(p){var hp=media.find({id:p.id});return {kind:'picked',video:p,at:going(hp)?hp.position:0,of:hp?hp.duration:0};}
 var last=latest(),v=last&&find(last.context.id),seen=marks();
 if(v&&going(last))return {kind:'resume',video:v,at:last.position,of:last.duration};
 if(v&&last.nextUp)return {kind:'next',video:v};
 var out=all.filter(function(x){return x.season>0&&aired(x);}),next=out.filter(function(x){return !seen[x.id];})[0];
 if(!next)return out.length?{kind:'watched',video:out[0]}:{kind:'start',video:all.filter(function(x){return x.season>0;})[0]||all[0]};
 return {kind:out.some(function(x){return seen[x.id];})?'next':'start',video:next};
}
function badge(t){var ep=t.video?' · '+code(t.video):'';return t.kind==='none'?'SHOW':t.kind==='resume'?'CONTINUE'+ep:t.kind==='next'?'NEXT UP'+ep:t.kind==='picked'?'PICKED'+ep:t.kind==='watched'?(m.type==='movie'?'WATCHED ✓':'ALL WATCHED ✓'):m.type==='movie'?'FILM':'START'+ep;}
function playLabel(t){var ep=t.video?' · '+code(t.video):'';if(t.at>0)return 'Resume'+ep+' from '+queue.clock(t.at*1000)+(t.of?' of '+queue.clock(t.of*1000):'');return (t.kind==='watched'?'Play again':'Play best')+ep;}
function context(v){var n=v&&after(v);return {facts:[m.year,m.rating?'★ '+m.rating:''].filter(Boolean).join('  ·  '),id:v?v.id:m.id,metaId:m.id,type:m.type,title:m.name,minutes:core.minutes(m.runtime),episode:v?'S'+v.season+' E'+v.episode+' · '+v.title:'',poster:app().art(m,'poster'),background:app().art(m,'background'),next:!!n,nextReleased:n?n.released:'',nextId:n?n.id:null,nextEpisode:n?'S'+n.season+' E'+n.episode+' · '+n.title:'',videoIds:v?videoIds():[]};}
function status(){var t=target(),q=queue.title(m.id,m.type);return q.checks[t.video?t.video.id:m.id]||(t.video?q.checks[m.id]:null)||null;}
function streamLine(q){
 if(finding)return finding;var s=status();if(s)return 'last check: '+(s.group==='READY'?'plays'+(s.found?' · '+s.found:''):s.detail.charAt(0).toLowerCase()+s.detail.slice(1));
 return q.film?q.film:q.wait&&!q.wait.ready?'waiting for a '+(q.wait.better?'better ':'')+'stream':'';
}
// ── Drawing ────────────────────────────────────────────────────────────
function image(node,url){node.onload=function(){node.style.visibility='';};node.onerror=function(){node.style.visibility='hidden';};if(node.getAttribute('src')===url)return;node.style.visibility='hidden';if(url)node.src=url;else node.removeAttribute('src');}
function drawTop(){
 var t=target(),q=queue.title(m.id,m.type),connected=account.state().connected&&queue.ready();
 image(el('tBack'),kit.small(app().art(m,'background'),'wide'));image(el('tPoster'),kit.small(app().art(m,'poster')));
 el('tBadge').textContent=badge(t);el('tName').textContent=m.name;
 el('tFacts').textContent=[m.type==='movie'?'Film':'Show',m.year,m.runtime,m.rating?'★ '+m.rating:'',(m.genres||[]).slice(0,3).join(', ')].filter(Boolean).join('  ·  ');
 el('tPeople').textContent=[(m.director||[]).length?'Dir. '+m.director.slice(0,2).join(', '):'',(m.cast||[]).slice(0,3).join(', ')].filter(Boolean).join('  ·  ');
 el('tStory').textContent=m.description||(loaded?'No description yet.':'');
 var play=el('tPlay'),s=status();el('tPlayText').textContent=!loaded&&m.type==='series'?'Loading…':t.kind==='none'?'No episodes listed yet':playLabel(t);
 play.className='t-play'+(s&&s.group!=='READY'?' quiet':'');
 el('tStream').textContent=streamLine(q)||(failed?'Couldn\'t load the details. Reopen to try again.':' ');
 var ready=q.next?'Next watch':q.pinned?'Pinned':q.favourite?'Favourites':'',onLists=q.lists.filter(function(l){return l.on;}).length+(q.tier?1:0),following=!!(q.wait||q.film||q.mode);
 var nudge=m.type==='movie'&&s&&s.group!=='READY'&&!following;
 var a=connected?[['basket','Basket',!!ready,basketPanel],['checkout',q.checkout?'In Checkout':'Checkout',q.checkout,checkout],['lists',onLists?'Lists · '+onLists:'Lists',!!onLists,listsPanel],['follow',following?'Following':'Follow',following,followPanel,nudge],['more','More',false,morePanel]]:[['more','More',false,morePanel]];
 var root=el('tActs'),had=root.contains(document.activeElement);root.textContent='';
 a.forEach(function(x,n){var b=make('button','t-act'+(x[2]?' on':'')+(x[4]?' nudge':'')),c=make('span','t-ring');c.appendChild(icon(x[0]));b.appendChild(c);b.appendChild(make('span','',x[1]));b.onclick=x[3];b.onfocus=function(){at='acts';act=n;};root.appendChild(b);});
 if(act>=a.length)act=0;if(had&&!panel)root.children[act].focus();
 el('tSits').textContent=[ready?'in '+ready.toLowerCase():'',q.pinned&&ready!=='Pinned'?'pinned':'',q.favourite&&ready!=='Favourites'?'a favourite':'',q.checkout?'in checkout':'',(PLAYLISTS.filter(function(p){return p[0]===q.tier;})[0]||[])[1],q.lists.filter(function(l){return l.on;}).map(function(l){return l.name;}).join('  ·  '),
  q.wait?q.wait.ready?'a stream turned up':q.wait.better?'waiting for better than '+(q.wait.have||'what\'s out now'):'waiting for a stream':'',q.film?'not out yet: '+q.film:'',q.mode?'following new '+q.mode:''].filter(Boolean).join('  ·  ');
}
function drawSeasons(){
 var bar=el('tSeasons');bar.textContent='';bar.hidden=seasons.length<2;
 seasons.forEach(function(k){var b=make('button','bchip'+(k===season?' on':''),k==='0'?'Specials':'Season '+k);b.setAttribute('data-season',k);b.onfocus=function(){at='seasons';showEpisodes(true);b.parentNode.scrollLeft=Math.max(0,b.offsetLeft-300);};b.onclick=function(){season=k;card=0;drawSeasons();drawCards();el('tCards').children[0].focus();};bar.appendChild(b);});
}
function drawCards(){
 var root=el('tCards'),had=root.contains(document.activeElement),left=root.scrollLeft,t=target(),seen=marks(),checks=queue.title(m.id,m.type).checks,week=queue.dayKey(new Date(Date.now()-7*86400000));root.textContent='';
 (groups[season]||[]).forEach(function(v,n){
  var out=aired(v),quiet=hushed(v,seen),b=make('button','ep'+(out?'':' later')),pic=make('span','ep-pic'),up=t.video&&t.video.id===v.id,h=media.find({id:v.id});
  pic.appendChild(make('span','ep-n','E'+v.episode));if(v.thumbnail&&!quiet){var im=make('img');im.alt='';im.setAttribute('data-src',v.thumbnail);im.onerror=function(){im.style.visibility='hidden';};pic.appendChild(im);}
  var word=seen[v.id]?'✓ WATCHED':!out?'OUT '+nice(v.released).toUpperCase():up?(t.kind==='resume'?'CONTINUE':t.kind==='picked'?'PICKED':'NEXT UP'):v.released&&v.released>=week?'NEW':checks[v.id]&&checks[v.id].group==='READY'?'READY':'';
  if(word)pic.appendChild(make('span','bp-badge'+(up&&!seen[v.id]&&out||word==='NEW'?' loud':''),word));
  if(going(h)){var bar=make('span','bp-bar'),x=make('i');x.style.width=Math.round(h.position/h.duration*100)+'%';bar.appendChild(x);pic.appendChild(bar);}
  b.appendChild(pic);b.appendChild(make('strong','',v.episode+'. '+v.title));b.appendChild(make('small','',nice(v.released)||' '));b.setAttribute('data-id',v.id);b.setAttribute('aria-label',code(v)+' '+v.title);
  b.onfocus=function(){at='cards';card=n;lit=v.id;showEpisodes(true);story(v);slide(b);pictures(n);};
  b.onclick=function(){if(!out){say(code(v)+' is out '+nice(v.released));return;}picked=v.id;finding=null;drawTop();drawCards();at='play';refocus();early();};
  root.appendChild(b);});
 root.scrollLeft=left;pictures(card);if(had&&root.children[card])root.children[card].focus();
}
function pictures(n){var a=el('tCards').querySelectorAll('img[data-src]');for(var i=a.length-1;i>=0;i--){var c=a[i].parentNode.parentNode,k=Array.prototype.indexOf.call(el('tCards').children,c);if(Math.abs(k-n)<8){a[i].src=a[i].getAttribute('data-src');a[i].removeAttribute('data-src');}}}
function slide(b){var r=el('tCards'),to=Math.max(0,b.offsetLeft-270),from=r.scrollLeft,start=Date.now();clearInterval(slide.t);if(Math.abs(to-from)<4)return;slide.t=setInterval(function(){var t=Math.min(1,(Date.now()-start)/180);r.scrollLeft=from+(to-from)*(1-Math.pow(1-t,3));if(t>=1)clearInterval(slide.t);},16);}
/** Hide spoilers: an episode not watched or started keeps its picture and story back (Spoilers in Modern). */
function hushed(v,seen){return queue.ready()&&queue.settings().hideSpoilers&&!(seen||marks())[v.id]&&!going(media.find({id:v.id}));}
function story(v){el('eShow').textContent=m.name;el('eName').textContent=code(v)+'  ·  '+v.title+(v.released?'  ·  '+nice(v.released):'');el('eStory').textContent=v.overview?hushed(v)?'Its story is hidden until you\'ve seen it.':v.overview:'No description yet.';}
/** Down in the episodes: the show and the lit episode at the top, the shelf below. */
function showEpisodes(on){if(eps===on)return;eps=on;page.classList.toggle('in-episodes',on);}
function drawEpisodes(){
 groups={};videos().forEach(function(v){var k=String(v.season);(groups[k]=groups[k]||[]).push(v);});seasons=Object.keys(groups).sort(function(a,b){return (a==='0'?1e6:Number(a))-(b==='0'?1e6:Number(b));});
 el('tEpisodes').hidden=!seasons.length;page.classList.toggle('has-episodes',!!seasons.length);if(!seasons.length)return;var t=target();season=t.video?String(t.video.season):seasons[0];card=t.video?Math.max(0,groups[season].map(function(v){return v.id;}).indexOf(t.video.id)):0;
 drawSeasons();drawCards();var r=el('tCards'),b=r.children[card];if(b)r.scrollLeft=Math.max(0,b.offsetLeft-270);story(groups[season][card]);
}
// ── Details and more like this: a step below ───────────────────────────
function showAbout(on){if(about===on)return;about=on;page.classList.toggle('in-about',on);if(on){drawAbout();likePictures();}}
function facts(box,list){box.textContent='';list.forEach(function(x){if(!x[1])return;box.appendChild(make('dt','',x[0]));box.appendChild(make('dd','',x[1]));});}
function ago(ms){if(!ms)return '';var d=new Date(ms),day=queue.dayKey(d);return day===today()?'today':day===queue.dayKey(new Date(Date.now()-86400000))?'yesterday':nice(day);}
function drawAbout(){
 if(!m)return;var i=queue.ready()?queue.title(m.id,m.type).info:null,r=scores&&(scores.overall||Object.keys(scores.scores).length)?extra.parts(scores,queue.settings().ratings).join('  ·  '):'';el('aName').textContent=m.name;
 var up=videos().filter(function(v){return v.season>0&&v.released&&v.released>today();}).sort(function(a,b){return a.released<b.released?-1:1;})[0];
 facts(el('aOne'),[['Ratings',r||(m.rating?'IMDb '+m.rating:'')],['Age rating',scores&&scores.age||''],['Director',(m.director||[]).slice(0,3).join(', ')],['Cast',(m.cast||[]).slice(0,8).join(', ')],['Genres',(m.genres||[]).join(', ')]]);
 facts(el('aTwo'),[['Last watched',i&&i.updated&&(i.offset||i.filmWatched||i.anyWatched)?ago(i.updated):''],['Added',i&&i.added?ago(i.added):''],['Year',String(m.year||'')],['Released',m.type==='movie'?nice(m.released):''],['Runtime',m.runtime],['Next episode',up?code(up)+'  ·  '+nice(up.released):'']]);
 el('aLabel').textContent=liked.length||likeNote?'More like this':'';el('aNote').textContent=liked.length?'':likeNote;
 var root=el('aCards'),had=root.contains(document.activeElement);root.textContent='';
 liked.forEach(function(x,n){var b=make('button','bp'),im=kit.picture(x.poster,'bp-img');im.setAttribute('data-n',n);b.setAttribute('aria-label',x.name);b.appendChild(make('span','bp-name',x.name));if(x.poster)b.appendChild(im);
  b.onfocus=function(){at='about';like=n;showEpisodes(false);showAbout(true);el('aLit').textContent=x.name+'  ·  '+[x.type==='movie'?'Film':'Show',x.year].filter(Boolean).join('  ·  ');kit.move(root,'scrollLeft',Math.max(0,b.offsetLeft-230));likePictures();};
  b.onclick=function(){var mine=token;say('Opening…');extra.known(x,function(e,id){if(token!==mine)return;if(e){say('TMDB '+e);return;}say('');open({id:id,type:x.type,name:x.name,year:x.year,poster:x.poster},origin);});};root.appendChild(b);});
 el('aLit').textContent='';if(had&&root.children[like])root.children[like].focus();
}
function likePictures(){if(about)kit.fetchPictures(el('aCards'),like-3,like+8);}
/** Asked a moment after the page opens, so its own pictures and episodes come first. */
var lookup=null,looked=false;
function lookFor(){
 clearTimeout(lookup);liked=[];like=0;scores=null;likeNote='';looked=queue.ready();if(!queue.ready()||m.type!=='movie'&&m.type!=='series')return;var mine=token;likeNote='Finding similar titles…';
 lookup=setTimeout(function(){if(token!==mine)return;function got(){if(token===mine&&about)drawAbout();}extra.ratings(m,function(e,r){if(token===mine&&!e){scores=r;got();}});
  extra.similar(m,function(e,l){if(token!==mine)return;liked=l||[];likeNote=e||(liked.length?'':'Nothing similar found.');got();});},900);
}
function toAbout(){at='about';showEpisodes(false);showAbout(true);var r=el('aCards');if(r.children[like])r.children[like].focus();else{page.setAttribute('tabindex','-1');page.focus();}return true;}
function redraw(){if(!m||page.hidden)return;if(loaded&&!looked&&queue.ready())lookFor();drawTop();if(seasons.length)drawCards();if(about)drawAbout();}
// ── The actions ────────────────────────────────────────────────────────
function save(op,value,said,then){
 var mine=token,t=entry();say('Saving…');account.edit(op,t,value,function(err){say(err||said);if(token===mine)redraw();if(!err&&then)then();});
}
function basketPanel(){var q=queue.title(m.id,m.type);openPanel('Basket · '+m.name,'Ready to watch: line it up next, keep it as a favourite, or pin it.',[
 {label:q.next?'Take off Next watch':'Add to Next watch',main:!q.next,go:function(){save('next',!q.next,q.next?'Removed from Next watch':'Added to Next watch');}},
 {label:q.favourite?'Take off Favourites':'Add to Favourites',go:function(){save('favourite',!q.favourite,q.favourite?'Removed from Favourites':'Added to Favourites');}},
 {label:q.pinned?'Unpin':'Pin',go:function(){save('pin',!q.pinned,q.pinned?'Unpinned':'Pinned: in Basket › Pinned');}}]);}
function checkout(){var on=queue.title(m.id,m.type).checkout;save('checkout',!on,on?'Taken off Checkout':'In Checkout: choose where it goes in Basket › Checkout');}
function listsPanel(){
 var q=queue.title(m.id,m.type),a=[{head:'Playlists'}];
 function tick(label,on,op,value,where){return {label:label,on:on,go:function(b){if(busy)return;busy=true;var mine=token,want=!on;b.disabled=false;say('Saving…');account.edit(op,entry(),value(want),function(err){busy=false;say(err||(want?'Added to ':'Taken off ')+label);if(token!==mine)return;redraw();if(panel&&panel.title.indexOf('Lists')===0){var i=panel.buttons.indexOf(b),back=panel.back;listsPanel();panel.back=back;if(panel.buttons[i])panel.buttons[i].focus();}});}};}
 PLAYLISTS.forEach(function(p){a.push(tick(p[1],q.tier===p[0],'playlist',function(w){return w?p[0]:'';}));});
 a.push({head:'Your lists'});q.lists.forEach(function(l){a.push(tick(l.name,l.on,'list',function(w){return {list:l.id,on:w};}));});a.push({label:'New list…',go:function(){window.StremoninoLists.make(entry(),redraw);}});
 if(shared.mine().length)a.push({head:'Shared lists'});shared.mine().forEach(function(l){
  var v=shared.view(l.list),i=v&&v.items.filter(function(x){return x.title===m.id;})[0];
  a.push({label:l.name,on:!!i,go:function(b){if(busy)return;if(i&&!shared.canRemove(v,i)){say(i.byName+' added it: only they or whoever made the list can take it off');return;}busy=true;var mine=token;say('Saving…');function end(err){busy=false;say(err||(i?'Taken off ':'Added to ')+l.name);if(token===mine&&panel&&panel.title.indexOf('Lists')===0){var n=panel.buttons.indexOf(b),back=panel.back;listsPanel();panel.back=back;if(panel.buttons[n])panel.buttons[n].focus();}}if(i)shared.remove(l,m.id,end);else shared.add(l,entry(),end);}});});
 openPanel('Lists · '+m.name,'',a);
}
function followPanel(){
 var q=queue.title(m.id,m.type),a=[],line;
 if(m.type==='movie'){
  line='It moves to Ready when a stream turns up.';
  if(q.wait||q.film)a.push({label:'Stop following',go:function(){save('stream',false,'Stopped following');}});
  if(!q.wait||q.wait.better)a.unshift({label:q.film?'Follow a stream now':'Follow: a stream',main:true,go:followStream});
  if(!q.wait||!q.wait.better)line+=' To follow a better stream than what\'s out now, use your phone or Fire Stick.';
 }else{
  line='You\'ll hear when new ones come out.';
  a=[{label:q.mode==='episodes'?'Following: new episodes ✓':'Follow: new episodes',main:!q.mode,go:function(){if(q.mode!=='episodes')save('follow','episodes','Following new episodes');}},{label:q.mode==='seasons'?'Following: new seasons ✓':'Follow: only new seasons',go:function(){if(q.mode!=='seasons')save('follow','seasons','Following new seasons');}}];
  if(q.mode||q.wait)a.push({label:'Stop following',go:function(){save('follow','','Stopped following '+m.name);}});
 }
 openPanel('Follow · '+m.name,line,a);
}
/** Only for something nothing plays for: the account's last check, or a look now. */
function followStream(){
 var s=status();function go(){save('stream',true,'Following: it moves to Ready when a stream turns up');}
 if(s){if(s.group==='READY')say('It has streams that play already'+(s.best?' ('+s.best+')':''));else go();return;}
 look(function(n,sure){if(n)say('It has '+n+(n===1?' stream':' streams')+' already: try Play best');else if(sure)go();else say('Couldn\'t check for streams just now, so nothing was changed.');});
}
function look(done){
 var mine=token,t=target();if(!media.providers().length){say('Sign in under You › Logins to look for streams.');return;}
 finding='finding streams…';drawTop();media.streams(context(t.video),function(r){if(token!==mine)return;var n=r.streams.length,sure=!!r.matched&&!r.errors.length;finding=n?'✓ '+n+(n===1?' stream':' streams'):sure?'no stream yet':'couldn\'t check every source';drawTop();done(n,sure);});
}
/** This title's own subtitles, when they're not to be your usual ones (SubChoice in Modern). */
function subtitleWord(){var c=core.subtitles(m.id),u=media.pref('captions');return !c?'your usual ('+(u==='First available'?'any':u.toLowerCase()==='off'?'off':u)+')':c.v==='Off'?'off':c.v==='own'?'the video\'s own':c.v;}
function subtitlePanel(){
 var id=m.id,c=core.subtitles(id),now=c?c.v:'';function set(v){return function(){core.subtitles(id,v?{v:v}:null);say('Subtitles for '+m.name+': '+subtitleWord());};}
 openPanel('Subtitles · '+m.name,m.type==='series'?'For this show\'s episodes, on this TV.':'For this film, on this TV.',[['','Your usual'],['Off','Off'],['own','The video\'s own']].concat(core.languages.map(function(l){return [l,l];})).map(function(x){return {label:(x[0]===now?'✓  ':'')+x[1],main:x[0]===now,go:set(x[0])};}));
}
function morePanel(){
 var t=target(),q=queue.title(m.id,m.type),connected=account.state().connected&&queue.ready(),i=q.info,a=[],v=t.video,seen=v?!!marks()[v.id]:t.kind==='watched',saved=app().savedHas(m.id);
 if(t.kind!=='none'){a.push({label:'Other streams',main:true,go:function(){play(false);}});a.push({label:'Check streams',go:function(){look(function(){});}});}
 if(t.kind!=='none')a.push({label:'Subtitles: '+subtitleWord(),go:subtitlePanel});
 if(connected&&t.kind!=='none')a.push({label:(seen?'Take off watched':'Mark watched')+(v?' · '+code(v):''),go:function(){var mine=token;say('Saving…');account.libraryChange(context(v),'watched',!seen,function(err){if(!err&&seen)media.removeLocal(v?v.id:m.id);say(err||(seen?'Taken off watched':'Marked watched'));if(token===mine){if(!err&&v){var n=!seen&&after(v);picked=n&&aired(n)?n.id:'';}redraw();}});}});
 if(connected&&i&&i.continuing)a.push({label:'Take off Continue watching',go:function(){save('uncontinue',true,'Removed from Continue watching',function(){media.raw().forEach(function(h){if((h.context.metaId||h.context.id)===m.id&&!h.completed)media.removeLocal(h.context.id);});redraw();});}});
 if(saved||!connected)a.push({label:saved?'Remove from this TV':'Save on this TV',go:function(){app().saveHere(m,!saved);say(saved?'Removed from this TV':'Saved on this TV: sign in to use your own Basket');redraw();}});
 openPanel(m.name,'',a);
}
/** A second after a title opens (or another episode is picked), its streams are asked for. */
var soon=null;
function early(){clearTimeout(soon);var mine=token;soon=setTimeout(function(){if(token!==mine||!m||page.hidden||!loaded||window.StremoninoPlayer.isOpen())return;var t=target();if(t.kind==='none'||t.video&&!aired(t.video))return;window.StremoninoPlayer.warm(context(t.video));},900);}
function play(best){var t=target();if(t.kind==='none'||!loaded&&m.type==='series')return;window.StremoninoPlayer.open(context(t.video),el('tPlay'),t.video?nextContext:null,best);}
/** After [c], the episode that was playing (by now it may be marked watched, so not worked out from that). */
function nextContext(c){var v=c&&find(c.id)||target().video,n=v&&after(v);if(!n)return null;picked=n.id;season=String(n.season);drawTop();drawSeasons();drawCards();return context(n);}
// ── Opening, closing and the remote ────────────────────────────────────
/** [now]: play it as soon as the page knows what to play. */
function open(title,from,video,now){
 token++;var mine=token;m=title;origin=from||null;failed=false;loaded=title.type==='movie';groups={};seasons=[];picked='';lit='';at='play';act=0;card=0;finding=null;busy=false;
 showAbout(false);showEpisodes(false);el('tAbout').hidden=false;el('tEpisodes').hidden=true;page.classList.remove('has-episodes');page.hidden=false;drawTop();el('tPlay').focus();
 app().full(title,function(data,bad){if(token!==mine)return;var keep=m;m=data;if(!m.year&&keep.year)m.year=keep.year;loaded=true;failed=!!bad;if(video&&find(video)){var t=target();if(!t.video||t.video.id!==video)picked=video;}drawTop();if(m.type==='series')drawEpisodes();lookFor();shared.refresh(false,function(){});if(document.activeElement===document.body)refocus();if(now&&!failed)play(true);else early();});
}
function close(){token++;clearTimeout(soon);clearTimeout(lookup);showAbout(false);el('tAbout').hidden=true;if(panel)closePanel();page.hidden=true;m=null;return origin;}
function refocus(){if(page.hidden||!m)return;if(panel){(panelBox.querySelector('.main')||panel.buttons[0]).focus();return;}if(at==='about'&&about){toAbout();return;}showAbout(false);if(at==='cards'&&el('tCards').children[card]){el('tCards').children[card].focus();return;}if(at==='acts'&&el('tActs').children[act]){el('tActs').children[act].focus();return;}at='play';showEpisodes(false);el('tPlay').focus();}
function key(k){
 if(panelKey(k))return true;if(page.hidden)return false;
 var f=document.activeElement,acts=el('tActs'),cards=el('tCards'),bar=el('tSeasons'),n=f.parentNode?Array.prototype.indexOf.call(f.parentNode.children,f):0;
 function go(node){if(node)node.focus();return true;}function top(){showEpisodes(false);}
 if(k===8||k===27||k===461||k===10009){if(eps||about){at='play';showAbout(false);refocus();return true;}return false;}
 if(k<37||k>40)return false;
 function up(){showAbout(false);at='acts';return seasons.length?go(cards.children[card]||cards.children[0]):go(acts.children[act]||acts.children[0]);}
 if(about){var l=el('aCards');if(k===38)return up();if(f.parentNode===l&&(k===37||k===39))return go(l.children[n+(k===37?-1:1)]);return true;}
 if(f===el('tPlay')){if(k===40)return go(acts.children[act]||acts.children[0]);return true;}
 if(f.parentNode===acts){if(k===37||k===39)return go(acts.children[n+(k===37?-1:1)]);if(k===38)return go(el('tPlay'));return seasons.length?go(cards.children[card]||cards.children[0]):toAbout();}
 if(f.parentNode===cards){if(k===37||k===39)return go(cards.children[n+(k===37?-1:1)]);if(k===38){if(seasons.length>1)return go(bar.querySelector('.on'));top();return go(acts.children[act]||acts.children[0]);}return toAbout();}
 if(f.parentNode===bar){if(k===37||k===39)return go(bar.children[n+(k===37?-1:1)]);if(k===40)return go(cards.children[card]||cards.children[0]);top();return go(acts.children[act]||acts.children[0]);}
 refocus();return true;
}
el('tPlay').insertBefore(icon('play'),el('tPlayText'));el('tPlay').onfocus=function(){at='play';showEpisodes(false);};el('tPlay').onclick=function(){play(true);};
el('closeDetail').onclick=function(){app().back();};
window.StremoninoTitle={open:open,close:close,key:key,panelKey:panelKey,refocus:refocus,redraw:redraw,isOpen:function(){return !page.hidden;},panel:openPanel,panelOpen:function(){return !!panel;},say:say};
}());
