(function () {
  'use strict';
  var clips = [
    {id:'1080-avc',name:'1080p · H.264 / AAC',desc:'15 sec · 5.1 Mbps',file:'advanced/1080-avc.mp4',mime:'video/mp4; codecs="avc1.640029, mp4a.40.2"'},
    {id:'1080-hevc',name:'1080p · H.265 / AAC',desc:'15 sec · 3.2 Mbps',file:'advanced/1080-hevc.mp4',mime:'video/mp4; codecs="hvc1.1.6.L120.B0, mp4a.40.2"'},
    {id:'4k-hevc',name:'4K · H.265 / AAC',desc:'12 sec · 10.2 Mbps',file:'advanced/4k-hevc.mp4',mime:'video/mp4; codecs="hvc1.1.6.L150.B0, mp4a.40.2"'},
    {id:'long-avc',name:'90s · 720p MP4',desc:'Sustained playback and seeking',file:'advanced/long-avc.mp4',mime:'video/mp4',vtt:'advanced/long.vtt'},
    {id:'hls',name:'90s · Native HLS',desc:'Segmented streaming, same 720p clip',file:'advanced/hls/index.m3u8',mime:'application/vnd.apple.mpegurl',vtt:'advanced/long.vtt'},
    {id:'multi',name:'MKV · Audio tracks + embedded CC',desc:'440 Hz / 880 Hz tones; English embedded SRT',file:'advanced/multi.mkv',mime:'video/x-matroska',embedded:true}
  ];
  function el(id){return document.getElementById(id);}
  var v=el('video'), results={}, current=null, cc=true, active=false, lastError='', generation=0, storage='stremonino-vidaa-performance-v2';
  try {var parsed=JSON.parse(localStorage.getItem(storage)||'{}');if(parsed && typeof parsed==='object') results=parsed;}catch(e){}
  function persist(){try{localStorage.setItem(storage,JSON.stringify(results));}catch(e){}}
  function record(){if(!current || current.id==='custom')return null;return results[current.id]||(results[current.id]={picture:'?',sound:'?',captions:'?',switchCheck:'?',event:'not started'});}
  function time(n){if(!isFinite(n)||n<0)return '0:00';n=Math.floor(n);var s=n%60;return Math.floor(n/60)+':'+(s<10?'0':'')+s;}
  function state(s){el('state').textContent=s;var r=record();if(r){r.event=s;persist();}}
  function info(){var tracks='API unavailable';try{if(v.audioTracks)tracks=String(v.audioTracks.length);}catch(e){}var dur=isFinite(v.duration)?time(v.duration):'unknown';el('detail').textContent=(current?current.name:'No clip')+' · '+(v.videoWidth||0)+'×'+(v.videoHeight||0)+' · duration '+dur+' · audio tracks: '+tracks+(lastError?' · '+lastError:'');}
  function audioButton(){var tracks;try{tracks=v.audioTracks;}catch(e){}var b=el('audioSwitch');if(!tracks||!tracks.length){b.textContent='Audio API unavailable';b.disabled=true;return;}var selected=0;for(var i=0;i<tracks.length;i++){if(tracks[i].enabled)selected=i;}b.textContent='Audio '+(selected+1)+' / '+tracks.length;b.disabled=tracks.length<2;}
  el('audioSwitch').onclick=function(){try{var t=v.audioTracks;if(!t||t.length<2)return;var i=0;for(var j=0;j<t.length;j++){if(t[j].enabled)i=j;}var next=(i+1)%t.length;for(j=0;j<t.length;j++)t[j].enabled=j===next;audioButton();}catch(e){lastError='Audio switching unavailable';info();}};
  function quality(){try{var q=v.getVideoPlaybackQuality&&v.getVideoPlaybackQuality();if(q)return q.droppedVideoFrames+'/'+q.totalVideoFrames+' dropped';if(typeof v.mozDroppedFrames==='number')return v.mozDroppedFrames+' dropped';}catch(e){}return 'frame counters unavailable';}
  function snapshot(){var r=record();if(!r)return;r.dimensions=(v.videoWidth||0)+'×'+(v.videoHeight||0);r.position=time(v.currentTime);r.quality=quality();try{r.audioApi=v.audioTracks?String(v.audioTracks.length):'unavailable';}catch(e){r.audioApi='unavailable';}try{r.textTracks=v.textTracks?String(v.textTracks.length):'unavailable';}catch(e){r.textTracks='unavailable';}persist();}
  function update(){el('time').textContent=time(v.currentTime)+' / '+time(v.duration);el('progress').style.width=isFinite(v.duration)&&v.duration>0?Math.min(100,100*v.currentTime/v.duration)+'%':'0%';}
  function safePlay(){try{var p=v.play(), gen=generation;if(p&&p.catch)p.catch(function(e){if(gen!==generation||v.error)return;lastError='Play: '+(e&&e.name?e.name:'failed');state('Play blocked');info();});}catch(e){lastError='Play failed';state('Play blocked');info();}}
  function setCC(){try{for(var i=0;i<v.textTracks.length;i++)v.textTracks[i].mode=cc&&i===0?'showing':'disabled';}catch(e){}el('cc').textContent='CC: '+(cc?'On':'Off');}
  function labels(){var r=record();['picture','sound','captions','switchCheck'].forEach(function(k){el(k).textContent=(k==='switchCheck'?'Audio switch':k.charAt(0).toUpperCase()+k.slice(1))+': '+(r?r[k]:'?');el(k).disabled=!r||(k==='switchCheck'&&current.id!=='multi');});clips.forEach(function(c){var b=el('test-'+c.id);b.className=current&&current.id===c.id?'active':'';});}
  function load(c, url, custom){
    generation++;active=false;v.pause();while(v.firstChild)v.removeChild(v.firstChild);v.removeAttribute('src');v.load();
    current=c;lastError='';cc=true;el('empty').hidden=true;active=true;v.src=url;
    if(!custom&&!c.embedded){var track=document.createElement('track');track.kind='subtitles';track.label='English test';track.srclang='en';track.src='media/'+(c.vtt||'test.vtt');track.default=true;v.appendChild(track);}
    v.load();setCC();state('Loading');labels();audioButton();info();safePlay();
  }
  clips.forEach(function(c){var b=document.createElement('button');b.id='test-'+c.id;b.setAttribute('data-focus','');b.textContent=c.name;var small=document.createElement('span');small.className='small';small.textContent=c.desc;b.appendChild(small);b.onclick=function(){load(c,'media/'+c.file,false);};el('clips').appendChild(b);});
  el('play').onclick=function(){if(!active){load(clips[0],'media/'+clips[0].file,false);return;}if(v.paused||v.ended)safePlay();else v.pause();};
  function seek(n){if(!active||!isFinite(v.duration))return;try{v.currentTime=Math.max(0,Math.min(v.duration,v.currentTime+n));update();}catch(e){lastError='Seek unavailable';info();}}
  el('back').onclick=function(){seek(-5);};el('next').onclick=function(){seek(5);};
  el('restart').onclick=function(){if(!active)return;try{v.currentTime=0;}catch(e){}safePlay();};
  el('cc').onclick=function(){cc=!cc;setCC();};
  ['picture','sound','captions','switchCheck'].forEach(function(k){el(k).onclick=function(){var r=record();if(!r||(k==='switchCheck'&&current.id!=='multi'))return;r[k]=r[k]==='?'?'Yes':r[k]==='Yes'?'No':'?';persist();labels();};});
  el('openUrl').onclick=function(){var url=el('url').value.replace(/^\s+|\s+$/g,'');if(!/^https?:\/\//i.test(url)){el('detail').textContent='Enter an http:// or https:// media URL.';return;}load({id:'custom',name:'Direct media'},url,true);};
  ['loadedmetadata','loadeddata','canplay'].forEach(function(name){v.addEventListener(name,function(){if(!active)return;setCC();audioButton();info();update();snapshot();if(name==='canplay'&&v.paused)state('Ready');});});
  v.addEventListener('playing',function(){if(active){state('Playing');info();audioButton();snapshot();}});v.addEventListener('pause',function(){if(active&&!v.ended){state('Paused');snapshot();}});v.addEventListener('waiting',function(){if(active)state('Buffering');});v.addEventListener('ended',function(){if(active){state('Ended');snapshot();}update();});v.addEventListener('timeupdate',update);
  v.addEventListener('error',function(){if(!active||!v.error)return;var reasons={1:'Aborted',2:'Network error',3:'Decode error',4:'Unsupported source'};lastError=reasons[v.error.code]||'Unknown media error';state('Error');info();snapshot();});
  function report(){var lines=['Stremonino performance probe 0.2','Browser: '+navigator.userAgent,'Viewport: '+window.innerWidth+'×'+window.innerHeight,'MSE: '+(typeof window.MediaSource==='function'?'present':'not detected'),'HLS native: '+(v.canPlayType('application/vnd.apple.mpegurl')||'not advertised'),''];clips.forEach(function(c){var r=results[c.id]||{},claims=v.canPlayType(c.mime)||'not advertised';lines.push(c.name+' | claim: '+claims+' | picture: '+(r.picture||'?')+' | sound: '+(r.sound||'?')+' | captions: '+(r.captions||'?')+' | '+(r.event||'untested')+' | '+(r.dimensions||'—')+' | position: '+(r.position||'—')+' | '+(r.quality||'—')+' | audio tracks: '+(r.audioApi||'—')+' | text tracks: '+(r.textTracks||'—')+(c.id==='multi'?' | audio switch: '+(r.switchCheck||'?'):''));});return lines.join('\n');}
  el('reportButton').onclick=function(){snapshot();el('reportText').textContent=report();el('report').hidden=false;el('closeReport').focus();};
  el('closeReport').onclick=function(){el('report').hidden=true;el('reportButton').focus();};
  el('reset').onclick=function(){results={};persist();labels();el('reportText').textContent=report();};
  function targets(){var a=document.querySelectorAll('[data-focus]'),out=[];for(var i=0;i<a.length;i++){if(!a[i].disabled&&a[i].getClientRects().length)out.push(a[i]);}return out;}
  function move(x,y){var a=targets(),f=document.activeElement,b=f&&f.getBoundingClientRect?f.getBoundingClientRect():null,best=null,score=Infinity;if(!b||a.indexOf(f)<0){if(a.length)a[0].focus();return;}var cx=b.left+b.width/2,cy=b.top+b.height/2;for(var i=0;i<a.length;i++){if(a[i]===f)continue;var r=a[i].getBoundingClientRect(),dx=r.left+r.width/2-cx,dy=r.top+r.height/2-cy,along=x?dx*x:dy*y,cross=x?Math.abs(dy):Math.abs(dx);if(along<3)continue;var s=along+cross*3;if(s<score){score=s;best=a[i];}}if(best)best.focus();}
  document.addEventListener('keydown',function(e){var k=e.keyCode||e.which,tag=document.activeElement&&document.activeElement.tagName;if(tag==='INPUT'){if(k===13){e.preventDefault();el('openUrl').click();}return;}if(k>=37&&k<=40){e.preventDefault();move(k===37?-1:k===39?1:0,k===38?-1:k===40?1:0);}else if(k===179||k===10252){e.preventDefault();el('play').click();}else if(k===415){e.preventDefault();if(active)safePlay();}else if(k===19){e.preventDefault();if(active)v.pause();}else if(k===412){e.preventDefault();seek(-5);}else if(k===417){e.preventDefault();seek(5);}else if(k===413){e.preventDefault();if(active){v.pause();try{v.currentTime=0;}catch(err){}}} });
  labels();audioButton();el('test-1080-avc').focus();
}());
