(function(){
'use strict';
// Which row goes where: the shared core's rules (Folders.kt, Layout.kt, BrowsePicks.kt, SearchRank.kt,
// MetaSort.kt), so the TV shows the arrangement you made on your phone. READ ONLY: no requests, no storage.
var CINEMETA='com.linvo.cinemeta',PICKS='stremonino.browse',PICKNAME='Stremonino Browse',FRONT='@front',COMBINED='My combined rows',STICK='.stickrows';
function own(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
function dict(){return Object.create(null);}
function each(o,f){if(o&&typeof o==='object')Object.keys(o).forEach(function(k){f(k,o[k]);});}
function text(v){return typeof v==='string'?v:'';}
function list(v){return Array.isArray(v)?v:[];}
function names(v){return list(v).filter(function(x){return typeof x==='string';});}
/** Sorting that keeps equal items in place (an old browser's own sort doesn't). */
function stable(a,by){return a.map(function(v,i){return {v:v,i:i};}).sort(function(x,y){return by(x.v,y.v)||x.i-y.i;}).map(function(x){return x.v;});}
// ── Add-ons ────────────────────────────────────────────────────────────
/** An add-on with its rows, from its manifest. [rowsOnly]: a "stick rows" copy, whose rows replace the same add-on's. */
function addon(url,manifest,ref,rowsOnly){
 var m=manifest||{},raw=text(m.id),ends=raw.slice(-STICK.length)===STICK,stick=ends||!!rowsOnly,base=url.replace(/\/manifest\.json$/i,'');
 return {id:ends?raw.slice(0,-STICK.length):raw,stick:stick,name:text(m.name)||raw||'Add-on',base:base,ref:ref,local:/^https?:\/\/(127\.0\.0\.1|localhost)([:\/]|$)/.test(url)||!/^http/.test(url),
 rows:list(m.catalogs).filter(function(c){return c&&typeof c==='object';}).map(function(c){
  var req=[],has=[];list(c.extra).forEach(function(e){if(!e)return;has.push(text(e.name));if(e.isRequired===true)req.push(text(e.name));});names(c.extraSupported).forEach(function(n){has.push(n);});names(c.extraRequired).forEach(function(n){req.push(n);});
  return {type:text(c.type),id:text(c.id),name:text(c.name)||text(c.id),required:req,extras:has};})};
}
function openable(c){return c.required.every(function(x){return x==='genre';});}
function searchable(c){return c.extras.indexOf('search')>=0&&c.required.every(function(x){return x==='search';});}
function rowAddons(all){var gone=dict();all.forEach(function(a){if(a.stick)gone[a.id]=true;});return all.filter(function(a){return a.stick||!gone[a.id];});}
function isAio(a){return !a.local&&(a.id.toLowerCase().indexOf('aiometadata')>=0||a.name.toLowerCase().replace(/ /g,'').indexOf('aiometadata')>=0)&&a.base.indexOf('/stremio/')>=0;}
function key(a,c){return a.name+'|'+c.type+'|'+c.id;}
function parts(p){return (p||'').split(' > ').map(function(x){return x.trim();}).filter(Boolean);}
// ── Folders ────────────────────────────────────────────────────────────
var AUTO=[['Streaming',['netflix','prime video','disney+','apple tv','hbo','paramount','hulu','peacock','starz','crunchyroll','hayu','sky ','now tv','itv','bbc','channel 4']],['Kids & Family',['kids','family','nick','cartoon','pixar','dreamworks','disney']],['Documentaries',['documentar','docs','nature']],['Decades',['70s','80s','90s','2000s','2010s','2020s','decade']],['Studios & Directors',['studio','pictures','director','a24','marvel','lucasfilm','blumhouse']],['Collections',['collection','film series']],['Indian',['bollywood','india','hindi','tamil','telugu']],['Anime',['anime','mal ']],['Charts',['top 250','top rated','imdb','anticipated','certified','chart','award']],['Genres',['action','adventure','comedy','crime','drama','fantasy','horror','mystery','romance','sci-fi','science fiction','thriller','war','western','history','music','animat','sitcom']]];
function any(n,words){return words.some(function(w){return n.indexOf(w)>=0;});}
function autoFolder(name){var n=' '+name.toLowerCase()+' ',i;for(i=0;i<AUTO.length;i++)if(any(n,AUTO[i][1]))return AUTO[i][0];return 'More';}
function split(name){var i=name.indexOf(': '),max=i>0&&name.slice(0,i).indexOf(' > ')>=0?60:24;return i>=1&&i<=max?[name.slice(0,i).trim(),name.slice(i+2).trim()]:[null,name];}
function personal(c){return ['mdblist.watchlist','trakt.watchlist','simkl.watchlist'].some(function(p){return c.id.indexOf(p)===0;})||c.name.toLowerCase().indexOf('watchlist')>=0;}
/** The Index folder for a row whose own place is Browse. */
function topicOf(c){
 var n=c.name.toLowerCase(),id=c.id.toLowerCase();function has(){return any(n,Array.prototype.slice.call(arguments));}
 return personal(c)?'Your lists':has('director')?'Directors':has('actor','starring')?'Actors':has('anime')?'Anime':has('doc','true crime','nature','history','space ','war ')||id.indexOf('docs_')>=0?'Documentaries':has('kids','family','animation','cartoon')?'Kids & Family':
 has('collection','franchise','saga')||id.indexOf('tmdb.collection')===0?'Collections':has('top 10','top 100','trending','chart','popular','most watched')?'Charts':has('latest','new ','cinema','coming','upcoming','release')?'New & Latest':/\b(19|20)\d0s\b/.test(n)||has('decade')?'Decades':
 has('based on','gems','true stor','book','award','oscar')?'Themes':has('sitcom')?'Sitcoms':has('reality')?'Reality':'More rows';
}
function entry(a,c,folder,name,copy){return {addon:a,cat:c,key:key(a,c),folder:folder,name:name,copy:!!copy};}
function filed(all,hidden){
 var refile=(window.StremoninoPicks||{}).refile||{},pairs=[],count=dict(),others=false;
 function top(p){return p.split(' > ')[0].trim();}
 rowAddons(all).forEach(function(a){if(!a.local)a.rows.forEach(function(c){if(openable(c)&&!hidden[key(a,c)])pairs.push([a,c]);});});
 pairs.forEach(function(p){var s=split(p[1].name)[0];if(s!==null)count[top(s)]=(count[top(s)]||0)+1;if(p[0].id!==CINEMETA&&!p[1].required.length)others=true;});
 var rows=pairs.map(function(p){
  var a=p[0],c=p[1],s=split(c.name),pre=s[0]!==null&&(count[top(s[0])]||0)>=2?s[0]:null,k=c.id+'|'+c.type;
  return entry(a,c,own(refile,k)?refile[k]:a.id===CINEMETA&&others?'Cinemeta':pre!==null?pre:c.required.length?autoFolder(c.name):null,pre!==null?s[1]:c.name);});
 return rows.concat(rows.filter(function(e){return e.folder===null;}).map(function(e){return entry(e.addon,e.cat,e.addon.id.indexOf('stremonino.')===0?'Stremonino':topicOf(e.cat),e.name,true);}));
}
// ── Your arrangement ───────────────────────────────────────────────────
function layout(json){
 var o=null,d={folder:dict(),name:dict(),order:dict(),hidden:dict(),copies:[],homeFolder:dict(),combos:[],hideBrowse:dict(),hideIndex:dict()};
 try{o=typeof json==='string'?JSON.parse(json):json;}catch(e){}if(!o||typeof o!=='object')return d;
 ['folder','name','homeFolder'].forEach(function(k){each(o[k],function(r,v){d[k][r]=text(v);});});
 each(o.order,function(k,v){if(Array.isArray(v))d.order[k]=names(v);});
 ['hidden','hideBrowse','hideIndex'].forEach(function(k){names(o[k]).forEach(function(v){d[k][v]=true;});});
 d.copies=names(o.copies);d.combos=list(o.combos).filter(function(c){return c&&typeof c==='object';}).map(function(c){return {id:text(c.id),name:text(c.name),parts:names(c.parts),browse:c.browse!==false,index:c.index!==false};});
 return d;
}
function apply(entries,d){
 return entries.map(function(e){var n=e.key in d.name?d.name[e.key]:null,f;
  if(e.copy){f=d.homeFolder[e.key]||null;return f===null&&n===null?e:entry(e.addon,e.cat,f===null?e.folder:f,n===null?e.name:n,true);}
  f=e.key in d.folder?d.folder[e.key]:null;return f===null&&n===null?e:entry(e.addon,e.cat,f===null?e.folder:f===''?null:f,n===null?e.name:n);});
}
function shownName(e){var p=parts(e.folder),f=p[p.length-1];return !f||e.name.toLowerCase().indexOf(f.toLowerCase())>=0?e.name:f+' · '+e.name;}
/** Extra Browse rows: a copy of an Index row, or several combined. Each knows its [parts]. */
function picks(all,base,d,hidden){
 var active=rowAddons(all),addons=stable(active.filter(function(a){return !a.local;}),function(x,y){function r(a){return a.stick?0:isAio(a)?1:2;}return r(x)-r(y);}),found=[],at=dict(),inIndex=dict(),front=dict(),single=dict();
 function put(k,name,p){if(at[k]===undefined){at[k]=found.length;found.push(null);}found[at[k]]={key:k,name:name,parts:p};}
 function find(part){var i=part.lastIndexOf('|'),id=part.slice(0,i),type=part.slice(i+1),n,r;for(n=0;n<addons.length;n++){r=addons[n].rows.filter(function(c){return c.id===id&&c.type===type&&openable(c);})[0];if(r)return [addons[n],r];}return null;}
 function byKey(k){var i=k.lastIndexOf('|'),id=k.slice(i+1),j=k.lastIndexOf('|',i-1),type=k.slice(j+1,i),name=k.slice(0,Math.max(j,0)),n,r;if(i<0)return null;for(n=0;n<active.length;n++)if(active[n].name===name){r=active[n].rows.filter(function(c){return c.id===id&&c.type===type;})[0];if(r)return [active[n],r];}return null;}
 base.forEach(function(e){if(e.folder===null)front[e.key+'@'+e.addon.base]=true;});
 list((window.StremoninoPicks||{}).browse).forEach(function(x){
  var p=x.parts.map(find).filter(Boolean),folder=(x.folder||'').trim()?x.folder:null;if(!p.length)return;
  if(p.length===1&&front[key(p[0][0],p[0][1])+'@'+p[0][0].base])return;
  if(x.browse!==false)put('d:'+x.name,x.name,p);
  if(p.length>1&&folder!==null){put('i:'+x.name,x.name,p);inIndex['i:'+x.name]=folder;}});
 found.forEach(function(f){if(f.parts.length===1)single[key(f.parts[0][0],f.parts[0][1])]=true;});
 d.combos.forEach(function(c){var p=c.parts.map(byKey).filter(Boolean);if(!p.length)return;if(c.browse)put('ub:'+c.id,c.name,p);if(c.index){put('ui:'+c.id,c.name,p);inIndex['ui:'+c.id]=COMBINED;}});
 d.copies.forEach(function(k){
  if(k.indexOf(PICKNAME+'|')===0){var id=k.slice(k.lastIndexOf('|')+1),twin=id.indexOf('i:')===0?'d:'+id.slice(2):null;if(at[id]!==undefined&&(twin===null||at[twin]===undefined))put('c:'+k,found[at[id]].name,found[at[id]].parts);return;}
  var e=base.filter(function(x){return x.key===k;})[0];if(!e||e.folder===null||single[k])return;put('c:'+k,shownName(e),[[e.addon,e.cat]]);});
 var maker={id:PICKS,stick:false,name:PICKNAME,base:'https://stremonino.local/browse',local:false,ref:null,rows:[]};
 return found.map(function(f){var types=dict();f.parts.forEach(function(p){types[p[1].type]=true;});types=Object.keys(types);
  var c={type:types.length===1?types[0]:'all',id:f.key,name:f.name,required:[],extras:[],parts:f.parts},e=entry(maker,c,f.key in inIndex?inIndex[f.key]:null,f.name);maker.rows.push(c);return e;}).filter(function(e){return !hidden[e.key];});
}
function sorted(d,path,items,id){var order=d.order[path],pos=dict();if(!order)return items;order.forEach(function(k,i){pos[k]=i;});function p(x){var k=id(x);return k in pos?pos[k]:1e9;}return stable(items,function(a,b){return p(a)-p(b);});}
function node(name,path,entries,depth,d){
 var groups=[],at=dict(),direct=[];
 entries.forEach(function(e){var p=parts(e.folder);if(p.length>depth){if(!at[p[depth]]){at[p[depth]]={name:p[depth],list:[]};groups.push(at[p[depth]]);}at[p[depth]].list.push(e);}else direct.push(e);});
 if(at.More)groups=groups.filter(function(g){return g!==at.More;}).concat([at.More]);
 var subs=groups.map(function(g){return node(g.name,parts(path).concat([g.name]).join(' > '),g.list,depth+1,d);}).filter(function(n){return !d.hidden[n.path];});
 var all=sorted(d,path,subs.concat(direct),function(x){return x.folders?'f:'+x.name:'r:'+x.key;}),n={name:name,path:path,folders:all.filter(function(x){return x.folders;}),rows:all.filter(function(x){return !x.folders;}),count:0};
 n.count=n.rows.length+n.folders.reduce(function(c,f){return c+f.count;},0);return n;
}
function once(entries){var seen=dict();return entries.filter(function(e){if(seen[e.key])return false;seen[e.key]=true;return true;});}
/** Everything: Browse's rows in order, and the Index's folders. [settings]: {layout, hidden}. */
function arrange(all,settings){
 var d=layout(settings&&settings.layout),hidden=dict();names(settings&&settings.hidden).forEach(function(k){hidden[k]=true;});
 var made=apply(filed(all,hidden),d),inFolders=dict();made.forEach(function(e){if(!e.copy&&e.folder!==null)inFolders[e.key]=true;});
 var base=made.filter(function(e){return !e.copy||!inFolders[e.key];}),entries=base.concat(apply(picks(all,base,d,hidden),d));
 var front=sorted(d,FRONT,entries.filter(function(e){return e.folder===null&&!d.hideBrowse[e.key];}),function(e){return 'r:'+e.key;});
 // Which add-on gives most of Browse's rows: the others say where they're from.
 var from=[],main=null;front=once(front);front.forEach(function(e){if(e.addon.id.indexOf('stremonino.')===0)return;var f=from.filter(function(x){return x.a===e.addon;})[0];if(!f)from.push(f={a:e.addon,n:0});f.n++;if(!main||f.n>main.n)main=f;});
 front.forEach(function(e){e.tag=e.addon.id==='stremonino.coming'?'by release date':(main&&e.addon===main.a||e.addon.id===PICKS?'':e.addon.name.split('|')[0].trim().slice(0,18)+' · ')+typeLabel(e.cat.type);});
 return {front:front,tree:node('','',entries.filter(function(e){return e.folder!==null&&!d.hideIndex[e.key];}),0,d)};
}
function find(root,path){var n=root;parts(path).every(function(p){n=n.folders.filter(function(f){return f.name===p;})[0]||null;return !!n;});return n;}
function typeLabel(t){return t==='movie'?'Films':t==='series'?'Shows':t==='all'?'Films & shows':t.charAt(0).toUpperCase()+t.slice(1);}
/** Coming soon's own two rows, among the others. */
function coming(){return {id:'stremonino.coming',stick:false,name:'Stremonino',base:'https://stremonino.local/coming',local:false,ref:null,rows:[{type:'movie',id:'coming-soon',name:'Films coming soon',required:[],extras:[]},{type:'series',id:'coming-soon',name:'Shows coming soon',required:[],extras:[]}]};}
/** The lists Coming soon reads: the Releases rows, else an Upcoming and an In cinemas list. */
function comingLists(all,type){
 var seen=dict(),a=[],ids=type==='movie'?['tmdb.discover.xp_rel_cinema_next','tmdb.discover.xp_rel_cinema_now']:['tmdb.discover.xp_rel_series_next','tmdb.discover.xp_rel_series_new'];
 all.forEach(function(x){if(!x.local)x.rows.forEach(function(c){if(c.type===type&&openable(c)&&!seen[c.id]){seen[c.id]=true;a.push([x,c]);}});});
 var r=ids.map(function(id){return a.filter(function(p){return p[1].id===id;})[0];}).filter(Boolean);if(r.length)return r;
 a=a.filter(function(p){return !/anime/i.test(p[1].id+' '+p[1].name);});
 var up=a.filter(function(p){return /upcoming/i.test(p[1].id)||/upcoming|coming soon|coming series|premiere/i.test(p[1].name);}).slice(0,1);
 return type==='movie'?up.concat(a.filter(function(p){return /now_playing/i.test(p[1].id)||/in cinemas|in theat|now playing|box office/i.test(p[1].name);}).slice(0,1)):up;
}
/** Coming soon's order: what's still to come, soonest first; the last month's, latest first; then those with no day. */
function byDay(metas,today,month){
 function cmp(x,y){return x.released<y.released?-1:x.released>y.released?1:0;}var dated=metas.filter(function(m){return m.released;});
 return stable(dated.filter(function(m){return m.released>=today;}),cmp).concat(stable(dated.filter(function(m){return m.released<today&&m.released>=month;}),cmp).reverse(),metas.filter(function(m){return !m.released;}));
}
// ── Lists of titles ────────────────────────────────────────────────────
var SORTS=['the row\'s order','Name A–Z','Newest first','Oldest first','Highest rated'];
function day(m){var y=/\d{4}/.exec(m.year||'');return m.released||(y&&Number(y[0])>0?y[0]+'-00-00':'');}
function sort(a,mode){
 function by(f,down){return stable(a,function(x,y){var p=f(x),q=f(y);return (p<q?-1:p>q?1:0)*(down?-1:1);});}
 return mode===1?by(function(m){return m.name.toLowerCase().replace(/^the /,'');}):mode===2?by(day,true):mode===3?by(function(m){return day(m)||'9999';}):mode===4?by(function(m){return Number(String(m.rating||'').replace(',','.'))||0;},true):a;
}
/** "Comedy · Drama · 1h 33m"; a show's runtime is per episode. */
function genreLine(m){
 var h=/(\d+)\s*h/.exec(m.runtime||''),n=/(\d+)\s*m/.exec(m.runtime||''),f=/\d+/.exec(m.runtime||''),mins=h?Number(h[1])*60+(n?Number(n[1]):0):f?Number(f[0]):0;
 return (m.genres||[]).slice(0,3).concat([mins<=0?'':m.type==='series'?mins+' min eps':mins<60?mins+' min':Math.floor(mins/60)+'h'+(mins%60?' '+mins%60+'m':'')]).filter(Boolean).join(' · ');
}
// ── Search ─────────────────────────────────────────────────────────────
function plain(s){return s.toLowerCase().replace(/[^\w \u00aa-\uffff]|[\u2000-\u206f_]/g,' ').replace(/\s+/g,' ').trim();}
/** 0 the same title, 1 starts with it, 2 whole words, 3 somewhere, 4 other. */
function score(name,q){var n=plain(name);q=plain(q);return !q?4:n===q?0:n.indexOf(q)===0?1:(' '+n+' ').indexOf(' '+q+' ')>=0?2:n.indexOf(q)>=0?3:4;}
function isCollection(m,from,type){return /^collection/.test(m.type)||/^collection/.test(type||'')||/collection/i.test(from||'')||/collection$/i.test(m.name)&&/^\d{4}\s*[-–]\s*\d{4}$/.test((m.year||'').trim());}
function group(items,q){
 var a=stable(items,function(x,y){return score(x.name,q)-score(y.name,q);}),rest=a.filter(function(m){return !m.collection;}),best=a.filter(function(m){return score(m.name,q)<=1;}).slice(0,10);
 return {best:best.length?best:rest.slice(0,4),films:rest.filter(function(m){return m.type==='movie';}),shows:rest.filter(function(m){return m.type==='series';}),collections:a.filter(function(m){return m.collection;})};
}
/** Folders and rows whose names hold every word typed. */
function places(made,q,max){
 var words=q.toLowerCase().split(/\s+/).filter(function(w){return w.length>1;}),out=[],seen=dict();if(!words.length)return [];
 function hit(s){s=s.toLowerCase();return words.every(function(w){return s.indexOf(w)>=0;});}function add(k,o){if(!seen[k]){seen[k]=true;out.push(o);}}
 (function walk(n,trail){n.folders.forEach(function(f){if(hit(f.name))add('f:'+f.path,{name:f.name,where:'folder · Index › '+(trail.join(' › ')||'top')+' · '+f.count+' rows',node:f});walk(f,trail.concat([f.name]));});
  n.rows.forEach(function(e){if(hit(e.name))add('r:'+e.key,{name:e.name,where:'row · Index › '+trail.join(' › '),row:e});});}(made.tree,[]));
 made.front.forEach(function(e){if(hit(e.name))add('r:'+e.key,{name:e.name,where:'row · Browse',row:e});});
 q=q.trim().toLowerCase();function same(p){return p.name.toLowerCase()===q?0:1;}
 return stable(out,function(a,b){return (a.node?0:1)-(b.node?0:1)||same(a)-same(b);}).slice(0,max||8);
}
window.StremoninoRows={addon:addon,personal:personal,arrange:arrange,find:find,parts:parts,rowAddons:rowAddons,openable:openable,searchable:searchable,isAio:isAio,typeLabel:typeLabel,coming:coming,comingLists:comingLists,byDay:byDay,SORTS:SORTS,sort:sort,genreLine:genreLine,score:score,isCollection:isCollection,group:group,places:places,stable:stable,PICKS:PICKS};
}());
