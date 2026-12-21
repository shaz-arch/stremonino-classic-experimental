(function () {
  'use strict';
  var clips = [
    {id:'avc-aac', name:'MP4 · H.264 / AAC', desc:'Baseline picture, sound, captions', file:'avc-aac.mp4', mime:'video/mp4; codecs="avc1.42E01E, mp4a.40.2"'},
    {id:'hevc-aac', name:'MP4 · H.265 / AAC', desc:'HEVC video compatibility', file:'hevc-aac.mp4', mime:'video/mp4; codecs="hvc1.1.6.L93.B0, mp4a.40.2"'},
    {id:'avc-eac3', name:'MP4 · H.264 / E-AC-3', desc:'Dolby Digital Plus audio', file:'avc-eac3.mp4', mime:'video/mp4; codecs="avc1.42E01E, ec-3"'},
    {id:'mkv-aac', name:'MKV · H.264 / AAC', desc:'Matroska container', file:'mkv-aac.mkv', mime:'video/x-matroska; codecs="avc1.42E01E, mp4a.40.2"'},
    {id:'mkv-ac3', name:'MKV · H.264 / AC-3', desc:'Matroska with Dolby Digital', file:'mkv-ac3.mkv', mime:'video/x-matroska; codecs="avc1.42E01E, ac-3"'}
  ];
  function el(id){return document.getElementById(id);}
  var v=el('video'), results={}, current=null, cc=true, active=false, lastError='', generation=0, storage='stremonino-vidaa-probe-v1';
  try {var parsed=JSON.parse(localStorage.getItem(storage)||'{}');if(parsed && typeof parsed==='object') results=parsed;}catch(e){}
  function persist(){try{localStorage.setItem(storage,JSON.stringify(results));}catch(e){}}
  function record(){if(!current || current.id==='custom')return null;return results[current.id]||(results[current.id]={picture:'?',sound:'?',captions:'?',event:'not started'});}
  function time(n){if(!isFinite(n)||n<0)return '0:00';n=Math.floor(n);var s=n%60;return Math.floor(n/60)+':'+(s<10?'0':'')+s;}
  function state(s){el('state').textContent=s;var r=record();if(r){r.event=s;persist();}}
  function info(){var tracks='API unavailable';try{if(v.audioTracks)tracks=String(v.audioTracks.length);}catch(e){}var dur=isFinite(v.duration)?time(v.duration):'unknown';el('detail').textContent=(current?current.name:'No clip')+' · '+(v.videoWidth||0)+'×'+(v.videoHeight||0)+' · duration '+dur+' · audio tracks: '+tracks+(lastError?' · '+lastError:'');}
  function update(){el('time').textContent=time(v.currentTime)+' / '+time(v.duration);el('progress').style.width=isFinite(v.duration)&&v.duration>0?Math.min(100,100*v.currentTime/v.duration)+'%':'0%';}
  function safePlay(){try{var p=v.play(), gen=generation;if(p&&p.catch)p.catch(function(e){if(gen!==generation||v.error)return;lastError='Play: '+(e&&e.name?e.name:'failed');state('Play blocked');info();});}catch(e){lastError='Play failed';state('Play blocked');info();}}
  function setCC(){try{for(var i=0;i<v.textTracks.length;i++)v.textTracks[i].mode=cc&&i===0?'showing':'disabled';}catch(e){}el('cc').textContent='CC: '+(cc?'On':'Off');}
  function labels(){var r=record();['picture','sound','captions'].forEach(function(k){el(k).textContent=k.charAt(0).toUpperCase()+k.slice(1)+': '+(r?r[k]:'?');el(k).disabled=!r;});clips.forEach(function(c){var b=el('test-'+c.id);b.className=current&&current.id===c.id?'active':'';});}
  function load(c, url, custom){
    generation++;active=false;v.pause();while(v.firstChild)v.removeChild(v.firstChild);v.removeAttribute('src');v.load();
    current=c;lastError='';cc=true;el('empty').hidden=true;active=true;v.src=url;
    if(!custom){var track=document.createElement('track');track.kind='subtitles';track.label='English test';track.srclang='en';track.src='media/test.vtt';track.default=true;v.appendChild(track);}
    v.load();setCC();state('Loading');labels();info();safePlay();
  }
  clips.forEach(function(c){var b=document.createElement('button');b.id='test-'+c.id;b.setAttribute('data-focus','');b.textContent=c.name;var small=document.createElement('span');small.className='small';small.textContent=c.desc;b.appendChild(small);b.onclick=function(){load(c,'media/'+c.file,false);};el('clips').appendChild(b);});
  el('play').onclick=function(){if(!active){load(clips[0],'media/'+clips[0].file,false);return;}if(v.paused||v.ended)safePlay();else v.pause();};
  function seek(n){if(!active||!isFinite(v.duration))return;try{v.currentTime=Math.max(0,Math.min(v.duration,v.currentTime+n));update();}catch(e){lastError='Seek unavailable';info();}}
  el('back').onclick=function(){seek(-5);};el('next').onclick=function(){seek(5);};
  el('restart').onclick=function(){if(!active)return;try{v.currentTime=0;}catch(e){}safePlay();};
  el('cc').onclick=function(){cc=!cc;setCC();};
  ['picture','sound','captions'].forEach(function(k){el(k).onclick=function(){var r=record();if(!r)return;r[k]=r[k]==='?'?'Yes':r[k]==='Yes'?'No':'?';persist();labels();};});
  el('openUrl').onclick=function(){var url=el('url').value.replace(/^\s+|\s+$/g,'');if(!/^https?:\/\//i.test(url)){el('detail').textContent='Enter an http:// or https:// media URL.';return;}load({id:'custom',name:'Direct media'},url,true);};
  ['loadedmetadata','loadeddata','canplay'].forEach(function(name){v.addEventListener(name,function(){if(!active)return;setCC();info();update();if(name==='canplay'&&v.paused)state('Ready');});});
  v.addEventListener('playing',function(){if(active){state('Playing');info();}});v.addEventListener('pause',function(){if(active&&!v.ended)state('Paused');});v.addEventListener('waiting',function(){if(active)state('Buffering');});v.addEventListener('ended',function(){if(active)state('Ended');update();});v.addEventListener('timeupdate',update);
  v.addEventListener('error',function(){if(!active||!v.error)return;var reasons={1:'Aborted',2:'Network error',3:'Decode error',4:'Unsupported source'};lastError=reasons[v.error.code]||'Unknown media error';state('Error');info();});
  function report(){var lines=['Stremonino VIDAA probe 0.1','Browser: '+navigator.userAgent,'Viewport: '+window.innerWidth+'×'+window.innerHeight,'MSE: '+(typeof window.MediaSource==='function'?'present':'not detected'),'HLS native: '+(v.canPlayType('application/vnd.apple.mpegurl')||'not advertised'),''];clips.forEach(function(c){var r=results[c.id]||{},claims=v.canPlayType(c.mime)||'not advertised';lines.push(c.name+' | claim: '+claims+' | picture: '+(r.picture||'?')+' | sound: '+(r.sound||'?')+' | captions: '+(r.captions||'?')+' | '+(r.event||'untested'));});return lines.join('\n');}
  el('reportButton').onclick=function(){el('reportText').textContent=report();el('report').hidden=false;el('closeReport').focus();};
  el('closeReport').onclick=function(){el('report').hidden=true;el('reportButton').focus();};
  el('reset').onclick=function(){results={};persist();labels();el('reportText').textContent=report();};
  function targets(){var a=document.querySelectorAll('[data-focus]'),out=[];for(var i=0;i<a.length;i++){if(!a[i].disabled&&a[i].getClientRects().length)out.push(a[i]);}return out;}
  function move(x,y){var a=targets(),f=document.activeElement,b=f&&f.getBoundingClientRect?f.getBoundingClientRect():null,best=null,score=Infinity;if(!b||a.indexOf(f)<0){if(a.length)a[0].focus();return;}var cx=b.left+b.width/2,cy=b.top+b.height/2;for(var i=0;i<a.length;i++){if(a[i]===f)continue;var r=a[i].getBoundingClientRect(),dx=r.left+r.width/2-cx,dy=r.top+r.height/2-cy,along=x?dx*x:dy*y,cross=x?Math.abs(dy):Math.abs(dx);if(along<3)continue;var s=along+cross*3;if(s<score){score=s;best=a[i];}}if(best)best.focus();}
  document.addEventListener('keydown',function(e){var k=e.keyCode||e.which,tag=document.activeElement&&document.activeElement.tagName;if(tag==='INPUT'){if(k===13){e.preventDefault();el('openUrl').click();}return;}if(k>=37&&k<=40){e.preventDefault();move(k===37?-1:k===39?1:0,k===38?-1:k===40?1:0);}else if(k===179||k===10252){e.preventDefault();el('play').click();}else if(k===415){e.preventDefault();if(active)safePlay();}else if(k===19){e.preventDefault();if(active)v.pause();}else if(k===412){e.preventDefault();seek(-5);}else if(k===417){e.preventDefault();seek(5);}else if(k===413){e.preventDefault();if(active){v.pause();try{v.currentTime=0;}catch(err){}}} });
  labels();el('test-avc-aac').focus();
}());
