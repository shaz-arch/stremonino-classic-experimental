(function(){
'use strict';
// What a title page adds below: its ratings (MDBList, your key), titles like it (TMDB, your key) and the facts
// Modern lists. Also the rating filter for rows (RowRating.kt) and which episodes are hushed. Your keys come from
// your account's settings and go only to the service each is for.
var queue=window.StremoninoQueue,kept=Object.create(null),KEEP=6*3600000;
function ask(url,done,bearer){var x=new XMLHttpRequest(),over=false;function end(e,d){if(over)return;over=true;done(e,d);}try{x.open('GET',url,true);x.timeout=12000;if(bearer)x.setRequestHeader('Authorization','Bearer '+bearer);x.onload=function(){if(x.status<200||x.status>=300)return end('answered '+x.status);try{end(null,JSON.parse(x.responseText));}catch(e){end('gave an odd answer');}};x.onerror=function(){end('didn\'t answer');};x.ontimeout=function(){end('took too long');};x.send();}catch(e){end('couldn\'t be asked');}}
/** Kept a while, so going back to a page asks nothing. */
function once(id,get,done){var k=kept[id];if(k&&Date.now()-k.at<KEEP)return done(null,k.v);get(function(e,v){if(!e){var all=Object.keys(kept);if(all.length>60)delete kept[all[0]];kept[id]={at:Date.now(),v:v};}done(e,v);});}
function tmdb(path,done){var key=queue.key('tmdbKey'),b=key.indexOf('eyJ')===0;if(!key)return done('no key');ask('https://api.themoviedb.org/3'+path+(b?'':(path.indexOf('?')<0?'?':'&')+'api_key='+encodeURIComponent(key)),done,b?key:'');}
function found(m,done){
 var tv=m.type==='series',t=/^tmdb:(\d+)/.exec(m.id);if(t)return done(null,t[1]);if(!/^tt\d+$/.test(m.id))return done('no id');
 once('find'+m.id,function(cb){tmdb('/find/'+m.id+'?external_source=imdb_id',function(e,d){var a=d&&d[tv?'tv_results':'movie_results'];cb(e,a&&a[0]?String(a[0].id):'');});},done);
}
/** Titles like [m]: [{tmdb, type, name, year, poster}]. Which of them your add-ons know is asked when one is opened. */
function similar(m,done){
 if(!queue.key('tmdbKey'))return done('Add a TMDB key on your phone (You › Checks › Other keys) to see similar titles.');
 once('like'+m.type+m.id,function(cb){found(m,function(e,id){if(e)return cb(e);if(!id)return cb(null,[]);var tv=m.type==='series';
  tmdb('/'+(tv?'tv':'movie')+'/'+id+'/recommendations',function(err,d){if(err)return cb(err);cb(null,(d&&Array.isArray(d.results)?d.results:[]).filter(function(r){return r&&!r.adult&&(r.title||r.name)&&String(r.id)!==id;}).slice(0,15).map(function(r){
   return {tmdb:String(r.id),type:tv?'series':'movie',name:String(tv?r.name:r.title),year:String((tv?r.first_air_date:r.release_date)||'').slice(0,4),poster:/^\/[\w.-]+$/.test(r.poster_path||'')?'https://image.tmdb.org/t/p/w300_and_h450_bestv2'+r.poster_path:''};}));});});},
 function(e,l){done(e?'Couldn\'t look for similar titles: TMDB '+e+'.':null,l);});
}
/** One of those as your add-ons know it: its IMDb id. */
function known(x,done){once('id'+x.type+x.tmdb,function(cb){tmdb('/'+(x.type==='series'?'tv':'movie')+'/'+x.tmdb+'/external_ids',function(e,d){cb(e,d&&/^tt\d+$/.test(d.imdb_id||'')?d.imdb_id:'tmdb:'+x.tmdb);});},done);}
// ── Ratings (Ratings.kt) ───────────────────────────────────────────────
var ORDER=['overall','imdb','tomatoes','audience','metacritic','letterboxd','trakt','tmdb','rogerebert','myanimelist'],NAMES={imdb:'IMDb',tomatoes:'RT',audience:'Audience',metacritic:'Metacritic',metacriticuser:'MC users',letterboxd:'Letterboxd',trakt:'Trakt',tmdb:'TMDB',rogerebert:'Ebert',myanimelist:'MAL'};
function one(d){return d%1===0?String(d):d.toFixed(1);}
function votes(n){return n>=1e6?one(Math.round(n/1e5)/10)+'M':n>=1000?Math.round(n/1000)+'k':String(n);}
function parse(o){
 var out={scores:{},overall:Math.floor(Number(o&&o.score)||0),age:o&&typeof o.certification==='string'?o.certification.trim():''};
 (o&&Array.isArray(o.ratings)?o.ratings:[]).forEach(function(r){var v=Number(r&&r.value),k=String(r&&r.source||'').toLowerCase();if(!r||r.value===null||!(v>0))return;if(k==='popcorn'||k==='tomatoesaudience')k='audience';if(!out.scores[k])out.scores[k]={v:v,n:Number(r.votes)||0};});return out;
}
/** "IMDb 7.4 (52k)", "RT 84%"… in the order and style set in Ratings. */
function parts(r,c){
 var order=String(c.order||'').split(',').map(function(x){return x.trim();}).filter(function(x){return x==='overall'||NAMES[x];});if(!order.length)order=ORDER;
 return order.map(function(k){if(k==='overall')return r.overall>0?'Overall '+r.overall+(c.percent?'%':''):'';var s=r.scores[k];if(!s)return '';
  var pct=Math.round(k==='imdb'||k==='metacriticuser'||k==='myanimelist'?s.v*10:k==='letterboxd'?s.v*20:k==='rogerebert'?s.v*25:s.v);
  return NAMES[k]+' '+(c.percent?pct+'%':['tomatoes','audience','trakt','tmdb'].indexOf(k)>=0?Math.floor(s.v)+'%':k==='metacritic'?String(Math.floor(s.v)):k==='rogerebert'?one(s.v)+'/4':one(s.v))+(c.votes&&s.n>0?' ('+votes(s.n)+')':'');}).filter(Boolean);
}
function ratings(m,done){
 var key=queue.key('mdblistKey');if(!key||!/^tt\d+$/.test(m.id))return done('no key');
 once('rate'+m.id,function(cb){ask('https://api.mdblist.com/imdb/'+(m.type==='series'?'show':'movie')+'/'+m.id+'?apikey='+encodeURIComponent(key),function(e,d){cb(e,d&&parse(d));});},done);
}
// ── The rating filter on rows (RowRating.kt) ───────────────────────────
var STEPS=[0,6,6.5,7,7.5];
function places(w){return (w&&w.trim()?w:'profile,groups,top').split(',').filter(function(x){return x&&x!=='none';});}
function rule(r){var m=Number(r.min)||0;return m>0&&places(r.where).indexOf('all')>=0?{min:m,sort:r.mode==='sort'}:null;}
function dec(n){return n%1===0?n+'.0':String(n);}
function next(r){var now=rule(r),to=STEPS[(STEPS.indexOf(now?now.min:0)+1)%STEPS.length],p=places(r.where);return to>0?{min:dec(to),where:(p.indexOf('all')>=0?p:p.concat(['all'])).join(',')}:{min:r.min||'0.0',where:p.filter(function(x){return x!=='all';}).join(',')||'none'};}
function label(r){return r?'IMDb '+one(r.min)+'+':'off';}
function sift(list,r){
 if(!r)return list;function score(m){var n=Number(m.rating);return n>0?n:0;}
 return r.sort?list.map(function(m,i){return [m,i];}).sort(function(a,b){return score(b[0])-score(a[0])||a[1]-b[1];}).map(function(x){return x[0];}):list.filter(function(m){var n=score(m);return !n||n>=r.min;});
}
window.StremoninoMore={similar:similar,known:known,ratings:ratings,parts:parts,parse:parse,rule:rule,next:next,label:label,sift:sift};
}());
