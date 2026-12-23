(function(){
'use strict';
// The menu, title details, You, and the remote. The Basket is basket.js; Browse, the Index and Search are browse.js.
var API='https://v3-cinemeta.strem.io/', ART='https://images.metahub.space/', timeout=9000;
var cat=window.StremoninoCatalogue,personal=window.StremoninoPersonal,core=window.StremoninoCore,basketUI=window.StremoninoBasket,browseUI=window.StremoninoBrowse,titleUI=window.StremoninoTitle,youUI=window.StremoninoYou;
var nav='browse',prior=null,memo={},memoKeys=[],pendingMetadata={},basket=[],detailOpen=false,lastCatState='';
try{var saved=JSON.parse(localStorage.getItem('stremonino-web-basket-v1'+(window.StremoninoSuffix||''))||'[]');if(Array.isArray(saved))basket=saved.filter(function(x){return x&&cat.validId(x.id)&&typeof x.name==='string';}).slice(0,300);}catch(e){}
function el(id){return document.getElementById(id);}
function safeURL(url){return typeof url==='string'&&/^https:\/\//i.test(url)?url:'';}
function art(m,kind){var url=safeURL(kind==='poster'?m.poster:m.background);if(url)return url.replace('/large/','/medium/');return /^tt\d+$/.test(m.id)?ART+kind+'/medium/'+m.id+'/img':'';}
function strings(a,n){return Array.isArray(a)?a.filter(function(x){return typeof x==='string';}).slice(0,n):[];}
function normalize(m,type,includeEpisodes){if(!m||!cat.validId(m.id)||typeof m.name!=='string')return null;var item={id:m.id,name:m.name,type:type||m.type,year:String(m.year||m.releaseInfo||''),poster:safeURL(m.poster),background:safeURL(m.background),description:typeof m.description==='string'?m.description:'',genres:strings(m.genres,6),cast:strings(m.cast,8),director:strings(m.director,5),rating:m.imdbRating?String(m.imdbRating):'',runtime:typeof m.runtime==='string'?m.runtime:'',released:typeof m.released==='string'?m.released.slice(0,10):''};
if(includeEpisodes){item.videos=Array.isArray(m.videos)?m.videos.filter(function(v){return v&&typeof v.id==='string'&&v.season!==null&&v.season!==undefined&&v.episode!==null&&v.episode!==undefined&&isFinite(Number(v.season))&&isFinite(Number(v.episode));}).map(function(v){return {id:v.id,season:Number(v.season),episode:Number(v.episode),title:typeof v.title==='string'&&v.title?v.title:typeof v.name==='string'&&v.name?v.name:'Episode '+v.episode,overview:typeof v.overview==='string'?v.overview:(typeof v.description==='string'?v.description:''),thumbnail:safeURL(v.thumbnail),released:typeof v.released==='string'?v.released.slice(0,10):''};}):[];}
return item;}
function request(path,done){var x=new XMLHttpRequest(),ended=false;function finish(error,data){if(ended)return;ended=true;done(error,data);}try{x.open('GET',API+path,true);x.timeout=timeout;x.onload=function(){if(x.status<200||x.status>=300)return finish('HTTP '+x.status);try{finish(null,JSON.parse(x.responseText));}catch(e){finish('Invalid response');}};x.onerror=function(){finish('Network error');};x.ontimeout=function(){finish('Timeout');};x.send();}catch(e){finish('Request unavailable');}}
function setImg(img,url){img.onerror=function(){img.removeAttribute('src');img.style.display='none';};img.style.display=url?'':'none';if(url)img.src=url;else img.removeAttribute('src');}
function full(m,cb){var key=m.type+':'+m.id+':'+(m.providerKey===undefined?'public':m.providerKey);if(memo[key])return cb(memo[key],false);if(pendingMetadata[key]){pendingMetadata[key].push(cb);return;}var waiting=[cb];pendingMetadata[key]=waiting;function finish(data){if(pendingMetadata[key]!==waiting)return;if(data){memo[key]=data;memoKeys.push(key);if(memoKeys.length>12)delete memo[memoKeys.shift()];}delete pendingMetadata[key];waiting.forEach(function(fn){fn(data||m,!data);});}function fallback(){if(!/^tt\d+$/.test(m.id))return finish(null);request('meta/'+m.type+'/'+encodeURIComponent(m.id)+'.json',function(err,result){finish(!err&&result&&normalize(result.meta,m.type,true));});}if(m.providerKey!==undefined||!/^tt\d+$/.test(m.id)){cat.meta(m,function(raw,p){var data=raw&&normalize(raw,m.type,true);if(data){data.providerKey=p;finish(data);}else fallback();});}else fallback();}
window.StremoninoCatalogueChanged=function(){
 if(cat.libraryState()==='ready')setTimeout(window.StremoninoCarry.flush,1200);var next=cat.state();
 if(next!==lastCatState){lastCatState=next;memo={};memoKeys=[];pendingMetadata={};if(next==='signed-out')browseUI.forget();}
 setTimeout(function(){basketUI.changed();browseUI.changed();if(detailOpen)titleUI.redraw();else youUI.changed();},0);
};
window.StremoninoRefreshContinue=function(){titleUI.redraw();setTimeout(browseUI.changed,0);youUI.changed();};
function railButton(){return document.querySelector('.rail [data-nav].active');}
/** The screen the menu has open. */
function screen(){return nav==='basket'?basketUI:nav==='you'?youUI:browseUI;}
function pickNav(s,focus){
 var again=nav===s;nav=s;Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'),function(b){b.className=b.getAttribute('data-nav')===s?'active':'';});
 if(s!=='basket')basketUI.hide();if(s==='basket'||s==='you')browseUI.hide();if(s!=='you')youUI.hide();
 if(s==='basket')basketUI.show(focus);else if(s==='you')youUI.show(focus);else browseUI.show(s,focus,again);
}
function openDetail(m,from,resumeEpisode,now){if(!m)return;prior=from;detailOpen=true;document.querySelector('.app').style.display='none';titleUI.open(m,from,resumeEpisode,now);}
function closeDetail(){if(!detailOpen)return;detailOpen=false;titleUI.close();document.querySelector('.app').style.display='';refocus();}
function refocus(){if(detailOpen)titleUI.refocus();else if(!screen().refocus())railButton().focus();}
Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'),function(b){b.onclick=function(){pickNav(b.getAttribute('data-nav'),true);};});
/** Up and down the menu; Right goes into the screen. */
function move(k){
 var stops=[el('who')].concat(Array.prototype.slice.call(document.querySelectorAll('.rail [data-nav]'))),i=stops.indexOf(document.activeElement);
 if(i<0){railButton().focus();return;}if(k===39)screen().refocus();else if(k===38||k===40){var to=stops[i+(k===38?-1:1)];if(to)to.focus();}
}
function settings(){youUI.at('Logins');if(detailOpen)closeDetail();pickNav('you',true);}
el('who').onclick=settings;
var handled=0;
document.addEventListener('keydown',function(e){
 if(e.defaultPrevented||window.StremoninoPlayer.isOpen())return;var k=e.keyCode||e.which,back=k===8||k===27||k===461||k===10009,node=document.activeElement,rail=document.querySelector('.rail');
 // A held arrow on a slow TV piles up presses that would carry on after you let go: only as many as it can show.
 if(e.repeat&&k>=37&&k<=40){if(Date.now()-handled<60){e.preventDefault();return;}setTimeout(function(){handled=Date.now();},0);}
 if(titleUI.key(k)){e.preventDefault();return;}if(detailOpen){if(back){e.preventDefault();closeDetail();}return;}
 var s=screen(),inside=!rail.contains(node);if(inside&&s.key(k,e)){e.preventDefault();return;}
 var typing=node.tagName==='INPUT'&&!node.readOnly;if(typing&&(back&&k===8||k===37||k===39))return;
 if(inside&&(k===37||back)){e.preventDefault();railButton().focus();return;}
 if(k>=37&&k<=40){e.preventDefault();if(!inside)move(k);}
 else if(back){e.preventDefault();s.refocus();}
});
var rail=document.querySelector('.rail');rail.addEventListener('focusin',function(){rail.classList.add('expanded');});rail.addEventListener('focusout',function(){setTimeout(function(){if(!rail.contains(document.activeElement))rail.classList.remove('expanded');},0);});
/** Titles kept on this TV only, before the Basket came from your account. */
function savedHere(){var seen=Object.create(null);return basket.slice().reverse().concat(core.list('next'),core.list('pin'),core.list('fav')).filter(function(m){if(seen[m.id])return false;seen[m.id]=true;return true;});}
function saveHere(m,on){basket=basket.filter(function(x){return x.id!==m.id;});if(on)basket.push({id:m.id,name:m.name,type:m.type,year:m.year});else{personal.move(m.id,'');['next','pin','fav'].forEach(function(k){if(core.has(k,m.id))core.toggle(k,m);});}basket=basket.slice(-300);try{localStorage.setItem('stremonino-web-basket-v1'+(window.StremoninoSuffix||''),JSON.stringify(basket));}catch(e){}}
window.StremoninoApp={back:closeDetail,full:full,art:art,saveHere:saveHere,savedHas:function(id){return savedHere().some(function(m){return m.id===id;});},open:openDetail,request:request,saved:savedHere,settings:settings,refocus:refocus};
var left=window.StremoninoRoom.left();nav='';pickNav(left&&left.nav||personal.startup(),true);
if(left&&left.m&&cat.validId(left.m.id)){openDetail({id:left.m.id,name:String(left.m.name||''),type:left.m.type==='series'?'series':'movie',year:'',poster:safeURL(left.m.poster)},null,null);if(left.said)titleUI.say(left.said);}
window.StremoninoPlayer.cutShort();
}());
