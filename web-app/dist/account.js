(function(){
'use strict';
// No storage, proxy, third-party scripts or logging. Credentials are posted only to Stremio.
var API='https://api.strem.io/api/', key='', pending=null, generation=0, stats=null;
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
 });
}
function disconnect(){generation++;var x=pending;pending=null;if(x)try{x.abort();}catch(e){}key='';stats=null;window.StremoninoMedia.clearAccountAddons();}
function login(email,password,done){
 disconnect();var token=generation;
 pending=request('login',{type:'Login',email:email,password:password},function(err,result){
 if(token!==generation)return;pending=null;if(err)return done(err);
 if(!result||typeof result.authKey!=='string'||!result.authKey)return done('Stremio did not return a session key.');
 key=result.authKey;fetchAddons(token,done);
 });}
function refresh(done){if(!key)return done('Sign in first.');if(pending)return done('Already connecting.');fetchAddons(++generation,done);}
window.StremoninoAccount={login:login,refresh:refresh,disconnect:disconnect,state:function(){return {connected:!!key,busy:!!pending,stats:stats};}};
}());
