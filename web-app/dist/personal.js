(function(){
'use strict';
var KEY='stremonino-web-personal-v1'+(window.StremoninoSuffix||''), data={lists:[{id:'waiting',name:'Waiting'},{id:'favourites',name:'Favourites'}],members:{},ratings:{},start:'basket',serial:0};
function own(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
function valid(id){return typeof id==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:~-]{0,199}$/.test(id);}
function text(v,n){return typeof v==='string'?v.trim().slice(0,n):'';}
function tags(a,n){return Array.isArray(a)?a.map(function(g){return text(g,70);}).filter(Boolean).slice(0,n):[];}
function title(m){if(!m||!valid(m.id)||['movie','series'].indexOf(m.type)<0||!text(m.name,160))return null;return {id:m.id,type:m.type,name:text(m.name,160),year:text(String(m.year||''),30),genres:tags(m.genres,8),cast:tags(m.cast,8),director:tags(m.director,5)};}
try{var raw=JSON.parse(localStorage.getItem(KEY)||'null');if(raw&&Array.isArray(raw.lists)&&raw.members&&raw.ratings){var seen={};data.lists=raw.lists.filter(function(l){if(!l||!valid(l.id)||!text(l.name,40)||seen['k:'+l.id])return false;seen['k:'+l.id]=true;return true;}).slice(0,20).map(function(l){return{id:l.id,name:text(l.name,40)};});data.members={};Object.keys(raw.members).slice(0,500).forEach(function(k){if(k.indexOf('id:')===0&&valid(k.slice(3))&&data.lists.some(function(l){return l.id===raw.members[k];}))data.members[k]=raw.members[k];});data.ratings={};Object.keys(raw.ratings).slice(0,400).forEach(function(k){var r=raw.ratings[k],m=r&&title(r.title),score=Number(r&&r.score);if(m&&k==='id:'+m.id&&score>=1&&score<=10&&score%1===0)data.ratings[k]={title:m,score:score,updated:Number(r.updated)||0};});data.start=raw.start==='browse'?'browse':'basket';data.startSet=raw.startSet===true||raw.start==='basket';data.serial=Math.max(0,Number(raw.serial)||0);}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));return true;}catch(e){return false;}}
function lists(){return data.lists.map(function(l){return{id:l.id,name:l.name};});}
function list(id){return data.lists.filter(function(l){return l.id===id;})[0]||null;}
function folder(id){var k='id:'+id;return own(data.members,k)&&list(data.members[k])?data.members[k]:'';}
function move(id,to){if(!valid(id)||to&&!list(to))return false;var k='id:'+id;if(to)data.members[k]=to;else delete data.members[k];save();return true;}
function create(name){name=text(name,40);if(!name||data.lists.length>=20||data.lists.some(function(l){return l.name.toLowerCase()===name.toLowerCase();}))return null;var id;do{id='custom-'+(++data.serial);}while(list(id));data.lists.push({id:id,name:name});save();return id;}
function rename(id,name){var l=list(id);name=text(name,40);if(!l||!name||data.lists.some(function(x){return x.id!==id&&x.name.toLowerCase()===name.toLowerCase();}))return false;l.name=name;save();return true;}
function remove(id){if(!list(id))return false;data.lists=data.lists.filter(function(l){return l.id!==id;});Object.keys(data.members).forEach(function(k){if(data.members[k]===id)delete data.members[k];});save();return true;}
function rating(id){return data.ratings['id:'+id]||null;}
function rate(m,score){var t=title(m);if(!t||!isFinite(score)||score<0||score>10||score%1)return false;var k='id:'+t.id;if(score===0)delete data.ratings[k];else{if(!own(data.ratings,k)&&Object.keys(data.ratings).length>=400)return false;data.ratings[k]={title:t,score:score,updated:Date.now()};}save();return true;}
function ratings(){return Object.keys(data.ratings).map(function(k){return data.ratings[k];}).sort(function(a,b){return b.updated-a.updated;});}
function profile(){var rs=ratings(),sum=0,weights=Object.create(null),counts=Object.create(null);rs.forEach(function(r){sum+=r.score;r.title.genres.forEach(function(g){var k=g.toLowerCase();weights[k]=(weights[k]||0)+(r.score-5.5);counts[k]=(counts[k]||0)+1;});});var traits=Object.keys(weights).map(function(k){return{genre:k,weight:weights[k]/counts[k],count:counts[k]};}).sort(function(a,b){return b.weight-a.weight;});return {count:rs.length,mean:rs.length?sum/rs.length:0,traits:traits};}
function picks(candidates,excluded,options){
options=options||{};var rs=ratings(),p=profile(),seen=Object.create(null),year=new Date().getFullYear(),mode=options.mode||'new';
function allowed(m){var y=parseInt(m.year,10);return (!options.type||m.type===options.type)&&(!options.modern||y>=year-8&&y<=year);}
if(mode==='repeat')return rs.filter(function(r){return r.score>=8&&allowed(r.title);}).sort(function(a,b){return b.score-a.score||b.updated-a.updated;}).slice(0,24).map(function(r){return r.title;});
if(p.count<2)return [];
function terms(m,k){return tags(m[k],8).map(function(x){return x.toLowerCase();});}
var seeds=rs.map(function(r){return {score:r.score,g:terms(r.title,'genres'),cast:terms(r.title,'cast'),director:terms(r.title,'director')};});
function overlap(a,b){return a.filter(function(x){return b.indexOf(x)>=0;}).length;}
return candidates.filter(function(m){if(!m||!valid(m.id)||seen[m.id]||rating(m.id)||excluded&&excluded(m.id)||!allowed(m)||mode==='night'&&m.type!=='movie')return false;seen[m.id]=true;return true;}).map(function(m){
var score=0,weight=0,g=terms(m,'genres'),cast=terms(m,'cast'),director=terms(m,'director'),animation=g.indexOf('animation')>=0;
seeds.forEach(function(r){var rg=r.g;if(!g.length||!rg.length||animation!==(rg.indexOf('animation')>=0))return;var common=overlap(g,rg);if(!common)return;
var strength=common/Math.max(g.length,rg.length)+0.25*overlap(cast,r.cast)+0.5*overlap(director,r.director);score+=(r.score-5.5)*strength;weight+=strength;});
score=weight?score/weight:0;if(mode==='night'&&Number(m.rating)>=7)score+=score>0?Math.min(1,(Number(m.rating)-7)/2):0;return {m:m,score:score};}).filter(function(x){return x.score>0;}).sort(function(a,b){return b.score-a.score;}).slice(0,24).map(function(x){return x.m;});}
function startup(value){if(value==='basket'||value==='browse'){data.start=value;data.startSet=true;save();}return data.startSet?data.start:'basket';}
window.StremoninoPersonal={lists:lists,list:list,folder:folder,move:move,create:create,rename:rename,remove:remove,rating:rating,rate:rate,ratings:ratings,profile:profile,picks:picks,startup:startup};
}());
