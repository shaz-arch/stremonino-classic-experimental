(function(){
'use strict';
var KEY='stremonino-web-layout-v1'+(window.StremoninoSuffix||''),data={rows:{},order:[]};
try{var x=JSON.parse(localStorage.getItem(KEY)||'null');if(x&&x.rows&&Array.isArray(x.order)){data=x;}}catch(e){}
function own(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
function key(r){return 'row:'+String(r.provider.manifest.id||r.provider.name).slice(0,100)+'|'+r.type+'|'+r.catalog;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){}}
function pref(r){return own(data.rows,key(r))?data.rows[key(r)]:{};}
function split(n){var i=n.indexOf(': ');return i>0&&i<=(n.slice(0,i).indexOf(' > ')>=0?60:24)?[n.slice(0,i),n.slice(i+2)]:null;}
var groups=[['Your lists',/watchlist|my list/i],['Streaming',/netflix|prime video|disney\+|apple tv|hbo|paramount|hulu|peacock|sky |now tv|bbc|itv|channel 4/i],['Directors',/director/i],['Actors',/actor|starring/i],['Anime',/anime/i],['Documentaries',/documentar|true crime|nature|docs/i],['Kids & Family',/kids|family|animation|cartoon/i],['Collections',/collection|franchise|saga/i],['Charts',/top |trending|chart|popular|most watched|imdb/i],['New & Latest',/latest|new |coming|upcoming|release/i],['Decades',/\b(19|20)\d0s\b|decade/i],['Genres',/action|comedy|crime|drama|horror|romance|sci.fi|thriller/i]];
function organize(rows){var counts=Object.create(null);rows.forEach(function(r){var p=split(r.name||r.title);if(p){var top=p[0].split(' > ')[0];counts[top]=(counts[top]||0)+1;}});return rows.map(function(r,i){var p=pref(r),raw=r.name||r.title,prefix=split(raw),recognized=prefix&&counts[prefix[0].split(' > ')[0]]>=2,topic=groups.filter(function(g){return g[1].test(raw);})[0];r.displayName=p.name||(recognized?prefix[1]:raw);r.folder=p.folder||(recognized?prefix[0]:topic?topic[0]:'More rows');r.hidden=!!p.hidden;r.pinned=!!p.pinned;r.order=i;return r;}).sort(function(a,b){var ai=data.order.indexOf(key(a)),bi=data.order.indexOf(key(b));if(ai<0)ai=10000+a.order;if(bi<0)bi=10000+b.order;return ai-bi;});}
function update(r,change){var k=key(r),p=pref(r),n={name:typeof change.name==='string'?change.name.trim().slice(0,80):(p.name||''),folder:typeof change.folder==='string'?change.folder.trim().slice(0,80):(p.folder||''),hidden:typeof change.hidden==='boolean'?change.hidden:!!p.hidden,pinned:typeof change.pinned==='boolean'?change.pinned:!!p.pinned};data.rows[k]=n;save();}
function shift(r,rows,by){var list=organize(rows.slice()).map(key),i=list.indexOf(key(r)),j=i+by;if(i<0||j<0||j>=list.length)return false;var v=list[i];list[i]=list[j];list[j]=v;data.order=list;save();return true;}
function reset(){data={rows:{},order:[]};save();}
window.StremoninoLayout={organize:organize,update:update,shift:shift,reset:reset,pref:pref,key:key};
}());
