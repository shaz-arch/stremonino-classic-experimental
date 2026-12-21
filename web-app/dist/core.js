(function(){
'use strict';
function read(k,d){try{return JSON.parse(localStorage.getItem(k))||d;}catch(e){return d;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
var slot=String(read('stw-slot','1'));
if(!/^[1-4]$/.test(slot))slot='1';
var suffix=slot==='1'?'':'-profile-'+slot;
window.StremoninoSuffix=suffix;
function profile(i){var s=read('stw-name-'+i,'');return typeof s==='string'&&s.trim()?s.slice(0,24):'Profile '+i;}
function select(i){return /^[1-4]$/.test(String(i))&&save('stw-slot',String(i));}
function rename(s){return !!s.trim()&&save('stw-name-'+slot,s.trim().slice(0,24));}
var options={limit:[0,1080,720,2160],size:[0,2,5,10,20,40],binge:['Off','Ask','Auto'],follow:['Manual','On playback'],theme:['Amber','Ocean','Forest','Rose'],clock:['Off','On'],scale:[100,125,150,80],skip:[0,30,60,90,120]};
var prefs=read('stw-options'+suffix,{});
if(typeof prefs!=='object'||Array.isArray(prefs))prefs={};
function get(k){var a=options[k];return a.indexOf(prefs[k])<0?a[0]:prefs[k];}
function cycle(k){var a=options[k];prefs[k]=a[(a.indexOf(get(k))+1)%a.length];save('stw-options'+suffix,prefs);return prefs[k];}
function groups(s){if(typeof s==='string'){prefs.groups=s.replace(/[^a-zA-Z0-9 ,._-]/g,'').slice(0,80);save('stw-options'+suffix,prefs);}return typeof prefs.groups==='string'?prefs.groups:'';}
var store='stw-queue'+suffix,q=read(store,{});
if(typeof q!=='object'||Array.isArray(q))q={};
function valid(m){return m&&typeof m.id==='string'&&/^[a-z0-9][a-z0-9._:~-]{0,199}$/i.test(m.id)&&typeof m.name==='string'&&/^(movie|series)$/.test(m.type);}
function list(k){return Array.isArray(q[k])?q[k].filter(valid).slice(0,150):[];}
function has(k,id){return list(k).some(function(m){return m.id===id;});}
function toggle(k,m){if(!valid(m))return false;var old=list(k),a=old.filter(function(x){return x.id!==m.id;});if(a.length===old.length){if(a.length>=150)return false;a.unshift({id:m.id,name:m.name.slice(0,160),type:m.type,year:String(m.year||'').slice(0,20)});}q[k]=a;if(save(store,q))return true;q[k]=old;return false;}
function size(item){var n=Number(item.bytes);if(n>0)return n/1073741824;var m=/([0-9]+(?:[.,][0-9]+)?)\s*(Gi?B|Mi?B)\b/i.exec(item.name+' '+item.desc);return m?Number(m[1].replace(',','.'))*(/^m/i.test(m[2])?1/1024:1):0;}
function rank(items,prior){
 var seen=Object.create(null),fav=groups().toLowerCase().split(',').map(function(x){return x.trim();}).filter(Boolean);
 return items.map(function(x,i){
 var gb=size(x),label=(x.name+' '+x.desc).toLowerCase(),score=(x.quality||0)/100;
 if(!x.url||seen[x.url]||get('limit')&&x.quality>get('limit')||get('size')&&gb>get('size'))return null;
 seen[x.url]=true;
 if(fav.some(function(g){return label.indexOf(g)>=0;}))score+=25;
 if(prior&&prior.provider===x.provider){score+=5;if(x.quality&&x.quality===prior.quality)score+=8;if(prior.group&&prior.group===x.group)score+=50;}
 if(/\b(camrip|hdcam|telesync)\b/.test(label))score-=40;
 return {x:x,score:score,i:i};
 }).filter(Boolean).sort(function(a,b){return b.score-a.score||a.i-b.i;}).map(function(a){return a.x;});
}
var languages={English:'en eng english',French:'fr fra fre french',Spanish:'es spa spanish',German:'de deu ger german',Italian:'it ita italian',Portuguese:'pt por portuguese',Hindi:'hi hin hindi',Urdu:'ur urd urdu',Arabic:'ar ara arabic',Punjabi:'pa pan punjabi'};
function matches(lang,s){return !!languages[lang]&&languages[lang].split(' ').indexOf(String(s||'').toLowerCase().trim().split(/[^a-z]/)[0])>=0;}
function marks(id){
 var a=read('stw-moments'+suffix,[]);
 return Array.isArray(a)?a.filter(function(m){return m&&typeof m.id==='string'&&typeof m.at==='number'&&isFinite(m.at)&&m.at>=0&&(!id||id===m.id);}).slice(0,300):[];
}
function mark(id,at){
 if(typeof id!=='string'||!/^[a-z0-9][a-z0-9._:~-]{0,199}$/i.test(id)||!isFinite(at)||at<0)return false;
 at=Math.floor(at);var a=marks().filter(function(m){return m.id!==id||Math.abs(m.at-at)>2;});
 a.unshift({id:id,at:at});return save('stw-moments'+suffix,a.slice(0,300));
}
function unmark(id,at){return save('stw-moments'+suffix,marks().filter(function(m){return m.id!==id||m.at!==at;}));}
var portable=['limit','size','scale','theme','clock','skip'];
function code(){return 'W2'+portable.map(function(k){return options[k].indexOf(get(k));}).join('');}
function applyCode(raw){
 var s=raw.trim().toUpperCase();
 if(!/^W2[0-9]{6}$/.test(s))return false;
 var next={};Object.keys(prefs).forEach(function(k){next[k]=prefs[k];});
 if(!portable.every(function(k,i){var value=options[k][Number(s.charAt(i+2))];if(value===undefined)return false;next[k]=value;return true;}))return false;
 if(!save('stw-options'+suffix,next))return false;prefs=next;return true;
}
window.StremoninoCore={marks:marks,mark:mark,unmark:unmark,code:code,applyCode:applyCode,profile:profile,slot:slot,select:select,rename:rename,get:get,cycle:cycle,groups:groups,list:list,has:has,toggle:toggle,size:size,rank:rank,matches:matches,languages:Object.keys(languages)};
}());
