(function(){
'use strict';
// No storage, proxy, third-party scripts or logging. Credentials are posted only to Stremio.
var API='https://api.strem.io/api/', key='', pending=null, generation=0, stats=null, pairing=false, pollTimer=null;
function request(method,body,done){
 var x=new XMLHttpRequest(),finished=false;
 function end(err,result){if(finished)return;finished=true;done(err,result);}
 try{x.open('POST',API+method,true);x.timeout=18000;x.setRequestHeader('Content-Type','application/json');
 x.onload=function(){var d;try{if(x.responseText.length>4000000)return end('Response too large.');d=JSON.parse(x.responseText);}catch(e){return end('Invalid response from Stremio.');}
 if(x.status===401||x.status===403||d.error)return end(method==='login'?'Sign-in rejected by Stremio. Check the email/password.':'Stremio rejected the add-on request. Sign in again.');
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
 if(window.StremoninoCatalogue){window.StremoninoCatalogue.setAddons(addons);request('datastoreGet',{authKey:key,collection:'libraryItem',ids:[],all:true},function(error,records){if(token===generation)window.StremoninoCatalogue.setLibrary(records,error);});}
 });
}
function disconnect(){generation++;pairing=false;clearTimeout(pollTimer);pollTimer=null;var x=pending;pending=null;if(x)try{x.abort();}catch(e){}key='';stats=null;window.StremoninoMedia.clearAccountAddons();if(window.StremoninoCatalogue)window.StremoninoCatalogue.clear();}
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
function refresh(done){if(!key)return done('Sign in first.');if(pending||pairing)return done('Already connecting.');fetchAddons(++generation,done);}
window.StremoninoAccount={login:login,pair:pair,cancelPair:cancelPair,refresh:refresh,disconnect:disconnect,state:function(){return {connected:!!key,busy:!!pending||pairing,pairing:pairing,stats:stats};}};
}());
