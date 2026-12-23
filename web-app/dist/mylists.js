(function(){
'use strict';
// Making, arranging and sharing your lists: panels at the side, opened from the Basket and a title's Lists button.
var core=window.StremoninoCore,queue=window.StremoninoQueue,shared=window.StremoninoShared,ask=window.StremoninoAsk.ask,ME={id:'settings',type:'movie',name:'Settings'};
function ui(){return window.StremoninoTitle;}
function app(){return window.StremoninoApp;}
function say(t){ui().say(t);}
function redraw(){window.StremoninoCatalogueChanged();}
function many(n,w){return n+' '+w+(n===1?'':'s');}
/** One change to your lists, then [then]. */
function edit(op,t,value,said,then){say('Saving…');window.StremoninoAccount.edit(op,t||ME,value,function(err){say(err||said);redraw();if(!err&&then)then();});}
function lists(){return queue.lists();}
function one(id){return lists().filter(function(l){return l.id===id;})[0]||null;}
function make(first,then){
 ask({title:'New list',value:'',most:40,ok:'Make it'},function(n){n=n.trim();if(!n)return;var id=Date.now().toString(36);
  edit('listMake',null,{id:id,name:n},'Made '+n,function(){if(first)edit('list',first,{list:id,on:true},'Added to '+n,then);else if(then)then();});});
}
function placing(key,back){
 var o=queue.listOrder(),i=o.keys.indexOf(key),off=o.hidden.indexOf(key)>=0,a=[];function shift(by){return function(){edit('listPlace',null,{key:key,by:by,keys:o.keys},'Moved '+(by<0?'up':'down'),back);};}
 if(i>0)a.push({label:'Move up in the Basket',go:shift(-1)});if(i>=0&&i<o.keys.length-1)a.push({label:'Move down in the Basket',go:shift(1)});
 a.push({label:off?'Show in the Basket':'Hide from the Basket',go:function(){edit('listPlace',null,{key:key,hide:!off,keys:o.keys},off?'Shown in the Basket':'Hidden from the Basket',back);}});return a;
}
/** What can be done with one of your lists. */
function options(id,back){
 var l=one(id);if(!l)return;function again(){options(id,back);}
 ui().panel(l.name,[many(l.titles.length,'title'),l.hours].filter(Boolean).join(' · '),[
  {label:'Rename',go:function(){ask({title:'Rename '+l.name,value:l.name,most:40,ok:'Save'},function(n){if(n.trim())edit('listChange',null,{id:id,name:n.trim(),from:l.from,to:l.to},'Renamed',again);});}},
  {label:'Hours: '+(l.hours||'none'),go:function(){hours(id,back);}}].concat(l.titles.length?[{label:'Take off or move titles',go:function(){titles(id,back);}}]:[],placing('p:'+id,again),
  [{label:'Delete this list',go:function(){sure('Delete '+l.name+'?','The list goes from every device. The films and shows stay where else you have them.','Yes, delete it',function(){edit('listDelete',null,{id:id},'Deleted '+l.name);},again);}}]),back);
}
function sure(title,line,yes,go,no){ui().panel(title,line,[{label:'No, keep it',main:true,go:no},{label:yes,go:go}]);}
function clock(h){return h===0||h===24?'midnight':h===12?'noon':h<12?h+'am':(h-12)+'pm';}
function hours(id,back){
 var l=one(id);if(!l)return;function save(a,b){edit('listChange',null,{id:id,name:l.name,from:a,to:b},'Saved',function(){hours(id,back);});}
 function pick(title,go){var a=[];for(var h=0;h<24;h++)a.push((function(h){return {label:clock(h),go:function(){go(h);}};}(h)));ui().panel(title,'',a);}
 ui().panel('Hours · '+l.name,'Between these hours the list goes to the top of your Basket.',[{label:'From: '+(l.from>=0?clock(l.from):'not set'),go:function(){pick('From',function(h){save(h,l.to>=0&&l.to!==h?l.to:(h+3)%24);});}}].concat(l.from>=0?[{label:'Until: '+clock(l.to),go:function(){pick('Until',function(h){save(l.from,h);});}},{label:'No hours',go:function(){save(-1,-1);}}]:[],[{label:'Back',go:function(){options(id,back);}}]));
}
function titles(id,back){
 var l=one(id);if(!l)return;ui().panel(l.name,'Choose a title to move it or take it off.',l.titles.map(function(t){return {label:t.name,go:function(){place(id,t,back);}};}).concat([{label:'Back',go:function(){options(id,back);}}]));
}
function place(id,t,back){
 var l=one(id),i=-1;if(!l)return;l.titles.forEach(function(x,n){if(x.id===t.id)i=n;});if(i<0)return titles(id,back);function move(by){return function(){edit('listMove',null,{list:id,title:t.id,by:by},'Moved',function(){place(id,t,back);});};}
 ui().panel(t.name,(i+1)+' of '+l.titles.length+' on '+l.name,(i>0?[{label:'Move earlier',go:move(-1)}]:[]).concat(i<l.titles.length-1?[{label:'Move later',go:move(1)}]:[],i>1?[{label:'Move to the front',go:move(-i)}]:[],[{label:'Take off this list',go:function(){edit('list',{id:t.id,type:t.type==='series'?'series':'movie',name:t.name,year:t.year},{list:id,on:false},'Taken off '+l.name,function(){titles(id,back);});}},{label:'Back',go:function(){titles(id,back);}}]));
}
// ── Shared lists ───────────────────────────────────────────────────────
function myName(){var a=shared.mine(),n=core.profile(core.slot);return a.length?a[a.length-1].me:/^Profile \d$/.test(n)?'':n;}
function name(then){ask({title:'Your name on it',line:'The others see this.',value:myName(),most:30,ok:'Next'},function(n){if(n.trim())then(n.trim());});}
function entered(err,m){if(err)return say(err);say('You\'re in '+m.name);redraw();options2(m.list);}
function makeShared(){ask({title:'Name the shared list',value:'',most:40,ok:'Next'},function(n){if(n.trim())name(function(me){say('Making it…');shared.make(n.trim(),me,entered);});});}
function join(){ask({title:'The list\'s code',line:'6 letters and numbers, from whoever made it.',value:'',most:8,ok:'Next'},function(c){if(c.trim())name(function(me){say('Joining…');shared.join(c.trim(),me,entered);});});}
/** What can be done with a shared list. */
function options2(list,back){
 var m=shared.of(list),v=shared.view(list);if(!m)return;if(!v){say('Getting the list…');shared.refresh(true,function(e){if(e)say(e);else if(shared.view(list))options2(list,back);});return;}
 function again(){options2(list,back);}function did(said,to){return function(err){say(err||said);redraw();if(!err)(to||again)();};}
 var a=[{head:'Code to join: '+v.code}];
 v.members.forEach(function(p){var me=p.id===v.me;a.push(v.isOwner&&!me?{label:p.name+' · remove',go:function(){sure('Remove '+p.name+'?','They can\'t see or add to '+v.name+' any more.','Yes, remove them',function(){shared.removeMember(m,p.id,did('Removed '+p.name));},again);}}:{head:p.name+(me?' (you)':'')+(p.id===v.owner?' · made it':'')});});
 if(v.isOwner){a.push({label:'Rename',go:function(){ask({title:'Rename '+v.name,value:v.name,most:40,ok:'Save'},function(n){if(n.trim())shared.rename(m,n.trim(),did('Renamed'));});}});a.push({label:'Change the code',go:function(){shared.newCode(m,did('New code made: the old one has stopped working'));}});}
 a=a.concat(placing('s:'+list,again));
 a.push({label:v.isOwner?'Delete this list':'Leave this list',go:function(){sure((v.isOwner?'Delete ':'Leave ')+v.name+'?',v.isOwner?'It goes for everyone in it.':'You\'d need its code to come back.',v.isOwner?'Yes, delete it':'Yes, leave it',function(){shared.leave(m,v.isOwner,function(e){say(e||'Done');redraw();});},again);}});
 ui().panel(v.name,many(v.toWatch.length,'title')+' to watch',a,back);
}
/** One title on a shared list. */
function item(list,id,open,back){
 var m=shared.of(list),v=shared.view(list),i=v&&v.items.filter(function(x){return x.title===id;})[0];if(!m||!i)return;
 function did(said){return function(err){say(err||said);redraw();};}
 var a=[{label:'Open it',main:true,go:open}];if(!i.watched)a.push({label:i.mine?'Take my vote off':'Vote for it',go:function(){shared.vote(m,id,did(i.mine?'Vote taken off':'Voted'));}});
 a.push({label:i.watched?'Put back in To watch':'We watched it together',go:function(){shared.watched(m,id,did(i.watched?'Back in To watch':'Moved to Watched together'));}});
 if(shared.canRemove(v,i))a.push({label:'Take off this list',go:function(){shared.remove(m,id,did('Taken off '+v.name));}});
 ui().panel(i.name,['added by '+i.byName,i.voters.length?'voted for by '+i.voters.join(', '):''].filter(Boolean).join(' · '),a,back);
}
/** Every list, and how to make or join one. */
function manage(back){
 var o=queue.listOrder(),mine=lists(),a=[{head:'Your lists'}];function at(k){var i=o.keys.indexOf(k);return i<0?999:i;}
 mine.slice().sort(function(x,y){return at('p:'+x.id)-at('p:'+y.id);}).forEach(function(l){a.push({label:l.name+' · '+l.titles.length,go:function(){options(l.id,back);}});});a.push({label:'New list…',go:function(){make(null,function(){manage(back);});}});
 a.push({head:'Shared lists'});shared.mine().forEach(function(m){a.push({label:m.name,go:function(){options2(m.list,back);}});});a.push({label:'Make a shared list…',go:makeShared});a.push({label:'Join with a code…',go:join});
 ui().panel('Lists','',a,back);shared.refresh(false,function(){redraw();});
}
window.StremoninoLists={make:make,manage:manage,options:options,sharedOptions:options2,item:item};
}());
