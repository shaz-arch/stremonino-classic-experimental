(function(){
'use strict';
function read(k,d){try{return JSON.parse(localStorage.getItem(k))||d;}catch(e){return d;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
var slot=String(read('stw-slot','1'));
// A place on this TV: "1" to "4" each have their own sign-in; "1-<id>" is one of Stremio's profiles on sign-in 1.
var PLACE=/^([1-4])(?:-([A-Za-z0-9_-]{4,64}))?$/;
if(!PLACE.test(slot))slot='1';
/** The Stremio profiles opened on this TV: [{s: place, name, pin}]. */
function subs(){var a=read('stw-subs',[]);return Array.isArray(a)?a.filter(function(x){return x&&PLACE.test(x.s)&&typeof x.name==='string';}):[];}
function sub(s){return subs().filter(function(x){return x.s===String(s);})[0]||null;}
function keepSub(s,name,pin){return save('stw-subs',subs().filter(function(x){return x.s!==s;}).concat([{s:s,name:String(name).slice(0,24),pin:!!pin}]));}
function dropSubs(base){save('stw-subs',subs().filter(function(x){return x.s.charAt(0)!==base||x.s.length===1;}));}
function ending(s){return s==='1'?'':'-profile-'+s;}
/** One with a PIN is only open until the app closes: after that, back to the main login. */
(function(){var x=sub(slot),live=false;try{live=!!window.sessionStorage.getItem('stremonino-web-open-session-v1'+ending(slot));}catch(e){}if(slot.length>1&&(!x||x.pin&&!live)){slot=slot.charAt(0);save('stw-slot',slot);}}());
var base=slot.charAt(0);
var suffix=ending(slot);
window.StremoninoSuffix=suffix;
function profile(i){var x=sub(i);if(x)return x.name;var s=read('stw-name-'+i,'');return typeof s==='string'&&s.trim()?s.slice(0,24):'Profile '+i;}
function select(i){return PLACE.test(String(i))&&save('stw-slot',String(i));}
function rename(s){return !!s.trim()&&save('stw-name-'+base,s.trim().slice(0,24))&&save('stw-named-'+base,Date.now());}
/** The name for this sign-in as the account has it ({name, at}); returns this TV's to send, if it's the later one. As SharedSettings.kt. */
function named(acc){
 if(slot!==base)return null;var auto=/^(Profile \d+|Me)?$/,mine=String(read('stw-name-'+base,'')||'').trim(),at=Number(read('stw-named-'+base,0))||0,theirs=String(acc.name||'').trim(),when=Number(acc.at)||0;
 if(!auto.test(theirs)&&(when>at||auto.test(mine)||when===at&&!at)){if(theirs.slice(0,24)!==mine)save('stw-name-'+base,theirs.slice(0,24));if(when>at)save('stw-named-'+base,when);return null;}
 return !auto.test(mine)&&(at>when||auto.test(theirs))?mine:null;
}
var options={limit:[0,1080,720,2160],size:[0,2,5,10,20,40],binge:['Off','Ask','Auto'],follow:['Manual','On playback'],theme:['Amber','Ocean','Forest','Rose'],clock:['Off','On'],scale:[100,125,150,80],skip:[0,30,60,90,120],fit:['Fit','Fill','Stretch'],intros:['Off','On'],slide:['Auto','On','Off'],room:['Auto','On','Off']};
var prefs=read('stw-options'+suffix,{});
if(typeof prefs!=='object'||Array.isArray(prefs))prefs={};
function get(k){var a=options[k];return a.indexOf(prefs[k])<0?a[0]:prefs[k];}
function cycle(k){var a=options[k];prefs[k]=a[(a.indexOf(get(k))+1)%a.length];save('stw-options'+suffix,prefs);return prefs[k];}
/** Straight to a value, or a step along them in size order. */
function set(k,v){if(options[k].indexOf(v)<0)return;prefs[k]=v;save('stw-options'+suffix,prefs);}
function step(k,by){var a=options[k].slice().sort(function(x,y){return x-y;}),i=a.indexOf(get(k))+by;if(a[i]!==undefined)set(k,a[i]);return get(k);}
/** The release last played for each show, so the next episode keeps the same look and timing. */
function release(id,x){var a=read('stw-releases'+suffix,[]);if(!Array.isArray(a))a=[];if(x){a=a.filter(function(r){return r&&r.id!==id;});a.unshift({id:id,provider:String(x.provider||'').slice(0,80),group:String(x.group||'').slice(0,100),quality:x.quality||0,release:said(x).group,said:said(x).quality,source:said(x).source});save('stw-releases'+suffix,a.slice(0,60));}return a.filter(function(r){return r&&r.id===id;})[0]||null;}
/** Subtitles chosen for one title: {v: 'Off', 'own' or a language, a: the add-on it came from}. [c]: keep it (null: back to usual). */
function subtitles(id,c){
 var a=read('stw-subtitles'+suffix,[]);if(!Array.isArray(a))a=[];if(c!==undefined){a=a.filter(function(x){return x&&x.id!==id;});if(c)a.unshift({id:id,v:c.v,a:String(c.a||'').slice(0,80)});save('stw-subtitles'+suffix,a.slice(0,150));}
 return a.filter(function(x){return x&&x.id===id&&typeof x.v==='string';})[0]||null;
}
function groups(s){if(typeof s==='string'){prefs.groups=s.replace(/[^a-zA-Z0-9 ,._-]/g,'').slice(0,80);save('stw-options'+suffix,prefs);}return typeof prefs.groups==='string'?prefs.groups:'';}
var store='stw-queue'+suffix,q=read(store,{});
if(typeof q!=='object'||Array.isArray(q))q={};
function valid(m){return m&&typeof m.id==='string'&&/^[a-z0-9][a-z0-9._:~-]{0,199}$/i.test(m.id)&&typeof m.name==='string'&&/^(movie|series)$/.test(m.type);}
function list(k){return Array.isArray(q[k])?q[k].filter(valid).slice(0,150):[];}
function has(k,id){return list(k).some(function(m){return m.id===id;});}
function toggle(k,m){if(!valid(m))return false;var old=list(k),a=old.filter(function(x){return x.id!==m.id;});if(a.length===old.length){if(a.length>=150)return false;a.unshift({id:m.id,name:m.name.slice(0,160),type:m.type,year:String(m.year||'').slice(0,20)});}q[k]=a;if(save(store,q))return true;q[k]=old;return false;}
var B=window.StremoninoBest;
/** What was said about a stream, taken apart by the shared rules (best.js); its quality as already known, if it is. */
function said(x){
 if(x.said)return x.said;var p=B.parse(x.name,'',x.desc,x.file,Number(x.bytes)||0),q=x.quality;
 if(q){p.rank=q>1080?4:q===1080?3:q===720?2:1;p.quality=['?','480p','720p','1080p','4K'][p.rank];}return p;
}
function size(x){return said(x).mb/1024;}
/** Why Play best leaves a stream out, or ''. */
function out(x){var gb=size(x);return get('limit')&&x.quality>get('limit')?'over your '+get('limit')+'p limit':get('size')&&gb>get('size')?'over your '+get('size')+' GB limit':B.never(said(x));}
/** A picture this browser says it can't play (when it can say: anything unsure is tried). */
var plays=Object.create(null);
function blind(x){
 var t=x.name+' '+x.desc+' '+(x.file||''),k=/HEVC|[XH]\.?265/i.test(t)?'hevc':/\bAV1\b/i.test(t)?'av1':'';if(!k)return false;
 if(plays[k]===undefined){plays[k]=true;try{var v=document.createElement('video');if(v.canPlayType('video/mp4; codecs="avc1.640028"'))plays[k]=(k==='hevc'?['hvc1.1.6.L120.90','hev1.1.6.L120.90','hvc1','hev1']:['av01.0.08M.08','av01']).some(function(c){return !!v.canPlayType('video/mp4; codecs="'+c+'"');});}catch(e){}}
 return !plays[k];
}
/** Sound a TV's browser usually can't play: the film would run without any. */
function silent(x){return /\bDTS\b|DTS-?(HD|X)|TRUEHD/i.test(x.name+' '+x.desc+' '+(x.file||''))&&!/DD\+|DDP|E-?AC-?3|\bAAC\b|\bAC-?3\b|\bDD ?[25]/i.test(x.name+' '+x.desc+' '+(x.file||''));}
/** "1080p  H.264 WEB-DL  DD+ 5.1  4.2 GB", from everything the add-on said (StreamPick.kt). */
function summary(x){
 var p=said(x),gb=p.mb/1024,q=x.quality===2160?'4K':x.quality?x.quality+'p':'';
 return [q,p.tags,p.audio,gb>=1?gb.toFixed(1)+' GB':gb>0?Math.round(p.mb)+' MB':'',p.provider].filter(Boolean).join('  ')||x.name.replace(/\s+/g,' ').slice(0,60);
}
/** "2h 37m", "110 min" → minutes, or 0. */
function minutes(s){var t=String(s||'').toLowerCase(),h=/(\d+)\s*h/.exec(t),n=/(\d+)\s*m/.exec(t),v=(h?Number(h[1])*60:0)+(n?Number(n[1]):!h&&/^\s*\d+\s*$/.test(t)?Number(t):0);return v>=5&&v<=600?v:0;}
/** How fast a stream has to arrive, in megabits a second (0: its size isn't given). */
function mbps(x,mins){return mins>0?size(x)*8590/(mins*60):0;}
/** What this TV was last seen struggling above: kept a fortnight, as it may only have been a bad night. */
function ceiling(v){if(v>0)save('stw-heavy',{v:Math.max(4,Math.round(v*10)/10),at:Date.now()});var h=read('stw-heavy',{});return h&&h.v>0&&Date.now()-h.at<1209600000?h.v:0;}
// A browser holds part of the film in memory: 30 Mb/s takes twice the room of 6, and a TV closes an app that takes too
// much. So up to 1080p a copy past EASY gives way to a lighter one; what this TV was seen to struggle with lowers it further.
var EASY=12;
/** This TV has closed the app on a film in the last month: lighter copies still. */
function closed(yes){if(yes)save('stw-closed',Date.now());var t=Number(read('stw-closed',0));return t>0&&Date.now()-t<2592000000;}
/** A television's own browser, as it calls itself. */
function tv_(){return typeof navigator!=='undefined'&&/VIDAA|Hisense|HE_DTV|Smart-?TV|Tizen|Web0S|NetCast|BRAVIA|AFT[A-Z]/i.test(navigator.userAgent||'');}
function easy(){return closed()?6:tv_()?8:EASY;}
/** Too much for a TV's browser to keep up with for a whole film. */
function heavy(x,mins){var r=mbps(x,mins),c=ceiling();return r>(x.quality>1080?25:18)||c>0&&r>c;}
/**
 * What the picture asks of the decoder. A type is found in a release's words, easiest first; one that breaks up
 * rules out the harder ones after it in its family unless they've been seen to work. Another type is another line
 * here, and a clip for it in check.js.
 */
var TYPES=[
 {k:'hevc',family:'h265',words:/HEVC|[XH]\.?265/,name:'H.265'},
 {k:'ten',family:'h265',words:/10.?BIT|\bHI10P?\b/,name:'H.265 10-bit'},
 {k:'hdr',family:'h265',words:/HDR|\bHLG\b/,name:'HDR'},
 {k:'dv',family:'h265',words:/\bDV\b|DOLBY ?VISION|\bDOVI\b/,name:'Dolby Vision'},
 {k:'av1',family:'av1',words:/\bAV1\b/,name:'AV1'}
];
function words(x){return (x.name+' '+x.desc+' '+(x.file||'')).toUpperCase();}
function kind(x){var t=words(x),k='';TYPES.forEach(function(y){if(y.words.test(t))k=y.k;});return k;}
function typeKey(x){var k=kind(x);return k?k+(x.quality>1080?'-4k':''):'';}
/** What this TV has been seen to do with each type: {hevc:'yes','dv':'no',...}, from the picture test or from you while watching. */
function video(v){if(v)save('stw-video',v);var r=read('stw-video',{});return r&&typeof r==='object'&&!Array.isArray(r)?r:{};}
/** 'yes', 'no' or '' (not known) for a type, by its own result or an easier one's. */
function verdict(key,from){
 var r=from||video(),k=key.replace('-4k',''),big=k!==key,own=r[key],me=TYPES.filter(function(y){return y.k===k;})[0],no=false;if(own==='yes'||own==='no')return own;if(!me)return '';
 TYPES.some(function(y){if(y.family===me.family&&(r[y.k]==='no'||big&&r[y.k+'-4k']==='no'))no=true;return y===me;});return no?'no':'';
}
/** The same for a stream. Dolby Vision with no HDR underneath is a harder sort than the test's, so a pass doesn't cover it. */
function sees(x){var k=typeKey(x),v=k?verdict(k):'';return v==='yes'&&/^dv/.test(k)&&!/HDR/.test(words(x))?'':v;}
function breaks(x){return sees(x)==='no';}
/** It broke up while you watched: that type is avoided from now on. */
function report(x){var k=typeKey(x),r=video();if(!k)return;r[k]='no';video(r);}
/** The shared rules' picture of this TV: what the picture test found, and otherwise what's likely for a TV's browser. */
function device(x){return {known:true,fourK:true,hdr10:verdict('hdr')==='yes',dolbyVision:sees(x)==='yes'&&kind(x)==='dv',hevc10:verdict('ten')!=='no',av1:verdict('av1')==='yes'||verdict('av1')===''&&!blind(x),sound:[]};}
/**
 * The TV's own rules, on top of the shared ones: a browser has less to work with than a stick's player. Seen to break
 * up here: only if there's nothing else. Not tested: marked down by how likely it is to. No sound, the same. In 4K,
 * lighter files than a stick would take; and lighter still once this TV has struggled.
 */
var DOUBT={dv:130,hdr:25,ten:10,hevc:6,av1:20};
function tv(x,mins){
 var v=sees(x),r=mbps(x,mins),c=ceiling(),n=v==='no'?400:v==='yes'?0:DOUBT[kind(x)]||0;if(silent(x))n+=160;if(blind(x)&&v!=='yes')n+=300;
 if(x.quality>1080)n+=r?Math.max(0,r-20)*6:60;else if(!r&&said(x).source==='REMUX')n+=80;if(c&&r>c)n+=60+(r-c)*8;if(!(x.quality>1080)&&r>easy())n+=(r-easy())*5;return n;
}
function rank(items,prior,mins){
 mins=mins||110;var seen=Object.create(null),fav=groups().toLowerCase().split(',').map(function(x){return x.trim();}).filter(Boolean);
 return items.map(function(x,i){
  if(!x.url||seen[x.url]||out(x))return null;var p=said(x),n=B.score(p,mins,device(x),null),label=(x.name+' '+x.desc+' '+(x.file||'')).toLowerCase();if(n===null)return null;seen[x.url]=true;
  if(fav.some(function(g){return label.indexOf(g)>=0;}))n+=250; // past any difference in quality, but not past a picture that breaks up
  if(prior&&!heavy(x,mins)&&sees(x)!=='no')n+=B.match(p,{group:prior.release||'',quality:prior.said||'',source:prior.source||''});
  return {x:x,score:n-tv(x,mins),i:i};
 }).filter(Boolean).sort(function(a,b){return b.score-a.score||a.i-b.i;}).map(function(a){return a.x;});
}
var languages={English:'en eng english',French:'fr fra fre french',Spanish:'es spa spanish',German:'de deu ger german',Italian:'it ita italian',Portuguese:'pt por portuguese',Hindi:'hi hin hindi',Urdu:'ur urd urdu',Arabic:'ar ara arabic',Punjabi:'pa pan punjabi',Polish:'pl pol polish',Turkish:'tr tur turkish',Dutch:'nl nld dut dutch'};
function matches(lang,s){return !!languages[lang]&&languages[lang].split(' ').indexOf(String(s||'').toLowerCase().trim().split(/[^a-z]/)[0])>=0;}
function language(s){var c=String(s||'').toLowerCase().trim().split(/[^a-z]/)[0],n=Object.keys(languages).filter(function(k){return languages[k].split(' ').indexOf(c)>=0;})[0];return n||(c&&c!=='und'?String(s).trim().charAt(0).toUpperCase()+String(s).trim().slice(1):'Unknown');}
function marks(id){
 var a=read('stw-moments'+suffix,[]);
 return Array.isArray(a)?a.filter(function(m){return m&&typeof m.id==='string'&&typeof m.at==='number'&&isFinite(m.at)&&m.at>=0&&(!id||id===m.id);}).slice(0,300):[];
}
function mark(id,at){
 if(typeof id!=='string'||!/^[a-z0-9][a-z0-9._:~-]{0,199}$/i.test(id)||!isFinite(at)||at<0)return false;
 at=Math.floor(at);var a=marks().filter(function(m){return m.id!==id||Math.abs(m.at-at)>2;});
 a.unshift({id:id,at:at});return save('stw-moments'+suffix,a.slice(0,300));
}
function unmark(id,at){return save('stw-moments'+suffix,marks().filter(function(m){return m.id!==id||m.at!==at;}));}
var portable=['limit','size','scale','theme','clock','skip'];
function code(){return 'W2'+portable.map(function(k){return options[k].indexOf(get(k));}).join('');}
function applyCode(raw){
 var s=raw.trim().toUpperCase();
 if(!/^W2[0-9]{6}$/.test(s))return false;
 var next={};Object.keys(prefs).forEach(function(k){next[k]=prefs[k];});
 if(!portable.every(function(k,i){var value=options[k][Number(s.charAt(i+2))];if(value===undefined)return false;next[k]=value;return true;}))return false;
 if(!save('stw-options'+suffix,next))return false;prefs=next;return true;
}
window.StremoninoCore={closed:closed,isTV:tv_,named:named,subtitles:subtitles,wrong:function(video,x){return B.wrong(video,said(x));},types:TYPES,kind:kind,typeKey:typeKey,video:video,verdict:verdict,sees:sees,breaks:breaks,report:report,minutes:minutes,mbps:mbps,ceiling:ceiling,heavy:heavy,marks:marks,mark:mark,unmark:unmark,code:code,applyCode:applyCode,profile:profile,slot:slot,base:base,ending:ending,sub:sub,subs:subs,keepSub:keepSub,dropSubs:dropSubs,select:select,rename:rename,get:get,set:set,step:step,release:release,out:out,silent:silent,blind:blind,summary:summary,language:language,cycle:cycle,groups:groups,list:list,has:has,toggle:toggle,size:size,rank:rank,matches:matches,languages:Object.keys(languages)};
}());
