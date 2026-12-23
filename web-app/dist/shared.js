(function(){
'use strict';
// Lists shared with other people (SharedLists.kt): on Stremonino's small list service, where a member is a display
// name and a private token. Which lists you're in is a record on your own account. Each list as last read is kept
// here while the app is open.
var BASE='https://stremonino-lists.stremonino.workers.dev',queue=window.StremoninoQueue,views=Object.create(null),readAt=0,stamp=0;
function account(){return window.StremoninoAccount;}
function mine(){return queue.memberships();}
function of(list){return mine().filter(function(m){return m.list===list;})[0]||null;}
function call(method,path,body,token,done,again){
 var x=new XMLHttpRequest(),over=false;
 function end(err,o,gone){if(over)return;over=true;done(err,o,gone);}
 try{x.open(method,BASE+path,true);x.timeout=20000;if(token)x.setRequestHeader('Authorization','Bearer '+token);if(body)x.setRequestHeader('Content-Type','application/json');
  x.onload=function(){var o=null;try{o=JSON.parse(x.responseText);}catch(e){}if(x.status>=500&&!again){over=true;setTimeout(function(){call(method,path,body,token,done,true);},1500);return;}
   if(x.status>=400)return end(o&&typeof o.error==='string'&&o.error||'The list service answered '+x.status,null,x.status===403||x.status===404);if(!o)return end('The list service gave an odd answer');end(null,o);};
  x.onerror=function(){end('Couldn\'t reach the list service');};x.ontimeout=function(){end('The list service took too long');};x.send(body?JSON.stringify(body):null);}catch(e){end('Couldn\'t reach the list service');}
}
function str(v,n){return typeof v==='string'?v.slice(0,n||120):'';}
function parse(o){
 var a=Array.isArray(o.items)?o.items:[],v={id:str(o.id),name:str(o.name,40),code:str(o.code,12),owner:str(o.owner),me:str(o.me),members:(Array.isArray(o.members)?o.members:[]).map(function(p){return {id:str(p.id),name:str(p.name,40)};})};
 v.items=a.filter(function(i){return i&&/^[A-Za-z0-9][A-Za-z0-9._:~-]{0,199}$/.test(i.title||'');}).map(function(i){return {title:i.title,type:i.type==='series'?'series':'movie',name:str(i.name)||i.title,year:str(i.year,10),by:str(i.by),byName:str(i.byName,40),added:Number(i.added)||0,watched:Number(i.watched)||0,votes:Number(i.votes)||0,voters:(Array.isArray(i.voters)?i.voters:[]).map(function(x){return str(x,40);}),mine:i.mine===true};});
 v.toWatch=v.items.filter(function(i){return !i.watched;}).sort(function(p,q){return q.votes-p.votes||p.added-q.added;});v.together=v.items.filter(function(i){return i.watched;}).sort(function(p,q){return q.watched-p.watched;});v.isOwner=!!v.me&&v.owner===v.me;return v;
}
function keep(m,done){account().edit('sharedKeep',{id:'settings',type:'movie',name:'Settings'},m,done||function(){});}
function forget(list,done){delete views[list];stamp++;account().edit('sharedForget',{id:'settings',type:'movie',name:'Settings'},{list:list},done||function(){});}
/** What came back is kept; [done](what went wrong, or null). */
function run(m,method,path,body,done){
 call(method,'/lists/'+encodeURIComponent(m.list)+path,body,m.token,function(err,o,gone){
  if(err){if(gone&&method==='GET')forget(m.list);return done(err);}
  if(o.id){views[m.list]=parse(o);stamp++;var n=views[m.list].name;if(n&&n!==m.name)keep({list:m.list,member:m.member,token:m.token,name:n,me:m.me});}done(null);});
}
function path(kind,id){return '/'+kind+'/'+encodeURIComponent(id);}
/** Every list again, no more than every five minutes unless [now]; [done] after each. */
function refresh(now,done){if(!account().state().connected||!queue.ready()||Date.now()-readAt<(now?5000:300000))return;readAt=Date.now();mine().forEach(function(m){run(m,'GET','',null,function(e){done(e);});});}
function enter(where,body,name,done){call('POST',where,body,'',function(err,o){if(err)return done(err);if(!o.list||!o.token)return done('The list service gave an odd answer');var m={list:str(o.list),member:str(o.member),token:str(o.token,200),name:str(o.name,40)||name,me:body.me};keep(m,function(e){if(e)return done(e);run(m,'GET','',null,function(){done(null,m);});});});}
window.StremoninoShared={stamp:function(){return stamp;},mine:mine,of:of,view:function(l){return views[l]||null;},refresh:refresh,parse:parse,
 make:function(name,me,done){enter('/lists',{name:name.slice(0,40),me:me.slice(0,30)},name.slice(0,40),done);},join:function(code,me,done){enter('/join',{code:code,me:me.slice(0,30)},'',done);},
 add:function(m,t,done){run(m,'POST','/items',{title:t.id,type:t.type,name:t.name,year:t.year},done);},remove:function(m,id,done){run(m,'DELETE',path('items',id),null,done);},
 vote:function(m,id,done){run(m,'POST',path('votes',id),{},done);},watched:function(m,id,done){run(m,'POST',path('watched',id),{},done);},
 rename:function(m,n,done){run(m,'POST','/name',{name:n},done);},newCode:function(m,done){run(m,'POST','/code',{},done);},removeMember:function(m,p,done){run(m,'DELETE',path('members',p),null,done);},
 leave:function(m,owner,done){call(owner?'DELETE':'POST','/lists/'+encodeURIComponent(m.list)+(owner?'':'/leave'),owner?null:{},m.token,function(e,o,gone){if(e&&!gone)return done(e);forget(m.list,done);});},
 canRemove:function(v,i){return v.isOwner||i.by===v.me;}};
}());
