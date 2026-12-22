'use strict';
// The Basket read from the account by the shared core's rules, with made-up records.
const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path');
const v={window:{}};v.window.window=v.window;vm.createContext(v);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/queue.js'),'utf8'),v);
const q=v.window.StremoninoQueue,now=new Date(2026,11,22,9,0).getTime(),H=3600000,iso=t=>new Date(t).toISOString();
const rec=(id,name)=>({_id:'stremiolite:'+id,type:'other',removed:true,temp:false,name:JSON.stringify(name)});
const title=(id,type,name,state,o)=>Object.assign({_id:id,type,name,removed:false,temp:false,_mtime:iso(now-9*H),_ctime:iso(now-99*H),state:state||{}},o);
const e=(id,type,name,year,o)=>Object.assign({id,type,name,year:year||''},o);
const records=[
 title('tt1','series','Part Watched',{timeOffset:600000,duration:3600000,video_id:'tt1:2:3',lastWatched:iso(now-H)}),
 title('tt2','movie','Seen Film',{timesWatched:1,lastWatched:iso(now-5*H)}),
 title('tt3','series','Up Next Show',{timeOffset:1,duration:3600000,video_id:'tt3:1:2',lastWatched:iso(now-2*H)},{removed:true,temp:true}),
 title('tt4','series','Gone',{timeOffset:500000,duration:3600000},{removed:true}),
 title('tt5','series','Favourite Show',{}),
 rec('basket',[e('tt10','movie','In Checkout','2025'),e('tt11','movie','Unchecked')]),
 rec('next',[e('tt2','movie','Seen Film'),e('tt12','movie','Lined Up','2024'),e('tt3:1:2','series','Episode Lined Up','',{show:'tt3'}),e('tt1:2:3','series','Started','',{show:'tt1'})]),
 rec('waiting',[e('tt20','movie','No Stream',2026,{ready:0}),e('tt21','movie','Turned Up','2025',{ready:now-H}),e('tt22','movie','Want Better','2025',{ready:0,better:true,have:'720p WEB'}),e('tt2','movie','Seen Film','',{ready:0}),e('tt12','movie','Lined Up','2024',{ready:now-H})]),
 rec('following',{follow:[{id:'tt30',name:'Weekly',mode:'episodes'},{id:'tt31',name:'Seasonal',mode:'seasons'},{id:'tt32',name:'Finished'}],unfollow:['tt33'],films:[{id:'tt40',name:'In Cinemas',year:'2026',note:'out 17 Jan'}]}),
 rec('checks',{tt10:{at:now-H,g:'READY',d:'ready',n:9,b:'1080p H.264'},tt11:{at:now-7*H,g:'READY',d:'ready',n:2},'tt1:2:3':{at:now-H,g:'WAITING',d:'no stream right now'}}),
 rec('pinned',[e('tt10','movie','In Checkout','2025')]),rec('front',[e('tt3','series','Up Next Show')]),
 rec('mylists',[e('a','list','Morning shows','6-11'),e('b','list','Late films','22-2'),e('c','list','Hidden one',''),e('d','list','Empty','')]),
 rec('mylist:a',[e('tt50','series','Frasier')]),rec('mylist:b',[e('tt51','movie','Heat')]),rec('mylist:c',[e('tt52','movie','X')]),
 rec('listorder',[e('p:b',''),e('p:c','hidden')]),rec('tiers',[e('tt50','series','Frasier','staple')]),
 rec('settings',{autoFollow:false,tmdbKey:'PRIVATE_KEY'}),{_id:'stremiolite:mylist:d',type:'other',name:'not json'},null,{}
];
const before=JSON.stringify(records);q.set(records);let r=q.read([],now),f=r.folders;
const ids=k=>Array.from(f[k],i=>i.titleId);
assert.deepEqual(ids('CONTINUE'),['tt3','tt1']); // kept at the front, then most recent
const c1=f.CONTINUE[1];assert.equal(c1.badge,'50m left');assert(c1.dead);assert.equal(c1.line,"S02E03 · 50:00 left · ✗ doesn't play now: no stream right now");assert.equal(f.CONTINUE[0].line,'Next: S01E02');
assert.deepEqual(ids('NEXT'),['tt3','tt12']);assert(f.NEXT.every(i=>i.plays)); // seen film and started episode have left
assert.deepEqual(ids('READY'),['tt21']); // what's lined up isn't repeated in Ready
assert.deepEqual(ids('CHECKOUT'),['tt10','tt11']);assert.equal(f.CHECKOUT[0].line,'9 streams · best 1080p H.264');assert.equal(f.CHECKOUT[1].badge,''); // an old check isn't shown as true
assert.deepEqual(ids('STREAMS'),['tt40','tt20']);assert.equal(f.STREAMS[0].badge,'out 17 Jan');assert.equal(f.STREAMS[0].day,'2027-01-17');assert.equal(f.STREAMS[1].year,'2026');
assert.deepEqual(ids('BETTER'),['tt22']);
assert.deepEqual(ids('SEASONS').sort(),['tt1','tt31','tt5']);assert.deepEqual(ids('EPISODES'),['tt30','tt32']);
assert.deepEqual(ids('WATCHED'),['tt2']);assert(!ids('FAVOURITES').includes('tt4'));assert(!ids('FAVOURITES').includes('tt3'));
assert.equal(f.PINNED[0].line,'Checkout · 9 streams · best 1080p H.264');
assert.deepEqual(Array.from(f.LISTS,l=>[l.name,l.hours,l.now].join('|')),['Late films|10pm–2am|false','Morning shows|6am–11am|true']);
assert.equal(q.read([],new Date(2026,11,22,1).getTime()).folders.LISTS[0].now,true); // past midnight
assert.deepEqual(Array.from(f.PLAYLISTS,l=>l.name),['On repeat']);
assert.deepEqual(Array.from(q.billboard(f),b=>b.item.titleId),['tt3','tt21','tt40','tt10']);
assert.equal(q.status('CHECKOUT',f),'1 play now · 1 not checked lately');assert.equal(q.status('CONTINUE',f),"1 don't play now · 2 shows");
// Followed shows' dates
q.keepShow('tt30',{status:'Continuing',videos:[{id:'tt30:0:1',season:0,episode:1,released:'2026-12-25'},{id:'tt30:1:1',season:1,episode:1,released:'2020-01-01'},{id:'tt30:2:1',season:2,episode:1,released:'2026-12-21T00:00:00Z',title:'Back'},{id:'tt30:2:2',season:2,number:2,firstAired:'2026-12-25T00:00:00Z',name:'Episode 2'}]},now);
q.keepShow('tt32',{status:'Ended',videos:[{id:'tt32:1:1',season:1,episode:1,released:'2020-01-01'}]},now);q.keepShow('tt31',null,now);
r=q.read([],now);f=r.folders;assert.deepEqual(ids('EPISODES'),['tt30']);assert.equal(f.EPISODES[0].line,'S02E02 Fri 25 Dec');assert.equal(f.EPISODES[0].badge,'S02E02 · 25 Dec');
assert.deepEqual(Object.keys(r.calendar).sort(),['2026-12-21','2026-12-25','2027-01-17']);assert.equal(r.calendar['2026-12-21'][0].line,'S02E01 · new season · Back');
// Played on this TV since: laid over the account's own, only when newer
r=q.read([{context:{id:'tt20',metaId:'tt20',type:'movie',title:'No Stream'},position:1200,duration:6000,updated:now},{context:{id:'tt1:2:2',metaId:'tt1',type:'series',title:'Old'},position:9,duration:3000,updated:now-50*H},{context:{id:'x',metaId:'demo',type:'series',demo:true},position:9,duration:99,updated:now}],now);f=r.folders;
assert(ids('CONTINUE').includes('tt20'));assert(!ids('STREAMS').includes('tt20'));assert.equal(f.CONTINUE.filter(i=>i.titleId==='tt1')[0].badge,'50m left');assert(!ids('CONTINUE').includes('demo'));
assert(!JSON.stringify(r).includes('PRIVATE_KEY'));assert.equal(JSON.stringify(records),before);
assert(!/XMLHttpRequest|fetch\(|localStorage/.test(fs.readFileSync(path.join(__dirname,'../dist/queue.js'),'utf8'))); // nothing here can write or send
q.clear();assert(!q.ready());assert.equal(q.read([],now).folders.ALL.length,0);
console.log('PASS: account Basket folders, order, lines, checks, followed shows, calendar, lists by hour, this TV\'s playback, read only');
