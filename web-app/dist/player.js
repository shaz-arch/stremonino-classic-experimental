(function(){
'use strict';
function el(id){return document.getElementById(id);}
var lab='https://stremonino-vidaa-lab.foxyhamster32.chatgpt.site/media/';
var clips=[
{id:'long',name:'720p MP4 · AAC',desc:'90 sec · seeking and external captions',path:'advanced/long-avc.mp4',captions:'test-long.vtt'},
{id:'eac3',name:'MP4 · E-AC-3',desc:'Dolby Digital Plus audio and captions',path:'avc-eac3.mp4',captions:'test-short.vtt'},
{id:'multi',name:'MKV · Dual audio',desc:'Two distinct audio tones · embedded captions',path:'advanced/multi.mkv'},
{id:'hevc',name:'4K · H.265 / AAC',desc:'12 sec · high-resolution playback',path:'advanced/4k-hevc.mp4',captions:'test-short.vtt'},
{id:'hls',name:'Native HLS · 720p',desc:'90 sec · segmented stream and captions',path:'advanced/hls/index.m3u8',captions:'test-long.vtt'},
{id:'ac3',name:'MKV · AC-3',desc:'Dolby Digital audio and captions',path:'mkv-ac3.mkv',captions:'test-short.vtt'}
];
var source=el('streamScreen'),screen=el('playerScreen'),video=el('playerVideo'),detail=el('detail');
var mode='',returnFocus=null,sourceFocus=null,contextTitle='',contextEpisode='',active=null,serial=0,ccIndex=-1,ccWanted=true,captionBlob=null,captionRequest=null,hideTimer=null,startTimer=null,theater=false,hasError=false,seekTarget=null,seekTimer=null;
function message(s){el('playerMessage').textContent=s;}
function time(n){if(!isFinite(n)||n<0)return '0:00';n=Math.floor(n);var h=Math.floor(n/3600),m=Math.floor(n/60)%60,s=n%60;return (h?h+':'+(m<10?'0':''):'')+m+':'+(s<10?'0':'')+s;}
function focus(node){if(node&&!node.disabled)node.focus();}
function validURL(raw){try{var a=document.createElement('a');raw=raw.trim();if(!/^https:\/\//i.test(raw))return '';a.href=raw;if(a.protocol!=='https:'||!a.hostname||a.username||a.password)return '';return a.href;}catch(e){return '';}}
function tracks(kind){try{return video[kind]||null;}catch(e){return null;}}
function trackName(t,i){return t.label||t.language||('Track '+(i+1));}
function updateTracks(){
 var a=tracks('audioTracks'),t=tracks('textTracks'),i,selected=-1;
 var audio=el('playerAudio'),cc=el('playerCC');
 if(!a||!a.length){audio.textContent='Audio: Auto';audio.disabled=true;}
 else{for(i=0;i<a.length;i++)if(a[i].enabled){selected=i;break;}audio.textContent='Audio: '+(selected>=0?trackName(a[selected],selected):'Auto')+(a.length>1?' ('+a.length+')':'');audio.disabled=a.length<2;}
 if(t&&t.length){if(ccWanted&&ccIndex<0){ccIndex=0;applyCaptions();}cc.textContent=ccIndex>=0&&ccIndex<t.length?'CC: '+trackName(t[ccIndex],ccIndex):'Subtitles: Off';cc.disabled=false;}
 else{cc.textContent='Subtitles: None';cc.disabled=true;}
}
function applyCaptions(){var t=tracks('textTracks');if(!t)return;for(var i=0;i<t.length;i++){try{t[i].mode=i===ccIndex?'showing':'disabled';}catch(e){}}}
function update(){
 var d=video.duration,c=video.currentTime,seekable=isFinite(d)&&d>0&&!hasError;
 el('elapsed').textContent=time(c);el('duration').textContent=isFinite(d)?time(d):'—';
 el('played').style.width=(seekable?Math.max(0,Math.min(100,c/d*100)):0)+'%';
 el('seekBack').disabled=!seekable;el('seekForward').disabled=!seekable;el('playerRestart').disabled=!seekable;
 el('playerToggle').textContent=video.paused||video.ended?'Play':'Pause';
}
function info(){var a=tracks('audioTracks'),t=tracks('textTracks');el('playerInfo').textContent=(video.videoWidth?(video.videoWidth+' × '+video.videoHeight+' · '):'')+'Audio: '+(a&&a.length?a.length+' track'+(a.length===1?'':'s'):'browser default / unavailable')+' · Subtitles: '+(t?t.length:'unavailable');}
function safePlay(){
 if(mode!=='player'||!active)return;
 if(hasError){start(active,sourceFocus);return;}
 if(video.ended&&isFinite(video.duration))try{video.currentTime=0;}catch(e){}
 var token=serial;
 try{var p=video.play();if(p&&p.catch)p.catch(function(e){if(mode==='player'&&token===serial&&!hasError){message('Play could not start. Press Play to retry.');update();}});}catch(e){message('Play could not start. Press Play to retry.');}
}
function seek(delta){if(!isFinite(video.duration)||video.duration<=0)return;var target=Math.max(0,Math.min(video.duration,video.currentTime+delta));seekTo(target);}
function seekTo(target){if(!isFinite(video.duration)||video.duration<=0)return;var token=serial;clearTimeout(seekTimer);seekTarget=target;try{video.currentTime=target;update();seekTimer=setTimeout(function(){if(token!==serial||mode!=='player'||seekTarget===null)return;var missed=Math.abs(video.currentTime-seekTarget)>2;seekTarget=null;if(missed)message('This source does not support seeking to that position yet.');},1600);}catch(e){seekTarget=null;message('Seeking is not available for this source.');}}
function clearCaption(){if(captionRequest){try{captionRequest.abort();}catch(e){}captionRequest=null;}while(video.firstChild)video.removeChild(video.firstChild);if(captionBlob){try{URL.revokeObjectURL(captionBlob);}catch(e){}captionBlob=null;}}
function clearMedia(){serial++;clearTimeout(startTimer);clearTimeout(seekTimer);seekTarget=null;hasError=false;try{video.pause();}catch(e){}clearCaption();try{video.removeAttribute('src');video.load();}catch(e){}active=null;}
function appendTrack(url,token,label){
 if(token!==serial||mode!=='player')return;
 var t=document.createElement('track');t.kind='subtitles';t.srclang='en';t.label=label;t.src=url;t.default=true;
 t.onload=function(){if(token!==serial)return;el('captionStatus').textContent='';updateTracks();info();};
 t.onerror=function(){if(token===serial)el('captionStatus').textContent='External captions could not load. Embedded tracks may still work.';};
 video.appendChild(t);
}
function attachRemoteCaptions(url,token){
 el('captionStatus').textContent='Loading external subtitles…';
 var x=new XMLHttpRequest();captionRequest=x;
 function fail(){if(token===serial&&mode==='player')el('captionStatus').textContent='External subtitles unavailable. The server must allow browser access (CORS) and return WebVTT.';}
 try{x.open('GET',url,true);x.timeout=12000;x.onload=function(){if(token!==serial||mode!=='player')return;captionRequest=null;var content=x.responseText;if(x.status<200||x.status>=300||content.length>1000000||!/^\uFEFF?WEBVTT(?:[ \t\r\n]|$)/.test(content)){fail();return;}try{captionBlob=URL.createObjectURL(new Blob([content],{type:'text/vtt'}));appendTrack(captionBlob,token,'External');}catch(e){fail();}};x.onerror=fail;x.ontimeout=fail;x.send();}catch(e){fail();}
}
function start(item,from){
 mode='switching';clearMedia();active=item;sourceFocus=from;ccWanted=true;ccIndex=-1;source.hidden=true;screen.hidden=false;mode='player';hasError=false;
 el('playingTitle').textContent=contextTitle+(contextEpisode?' · '+contextEpisode:'');el('playingSource').textContent=item.test?'TEST CLIP · '+item.name:'DIRECT MEDIA · '+item.name;el('captionStatus').textContent='';message('Loading…');update();updateTracks();info();
 var token=serial;
 try{video.src=item.url;if(item.captions&&!item.remoteCaptions)appendTrack(item.captions,token,'English test');video.load();if(item.remoteCaptions)attachRemoteCaptions(item.remoteCaptions,token);safePlay();}catch(e){hasError=true;message('Unable to open this source. Choose another source.');}
 startTimer=setTimeout(function(){if(mode==='player'&&serial===token&&video.readyState<2&&!hasError)message('Still loading. Check the connection, or go back to choose another source.');},15000);
 focus(el('playerToggle'));
}
function open(title,episode,origin){
 if(mode)return;
 contextTitle=title;contextEpisode=episode||'';returnFocus=origin;mode='source';detail.hidden=true;source.hidden=false;
 el('sourceTitle').textContent=title;el('sourceEpisode').textContent=episode||'Film';el('sourceBack').textContent=episode?'Back to episode':'Back to title';el('directMedia').value='';el('directCaptions').value='';el('sourceStatus').textContent='';
 focus(el('testSources').querySelector('button'));
}
function exitFullscreen(){
 clearTimeout(hideTimer);theater=false;screen.className='player-screen';el('playerFullscreen').textContent='Fullscreen';
 try{if(document.fullscreenElement&&document.exitFullscreen){var p=document.exitFullscreen();if(p&&p.catch)p.catch(function(){});}else if(document.webkitFullscreenElement&&document.webkitExitFullscreen)document.webkitExitFullscreen();else if(document.mozFullScreenElement&&document.mozCancelFullScreen)document.mozCancelFullScreen();}catch(e){}
}
function backToSources(){
 if(mode!=='player')return;
 mode='switching';exitFullscreen();clearMedia();screen.hidden=true;source.hidden=false;mode='source';el('directMedia').value='';el('directCaptions').value='';focus(sourceFocus||el('sourceBack'));
}
function closeSources(){if(mode!=='source')return;source.hidden=true;detail.hidden=false;mode='';el('directMedia').value='';el('directCaptions').value='';el('sourceStatus').textContent='';focus(returnFocus);returnFocus=null;sourceFocus=null;}
function revealControls(){
 if(!theater)return;
 screen.classList.remove('controls-hidden');clearTimeout(hideTimer);
 hideTimer=setTimeout(function(){if(theater&&!video.paused&&!hasError)screen.classList.add('controls-hidden');},5000);
}
function fullscreen(){
 if(theater){exitFullscreen();focus(el('playerFullscreen'));return;}
 theater=true;screen.classList.add('theater');el('playerFullscreen').textContent='Exit fullscreen';
 try{var fn=screen.requestFullscreen||screen.webkitRequestFullscreen||screen.mozRequestFullScreen;if(fn){var p=fn.call(screen);if(p&&p.catch)p.catch(function(){});}}catch(e){}
 revealControls();
}
clips.forEach(function(c){var b=document.createElement('button');b.type='button';var name=document.createElement('strong'),desc=document.createElement('span');name.textContent=c.name;desc.textContent=c.desc;b.appendChild(name);b.appendChild(desc);b.onclick=function(){start({name:c.name,url:lab+c.path,captions:c.captions,test:true},b);};el('testSources').appendChild(b);});
el('directForm').onsubmit=function(e){e.preventDefault();var u=validURL(el('directMedia').value),cc=el('directCaptions').value.trim(),cap=cc?validURL(cc):'';if(!u||cc&&!cap){el('sourceStatus').textContent='Enter valid HTTPS URLs without embedded account credentials.';return;}start({name:'User-supplied source',url:u,remoteCaptions:cap,test:false},el('openDirect'));};
el('sourceBack').onclick=closeSources;el('playerBack').onclick=backToSources;
el('playerToggle').onclick=function(){if(video.paused||video.ended||hasError)safePlay();else video.pause();};
el('seekBack').onclick=function(){seek(-10);};el('seekForward').onclick=function(){seek(10);};el('playerRestart').onclick=function(){seekTo(0);safePlay();};
el('playerAudio').onclick=function(){var a=tracks('audioTracks');if(!a||a.length<2)return;try{var index=-1,i;for(i=0;i<a.length;i++)if(a[i].enabled){index=i;break;}var next=(index+1)%a.length;for(i=0;i<a.length;i++)a[i].enabled=i===next;updateTracks();}catch(e){message('Audio switching is not supported by this browser.');}};
el('playerCC').onclick=function(){var t=tracks('textTracks');if(!t||!t.length)return;ccIndex=ccIndex+1>=t.length?-1:ccIndex+1;ccWanted=ccIndex>=0;applyCaptions();updateTracks();};
el('playerFullscreen').onclick=fullscreen;
video.addEventListener('loadedmetadata',function(){if(mode!=='player')return;update();updateTracks();info();});
video.addEventListener('canplay',function(){if(mode!=='player')return;clearTimeout(startTimer);if(video.paused&&el('playerMessage').textContent.indexOf('does not support seeking')<0)message('Ready · press Play');updateTracks();info();update();});
video.addEventListener('playing',function(){if(mode!=='player')return;clearTimeout(startTimer);message('');update();updateTracks();info();revealControls();});
video.addEventListener('pause',function(){if(mode!=='player')return;update();revealControls();});
video.addEventListener('waiting',function(){if(mode==='player'&&!hasError)message('Buffering…');});
video.addEventListener('stalled',function(){if(mode==='player'&&!hasError&&video.readyState<3)message('Waiting for data…');});
video.addEventListener('seeking',function(){if(mode==='player')message('Seeking…');});
video.addEventListener('seeked',function(){if(mode==='player'){var missed=seekTarget!==null&&Math.abs(video.currentTime-seekTarget)>2;seekTarget=null;clearTimeout(seekTimer);message(missed?'This source does not support seeking to that position yet.':video.paused?'Paused':'');update();}});
video.addEventListener('ended',function(){if(mode==='player'){message('Playback ended · Play to replay');update();revealControls();}});
video.addEventListener('timeupdate',function(){if(mode==='player')update();});
video.addEventListener('error',function(){if(mode!=='player'||!video.error)return;clearTimeout(startTimer);hasError=true;var errors={1:'Playback aborted',2:'Network error',3:'Decode error',4:'Unsupported source'};message((errors[video.error.code]||'Playback error')+'. Press Play to retry or Back to choose another source.');update();info();revealControls();});
['audioTracks','textTracks'].forEach(function(kind){var list=tracks(kind);if(list&&list.addEventListener){['addtrack','removetrack','change'].forEach(function(event){list.addEventListener(event,function(){if(mode==='player'){updateTracks();info();}});});}});
function move(k){
 var root=mode==='source'?source:screen,items=Array.prototype.filter.call(root.querySelectorAll('button,input'),function(b){return !b.disabled&&b.getClientRects().length&&window.getComputedStyle(b).visibility!=='hidden';});
 var f=document.activeElement;if(items.indexOf(f)<0){focus(items[0]);return;}var r=f.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,best=null,score=Infinity;
 items.forEach(function(b){if(b===f)return;var a=b.getBoundingClientRect(),dx=a.left+a.width/2-cx,dy=a.top+a.height/2-cy,along=k===37?-dx:k===39?dx:k===38?-dy:dy,cross=k===37||k===39?Math.abs(dy):Math.abs(dx);if(along>2&&along+cross*4<score){score=along+cross*4;best=b;}});focus(best);
}
document.addEventListener('keydown',function(e){
 if(!mode||mode==='switching')return;var k=e.keyCode||e.which,typing=document.activeElement&&document.activeElement.tagName==='INPUT';
 if(typing&&(k===37||k===39||k===8||k===13))return;
 if(mode==='player'&&theater&&screen.classList.contains('controls-hidden')&&(k>=37&&k<=40||k===13)){e.preventDefault();revealControls();focus(el('playerToggle'));return;}
 if(k>=37&&k<=40){e.preventDefault();revealControls();move(k);}
 else if(k===27||k===461||k===10009||k===8){e.preventDefault();if(mode==='player'){if(theater){exitFullscreen();focus(el('playerFullscreen'));}else backToSources();}else closeSources();}
 else if(mode==='player'){if(k===179||k===10252){e.preventDefault();el('playerToggle').click();}else if(k===415){e.preventDefault();safePlay();}else if(k===19){e.preventDefault();video.pause();}else if(k===412){e.preventDefault();seek(-10);}else if(k===417){e.preventDefault();seek(10);}else if(k===413){e.preventDefault();video.pause();if(isFinite(video.duration))try{video.currentTime=0;}catch(err){}}}
});
screen.addEventListener('mousemove',revealControls);screen.addEventListener('click',revealControls);
document.addEventListener('fullscreenchange',function(){if(theater&&!document.fullscreenElement){exitFullscreen();focus(el('playerFullscreen'));}});
window.StremoninoPlayer={open:open,isOpen:function(){return mode!=='';}};
}());
