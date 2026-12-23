(function(){
'use strict';
// Play best's rules, line for line from the shared core (StreamPick.kt: StreamParse and Best). Nothing here is the
// TV's own: that's added on top in core.js. tests/shared.test.js holds this to the answers the core itself gives.
function has(s,t){return s.indexOf(t)>=0;}
var CAM=/\b(CAM|CAMRIP|HDCAM|TS|HDTS|TELESYNC|TC|TELECINE|SCR|SCREENER|DVDSCR)\b/,TEN=/\bHI10P?\b/;
var ENG=/\b(ENG|ENGLISH)\b|🇬🇧|🇺🇸/,MULTI=/\b(MULTI|DUAL|DUAL[ -]AUDIO)\b/;
var OTHER=/\b(ITA|ITALIAN|FRE|FRENCH|VFF|VFQ|VF|TRUEFRENCH|SPA|SPANISH|ESP|CASTELLANO|LATINO|GER|GERMAN|DEU|RUS|RUSSIAN|POR|PORTUGUESE|PT-BR|POL|POLISH|TUR|TURKISH|HIN|HINDI|TAM|TAMIL|TEL|TELUGU|KOR|KOREAN|JPN|JAPANESE|CHI|CHINESE|ARA|ARABIC|DUT|DUTCH|NLD)\b|🇮🇹|🇫🇷|🇪🇸|🇲🇽|🇩🇪|🇷🇺|🇵🇹|🇧🇷|🇵🇱|🇹🇷|🇮🇳|🇰🇷|🇯🇵|🇨🇳|🇳🇱/;
var NOTGROUPS=['DL','RIP','DLRIP','HD','SD','HDR','DV','TS','TC','CAM','NF','AMZN'],SOURCES=['REMUX','BluRay','WEB-DL','WEBRip','HDTV'];
function last(re,up){var m,g='';while((m=re.exec(up)))if(NOTGROUPS.indexOf(m[1])<0)g=m[1];return g;}
function audio(up){
 var k=has(up,'ATMOS')?'Atmos':has(up,'TRUEHD')?'TrueHD':/DTS-?HD|DTS-?X/.test(up)?'DTS-HD':/\bDTS\b/.test(up)?'DTS':/DD\+|DDP|E-?AC-?3/.test(up)?'DD+':/\bAAC\b/.test(up)?'AAC':'',m=/(?:^|[^\d.])([2578])[ .]([01])(?![\d])/.exec(up);
 return [k,m?m[1]+'.'+m[2]:''].filter(Boolean).join(' ');
}
/** What an add-on says about a stream, taken apart. [bytes]: the file's size when it's given. */
function parse(name,title,description,file,bytes){
 name=name||'';var text=name+' '+(title||'')+' '+(description||'')+' '+(file||''),up=text.toUpperCase(),t=[],q,mb=0,m;
 q=has(up,'2160')||has(up,'4K')||has(up,'UHD')?['4K',4]:has(up,'1080')?['1080p',3]:has(up,'720')?['720p',2]:has(up,'480')||up.split(/[^A-Z0-9]/).indexOf('SD')>=0?['480p',1]:['?',0];
 if(/\bDV\b|DOLBY ?VISION|\bDOVI\b/.test(up))t.push('DV');if(has(up,'HDR'))t.push('HDR');
 if(has(up,'HEVC')||has(up,'X265')||has(up,'H265')||has(up,'H.265'))t.push('HEVC');else if(/\bAV1\b/.test(up))t.push('AV1');else if(has(up,'X264')||has(up,'H264')||has(up,'H.264')||/\bAVC\b/.test(up))t.push('H.264');
 if(has(up,'REMUX'))t.push('REMUX');else if(has(up,'BLURAY')||has(up,'BLU-RAY')||has(up,'BDRIP')||has(up,'BRRIP'))t.push('BluRay');else if(has(up,'WEB-DL')||has(up,'WEBDL'))t.push('WEB-DL');else if(has(up,'WEBRIP'))t.push('WEBRip');else if(has(up,'HDTV'))t.push('HDTV');else if(CAM.test(up))t.push('CAM');
 if(bytes>0)mb=bytes/1048576;else if((m=/(\d+(?:[.,]\d+)?)\s*(GB|MB|GiB|MiB)/i.exec(text)))mb=Number(m[1].replace(',','.'))*(/^g/i.test(m[2])?1024:1);
 var b=/\[([A-Za-z]{2,4})(\+| download)?[^\]]*\]/.exec(name),low=name.toLowerCase();
 return {quality:q[0],rank:q[1],tags:t.join(' '),mb:mb,audio:audio(up),provider:b?'['+b[1].toUpperCase()+(b[2]==='+'?'+':'')+']':'',
 cached:b&&b[2]==='+'||has(name,'⚡')?true:b&&b[2]===' download'||has(name,'⏳')||has(low,'uncached')?false:null,
 group:last(/-([A-Z0-9]{2,15})\.(?:MKV|MP4|AVI|M4V|TS)\b/g,up)||last(/-([A-Z0-9]{2,15})(?=\s|$|\]|\))/g,up),source:t.filter(function(x){return SOURCES.indexOf(x)>=0;})[0]||'',up:up};
}
/** Why it's never picked by itself, or ''. */
function never(p){return CAM.test(p.up)?'cam copy':p.cached===false?'not cached yet':TEN.test(p.up)?'10-bit H.264':'';}
/** [d]: what the screen and decoder do {known, fourK, hdr10, dolbyVision, hevc10, av1, sound:[...]}. [link]: megabits a second it can keep up with, or null. */
function score(p,mins,d,link){
 var up=p.up,sc,t=p.tags.split(' ');function tag(x){return t.indexOf(x)>=0;}function takes(x){return (d.sound||[]).indexOf(x)>=0;}
 if(never(p)||p.rank>=4&&!(d.fourK&&(link===null||link===undefined||link>=25)))return null;
 sc={4:380,3:300,2:200,1:80,0:160}[p.rank];sc+=tag('REMUX')?10:tag('BluRay')?24:tag('WEB-DL')||tag('WEBRip')?20:tag('HDTV')?4:0;
 if(tag('DV'))sc+=d.dolbyVision?8:tag('HDR')&&d.hdr10?0:tag('HDR')?-20:-60;else if(tag('HDR'))sc+=d.hdr10?p.rank>=4?12:4:-10;
 if(d.known&&!d.hevc10&&tag('HEVC')&&(tag('HDR')||/\b10[ -]?BIT\b/.test(up)))sc-=80;if(/\bAV1\b/.test(up)&&!d.av1)sc-=200;
 var plus=has(up,'EAC3')||has(up,'DDP')||has(up,'DD+');
 sc+=has(up,'TRUEHD')?takes('TRUEHD')?16:-20:/\bDTS/.test(up)?takes('DTS')?10:-20:plus&&has(up,'ATMOS')&&takes('ATMOS')?18:plus?14:has(up,'AC3')||/\bDD\b/.test(up)?12:has(up,'AAC')?8:0;
 sc+=ENG.test(up)?30:MULTI.test(up)?-10:OTHER.test(up)?-160:0;if(p.cached===true)sc+=10;
 if(p.mb>0){
  var r=p.mb*8/(mins*60),big=p.rank>=4,low=big?15:6,high=big?40:15,heavy=big?60:25;
  sc+=r<low?r/low*14:r<=high?14+(r-low)/(high-low)*6:r<=heavy?20-(r-high)*3:-10-(r-heavy)*6;if(link!==null&&link!==undefined&&r>link)sc-=30+(r-link)*8;
 }
 return sc;
}
/** A nudge towards the release the last episode used. [w]: {group, quality, source}. */
function match(p,w){if(!w)return 0;return (w.group&&p.group===w.group?40:0)+(p.quality===w.quality?15:0)+(w.source&&p.source===w.source?10:0);}
/** "S02E06" when a stream's name names only other episodes than the one asked for (Modern's Playback.wrongEpisode), or ''. */
function wrong(video,p){
 var v=/:(\d+):(\d+)$/.exec(video||''),re=/S(\d{1,2})[ ._-]?E(\d{1,3})(?:[ ._-]?(?:-|E)[ ._-]?E?(\d{1,3}))?/g,m,first='',fits=false;if(!v)return '';
 while((m=re.exec(p.up))){var a=Number(m[2]),b=m[3]?Number(m[3]):a;first=first||m[0];if(Number(m[1])===Number(v[1])&&Number(v[2])>=Math.min(a,b)&&Number(v[2])<=Math.max(a,b))fits=true;}
 return fits?'':first;
}
window.StremoninoBest={wrong:wrong,parse:parse,never:never,score:score,match:match};
}());
