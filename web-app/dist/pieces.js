(function(){
'use strict';
// Plays an MKV a little at a time. The file is read in order, each stretch of it is re-wrapped (never re-encoded) as the
// small MP4 pieces a browser's MediaSource takes, and what's been watched is thrown away. So the page, not the TV's
// browser, decides how much of the film is held: about [ahead] seconds in front and [behind] seconds after.
var SHIFT=500; // ms added to every time, so that a picture is never due before it's decoded
function num(b,p,n){var v=0;while(n--)v=v*256+b[p++];return v;}
function text(b){var s='',i;for(i=0;i<b.length&&b[i];i++)s+=String.fromCharCode(b[i]);return s;}
function float(b){var d=new DataView(b.buffer,b.byteOffset,b.length);return b.length===8?d.getFloat64(0):b.length===4?d.getFloat32(0):0;}
function join(list){var n=0,i,o,p=0;for(i=0;i<list.length;i++)n+=list[i].length;o=new Uint8Array(n);for(i=0;i<list.length;i++){o.set(list[i],p);p+=list[i].length;}return o;}
function hex(n,w){var s=n.toString(16);while(s.length<(w||2))s='0'+s;return s;}
// ── Reading MKV ────────────────────────────────────────────────────────
/** An element's header at [p]: {id, size, at: where its contents start}, or null if it isn't all here. Size -1: not said. */
function header(b,p,end){
 if(p>=end)return null;var f=b[p],n=1,m=128;while(n<=4&&!(f&m)){n++;m>>=1;}if(n>4)throw Error('the file is damaged');if(p+n>=end)return null;var id=num(b,p,n);p+=n;
 f=b[p];n=1;m=128;while(n<=8&&!(f&m)){n++;m>>=1;}if(n>8)throw Error('the file is damaged');if(p+n>end)return null;
 var v=f&(m-1),all=v===m-1,i;for(i=1;i<n;i++){v=v*256+b[p+i];if(b[p+i]!==255)all=false;}return {id:id,size:all?-1:v,at:p+n};
}
function children(b){var out=[],p=0,h;while((h=header(b,p,b.length))&&h.size>=0){out.push({id:h.id,b:b.subarray(h.at,h.at+h.size)});p=h.at+h.size;}return out;}
function child(b,id){var c=children(b).filter(function(x){return x.id===id;})[0];return c?c.b:null;}
function int(b,id,d){var c=child(b,id);return c?num(c,0,c.length):d;}
function track(b){
 var v=child(b,0xE0),a=child(b,0xE1),lang=child(b,0x22B59C),k=child(b,0x63A2),t={n:int(b,0xD7,0),type:int(b,0x83,0),codec:text(child(b,0x86)||[]),lang:lang?text(lang):'eng',priv:k?new Uint8Array(k):null,dur:int(b,0x23E383,0)/1e6,strip:null,bad:false};
 if(v){t.w=int(v,0xB0,0);t.h=int(v,0xBA,0);}if(a){var r=child(a,0xB5);t.rate=r?Math.round(float(r)):8000;t.ch=int(a,0x9F,1);}
 var e=child(b,0x6D80),c=e&&child(e,0x6240),z=c&&child(c,0x5034);if(c){if(z&&int(z,0x4254,0)===3)t.strip=new Uint8Array(child(z,0x4255)||0);else t.bad=true;}return t;
}
/** [on.tracks](list), then [on.frame](track number, ms, is it a key frame, bytes) in file order. */
function Mkv(on){
 var buf=new Uint8Array(0),skip=0,scale=1,cluster=0,first=true,tracks={};
 function block(b,key){
  var h=b[0],n=1,m=128;while(n<8&&!(h&m)){n++;m>>=1;}var no=h&(m-1),i;for(i=1;i<n;i++)no=no*256+b[i];var t=tracks[no];if(!t||!t.use)return;
  var rel=(b[n]<<8|b[n+1])<<16>>16,flags=b[n+2],p=n+3,lace=flags>>1&3,sizes=[],count,at=(cluster+rel)*scale;if(key===null)key=!!(flags&128);
  if(lace){count=b[p++]+1;var sum=0,s;
   if(lace===1){for(i=0;i<count-1;i++){s=0;while(b[p]===255){s+=255;p++;}s+=b[p++];sizes.push(s);sum+=s;}}
   else if(lace===3){var last=0;for(i=0;i<count-1;i++){var f=b[p],w=1,k=128,v;while(w<8&&!(f&k)){w++;k>>=1;}v=f&(k-1);for(var j=1;j<w;j++)v=v*256+b[p+j];p+=w;last=i?last+v-(Math.pow(2,7*w-1)-1):v;sizes.push(last);sum+=last;}}
   if(lace===2)for(i=0;i<count;i++)sizes.push((b.length-p)/count);else sizes.push(b.length-p-sum);
  }else sizes=[b.length-p];
  sizes.forEach(function(s,i){var d=b.subarray(p,p+s);p+=s;d=t.strip?join([t.strip,d]):new Uint8Array(d);on.frame(t,at+i*(t.dur||0),key,d);});
 }
 this.push=function(chunk){
  buf=buf.length?join([buf,chunk]):chunk;var p=0,end=buf.length,h;
  if(first){if(end<4)return;if(num(buf,0,4)!==0x1A45DFA3)throw Error('this copy isn\'t an MKV');first=false;}
  for(;;){
   if(skip){var n=Math.min(skip,end-p);p+=n;skip-=n;if(skip)break;}
   h=header(buf,p,end);if(!h)break;
   if(h.id===0x18538067||h.id===0x1F43B675){p=h.at;continue;}
   if(h.size<0)throw Error('the file is damaged');
   if([0x1549A966,0x1654AE6B,0xE7,0xA3,0xA0].indexOf(h.id)<0){p=h.at;skip=h.size;continue;}
   if(h.at+h.size>end)break;var b=buf.subarray(h.at,h.at+h.size);p=h.at+h.size;
   if(h.id===0x1549A966)scale=int(b,0x2AD7B1,1000000)/1e6;
   else if(h.id===0x1654AE6B){if(!Object.keys(tracks).length){var list=children(b).filter(function(x){return x.id===0xAE;}).map(function(x){return track(x.b);});list.forEach(function(t){tracks[t.n]=t;});on.tracks(list);}}
   else if(h.id===0xE7)cluster=num(b,0,b.length);
   else if(h.id===0xA3)block(b,null);
   else{var a=child(b,0xA1);if(a)block(a,!child(b,0xFB));}
  }
  buf=p<end?new Uint8Array(buf.subarray(p)):new Uint8Array(0);
 };
}
// ── Writing MP4 ────────────────────────────────────────────────────────
function be(n,w){var o=[],i;for(i=w-1;i>=0;i--)o.push(Math.floor(n/Math.pow(256,i))%256);return o;}
function box(name){var parts=[[0,0,0,0,name.charCodeAt(0),name.charCodeAt(1),name.charCodeAt(2),name.charCodeAt(3)]].concat(Array.prototype.slice.call(arguments,1)),o=join(parts);o.set(be(o.length,4),0);return o;}
function zeros(n){return new Uint8Array(n);}
var MATRIX=[].concat(be(65536,4),be(0,4),be(0,4),be(0,4),be(65536,4),be(0,4),be(0,4),be(0,4),be(0x40000000,4));
/** The opening piece, saying what's in the ones to come. */
function opening(t,scale,entry){
 var vid=t.type===1;
 return join([box('ftyp',[105,115,111,53],be(512,4),[105,115,111,53,105,115,111,54,109,112,52,49]),box('moov',
  box('mvhd',zeros(12),be(1000,4),be(0,4),be(65536,4),be(256,2),zeros(10),MATRIX,zeros(24),be(2,4)),
  box('trak',box('tkhd',be(7,4),zeros(8),be(1,4),zeros(8),zeros(8),be(0,4),be(vid?0:256,2),be(0,2),MATRIX,be((t.w||0)*65536,4),be((t.h||0)*65536,4)),
   box('mdia',box('mdhd',zeros(12),be(scale,4),be(0,4),be(0x55C4,2),be(0,2)),box('hdlr',zeros(8),vid?[118,105,100,101]:[115,111,117,110],zeros(13)),
    box('minf',vid?box('vmhd',be(1,4),zeros(8)):box('smhd',zeros(8)),box('dinf',box('dref',be(0,4),be(1,4),box('url ',be(1,4)))),
     box('stbl',box('stsd',be(0,4),be(1,4),entry),box('stts',zeros(8)),box('stsc',zeros(8)),box('stsz',zeros(12)),box('stco',zeros(8)))))),
  box('mvex',box('trex',be(0,4),be(1,4),be(1,4),zeros(12))))]);
}
/** One piece. [s]: [{d: bytes, dur, key, cts}], starting at [at]. */
function piece(seq,at,s){
 function make(off){var run=[be(0x01000F01,4),be(s.length,4),be(off,4)];s.forEach(function(x){run.push(be(x.dur,4),be(x.d.length,4),be(x.key?0x02000000:0x01010000,4),be(x.cts<0?x.cts+4294967296:x.cts,4));});
  return box('moof',box('mfhd',be(0,4),be(seq,4)),box('traf',box('tfhd',be(0x020000,4),be(1,4)),box('tfdt',be(0x01000000,4),be(at,8)),box.apply(null,['trun'].concat(run))));}
 var m=make(0);m=make(m.length+8);return join([m].concat([box.apply(null,['mdat'].concat(s.map(function(x){return x.d;})))]));
}
function bits(){var o='';for(var i=0;i<arguments.length;i+=2){var s=arguments[i].toString(2);while(s.length<arguments[i+1])s='0'+s;o+=s;}var r=[];for(i=0;i<o.length;i+=8)r.push(parseInt((o.substr(i,8)+'0000000').slice(0,8),2));return r;}
function Bits(b){var p=0;return function(n){var v=0;while(n--){v=v*2+(b[p>>3]>>(7-(p&7))&1);p++;}return v;};}
function videoEntry(t){
 return box(t.codec==='V_MPEG4/ISO/AVC'?'avc1':'hvc1',zeros(6),be(1,2),zeros(16),be(t.w,2),be(t.h,2),be(0x480000,4),be(0x480000,4),be(0,4),be(1,2),zeros(32),be(24,2),be(65535,2),box(t.codec==='V_MPEG4/ISO/AVC'?'avcC':'hvcC',t.priv));
}
/** Made from the first frame of sound, as Dolby's own headers say what they are. */
function soundEntry(t,d){
 var name,inside,r;
 if(/^A_AAC/.test(t.codec)){var asc=t.priv||bits(2,5,Math.max(0,[96000,88200,64000,48000,44100,32000,24000,22050,16000,12000,11025,8000].indexOf(t.rate)),4,t.ch,4,0,3);name='mp4a';
  inside=box('esds',be(0,4),[3,23+asc.length,0,1,0,4,15+asc.length,64,21],zeros(11),[5,asc.length],asc,[6,1,2]);t.per=1024;}
 else if(t.codec==='A_AC3'){r=Bits(d);r(32);var fs=r(2),fr=r(6),id=r(5),mod=r(3),ac=r(3);if(ac&1&&ac!==1)r(2);if(ac&4)r(2);if(ac===2)r(2);name='ac-3';inside=box('dac3',bits(fs,2,id,5,mod,3,ac,3,r(1),1,fr>>1,5,0,5));t.per=1536;}
 else{r=Bits(d);r(16);r(5);var size=(r(11)+1)*2,f=r(2),blocks=f===3?(r(2),6):[1,2,3,6][r(2)],a=r(3),l=r(1),b=r(5);t.per=1536;name='ec-3';inside=box('dec3',bits(Math.min(8191,Math.round(size*8*t.rate/(blocks*256)/1000)),13,0,3,f===3?0:f,2,b,5,0,2,0,3,a,3,l,1,0,3,0,4,0,1));}
 return box(name,zeros(6),be(1,2),zeros(8),be(Math.min(t.ch,8),2),be(16,2),be(0,4),be(t.rate,2),be(0,2),inside);
}
function mime(t){
 var p=t.priv;
 if(t.codec==='V_MPEG4/ISO/AVC')return p&&'video/mp4; codecs="avc1.'+hex(p[1])+hex(p[2])+hex(p[3])+'"';
 if(t.codec==='V_MPEGH/ISO/HEVC'){if(!p)return '';var c=num(p,2,4),r=0,i,s;for(i=0;i<32;i++){r=(r*2)+(c%2);c=Math.floor(c/2);}s='hvc1.'+['','A','B','C'][p[1]>>6]+(p[1]&31)+'.'+r.toString(16).toUpperCase()+'.'+(p[1]&32?'H':'L')+p[12];var k=Array.prototype.slice.call(p,6,12);while(k.length&&!k[k.length-1])k.pop();k.forEach(function(x){s+='.'+x.toString(16).toUpperCase();});return 'video/mp4; codecs="'+s+'"';}
 if(/^A_AAC/.test(t.codec))return 'audio/mp4; codecs="mp4a.40.2"';if(t.codec==='A_AC3')return 'audio/mp4; codecs="ac-3"';if(t.codec==='A_EAC3')return 'audio/mp4; codecs="ec-3"';return '';
}
function known(t){return ({'V_MPEG4/ISO/AVC':'H.264','V_MPEGH/ISO/HEVC':'H.265','A_AC3':'Dolby Digital','A_EAC3':'Dolby Digital Plus','A_DTS':'DTS','A_TRUEHD':'TrueHD'})[t.codec]||(/^A_AAC/.test(t.codec)?'AAC':t.codec.replace(/^[VA]_/,''));}
/** MKV bytes in, MP4 pieces out: [on.tracks](video, sound or null, everything), [on.piece]('v' or 'a', bytes, end in seconds). */
function Remux(can,on){
 var v=null,a=null,group=[],sound=[],opened=false,next=-1,seq=1,frame=0;
 var mkv=new Mkv({tracks:function(list){
  v=list.filter(function(t){return t.type===1&&!t.bad&&mime(t)&&can(mime(t));})[0];
  if(!v){var x=list.filter(function(t){return t.type===1;})[0];throw Error(x?'this TV won\'t take '+known(x)+' in small pieces':'no picture in the file');}
  var ok=list.filter(function(t){return t.type===2&&!t.bad&&mime(t)&&can(mime(t));});a=ok.filter(function(t){return /^en/i.test(t.lang);})[0]||ok[0]||null;
  v.use=true;if(a)a.use=true;frame=v.dur||42;on.tracks(v,a,list);on.piece('v',opening(v,1000,videoEntry(v)),0);
 },frame:function(t,ms,key,d){
  if(t===v){if(key&&group.length){picture();noise();}if(!group.length&&!key)return;group.push({t:Math.round(ms)+SHIFT,key:key,d:d});}else sound.push({t:ms+SHIFT,d:d});
 }});
 function picture(){
  if(!group.length)return;var due=group.map(function(x){return x.t;}).sort(function(p,q){return p-q;}),at=due[0]-SHIFT,n=due.length;
  var s=group.map(function(x,i){return {d:x.d,key:x.key,dur:i<n-1?due[i+1]-due[i]:Math.round(frame),cts:x.t-due[i]+SHIFT};});group=[];on.piece('v',piece(seq++,Math.max(0,at),s),(due[n-1]+frame)/1000);
 }
 function noise(){
  if(!sound.length)return;if(!opened){opened=true;on.piece('a',opening(a,a.rate,soundEntry(a,sound[0].d)),0);}
  var run=[],from=0;function out(){if(run.length)on.piece('a',piece(seq++,from,run),next/a.rate);run=[];}
  sound.forEach(function(x){var at=Math.round(x.t*a.rate/1000);if(next<0||Math.abs(at-next)>a.rate/10){out();next=at;}if(!run.length)from=next;run.push({d:x.d,dur:a.per,key:true,cts:0});next+=a.per;});out();sound=[];
 }
 this.push=mkv.push;this.end=function(){picture();noise();};
}
// ── Reading the file and feeding the TV ────────────────────────────────
/**
 * Plays [url] in [video]. [o]: {ahead, behind, failed(text, code), told(video, sound, all)}.
 * code 'blocked': the site that holds the file won't let a page read it. Returns {stop, state()}.
 */
function play(video,url,o){
 var ms=new MediaSource(),bufs={},queue={v:[],a:[]},stopped=false,reader=null,reading=false,got=0,total=0,ended=false,closed=false,drops=0,tries=0,endAt=0,how='',mux,timer,most=0,left=null,ab=typeof AbortController==='function'?new AbortController():null,src=URL.createObjectURL(ms);
 function fail(t,code){if(stopped)return;stop();o.failed(t,code||'');}
 function stop(){stopped=true;clearInterval(timer);clearTimeout(left);try{if(reader)reader.cancel().catch(function(){});if(ab)ab.abort();}catch(e){}queue={v:[],a:[]};try{video.pause();video.removeAttribute('src');video.load();}catch(e){}try{URL.revokeObjectURL(src);}catch(e){}}
 function guard(f){return function(x){if(stopped)return;try{f(x);}catch(e){fail(e.message||String(e));}};}
 function front(){var b=video.buffered,t=video.currentTime,i;for(i=0;i<b.length;i++)if(b.start(i)<=t+0.6&&b.end(i)>t)return b.end(i)-t;return 0;}
 function wanted(){return !ended&&endAt-video.currentTime<o.ahead;}
 function feed(){
  if(stopped||ms.readyState==='closed')return;var t=video.currentTime,idle=true;
  ['v','a'].forEach(function(k){
   var s=bufs[k];if(!s)return;if(s.updating){idle=false;return;}
   try{if(s.buffered.length&&t-s.buffered.start(0)>o.behind+8){idle=false;s.remove(0,t-o.behind);return;}
    if(queue[k].length){idle=false;s.appendBuffer(queue[k][0]);queue[k].shift();}}
   catch(e){if(e.name==='QuotaExceededError'){if(s.buffered.length&&t-s.buffered.start(0)>2)s.remove(0,t-1);}else throw e;}
  });
  var b=video.buffered;if(b.length&&t<b.start(0))video.currentTime=b.start(0)+0.01;else for(var i=0;i<b.length;i++)if(b.start(i)>t&&b.start(i)-t<1.5&&video.readyState<3&&!front())video.currentTime=b.start(i)+0.01;
  if(ended&&idle&&!closed&&ms.readyState==='open'){closed=true;ms.endOfStream();}
  if(!reading&&wanted())read();
 }
 function take(b){got+=b.length;tries=0;mux.push(b);if(wanted())read();}
 function finish(){ended=true;mux.end();}
 function again(e){reader=null;if(stopped)return;if(!got)return refused();drops++;if(++tries>5)return fail('the connection kept dropping after '+Math.round(got/1048576)+' MB');reading=true;left=setTimeout(guard(function(){open(got);}),1000*tries);}
 /** Never got started: is it the site saying no to pages, or no answer at all? */
 function refused(){fetch(url,{mode:'no-cors',credentials:'omit',signal:ab?ab.signal:undefined}).then(function(){fail('the site holding the film won\'t let a web page read it','blocked');},function(){fail('no answer from the site holding the film');});}
 function open(from){
  reading=true;var h=from?{Range:'bytes='+from+'-'}:{};
  fetch(url,{headers:h,credentials:'omit',signal:ab?ab.signal:undefined}).then(guard(function(r){
   if(!r.ok)return fail('the site holding the film answered '+r.status);if(from&&r.status!==206)return fail('the connection dropped, and the site can\'t carry on part-way');
   if(!from){var n=Number(r.headers.get('Content-Length'));if(n>0)total=n;}
   if(!r.body||!r.body.getReader){how='ranges';if(r.body===undefined&&ab){ab.abort();ab=null;}range();return;}how='stream';reader=r.body.getReader();reading=false;read();}),again);
 }
 function read(){
  if(stopped||reading||ended)return;reading=true;if(how==='ranges')return range();if(!reader)return open(got);var mine=reader;
  mine.read().then(guard(function(x){if(mine!==reader)return;reading=false;if(x.done){reader=null;if(total&&got<total)return again();finish();return;}take(x.value);}),function(e){if(stopped)return;if(mine===reader)again(e);});
 }
 /** An older browser without streams: a megabyte at a time. */
 function range(){
  reading=true;var x=new XMLHttpRequest();x.open('GET',url,true);x.responseType='arraybuffer';x.setRequestHeader('Range','bytes='+got+'-'+(got+1048575));x.timeout=30000;
  x.onload=guard(function(){reading=false;if(x.status===416){finish();return;}if(x.status!==206)return fail('the site can\'t send the film in parts ('+x.status+')');var b=new Uint8Array(x.response),m=/\/(\d+)$/.exec(x.getResponseHeader('Content-Range')||'');if(m)total=Number(m[1]);if(b.length)take(b);if(b.length<1048576||total&&got>=total)if(!ended)finish();});
  x.onerror=x.ontimeout=guard(again);x.send();
 }
 mux=new Remux(function(m){return MediaSource.isTypeSupported(m);},{tracks:function(v,a,all){bufs.v=ms.addSourceBuffer(mime(v));if(a)bufs.a=ms.addSourceBuffer(mime(a));o.told(known(v)+' '+v.w+'×'+v.h,a?known(a):'',all);},
  piece:function(k,b,end){queue[k].push(b);if(k==='v'&&end)endAt=end;}});
 ms.addEventListener('sourceopen',guard(function(){if(how||reading)return;open(0);timer=setInterval(guard(feed),200);}));
 video.src=src;
 return {stop:stop,state:function(){var q=0;['v','a'].forEach(function(k){queue[k].forEach(function(b){q+=b.length;});});return {got:got,total:total,ahead:front(),waiting:q,drops:drops,how:how,ended:ended};}};
}
window.StremoninoPieces={play:play,Remux:Remux,able:function(){return typeof MediaSource==='function'&&typeof fetch==='function'&&typeof Promise==='function';}};
}());
