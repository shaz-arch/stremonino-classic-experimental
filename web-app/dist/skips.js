(function(){
'use strict';
// Where an episode's recap, intro and credits are (Skips.kt), from the free community databases
// TheIntroDB, then IntroDB. Only the title's public id and episode number are sent. Times in seconds.
var kept=Object.create(null),reach='';
function get(url,cb){var x=new XMLHttpRequest(),ended=false;function end(o,s){if(ended)return;ended=true;if(s)reach='ok';else if(reach!=='ok')reach='blocked';cb(o);}try{x.open('GET',url,true);x.timeout=8000;x.onload=function(){var o=null;if(x.status===200&&x.responseText.length<200000)try{o=JSON.parse(x.responseText);}catch(e){}end(o,x.status);};x.onerror=x.ontimeout=function(){end(null,0);};x.send();}catch(e){end(null,0);}}
function num(o,keys){for(var i=0;i<keys.length;i++){var v=o[keys[i]];if(v!==null&&v!==undefined&&isFinite(Number(v)))return /ms$/i.test(keys[i])?Number(v)/1000:Number(v);}return null;}
function seg(kind,a,b){return {kind:kind==='outro'?'credits':kind,start:a||0,end:b===null?-1:b};}
function first(o){var out=[];if(o)['recap','intro','credits','preview'].forEach(function(k){(Array.isArray(o[k])?o[k]:[]).forEach(function(s){if(!s)return;var g=seg(k,num(s,['start_ms','startMs']),num(s,['end_ms','endMs']));if(g.end<0||g.end>g.start)out.push(g);});});return out;}
function second(o){
 var out=[],a=['start_ms','start_sec','start'],b=['end_ms','end_sec','end'],list=Array.isArray(o)?o:o&&o.segments;
 if(Array.isArray(list))list.forEach(function(s){var k=s&&(s.segment_type||s.type),e=s&&num(s,b);if(k&&e!==null)out.push(seg(k,num(s,a),e));});
 else if(o)['recap','intro','outro'].forEach(function(k){var s=o[k],e=s&&num(s,b);if(s&&e!==null)out.push(seg(k,num(s,a),e));});return out;
}
/** [cb] gets the parts of an episode ("tt…:2:5"), [] when none are known. */
function find(video,cb){
 var p=String(video).split(':');if(kept[video])return cb(kept[video]);if(p.length!==3||!/^tt\d+$/.test(p[0]))return cb([]);
 function done(a){kept[video]=a;cb(a);}
 get('https://api.theintrodb.org/v4/media?imdb_id='+p[0]+'&imdbId='+p[0]+'&season='+p[1]+'&episode='+p[2],function(o){var a=first(o);if(a.length)return done(a);
  get('https://api.introdb.app/segments?imdb_id='+p[0]+'&season='+p[1]+'&episode='+p[2],function(x){done(second(x));});});
}
/** The recap or intro playing at [pos]; null if none. */
function at(segs,pos){return segs.filter(function(s){return (s.kind==='recap'||s.kind==='intro')&&s.end>0&&pos>=s.start&&pos<s.end-1;})[0]||null;}
function credits(segs){var c=segs.filter(function(s){return s.kind==='credits';})[0];return c&&c.start>0?c.start:0;}
window.StremoninoSkips={find:find,at:at,credits:credits,first:first,second:second,reach:function(){return reach;}};
}());
