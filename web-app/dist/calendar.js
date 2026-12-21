(function(){
'use strict';
var KEY='stremonino-web-following-v1'+(window.StremoninoSuffix||''), followed=[];
function clean(m){return m&&/^tt\d{5,12}$/.test(m.id)&&typeof m.name==='string'&&m.name.trim()?{id:m.id,type:'series',name:m.name.trim().slice(0,160)}:null;}
try{var saved=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(saved))followed=saved.map(clean).filter(Boolean).filter(function(m,i,a){return !a.slice(0,i).some(function(x){return x.id===m.id;});}).slice(0,24);}catch(e){}
function list(){return followed.slice();}
function has(id){return followed.some(function(m){return m.id===id;});}
function toggle(m){var t=clean(m);if(!t||m.type!=='series')return false;var next=has(t.id)?followed.filter(function(x){return x.id!==t.id;}):followed.length<24?followed.concat([t]):null;if(!next)return false;try{localStorage.setItem(KEY,JSON.stringify(next));}catch(e){return false;}followed=next;return true;}
function day(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;var n=Date.parse(s+'T00:00:00Z');return isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n:null;}
function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function events(shows,waiting,now){var base=day(now),recent=[],future=[],films=[],unknown=[];if(base===null)return {recent:[],future:[],films:[],unknown:[]};
function event(m,v){var d=v?v.released:m.released,stamp=day(d);if(stamp===null)return null;return {title:m,video:v||null,date:d,delta:Math.round((stamp-base)/86400000)};}
shows.forEach(function(m){var seen=Object.create(null);(m.videos||[]).forEach(function(v){if(!v||v.season<=0||!v.id||seen[v.id])return;seen[v.id]=true;var e=event(m,v);if(!e)return;if(e.delta<=0&&e.delta>=-14)recent.push(e);else if(e.delta>0&&e.delta<=60)future.push(e);});});
waiting.forEach(function(m){var e=event(m,null);if(e)films.push(e);else unknown.push({title:m,video:null,date:'',delta:null});});
function tie(a,b){return a.title.name.localeCompare(b.title.name)||(a.video&&b.video?a.video.episode-b.video.episode:0);}
recent.sort(function(a,b){return b.delta-a.delta||tie(a,b);});future.sort(function(a,b){return a.delta-b.delta||tie(a,b);});films.sort(function(a,b){return a.delta-b.delta||tie(a,b);});
return {recent:recent,future:future,films:films,unknown:unknown};}
window.StremoninoCalendar={list:list,has:has,toggle:toggle,today:today,events:events};
}());
