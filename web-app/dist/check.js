(function(){
'use strict';
// The picture test: a few seconds of each type of video, and you say whether it looks right. A TV's browser says
// what it plays, but not whether it plays it properly, and nothing tells the page when a picture is scrambled.
var kit=window.StremoninoKit,make=kit.make,core=window.StremoninoCore,V='1';
// Easiest first. '' is ordinary video: only there to show that the test itself works.
var CLIPS=[['','avc','H.264','the most common type'],['hevc','hevc','H.265','smaller files'],['ten','ten','H.265 10-bit','smoother colour'],['hdr','hdr','HDR','brighter highlights'],['dv','dv','Dolby Vision','on top of HDR'],['av1','av1','AV1','newer, still rare'],['hevc-4k','hevc-4k','4K H.265',''],['hdr-4k','hdr-4k','4K HDR',''],['dv-4k','dv-4k','4K Dolby Vision','']];
var box=null,video=null,bar=null,at=-1,before=null,found=null,notes=null,done=null,timer=null,serial=0,buttons=[];
function put(parent,tag,cls,text){var n=make(tag,cls,text);parent.appendChild(n);return n;}
function button(parent,text,act){var b=put(parent,'button','',text);b.onclick=act;buttons.push(b);return b;}
function clear(){clearTimeout(timer);serial++;if(video){try{video.pause();video.removeAttribute('src');video.load();}catch(e){}}video=null;bar=null;buttons=[];box.textContent='';}
function open(after){
 if(box)return;done=after;box=make('section','v-test');document.body.appendChild(box);document.body.classList.add('playing');kit.rest(true);
 before=core.video();found={};notes={};at=-1;clear();var p=put(box,'div','v-page');put(p,'h1','','Can this TV show it properly?');
 put(p,'p','','A few short clips play, one after another. Each should look like this: smooth colours, sharp bars gliding across, and a number counting up.');
 var im=put(p,'img');im.alt='';im.src='clips/picture.jpg?v='+V;
 put(p,'p','','Some will look a little brighter or duller, and that\'s fine. Blocks, smears, wrong colours, stuttering or a black screen are not.');
 button(p,'Start',next);button(p,'Not now',function(){shut(false);});buttons[0].focus();
}
/** On to the next type worth showing: a harder one isn't, once an easier one has broken up. */
function next(){do at++;while(CLIPS[at]&&CLIPS[at][0]&&core.verdict(CLIPS[at][0],found)==='no');if(!CLIPS[at]){summary();return;}play();}
function play(){
 clear();var c=CLIPS[at],mine=serial,going=false;video=put(box,'video');video.muted=true;video.setAttribute('playsinline','');
 function live(fn){return function(){if(mine===serial)fn();};}
 // From part-way in, as when you carry on with a film.
 video.addEventListener('loadedmetadata',live(function(){try{video.currentTime=2.5;}catch(e){}}));
 video.addEventListener('playing',live(function(){if(going)return;going=true;clearTimeout(timer);timer=setTimeout(live(question),3000);}));
 video.addEventListener('ended',live(function(){try{video.currentTime=0;var p=video.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}));
 video.addEventListener('error',live(cannot));timer=setTimeout(live(cannot),20000);
 var w=put(box,'div','v-bar'),t=put(w,'div','v-ask');put(t,'span','',count());put(t,'strong','','Playing '+c[2]+(c[3]?', '+c[3]:'')+'…');bar=w;
 try{video.src='clips/'+c[1]+'.mkv?v='+V;video.load();var p=video.play();if(p&&p.catch)p.catch(function(){});}catch(e){cannot();}
}
function count(){return (at+1)+' of '+CLIPS.length+'  ·  '+CLIPS[at][2];}
function question(){
 bar.textContent='';var t=put(bar,'div','v-ask');put(t,'span','',count());put(t,'strong','','Is the picture clean and moving smoothly?');
 button(bar,'Yes',function(){answer('yes');});button(bar,'No',function(){answer('no');});button(bar,'Again',play);buttons[0].focus();
}
function answer(v,why){
 var k=CLIPS[at][0]||'h264',q=null;try{q=video&&video.getVideoPlaybackQuality&&video.getVideoPlaybackQuality();}catch(e){}
 if(v==='yes'&&q&&q.totalVideoFrames>48&&q.droppedVideoFrames/q.totalVideoFrames>0.2)notes[k]='looks right, but skips some frames';if(why)notes[k]=why;found[k]=v;next();
}
/** It didn't open. That counts against the type only if the clip itself can be reached. */
function cannot(){
 clearTimeout(timer);var mine=serial,x=new XMLHttpRequest(),over=false;function end(ok){if(over||mine!==serial)return;over=true;if(ok)answer('no','wouldn\'t open');else lost();}
 try{x.open('HEAD','clips/'+CLIPS[at][1]+'.mkv?v='+V,true);x.timeout=10000;x.onload=function(){end(x.status>=200&&x.status<300);};x.onerror=x.ontimeout=function(){end(false);};x.send();}catch(e){end(false);}
}
function lost(){clear();var p=put(box,'div','v-page');put(p,'h1','','The clip didn\'t load');put(p,'p','','That\'s the connection, not the TV. What you\'ve answered so far is kept.');button(p,'Try again',play);button(p,'Stop',function(){shut(true);});buttons[0].focus();}
function said(k){return notes&&notes[k]||{yes:'looks right',no:'breaks up, so it\'s avoided'}[core.verdict(k)]||'not tested';}
function summary(){
 keep();clear();var p=put(box,'div','v-page');put(p,'h1','','This TV\'s results');
 if(found.h264==='no')put(p,'p','','Even ordinary video didn\'t look right, so something else is wrong. Try closing and opening the app, then test again.');
 CLIPS.forEach(function(c){var k=c[0]||'h264',v=c[0]?core.verdict(c[0]):found.h264||'',r=put(p,'div','v-row'+(v==='yes'?' good':v==='no'?' bad':''));put(r,'b','',c[2]);put(r,'span','',found[k]||v!=='no'?said(k):'not shown: an easier type didn\'t work');});
 button(p,'Done',function(){shut(true);});buttons[0].focus();
}
/** The new answers, over the old ones for anything not reached this time. */
function keep(){if(!Object.keys(found).length)return;var r={},k;for(k in before)if(!found[k]&&core.verdict(k,found)!=='no')r[k]=before[k];for(k in found)r[k]=found[k];r.at=Date.now();core.video(r);}
function shut(save){if(save)keep();clear();document.body.removeChild(box);box=null;document.body.classList.remove('playing');kit.rest(false);var f=done;done=null;if(f)f();}
document.addEventListener('keydown',function(e){
 if(!box||e.defaultPrevented)return;var k=e.keyCode||e.which,i=buttons.indexOf(document.activeElement);if(k>=112&&k<=123||e.ctrlKey||e.metaKey||k===173||k===174||k===175)return;e.preventDefault();
 if(k===8||k===27||k===461||k===10009){if(!e.repeat)shut(true);return;}
 if(k===13){if(!e.repeat&&i>=0)buttons[i].click();return;}
 var to=k===37||k===38?i-1:k===39||k===40?i+1:-1;if(buttons[to])buttons[to].focus();
});
/** Its place in You › Streams. */
function lines(ui){
 var r=core.video(),keys=core.types.map(function(t){return t.k;}),any=Object.keys(r).some(function(k){return r[k]==='yes'||r[k]==='no';});ui.head('What this TV can show');
 ui.line(any?'Test the picture again':'Test the picture','about a minute',function(){open(function(){ui.draw();window.StremoninoApp.refocus();});},{more:true,id:'picture'});
 if(!any){ui.note('Until then, Play best is careful with HDR and avoids Dolby Vision, which some TV browsers scramble.');return;}
 keys.forEach(function(k){var t=core.types.filter(function(x){return x.k===k;})[0],v=core.verdict(k),b=core.verdict(k+'-4k'),w={yes:'looks right',no:'avoided','':'not tested'};ui.line(t.name,v===b?w[v]+(v==='yes'?', 4K too':''):w[v]+(b||v==='yes'?'  ·  4K '+w[b]:''));});
 ui.twice('forget','Forget these results','',function(){core.video({});ui.draw();});
}
window.StremoninoCheck={open:open,lines:lines,isOpen:function(){return !!box;}};
}());
