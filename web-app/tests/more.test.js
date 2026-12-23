'use strict';
// The rating filter and ratings line, as RowRating.kt and Ratings.kt have them; shared lists as SharedLists.kt reads them.
const vm=require('vm'),fs=require('fs'),assert=require('assert'),s={window:{StremoninoQueue:{key:()=>'',memberships:()=>[]}},Date};vm.createContext(s);
for(const n of ['more','shared'])vm.runInContext(fs.readFileSync('dist/'+n+'.js','utf8'),s);const M=s.window.StremoninoMore,S=s.window.StremoninoShared,plain=x=>JSON.parse(JSON.stringify(x));
assert.equal(M.rule({min:'7.0',where:'',mode:''}),null); // on in Modern's own rows only
let r={min:'',where:'',mode:''},seen=[];for(let i=0;i<5;i++){r=Object.assign({mode:''},M.next(r));seen.push(M.label(M.rule(r)));}assert.deepEqual(seen,['IMDb 6+','IMDb 6.5+','IMDb 7+','IMDb 7.5+','off']);assert.equal(r.where,'profile,groups,top');assert.equal(r.min,'7.5');
assert.equal(M.next({min:'7.5',where:'all'}).where,'none');assert.equal(M.rule({min:'7.5',where:'none',mode:''}),null);
const l=[{id:'a',rating:'6.1'},{id:'b',rating:''},{id:'c',rating:'8'},{id:'d',rating:'7'}],ids=x=>x.map(m=>m.id).join('');
assert.equal(ids(M.sift(l,{min:7,sort:false})),'bcd');assert.equal(ids(M.sift(l,{min:7,sort:true})),'cdab');assert.equal(M.sift(l,null),l);
const x=M.parse({score:78,certification:'15',ratings:[{source:'imdb',value:7.4,votes:52000},{source:'popcorn',value:81.6},{source:'letterboxd',value:3.9},{source:'rogerebert',value:3},{source:'trakt',value:null}]});
assert.deepEqual(plain(M.parts(x,{order:'',votes:true,percent:false})),['Overall 78','IMDb 7.4 (52k)','Audience 81%','Letterboxd 3.9','Ebert 3/4']);assert.deepEqual(plain(M.parts(x,{order:'imdb,nonsense,letterboxd',votes:false,percent:true})),['IMDb 74%','Letterboxd 78%']);
const v=S.parse({id:'L',name:'Friday',code:'ABC234',owner:'o',me:'m',members:[{id:'o',name:'Sam'}],items:[{title:'tt1',type:'movie',name:'One',votes:1,added:5,by:'m'},{title:'tt2',type:'series',name:'Two',votes:3,added:9,by:'o'},{title:'<x>',name:'bad'},{title:'tt3',name:'Three',votes:1,added:2,by:'o'},{title:'tt4',name:'Four',watched:8}]});
assert.deepEqual(plain(v.toWatch.map(i=>i.title)),['tt2','tt3','tt1']);assert.equal(v.together.length,1);assert(!v.isOwner&&S.canRemove(v,v.toWatch[2])&&!S.canRemove(v,v.toWatch[0]));
console.log('PASS: rating filter, ratings line, shared lists read');
