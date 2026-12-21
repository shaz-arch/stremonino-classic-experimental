'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert'),zlib=require('zlib');
const storage={}; const v={window:{},atob,btoa,localStorage:{getItem:k=>storage[k],setItem:(k,val)=>storage[k]=val}};vm.createContext(v);
for(const name of ['watchstate','layout'])vm.runInContext(fs.readFileSync('dist/'+name+'.js','utf8'),v);
const watch=v.window.StremoninoWatch, layout=v.window.StremoninoLayout;
const ids=Array.from({length:1000},(_,i)=>'tt1234567:1:'+(i+1));const bytes=Buffer.alloc(Math.ceil(ids.length/8));for(let i=0;i<ids.length;i++)if(i%3===0||i%17===0)bytes[i>>3]|=1<<(i%8);
for(const opts of [{level:0},{level:6},{strategy:zlib.constants.Z_FIXED}]){
 const field=ids[999]+':1000:'+zlib.deflateSync(bytes,opts).toString('base64'),marks=watch.decode(field,ids);
 for(let i=0;i<ids.length;i++)assert.equal(!!marks[ids[i]],!!(bytes[i>>3]&(1<<(i%8))));
 const out=watch.encode(marks,ids),encoded=out.slice(out.lastIndexOf(':')+1);assert.deepEqual(zlib.inflateSync(Buffer.from(encoded,'base64')),bytes);
}
assert.throws(()=>watch.decode('unknown:1000:'+zlib.deflateSync(bytes).toString('base64'),ids));
const record={_id:'tt1234567',type:'series',name:'Test',removed:false,temp:false,customField:{keep:true},state:{watched:ids[999]+':1000:'+zlib.deflateSync(bytes).toString('base64'),timeOffset:12345,video_id:ids[9],lastWatched:'2025-01-01T00:00:00.000Z',custom:9}};
const context={id:ids[1],metaId:record._id,type:'series',title:'Test',videoIds:ids,nextId:ids[2]};
const marked=watch.change(record,context,'watched',true,Date.now());assert(watch.decode(marked.state.watched,ids)[ids[1]]);assert(watch.decode(marked.state.watched,ids)[ids[0]]);assert.equal(marked.state.timeOffset,12345);assert.equal(marked.state.custom,9);assert(marked.customField.keep);
const unmarked=watch.change(marked,context,'watched',false);assert(!watch.decode(unmarked.state.watched,ids)[ids[1]]);assert(watch.decode(unmarked.state.watched,ids)[ids[0]]);
const progress=watch.change(marked,context,'progress',{position:80,duration:90,completed:true,updated:Date.now()});assert.equal(progress.state.video_id,ids[2]);assert.equal(progress.state.timeOffset,1);assert(watch.decode(progress.state.watched,ids)[ids[1]]);
assert.throws(()=>watch.change(marked,context,'progress',{position:10,duration:90,updated:1}));
assert.equal(watch.change(record,context,'library',false).removed,true);assert.equal(record.removed,false);
const provider={name:'Test',manifest:{id:'org.test'}},rows=[{name:'World > Korean: Shows',catalog:'a',type:'series',provider},{name:'World > Korean: Films',catalog:'b',type:'movie',provider},{name:'Netflix',catalog:'c',type:'movie',provider}];layout.organize(rows);assert.equal(rows[0].folder,'World > Korean');assert.equal(rows[2].folder,'Streaming');layout.update(rows[1],{folder:'Mine',name:'Favourites',pinned:true,hidden:true});layout.organize(rows);assert.equal(rows[1].folder,'Mine');assert(rows[1].pinned&&rows[1].hidden);assert(layout.shift(rows[1],rows,-1));assert.equal(layout.organize(rows)[0].catalog,'b');layout.reset();assert.equal(layout.organize(rows)[0].catalog,'a');
console.log('PASS: zlib stored/fixed/dynamic watched fields, existing marks and unknown fields preserved, next-episode sentinel, stale progress rejection, folders, custom layout and reset');
