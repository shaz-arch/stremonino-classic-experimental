(function(){
'use strict';
function read(k,d){try{return JSON.parse(localStorage.getItem(k))||d;}catch(e){return d;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
var slot=String(read('stw-slot','1'));
if(!/^[1-4]$/.test(slot))slot='1';
var suffix=slot==='1'?'':'-profile-'+slot;
window.StremoninoSuffix=suffix;
function profile(i){var s=read('stw-name-'+i,'');return typeof s==='string'&&s.trim()?s.slice(0,24):'Profile '+i;}
function select(i){return /^[1-4]$/.test(String(i))&&save('stw-slot',String(i));}
function rename(s){return !!s.trim()&&save('stw-name-'+slot,s.trim().slice(0,24));}
var options={limit:[0,1080,720,2160],size:[0,2,5,10,20,40],binge:['Off','Ask','Auto'],follow:['Manual','On playback'],theme:['Amber','Ocean','Forest','Rose'],clock:['Off','On'],scale:[100,125,150,80],skip:[0,30,60,90,120],fit:['Fit','Fill','Stretch'],intros:['Off','On'],slide:['Auto','On','Off']};
var prefs=read('stw-options'+suffix,{});
if(typeof prefs!=='object'||Array.isArray(prefs))prefs={};
function get(k){var a=options[k];return a.indexOf(prefs[k])<0?a[0]:prefs[k];}
function cycle(k){var a=options[k];prefs[k]=a[(a.indexOf(get(k))+1)%a.length];save('stw-options'+suffix,prefs);return prefs[k];}
/** Straight to a value, or a step along them in size order. */
function set(k,v){if(options[k].indexOf(v)<0)return;prefs[k]=v;save('stw-options'+suffix,prefs);}
function step(k,by){var a=options[k].slice().sort(function(x,y){return x-y;}),i=a.indexOf(get(k))+by;if(a[i]!==undefined)set(k,a[i]);return get(k);}
/** The release last played for each show, so the next episode keeps the same look and timing. */
function release(id,x){var a=read('stw-releases'+suffix,[]);if(!Array.isArray(a))a=[];if(x){a=a.filter(function(r){return r&&r.id!==id;});a.unshift({id:id,provider:String(x.provider||'').slice(0,80),group:String(x.group||'').slice(0,100),quality:x.quality||0});save('stw-releases'+suffix,a.slice(0,60));}return a.filter(function(r){return r&&r.id===id;})[0]||null;}
function groups(s){if(typeof s==='string'){prefs.groups=s.replace(/[^a-zA-Z0-9 ,._-]/g,'').slice(0,80);save('stw-options'+suffix,prefs);}return typeof prefs.groups==='string'?prefs.groups:'';}
var store='stw-queue'+suffix,q=read(store,{});
if(typeof q!=='object'||Array.isArray(q))q={};
function valid(m){return m&&typeof m.id==='string'&&/^[a-z0-9][a-z0-9._:~-]{0,199}$/i.test(m.id)&&typeof m.name==='string'&&/^(movie|series)$/.test(m.type);}
function list(k){return Array.isArray(q[k])?q[k].filter(valid).slice(0,150):[];}
function has(k,id){return list(k).some(function(m){return m.id===id;});}
function toggle(k,m){if(!valid(m))return false;var old=list(k),a=old.filter(function(x){return x.id!==m.id;});if(a.length===old.length){if(a.length>=150)return false;a.unshift({id:m.id,name:m.name.slice(0,160),type:m.type,year:String(m.year||'').slice(0,20)});}q[k]=a;if(save(store,q))return true;q[k]=old;return false;}
function size(item){var n=Number(item.bytes);if(n>0)return n/1073741824;var m=/([0-9]+(?:[.,][0-9]+)?)\s*(Gi?B|Mi?B)\b/i.exec(item.name+' '+item.desc);return m?Number(m[1].replace(',','.'))*(/^m/i.test(m[2])?1/1024:1):0;}
/** Why Play best leaves a stream out, or ''. */
function out(x){var gb=size(x);return get('limit')&&x.quality>get('limit')?'over your '+get('limit')+'p limit':get('size')&&gb>get('size')?'over your '+get('size')+' GB limit':'';}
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
 var up=(x.name+' '+x.desc+' '+(x.file||'')).toUpperCase(),t=[],gb=size(x),ch=/(?:^|[^\d.])([2578])[ .]([01])(?![\d])/.exec(up);
 if(/\bDV\b|DOLBY ?VISION|\bDOVI\b/.test(up))t.push('DV');if(/HDR/.test(up))t.push('HDR');
 t.push(/HEVC|X265|H\.?265/.test(up)?'HEVC':/\bAV1\b/.test(up)?'AV1':/X264|H\.?264|\bAVC\b/.test(up)?'H.264':'');
 t.push(/REMUX/.test(up)?'REMUX':/BLU-?RAY|BDRIP|BRRIP/.test(up)?'BluRay':/WEB-?DL/.test(up)?'WEB-DL':/WEBRIP/.test(up)?'WEBRip':/HDTV/.test(up)?'HDTV':/\b(CAM|CAMRIP|HDCAM|TELESYNC|HDTS)\b/.test(up)?'CAM':'');
 var q=x.quality===2160?'4K':x.quality?x.quality+'p':'',a=/ATMOS/.test(up)?'Atmos':/TRUEHD/.test(up)?'TrueHD':/DTS-?HD|DTS-?X/.test(up)?'DTS-HD':/\bDTS\b/.test(up)?'DTS':/DD\+|DDP|E-?AC-?3/.test(up)?'DD+':/\bAAC\b/.test(up)?'AAC':'';
 return [q,t.filter(Boolean).join(' '),[a,ch?ch[1]+'.'+ch[2]:''].filter(Boolean).join(' '),gb>=1?gb.toFixed(1)+' GB':gb>0?Math.round(gb*1024)+' MB':''].filter(Boolean).join('  ')||x.name.replace(/\s+/g,' ').slice(0,60);
}
/** "2h 37m", "110 min" → minutes, or 0. */
function minutes(s){var t=String(s||'').toLowerCase(),h=/(\d+)\s*h/.exec(t),n=/(\d+)\s*m/.exec(t),v=(h?Number(h[1])*60:0)+(n?Number(n[1]):!h&&/^\s*\d+\s*$/.test(t)?Number(t):0);return v>=5&&v<=600?v:0;}
/** How fast a stream has to arrive, in megabits a second (0: its size isn't given). */
function mbps(x,mins){return mins>0?size(x)*8590/(mins*60):0;}
/** What this TV was last seen struggling above: kept a fortnight, as it may only have been a bad night. */
function ceiling(v){if(v>0)save('stw-heavy',{v:Math.max(4,Math.round(v*10)/10),at:Date.now()});var h=read('stw-heavy',{});return h&&h.v>0&&Date.now()-h.at<1209600000?h.v:0;}
/** Too much for a TV's browser to keep up with for a whole film. */
function heavy(x,mins){var r=mbps(x,mins),c=ceiling();return r>25||c>0&&r>c;}
/**
 * What the picture asks of the decoder. A type is found in a release's words, easiest first; one that breaks up
 * rules out the harder ones after it in its family unless they've been seen to work. Another type is another line
 * here, and a clip for it in check.js.
 */
var TYPES=[
 {k:'hevc',family:'h265',words:/HEVC|[XH]\.?265/,doubt:1,name:'H.265'},
 {k:'ten',family:'h265',words:/10.?BIT|\bHI10P?\b/,doubt:3,name:'H.265 10-bit'},
 {k:'hdr',family:'h265',words:/HDR|\bHLG\b/,doubt:5,name:'HDR'},
 {k:'dv',family:'h265',words:/\bDV\b|DOLBY ?VISION|\bDOVI\b/,doubt:12,name:'Dolby Vision'},
 {k:'av1',family:'av1',words:/\bAV1\b/,doubt:3,name:'AV1'}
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
function doubt(x){var k=kind(x),v=k?sees(x):'yes';return v==='yes'?0:v==='no'?40:TYPES.filter(function(y){return y.k===k;})[0].doubt;}
/** Marked down for its weight: from 15 Mb/s gently, past what the TV has managed hard. */
function weight(x,mins){
 var r=mbps(x,mins),gb=size(x),c=ceiling(),n=0;if(!r)return x.quality>1080?6:/REMUX/i.test(x.name+' '+x.desc+' '+(x.file||''))?8:0;
 if(r>15)n+=(r-15)*0.6;if(gb>20)n+=(gb-20)*0.3;if(c&&r>c)n+=12+(r-c);return n;
}
function rank(items,prior,mins){
 mins=mins||110;
 var seen=Object.create(null),fav=groups().toLowerCase().split(',').map(function(x){return x.trim();}).filter(Boolean);
 return items.map(function(x,i){
 var gb=size(x),label=(x.name+' '+x.desc).toLowerCase(),score=(x.quality||0)/100;
 if(!x.url||seen[x.url]||get('limit')&&x.quality>get('limit')||get('size')&&gb>get('size'))return null;
 seen[x.url]=true;
 if(fav.some(function(g){return label.indexOf(g)>=0;}))score+=25;
 if(prior&&prior.provider===x.provider&&!heavy(x,mins)&&doubt(x)<10){score+=5;if(x.quality&&x.quality===prior.quality)score+=14;if(prior.group&&prior.group===x.group)score+=50;}
 if(/\b(cam|camrip|hdcam|telesync|hdts)\b/.test(label))score-=40;if(silent(x))score-=18;if(blind(x)&&sees(x)!=='yes')score-=30;score-=weight(x,mins)+doubt(x);
 return {x:x,score:score,i:i};
 }).filter(Boolean).sort(function(a,b){return b.score-a.score||a.i-b.i;}).map(function(a){return a.x;});
}
var languages={English:'en eng english',French:'fr fra fre french',Spanish:'es spa spanish',German:'de deu ger german',Italian:'it ita italian',Portuguese:'pt por portuguese',Hindi:'hi hin hindi',Urdu:'ur urd urdu',Arabic:'ar ara arabic',Punjabi:'pa pan punjabi'};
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
window.StremoninoCore={types:TYPES,kind:kind,typeKey:typeKey,video:video,verdict:verdict,sees:sees,breaks:breaks,report:report,minutes:minutes,mbps:mbps,ceiling:ceiling,heavy:heavy,marks:marks,mark:mark,unmark:unmark,code:code,applyCode:applyCode,profile:profile,slot:slot,select:select,rename:rename,get:get,set:set,step:step,release:release,out:out,silent:silent,blind:blind,summary:summary,language:language,cycle:cycle,groups:groups,list:list,has:has,toggle:toggle,size:size,rank:rank,matches:matches,languages:Object.keys(languages)};
}());
