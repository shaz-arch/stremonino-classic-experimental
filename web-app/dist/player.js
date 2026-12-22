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
var media=window.StremoninoMedia,account=window.StremoninoAccount,settings=el('settingsScreen'),app=document.querySelector('.app'),ctx=null,nextContext=null,returnLayer=null,settingsFrom='',providerItems=[],originalItems=[],filteredItems=[],providerSubs=[],providerPage=0,filterQuality=0,filterProvider='',subtitleChoice=-1,resolveCancel=null,sourceTab='provider',lastSaved=0,resumeAt=0,resumeGuard=0,audioApplied=false,configGeneration=0;
var source=el('streamScreen'),screen=el('playerScreen'),video=el('playerVideo'),detail=el('detail');
var mode='',returnFocus=null,sourceFocus=null,contextTitle='',contextEpisode='',active=null,serial=0,ccIndex=-1,ccWanted=true,captionBlob=null,captionRequest=null,hideTimer=null,startTimer=null,theater=false,hasError=false,seekTarget=null,seekTimer=null;
var core=window.StremoninoCore,attempts=[],failed=Object.create(null),previous=null,chain=false,shifted=[],countdown=null;
function theme(){
 document.body.setAttribute('data-theme',core.get('theme'));
 document.documentElement.style.setProperty('--cc-size',core.get('scale')+'%');
 var d=new Date();var who=core.profile(core.slot);if(/^Profile \d$/.test(who))who='Stremonino';el('whoName').textContent=who;el('whoLetter').textContent=who.charAt(0).toUpperCase();el('tvClock').textContent=core.get('clock')==='On'?d.getHours()+':'+('0'+d.getMinutes()).slice(-2):'';
}
theme();setInterval(theme,30000);
function options(){el('setupCode').textContent='Current code · '+core.code();
 var names={limit:'Max quality',size:'Max size',binge:'Next episode',follow:'Follow shows',scale:'Subtitle size',skip:'Intro jump',theme:'Theme',clock:'Clock'};
 Object.keys(names).forEach(function(k){var b=el('opt'+k),v=core.get(k);b.textContent=names[k]+': '+(v?v+({size:' GB',limit:'p',scale:'%',skip:'s'}[k]||''):k==='skip'?'Off':'Any');b.onclick=function(){core.cycle(k);theme();options();};});
 el('profileTitle').textContent='TV profiles · '+core.profile(core.slot);
}
el('setupApply').onclick=function(){var ok=core.applyCode(el('setupInput').value);el('setupStatus').textContent=ok?'Settings applied to this profile.':'Invalid code or TV storage unavailable.';if(ok){options();theme();}};
el('groupSave').onclick=function(){el('groupNames').value=core.groups(el('groupNames').value);this.textContent='Groups saved';};
el('groupNames').oninput=function(){el('groupSave').textContent='Save groups';};
el('renameProfile').onclick=function(){el('profileStatus').textContent=core.rename(el('profileName').value)?'Saved':'Unable to save name';options();el('slot'+core.slot).textContent=core.profile(core.slot);};
[1,2,3,4].forEach(function(i){var b=document.createElement('button');b.id='slot'+i;b.textContent=core.profile(i);b.disabled=String(i)===core.slot;b.onclick=function(){if(account.state().busy){el('profileStatus').textContent='Finish the account action first.';return;}if(core.select(i))window.location.reload();else el('profileStatus').textContent='TV storage unavailable';};el('slots').appendChild(b);});
function launch(item,b){
 var copy={};Object.keys(item).forEach(function(k){copy[k]=item[k];});
 var subs=providerSubs.concat(item.subtitles||[]),chosen=subtitleChoice>=0?providerSubs[subtitleChoice]:null,lang=media.pref('captions');
 if(subtitleChoice===-1&&lang!=='Off')chosen=lang==='First available'?subs[0]:subs.filter(function(x){return core.matches(lang,x.lang);})[0];
 if(chosen){copy.ccForce=true;if(chosen.local)copy.captions=chosen.url;else{copy.remoteCaptions=chosen.url;copy.captionLabel=chosen.label;}}
 if(subtitleChoice===-2){copy.captions=null;copy.remoteCaptions=null;copy.ccOff=true;}
 start(copy,b);
}
function ranked(){return core.rank(filteredItems,previous).filter(function(x){return !failed[x.url];});}
function best(){
 attempts=ranked().slice(0,4);
 if(!attempts.length){el('providerStatus').textContent='No matches within Play best limits. Choose a source manually or adjust Settings.';return;}
 launch(attempts.shift(),el('best'));
}
el('best').onclick=best;
function fallback(){
 if(!active||!active.provider||!attempts.length)return false;
 failed[active.url]=true;var item=attempts.shift();mode='switching';launch(item,el('best'));message('Trying another source…');return true;
}
el('altSource').onclick=function(){
 if(!active||!active.provider)return;
 var currentURL=active.url;attempts=ranked().filter(function(x){return x.url!==currentURL;}).slice(0,4);
 if(!attempts.length){message('No other matching sources.');return;}
 if(!hasError)checkpoint(false);if(!hasError){var item=attempts.shift();launch(item,el('best'));}else fallback();
};
function stopCount(){clearInterval(countdown);countdown=null;el('playerNext').textContent='Next episode';}
function offer(){
 if(!ctx||!ctx.next||!active||active.test||!active.provider||core.get('binge')==='Off')return;
 focus(el('playerNext'));message('Next episode ready · select Next to continue');
 if(core.get('binge')!=='Auto'||ctx.nextReleased&&ctx.nextReleased>window.StremoninoCalendar.today())return;
 var left=10,token=serial;stopCount();
 message('Next episode in 10 seconds · press any key to cancel');
 countdown=setInterval(function(){if(mode!=='player'||serial!==token||!video.ended){stopCount();return;}if(--left<=0){stopCount();el('playerNext').click();}else message('Next episode in '+left+' seconds · press any key to cancel');},1000);
}
function cancelCountdown(){if(countdown){stopCount();message('Autoplay cancelled');}}
document.addEventListener('keydown',function(e){if(countdown){cancelCountdown();e.preventDefault();e.stopImmediatePropagation();}},true);
screen.addEventListener('click',cancelCountdown,true);
var momentIndex=-1;
function moments(){
 var on=ctx&&active&&!active.test&&!ctx.demo,items=on?core.marks(ctx.id):[];
 el('saveMoment').hidden=el('jumpMoment').hidden=el('removeMoment').hidden=!on;
 el('jumpMoment').textContent='Moments ('+items.length+')';el('jumpMoment').disabled=!items.length;
 el('removeMoment').disabled=!items[momentIndex];el('removeMoment').textContent=items[momentIndex]?'Remove '+time(items[momentIndex].at):'Remove moment';
 return items;
}
el('saveMoment').onclick=function(){if(!ctx||!active||active.test||ctx.demo||!isFinite(video.duration))return;var ok=core.mark(ctx.id,video.currentTime);momentIndex=-1;moments();message(ok?'Moment saved at '+time(video.currentTime):'Could not save moment');};
el('jumpMoment').onclick=function(){var a=moments();if(!a.length)return;momentIndex=(momentIndex+1)%a.length;var at=a[momentIndex].at;moments();seekTo(Math.min(at,video.duration));};
el('removeMoment').onclick=function(){var m=moments()[momentIndex];if(m&&core.unmark(m.id,m.at)){momentIndex=-1;moments();focus(el('saveMoment'));message('Moment removed');}};
el('playerMore').onclick=function(){el('morePanel').hidden=!el('morePanel').hidden;if(!el('morePanel').hidden)focus(el('speed'));};
el('speed').onclick=function(){var a=[1,1.25,1.5,1.75,2,0.75];try{video.playbackRate=a[(a.indexOf(video.playbackRate)+1)%a.length];this.textContent='Speed '+video.playbackRate+'×';}catch(e){message('Speed adjustment unavailable.');}};
function shift(by){
 try{var track=tracks('textTracks')[ccIndex],cues=track&&track.cues;if(!cues||!cues.length||cues.length>15000)throw Error();
 var saved=shifted[ccIndex];if(!saved||saved.track!==track){saved={track:track,offset:0,items:[]};for(var i=0;i<cues.length;i++)saved.items.push([cues[i],cues[i].startTime,cues[i].endTime]);shifted[ccIndex]=saved;}
 var offset=by?Math.max(-30,Math.min(30,saved.offset+by)):0;
 saved.items.forEach(function(row){var start=Math.max(0,row[1]+offset),end=Math.max(start+0.001,row[2]+offset);if(offset>saved.offset){row[0].endTime=end;row[0].startTime=start;}else{row[0].startTime=start;row[0].endTime=end;}});saved.offset=offset;
 el('captionStatus').textContent='Subtitle offset '+offset.toFixed(1)+'s';
 }catch(e){message('Select a subtitle track with editable cues.');}
}
el('ccMinus').onclick=function(){shift(-0.5);};el('ccPlus').onclick=function(){shift(0.5);};el('ccReset').onclick=function(){shift(0);};
el('ccSize').onclick=function(){core.cycle('scale');theme();this.textContent='CC '+core.get('scale')+'%';};
el('skipIntro').onclick=function(){seek(core.get('skip'));};
var SYNC='stremonino-web-autosync-v1'+(window.StremoninoSuffix||''),autoSync=false,playedHere=false;try{autoSync=localStorage.getItem(SYNC)==='1';}catch(e){}
function keepSync(){try{if(autoSync)localStorage.setItem(SYNC,'1');else localStorage.removeItem(SYNC);}catch(e){}}
function syncLabel(){el('autoSync').hidden=!account.state().connected;el('autoSync').textContent=autoSync?'Auto sync · On':'Auto sync · Off';}
el('autoSync').onclick=function(){
 if(!autoSync&&this.textContent!=='Confirm auto sync'){this.textContent='Confirm auto sync';el('syncResult').textContent='Save progress and completed titles to this Stremio account when you leave the player or change episode?';return;}
 autoSync=!autoSync;keepSync();syncLabel();el('syncResult').textContent=autoSync?'On: what you watch here shows on your phone and Fire Stick.':'Automatic sync off.';
};
function syncExit(){
 if(!autoSync||!playedHere||!ctx||ctx.demo||!active||active.test||!account.state().connected)return;
 var h=media.localProgress(ctx);if(!h||h.nextUp||h.updated<playedHere)return;
 account.libraryChange(ctx,'progress',h,function(err){el('syncResult').textContent=err||'Progress synced.';if(mode==='source')el('providerStatus').textContent+=' · '+(err||'Progress synced');});
}
function checkpoint(complete){if(active&&!active.test&&ctx&&isFinite(video.duration)&&!hasError){if(!complete&&resumeGuard>0&&video.currentTime<resumeGuard-2)return;resumeGuard=0;media.save(ctx,video.currentTime,video.duration,complete||video.ended);lastSaved=video.currentTime;}}
function historyChanged(){if(window.StremoninoRefreshContinue)window.StremoninoRefreshContinue();}
function message(s){el('playerMessage').textContent=s;}
function time(n){if(!isFinite(n)||n<0)return '0:00';n=Math.floor(n);var h=Math.floor(n/3600),m=Math.floor(n/60)%60,s=n%60;return (h?h+':'+(m<10?'0':''):'')+m+':'+(s<10?'0':'')+s;}
function focus(node){if(node&&!node.disabled)node.focus();}
function validURL(raw){try{var a=document.createElement('a');raw=raw.trim();if(!/^https:\/\//i.test(raw))return '';a.href=raw;if(a.protocol!=='https:'||!a.hostname||a.username||a.password)return '';return a.href;}catch(e){return '';}}
function tracks(kind){try{return video[kind]||null;}catch(e){return null;}}
function trackName(t,i){return t.label||t.language||('Track '+(i+1));}
function updateTracks(){
 var a=tracks('audioTracks'),t=tracks('textTracks'),i,selected=-1;
 var audio=el('playerAudio'),cc=el('playerCC');
 if(a&&a.length&&!audioApplied&&media.pref('audio')!=='Auto'){for(i=0;i<a.length;i++)if(core.matches(media.pref('audio'),a[i].language||a[i].label)){audioApplied=true;try{for(var j=0;j<a.length;j++)a[j].enabled=j===i;}catch(e){}break;}}
 if(!a||!a.length){audio.textContent='Audio: Auto';audio.disabled=true;}
 else{for(i=0;i<a.length;i++)if(a[i].enabled){selected=i;break;}audio.textContent='Audio: '+(selected>=0?trackName(a[selected],selected):'Auto')+(a.length>1?' ('+a.length+')':'');audio.disabled=a.length<2;}
 if(t&&t.length){if(ccWanted&&ccIndex<0){ccIndex=0;if(media.pref('captions')!=='First available')for(i=0;i<t.length;i++)if(core.matches(media.pref('captions'),t[i].language||t[i].label)){ccIndex=i;break;}applyCaptions();}cc.textContent=ccIndex>=0&&ccIndex<t.length?'CC: '+trackName(t[ccIndex],ccIndex):'Subtitles: Off';cc.disabled=false;}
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
function clearMedia(){stopCount();shifted=[];serial++;clearTimeout(startTimer);clearTimeout(seekTimer);seekTarget=null;hasError=false;try{video.pause();}catch(e){}clearCaption();try{video.removeAttribute('src');video.load();}catch(e){}active=null;}
function appendTrack(url,token,label){
 if(token!==serial||mode!=='player')return;
 var t=document.createElement('track');t.kind='subtitles';t.srclang='en';t.label=label;t.src=url;t.default=ccWanted;
 t.onload=function(){if(token!==serial)return;el('captionStatus').textContent='';if(!ccWanted)applyCaptions();else if(active&&active.ccForce){var list=tracks('textTracks');if(list)for(var i=0;i<list.length;i++)if(list[i]===t.track){ccIndex=i;applyCaptions();break;}}updateTracks();info();};
 t.onerror=function(){if(token===serial)el('captionStatus').textContent='External captions could not load. Embedded tracks may still work.';};
 video.appendChild(t);
}
function attachRemoteCaptions(url,token,label){
 el('captionStatus').textContent='Loading external subtitles…';
 var x=new XMLHttpRequest();captionRequest=x;
 function fail(){if(token===serial&&mode==='player')el('captionStatus').textContent='External subtitles unavailable. CORS and WebVTT/SRT required.';}
 try{x.open('GET',url,true);x.timeout=12000;x.onload=function(){if(token!==serial||mode!=='player')return;captionRequest=null;var content=x.responseText.replace(/^\uFEFF/,'');if(x.status<200||x.status>=300||content.length>1000000){fail();return;}if(!/^WEBVTT(?:[ \t\r\n]|$)/.test(content)){if(!/\d{2}:\d{2}:\d{2},\d{3}\s+-->\s+\d{2}:\d{2}:\d{2},\d{3}/.test(content)){fail();return;}content='WEBVTT\n\n'+content.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,'$1.$2');}try{captionBlob=URL.createObjectURL(new Blob([content],{type:'text/vtt'}));appendTrack(captionBlob,token,label||'External');}catch(e){fail();}};x.onerror=fail;x.ontimeout=fail;x.send();}catch(e){fail();}
}
function start(item,from){
 mode='switching';clearMedia();active=item;momentIndex=-1;moments();playedHere=false;el('morePanel').hidden=true;el('speed').textContent='Speed 1×';el('skipIntro').hidden=!core.get('skip');el('skipIntro').textContent='Skip '+core.get('skip')+'s';el('altSource').hidden=!item.provider;sourceFocus=from;ccWanted=!item.ccOff&&(item.ccForce||media.pref('captions')!=='Off');ccIndex=-1;audioApplied=false;lastSaved=0;var h=!item.test&&ctx?media.find(ctx):null;resumeAt=h&&!h.completed&&h.duration-h.position>3?h.position:0;resumeGuard=resumeAt;source.hidden=true;screen.hidden=false;mode='player';hasError=false;
 el('playingTitle').textContent=contextTitle+(contextEpisode?' · '+contextEpisode:'');el('playingSource').textContent=item.test?'TEST CLIP · '+item.name:(item.provider||'DIRECT MEDIA')+' · '+item.name;el('playerNext').hidden=!(ctx&&ctx.next);el('captionStatus').textContent='';message('Loading…');update();updateTracks();info();
 var token=serial;
 try{video.src=item.url;video.playbackRate=1;if(item.captions&&!item.remoteCaptions)appendTrack(item.captions,token,'English test');video.load();if(item.remoteCaptions)attachRemoteCaptions(item.remoteCaptions,token,item.captionLabel);safePlay();}catch(e){hasError=true;message('Unable to open this source. Choose another source.');}
 startTimer=setTimeout(function(){if(mode==='player'&&serial===token&&video.readyState<2&&!hasError&&!fallback())message('Still loading. Check the connection, or go back to choose another source.');},15000);
 focus(el('playerToggle'));
}
function sourceTabs(tab){if(tab!=='provider')chain=false;sourceTab=tab;el('providerPanel').hidden=tab!=='provider';el('directForm').hidden=tab!=='direct';el('testNotice').hidden=tab!=='test';el('testSources').hidden=tab!=='test';['provider','direct','test'].forEach(function(t){el(t+'Tab').className=t===tab?'active':'';});}
function seekStep(){var n=Number(media.pref('seek'));return n===30||n===60?n:10;}
function seekLabels(){el('seekBack').textContent='−'+seekStep()+' sec';el('seekForward').textContent='+'+seekStep()+' sec';}
function drawProvider(){el('sourceSort').textContent='Sort: '+media.pref('quality');var root=el('providerStreams');root.textContent='';filteredItems=providerItems.filter(function(item){return (!filterQuality||item.quality===filterQuality)&&(!filterProvider||item.provider===filterProvider);});var start=providerPage*6;
 filteredItems.slice(start,start+6).forEach(function(item){var b=document.createElement('button');b.type='button';var title=document.createElement('strong'),desc=document.createElement('span');title.textContent=item.name;desc.textContent=item.provider+(item.desc?' · '+item.desc:'');b.appendChild(title);b.appendChild(desc);if(failed[item.url])title.textContent='Failed · '+item.name;b.onclick=function(){attempts=[];launch(item,b);};root.appendChild(b);});
 el('providerFilter').textContent='Provider: '+(filterProvider||'All');el('providerFilter').disabled=!providerItems.length;el('best').disabled=el('playFirst').disabled=!filteredItems.length;el('prevStreams').disabled=providerPage===0;el('nextStreams').disabled=start+6>=filteredItems.length;el('streamPage').textContent=filteredItems.length?(start+1)+'–'+Math.min(start+6,filteredItems.length)+' / '+filteredItems.length:'0 streams';el('externalChoice').textContent='External subtitles: '+(subtitleChoice===-2?'Off':subtitleChoice===-1?'Auto':providerSubs[subtitleChoice].label);el('externalChoice').disabled=!providerSubs.length;
}
function startPlayback(item,b){start(item,b);}
function refreshProviders(){failed=Object.create(null);attempts=[];originalItems=[];if(resolveCancel)resolveCancel();providerPage=0;filterProvider='';providerItems=[];providerSubs=[];subtitleChoice=-1;drawProvider();el('providerStatus').textContent='Fetching sources…';var requested=ctx;resolveCancel=media.resolve(ctx,function(result){if(mode!=='source'||ctx!==requested)return;originalItems=result.streams.slice();providerItems=media.order(originalItems);providerSubs=result.subtitles;drawProvider();var h=media.find(ctx);var progress=h&&!h.completed?' · resume from '+time(h.position):'';el('providerStatus').textContent=(providerItems.length?providerItems.length+' web-ready streams'+progress:result.count?(result.returned?result.returned+' streams returned, but none are web-ready.':result.matched===0?'No installed stream add-on matches this title ID.':'No compatible streams returned.'):'Sign in to Stremio in Source settings, or use Direct URL.')+(result.returned?' · '+result.returned+' returned':'')+(result.unsupported?' · '+result.unsupported+' not web-ready':'')+(result.errors.length?' · '+result.errors.join(' | '):'');if(chain){chain=false;if(sourceTab==='provider'&&providerItems.length)best();}});}
function showSources(){var backdrop=el('sourceBackdrop');el('sourceSceneTitle').textContent=ctx.title;el('sourceSceneEpisode').textContent=ctx.episode||'';var pic=media.validURL(ctx.background||ctx.poster||'');if(pic){backdrop.style.display='';backdrop.onerror=function(){backdrop.style.display='none';};backdrop.src=pic;}else{backdrop.removeAttribute('src');backdrop.style.display='none';}filterQuality=0;el('qualityFilter').textContent='Quality: All';contextTitle=ctx.title;contextEpisode=ctx.episode||'';source.hidden=false;mode='source';el('sourceTitle').textContent=contextTitle;el('sourceEpisode').textContent=contextEpisode||'Film';el('sourceBack').textContent=returnLayer===app?'Back to catalogue':contextEpisode?'Back to episode':'Back to title';el('directMedia').value='';el('directCaptions').value='';el('sourceStatus').textContent='';sourceTabs('provider');refreshProviders();if(mode==='source')focus(el('providerTab'));}
function open(context,origin,nextFn,autoplay){if(mode)return;previous=null;chain=!!autoplay;ctx=context;nextContext=nextFn||null;returnFocus=origin;returnLayer=detail.hidden?app:detail;returnLayer.hidden=true;showSources();}
function clearPairUI(){el('pairCanvas').width=1;el('pairCanvas').height=1;el('pairCode').textContent='';}
function drawAccount(){syncLabel();var state=account.state();el('pairOptions').hidden=state.connected||state.pairing;el('pairPanel').hidden=!state.pairing;el('accountForm').hidden=state.connected||state.pairing;el('accountQR').disabled=state.busy;el('accountActions').hidden=!state.connected;el('accountLogin').disabled=state.busy;el('accountRefresh').disabled=state.busy;el('accountDisconnect').disabled=false;el('rememberTV').textContent='Remember TV: '+(state.remembered?'On':'Off');}
function accountResult(err,stats){clearPairUI();drawAccount();drawSettings();el('accountStatus').textContent=err||(stats.imported+' stream/subtitle add-ons imported · '+stats.total+' installed'+(stats.catalogOnly?' · '+stats.catalogOnly+' catalogue-only':'')+(stats.skipped?' · '+stats.skipped+' unsupported':'')+(stats.duplicates?' · '+stats.duplicates+' duplicates':''));if(mode==='settings')focus(el('settingsBack'));}
function drawSettings(){syncLabel();options();el('profiles').hidden=settingsFrom==='source';el('groupNames').value=core.groups();el('profileName').value=core.profile(core.slot);drawAccount();var list=el('providerList');list.textContent='';media.providers().forEach(function(p,i){var b=document.createElement('button');b.textContent=(p.account?'Account: ':'Remove ')+p.name;if(p.account){b.disabled=true;}b.onclick=function(){media.remove(i);drawSettings();focus(el('providerURL'));};list.appendChild(b);});el('qualityPref').textContent='Quality: '+media.pref('quality');el('audioPref').textContent='Audio: '+media.pref('audio');el('captionPref').textContent='Subtitles: '+media.pref('captions');el('seekPref').textContent='Seek step: '+seekStep()+' seconds';seekLabels();}
function openSettings(from){settings.scrollTop=0;if(window.StremoninoStopCheck)window.StremoninoStopCheck();settingsFrom=from;if(from==='source'){chain=false;if(resolveCancel)resolveCancel();source.hidden=true;}else app.hidden=true;mode='settings';settings.hidden=false;el('demoOpen').hidden=from==='source';el('providerURL').value='';el('accountPassword').value='';el('configStatus').textContent='';el('historyStatus').textContent='';el('clearHistory').textContent='Clear watch progress';drawSettings();focus(el('settingsBack'));}
function closeSettings(){if(account.state().pairing){account.cancelPair();clearPairUI();el('accountStatus').textContent='Pairing cancelled.';}el('accountPassword').value='';el('accountEmail').value='';configGeneration++;el('addProvider').disabled=false;settings.hidden=true;if(settingsFrom==='source'){showSources();focus(el('sourceSettings'));}else{mode='';app.hidden=false;historyChanged();window.StremoninoApp.refocus();}}
function demoOpen(){if(mode!=='settings'||settingsFrom==='source')return;settings.hidden=true;app.hidden=false;mode='';var d=media.demoContext(1);open(d,el('settingsOpen'),null);}
el('providerTab').onclick=function(){sourceTabs('provider');};
el('directTab').onclick=function(){sourceTabs('direct');focus(el('directMedia'));};
el('testTab').onclick=function(){sourceTabs('test');focus(el('testSources').querySelector('button'));};
el('sourceSettings').onclick=function(){openSettings('source');};
el('who').onclick=function(){openSettings('home');};el('settingsOpen').onclick=function(){openSettings('home');};el('settingsBack').onclick=closeSettings;el('demoOpen').onclick=demoOpen;
el('prevStreams').onclick=function(){if(providerPage>0){providerPage--;drawProvider();focus(el('providerStreams').querySelector('button'));}};
el('nextStreams').onclick=function(){if((providerPage+1)*6<filteredItems.length){providerPage++;drawProvider();focus(el('providerStreams').querySelector('button'));}};
el('externalChoice').onclick=function(){subtitleChoice=subtitleChoice+1>=providerSubs.length?-2:subtitleChoice+1;drawProvider();focus(el('externalChoice'));};
el('providerFilter').onclick=function(){var options=[''];providerItems.forEach(function(i){if(options.indexOf(i.provider)<0)options.push(i.provider);});filterProvider=options[(options.indexOf(filterProvider)+1)%options.length];providerPage=0;drawProvider();};el('playFirst').onclick=function(){providerPage=0;drawProvider();var b=el('providerStreams').querySelector('button');if(b)b.click();};el('sourceSort').onclick=function(){media.cycle('quality');providerItems=media.order(originalItems);providerPage=0;drawProvider();};el('seekPref').onclick=function(){media.cycle('seek');drawSettings();};el('retryStreams').onclick=refreshProviders;el('qualityFilter').onclick=function(){var options=[0,720,1080,2160];filterQuality=options[(options.indexOf(filterQuality)+1)%options.length];this.textContent='Quality: '+(filterQuality?filterQuality+'p':'All');providerPage=0;drawProvider();};
el('accountQR').onclick=function(){el('accountStatus').textContent='Requesting a QR code from Stremio…';clearPairUI();account.pair(function(url,code){window.StremoninoQR(el('pairCanvas'),url);el('pairCode').textContent='Link code: '+code;el('accountStatus').textContent='Waiting for approval on your phone…';},accountResult);drawAccount();focus(el('pairCancel'));};
el('pairCancel').onclick=function(){account.cancelPair();clearPairUI();drawAccount();el('accountStatus').textContent='Pairing cancelled.';focus(el('accountQR'));};
el('accountForm').onsubmit=function(e){e.preventDefault();var email=el('accountEmail').value.trim(),password=el('accountPassword').value;if(!email||!password)return;el('accountPassword').value='';el('accountEmail').value='';el('accountLogin').disabled=true;el('accountStatus').textContent='Signing in and fetching installed add-ons…';account.login(email,password,accountResult);};
el('rememberTV').onclick=function(){var on=!account.state().remembered;if(on&&this.textContent!=='Confirm remember TV'){this.textContent='Confirm remember TV';el('accountStatus').textContent='Only enable on a trusted TV. The session key will be saved for up to 7 days.';return;}var ok=account.remember(on);drawAccount();el('accountStatus').textContent=ok?(on?'TV remembered for 7 days.':'Remembered session removed.'):'Could not save the session.';};
el('accountRefresh').onclick=function(){el('accountStatus').textContent='Refreshing installed add-ons…';el('accountRefresh').disabled=true;account.refresh(accountResult);};
el('accountDisconnect').onclick=function(){autoSync=false;keepSync();el('syncResult').textContent='';account.disconnect();providerItems=[];providerSubs=[];originalItems=[];filteredItems=[];previous=null;attempts=[];el('providerStreams').textContent='';drawSettings();el('accountStatus').textContent='Disconnected. Session cleared locally.';focus(el('accountEmail'));};
el('providerForm').onsubmit=function(e){e.preventDefault();var token=++configGeneration;el('addProvider').disabled=true;el('configStatus').textContent='Connecting…';media.add(el('providerURL').value,function(err){if(token!==configGeneration||mode!=='settings')return;el('addProvider').disabled=false;el('configStatus').textContent=err||'Provider connected for this session.';if(!err){el('providerURL').value='';drawSettings();}});};
['quality','audio','caption'].forEach(function(k){el(k+'Pref').onclick=function(){media.cycle(k==='caption'?'captions':k);drawSettings();};});
el('resetLayout').onclick=function(){if(this.textContent!=='Confirm reset layout'){this.textContent='Confirm reset layout';return;}if(window.StremoninoResetLayout)window.StremoninoResetLayout();this.textContent='Reset catalogue layout';el('historyStatus').textContent='Catalogue layout reset on this TV.';};
el('clearHistory').onclick=function(){if(el('clearHistory').textContent!=='Confirm clear'){el('clearHistory').textContent='Confirm clear';el('historyStatus').textContent='Press again to remove local watch progress.';return;}media.clear();historyChanged();el('clearHistory').textContent='Clear watch progress';el('historyStatus').textContent='Watch progress cleared.';};
function exitFullscreen(){
 clearTimeout(hideTimer);theater=false;screen.className='player-screen';el('playerFullscreen').textContent='Fullscreen';
 try{if(document.fullscreenElement&&document.exitFullscreen){var p=document.exitFullscreen();if(p&&p.catch)p.catch(function(){});}else if(document.webkitFullscreenElement&&document.webkitExitFullscreen)document.webkitExitFullscreen();else if(document.mozFullScreenElement&&document.mozCancelFullScreen)document.mozCancelFullScreen();}catch(e){}
}
function backToSources(){attempts=[];
 if(mode!=='player')return;
 checkpoint(false);syncExit();mode='switching';exitFullscreen();clearMedia();screen.hidden=true;source.hidden=false;mode='source';el('directMedia').value='';el('directCaptions').value='';if(Object.keys(failed).length&&sourceTab==='provider'){drawProvider();focus(el('providerStreams').querySelector('button')||el('sourceBack'));}else focus(sourceFocus||el('sourceBack'));
}
function closeSources(){if(mode!=='source')return;chain=false;attempts=[];previous=null;providerItems=[];originalItems=[];filteredItems=[];providerSubs=[];failed=Object.create(null);el('providerStreams').textContent='';if(resolveCancel)resolveCancel();source.hidden=true;if(returnLayer)returnLayer.hidden=false;mode='';var focusKey=returnFocus&&returnFocus.getAttribute('data-history');historyChanged();if(focusKey){Array.prototype.forEach.call(document.querySelectorAll('[data-history]'),function(b){if(b.getAttribute('data-history')===focusKey)returnFocus=b;});}el('directMedia').value='';el('directCaptions').value='';el('sourceStatus').textContent='';focus(document.body.contains(returnFocus)?returnFocus:el('settingsOpen'));if(document.activeElement===document.body&&window.StremoninoApp)window.StremoninoApp.refocus();returnFocus=null;sourceFocus=null;ctx=null;nextContext=null;}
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
el('seekBack').onclick=function(){seek(-seekStep());};el('seekForward').onclick=function(){seek(seekStep());};el('playerRestart').onclick=function(){resumeGuard=0;seekTo(0);safePlay();};
el('playerAudio').onclick=function(){var a=tracks('audioTracks');if(!a||a.length<2)return;try{var index=-1,i;for(i=0;i<a.length;i++)if(a[i].enabled){index=i;break;}var next=(index+1)%a.length;for(i=0;i<a.length;i++)a[i].enabled=i===next;updateTracks();}catch(e){message('Audio switching is not supported by this browser.');}};
el('playerCC').onclick=function(){var t=tracks('textTracks');if(!t||!t.length)return;ccIndex=ccIndex+1>=t.length?-1:ccIndex+1;ccWanted=ccIndex>=0;applyCaptions();updateTracks();};
el('playerFullscreen').onclick=fullscreen;
el('playerNext').onclick=function(){if(!ctx||!ctx.next)return;checkpoint(false);syncExit();var next=ctx.demo&&ctx.next?media.demoContext(ctx.next):nextContext&&nextContext();if(!next)return;previous=active&&active.provider?{provider:active.provider,group:active.group,quality:active.quality}:null;chain=!!previous&&core.get('binge')==='Auto'&&(!ctx.nextReleased||ctx.nextReleased<=window.StremoninoCalendar.today());mode='switching';exitFullscreen();clearMedia();screen.hidden=true;ctx=next;if(ctx.demo)nextContext=null;showSources();};
video.addEventListener('loadedmetadata',function(){if(mode!=='player')return;update();updateTracks();info();if(resumeAt>0){var at=resumeAt;resumeAt=0;seekTo(at);}});
video.addEventListener('canplay',function(){if(mode!=='player')return;clearTimeout(startTimer);if(video.paused&&el('playerMessage').textContent.indexOf('does not support seeking')<0)message('Ready · press Play');updateTracks();info();update();});
video.addEventListener('playing',function(){if(mode!=='player')return;clearTimeout(startTimer);attempts=[];playedHere=playedHere||Date.now();if(ctx&&!ctx.demo&&!active.test&&ctx.type==='series'&&core.get('follow')==='On playback'&&!window.StremoninoCalendar.has(ctx.metaId))window.StremoninoCalendar.toggle({id:ctx.metaId,name:ctx.title,type:'series'});message('');update();updateTracks();info();revealControls();});
video.addEventListener('pause',function(){if(mode!=='player')return;checkpoint(false);update();revealControls();});
video.addEventListener('waiting',function(){if(mode==='player'&&!hasError)message('Buffering…');});
video.addEventListener('stalled',function(){if(mode==='player'&&!hasError&&video.readyState<3)message('Waiting for data…');});
video.addEventListener('seeking',function(){if(mode==='player')message('Seeking…');});
video.addEventListener('seeked',function(){if(mode==='player'){var missed=seekTarget!==null&&Math.abs(video.currentTime-seekTarget)>2;seekTarget=null;clearTimeout(seekTimer);message(missed?'This source does not support seeking to that position yet.':video.paused?'Paused':'');update();}});
video.addEventListener('ended',function(){if(mode==='player'){checkpoint(true);message('Playback ended · Play to replay');update();revealControls();offer();}});
video.addEventListener('timeupdate',function(){if(mode==='player'){update();if(Math.abs(video.currentTime-lastSaved)>=5)checkpoint(false);}});
video.addEventListener('error',function(){if(mode!=='player'||!video.error)return;clearTimeout(startTimer);if(active&&active.provider)failed[active.url]=true;if(fallback())return;hasError=true;var errors={1:'Playback aborted',2:'Network error',3:'Decode error',4:'Unsupported source'};message((errors[video.error.code]||'Playback error')+'. Press Play to retry or Back to choose another source.');update();info();revealControls();});
['audioTracks','textTracks'].forEach(function(kind){var list=tracks(kind);if(list&&list.addEventListener){['addtrack','removetrack','change'].forEach(function(event){list.addEventListener(event,function(){if(mode==='player'){updateTracks();info();}});});}});
function move(k){
 var root=mode==='source'?source:mode==='settings'?settings:screen,items=Array.prototype.filter.call(root.querySelectorAll('button,input'),function(b){return !b.disabled&&b.getClientRects().length&&window.getComputedStyle(b).visibility!=='hidden';});
 var f=document.activeElement;if(items.indexOf(f)<0){focus(items[0]);return;}var r=f.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,best=null,score=Infinity;
 items.forEach(function(b){if(b===f)return;var a=b.getBoundingClientRect(),dx=a.left+a.width/2-cx,dy=a.top+a.height/2-cy,along=k===37?-dx:k===39?dx:k===38?-dy:dy,cross=k===37||k===39?Math.abs(dy):Math.abs(dx);if(along>2&&along+cross*4<score){score=along+cross*4;best=b;}});focus(best);
}
document.addEventListener('keydown',function(e){
 if(!mode||mode==='switching'||e.defaultPrevented)return;var k=e.keyCode||e.which,typing=document.activeElement&&document.activeElement.tagName==='INPUT';
 if(typing&&(k===37||k===39||k===8||k===13))return;
 if(mode==='player'&&theater&&screen.classList.contains('controls-hidden')&&(k>=37&&k<=40||k===13)){e.preventDefault();revealControls();focus(el('playerToggle'));return;}
 if(k>=37&&k<=40){e.preventDefault();revealControls();move(k);}
 else if(k===27||k===461||k===10009||k===8){e.preventDefault();if(mode==='player'){if(theater){exitFullscreen();focus(el('playerFullscreen'));}else backToSources();}else if(mode==='settings')closeSettings();else closeSources();}
 else if(mode==='player'){if(k===179||k===10252){e.preventDefault();el('playerToggle').click();}else if(k===415){e.preventDefault();safePlay();}else if(k===19){e.preventDefault();video.pause();}else if(k===412){e.preventDefault();seek(-seekStep());}else if(k===417){e.preventDefault();seek(seekStep());}else if(k===413){e.preventDefault();video.pause();if(isFinite(video.duration))try{video.currentTime=0;}catch(err){}}}
});
screen.addEventListener('mousemove',revealControls);screen.addEventListener('click',revealControls);
document.addEventListener('fullscreenchange',function(){if(theater&&!document.fullscreenElement){exitFullscreen();focus(el('playerFullscreen'));}});
window.addEventListener('pagehide',function(){if(mode==='player')checkpoint(false);});
window.StremoninoPlayer={open:open,isOpen:function(){return mode!=='';}};seekLabels();setTimeout(function(){if(account.restore(accountResult)){el('accountStatus').textContent='Restoring remembered TV session…';drawAccount();}},0);
}());
