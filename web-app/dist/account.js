(function(){
'use strict';
// No proxy, third-party scripts or logging. Optional trusted-device session storage; passwords never stored.
var API='https://api.strem.io/api/', key='', pending=null, generation=0, stats=null, pairing=false, pollTimer=null, libraryBusy=false, rememberKey='stremonino-web-trusted-session-v1'+(window.StremoninoSuffix||''), rememberDays=7;
function request(method,body,done){
 var x=new XMLHttpRequest(),finished=false;
 function end(err,result){if(finished)return;finished=true;done(err,result);}
 try{x.open('POST',API+method,true);x.timeout=18000;x.setRequestHeader('Content-Type','application/json');
 x.onload=function(){var d;try{if(x.responseText.length>16000000)return end('Response too large.');d=JSON.parse(x.responseText);}catch(e){return end('Invalid response from Stremio.');}
 if(x.status===401||x.status===403||d.error)return end(method==='login'?'Sign-in rejected by Stremio. Check the email/password.':'Stremio rejected the request. Try again, or sign in again.');
 if(x.status<200||x.status>=300||!Object.prototype.hasOwnProperty.call(d,'result'))return end('Stremio API error ('+x.status+').');
 end(null,d.result);};
 x.onerror=function(){end('Cannot reach Stremio from this browser (network/CORS).');};x.ontimeout=function(){end('Stremio did not respond. Please retry.');};x.send(JSON.stringify(body));}
 catch(e){end('Stremio request unavailable.');}return x;
}
function fetchAddons(token,done){
 pending=request('addonCollectionGet',{type:'AddonCollectionGet',authKey:key,update:false},function(err,result){
 if(token!==generation)return;pending=null;
 if(err)return done(err);
 var addons=Array.isArray(result)?result:result&&result.addons;
 if(!Array.isArray(addons))return done('Stremio returned an unexpected add-on collection.');
 stats=window.StremoninoMedia.syncAccountAddons(addons);done(null,stats);
 if(window.StremoninoCatalogue){window.StremoninoCatalogue.setAddons(addons);loadLibrary(token,function(){});}
 });
}
// Every record on the account: titles, and the hidden ones that hold the Basket. Read only.
function loadLibrary(token,done){request('datastoreGet',{authKey:key,collection:'libraryItem',ids:[],all:true},function(error,records){
 if(token!==generation)return;var ok=!error&&Array.isArray(records);
 if(window.StremoninoQueue)window.StremoninoQueue.set(ok?records:null);if(ok&&window.StremoninoBasket)window.StremoninoBasket.loaded();
 window.StremoninoCatalogue.setLibrary(records,error);done(ok?null:error||'Unexpected answer from Stremio.');});}
/** The latest library, without fetching the add-ons again. A failure leaves what's already shown. */
function pull(done){
 if(!key||pending||pairing||libraryBusy)return done('Account is busy.');var token=generation;
 libraryBusy=true;request('datastoreGet',{authKey:key,collection:'libraryItem',ids:[],all:true},function(error,records){if(token!==generation)return;libraryBusy=false;if(error||!Array.isArray(records))return done(error||'Unexpected answer from Stremio.');window.StremoninoQueue.set(records);window.StremoninoCatalogue.setLibrary(records,null);done(null);});
}
function forget(){try{localStorage.removeItem(rememberKey);}catch(e){}}
function remembered(){try{var v=JSON.parse(localStorage.getItem(rememberKey)||'null');if(v&&typeof v.key==='string'&&v.key&&v.expires>Date.now())return v;forget();}catch(e){}return null;}
function remember(on){if(!on){forget();return true;}if(!key)return false;try{localStorage.setItem(rememberKey,JSON.stringify({key:key,expires:Date.now()+rememberDays*86400000}));return true;}catch(e){return false;}}
/** Staying signed in: the 7 days start again each time the app opens. */
function restore(done){var v=remembered();if(!v||key||pending)return false;key=v.key;fetchAddons(++generation,function(err,stats){if(!err)remember(true);if(err){disconnect();if(!/rejected/.test(err))try{localStorage.setItem(rememberKey,JSON.stringify(v));}catch(e){}}done(err,stats);});return true;}
function disconnect(){forget();libraryBusy=false;generation++;pairing=false;clearTimeout(pollTimer);pollTimer=null;var x=pending;pending=null;if(x)try{x.abort();}catch(e){}key='';stats=null;window.StremoninoMedia.clearAccountAddons();if(window.StremoninoCatalogue)window.StremoninoCatalogue.clear();}
function login(email,password,done){
 disconnect();var token=generation;
 pending=request('login',{type:'Login',email:email,password:password},function(err,result){
 if(token!==generation)return;pending=null;if(err)return done(err);
 if(!result||typeof result.authKey!=='string'||!result.authKey)return done('Stremio did not return a session key.');
 key=result.authKey;fetchAddons(token,done);
 });}
// Official link endpoints; all requests leave the TV directly and no key enters the QR.
var LINK='https://link.stremio.com/api/v2/';
function linkRequest(path,done){
 var x=new XMLHttpRequest(),finished=false;
 function end(err,result,status){if(finished)return;finished=true;done(err,result,status);}
 try{x.open('GET',LINK+path,true);x.timeout=12000;
 x.onload=function(){var d;try{if(x.responseText.length>100000)return end('Invalid pairing response.',null,x.status);d=JSON.parse(x.responseText);}catch(e){return end('Invalid pairing response.',null,x.status);}
 if(x.status>=200&&x.status<300)return end(null,d,x.status);end('Stremio link service returned HTTP '+x.status+'.',null,x.status);};
 x.onerror=function(){end('Cannot reach Stremio link service (network/CORS).');};x.ontimeout=function(){end('Stremio link service timed out.');};x.send();}
 catch(e){end('Stremio link request unavailable.');}return x;
}
function cancelPair(){if(!pairing)return;generation++;pairing=false;clearTimeout(pollTimer);pollTimer=null;var x=pending;pending=null;if(x)try{x.abort();}catch(e){}}
function pair(show,done){
 disconnect();pairing=true;var token=generation,deadline=Date.now()+270000,failures=0;
 function finish(err){if(token!==generation)return;pairing=false;pending=null;clearTimeout(pollTimer);pollTimer=null;done(err);}
 function poll(code){if(token!==generation||!pairing)return;if(Date.now()>=deadline)return finish('QR code expired. Generate a new one.');
 pending=linkRequest('read?type=Read&code='+encodeURIComponent(code),function(err,d,status){
 if(token!==generation||!pairing)return;pending=null;if(Date.now()>=deadline)return finish('QR code expired. Generate a new one.');
 var result=d&&(d.result||d);if(result&&typeof result.authKey==='string'&&result.authKey){pairing=false;key=result.authKey;clearTimeout(pollTimer);pollTimer=null;fetchAddons(token,done);return;}
 if(status===429)return finish('Stremio is limiting requests. Please wait before generating another code.');
 if(err&&status!==404&&status!==410){if(++failures>=3)return finish(err);}else failures=0;
 if(status===410)return finish('QR code expired. Generate a new one.');
 pollTimer=setTimeout(function(){poll(code);},3000);
 });}
 pending=linkRequest('create?type=Create',function(err,d){
 if(token!==generation||!pairing)return;pending=null;if(err)return finish(err);
 var data=d&&(d.result||d),code=data&&String(data.code||''),url=data&&data.link;
 if(!/^[A-Za-z0-9_-]{3,128}$/.test(code)||typeof url!=='string'||url.length>500||!/^https:\/\/(?:link\.|www\.|web\.)?stremio\.com(?:\/|[?#]|$)/i.test(url)||/[^\x20-\x7e]/.test(url))return finish('Stremio returned an unexpected pairing link.');
 try{show(url,code);}catch(e){return finish('Could not draw the QR code. Use email/password.');}
 pollTimer=setTimeout(function(){poll(code);},3000);
 });
}
function libraryChange(ctx,action,value,done){
 if(!key||!stats||!window.StremoninoWatch)return done('Connect your Stremio account first.');
 if(libraryBusy||pending||pairing)return done('Account is busy. Try again.');
 if(window.StremoninoCatalogue.libraryState()!=='ready')return done('Wait for the account library to finish loading, or refresh it.');
 if(!window.StremoninoCatalogue.validId(ctx.metaId))return done('Invalid title ID.');
 var token=generation,auth=key;libraryBusy=true;
 function finish(err,r){if(token!==generation)return;libraryBusy=false;done(err,r);}
 request('datastoreGet',{authKey:auth,collection:'libraryItem',ids:[ctx.metaId],all:false},function(err,items){if(token!==generation)return;if(err||!Array.isArray(items)||items.length>1||items.some(function(r){return !r||r._id!==ctx.metaId;}))return finish(err||'Unexpected account record. Nothing changed.');var change;try{change=window.StremoninoWatch.change(items[0]||null,ctx,action,value);}catch(e){return finish(e.message||'Cannot safely update this title.');}
 request('datastorePut',{authKey:auth,collection:'libraryItem',changes:[change]},function(error){if(token!==generation)return;if(error)return finish('Account update not confirmed. Refresh before retrying.');window.StremoninoCatalogue.updateRecord(change);finish(null,change);});});
}
/**
 * One change to the Basket ([op], see changes.js): reads those records from the account as they are
 * now, changes them, and sends them back. Changes go one at a time, in the order they were made.
 */
var edits=[],editing=false;
function edit(op,title,value,done){
 if(!key||!window.StremoninoQueue.ready())return done('Sign in, and let your Basket load, first.');
 edits.push({op:op,title:title,value:value,done:done,token:generation,until:Date.now()+20000});nextEdit();
}
function nextEdit(){
 if(editing||!edits.length)return;var e=edits[0],queue=window.StremoninoQueue,auth=key;
 function end(err,recs){editing=false;edits.shift();e.done(err||null,recs);nextEdit();}
 if(e.token!==generation||!key){end('Signed out before it was saved.');return;}
 if(libraryBusy||pending){if(Date.now()>e.until){end('Your account is busy. Try again.');return;}editing=true;setTimeout(function(){editing=false;nextEdit();},200);return;}
 editing=true;libraryBusy=true;var ids;
 function finish(err,recs){if(e.token!==generation){editing=false;edits=[];e.done('Signed out before it was saved.');return;}libraryBusy=false;end(err,recs);}
 try{ids=window.StremoninoChanges.ids(e.op,e.title,e.value);}catch(x){finish(x.message);return;}
 request('datastoreGet',{authKey:auth,collection:'libraryItem',ids:ids,all:false},function(err,items){
  if(e.token!==generation)return finish();if(err||!Array.isArray(items))return finish(err||'Unexpected answer from Stremio. Nothing was changed.');
  var by=Object.create(null),out;
  try{items.forEach(function(r){if(!r||ids.indexOf(r._id)<0)throw Error('Unexpected answer from Stremio. Nothing was changed.');by[r._id]=r;});
  // The account had this list a moment ago: never start it again from nothing.
  ids.forEach(function(id){if(!by[id]&&queue.known(id))throw Error('Your account didn\'t send that list. Nothing was changed.');});
  out=window.StremoninoChanges.make(e.op,e.title,e.value,by,Date.now());}catch(x){return finish(x.message||'Nothing was changed.');}
  if(!out.length){queue.absorb(items);return finish(null,items);}
  request('datastorePut',{authKey:auth,collection:'libraryItem',changes:out},function(error){
   if(e.token!==generation)return finish();if(error)return finish('Not saved: '+error);
   queue.absorb(items);queue.absorb(out);out.forEach(function(r){if(r._id===e.title.id)window.StremoninoCatalogue.updateRecord(r);});finish(null,out);});
 });
}
function refresh(done){if(!key)return done('Sign in first.');if(pending||pairing||libraryBusy)return done('Already connecting.');fetchAddons(++generation,done);}
window.StremoninoAccount={login:login,pair:pair,cancelPair:cancelPair,refresh:refresh,pull:pull,disconnect:disconnect,restore:restore,remember:remember,libraryChange:libraryChange,edit:edit,state:function(){return {connected:!!key,busy:!!pending||pairing||libraryBusy,pairing:pairing,remembered:!!remembered(),stats:stats};}};
}());
