'use strict';
const assert=require('assert'),fs=require('fs'),vm=require('vm');
let storage={};
function boot(){
 const ctx={window:{},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]}};
 vm.createContext(ctx);
 for(const name of ['best','core','personal','media','account'])vm.runInContext(fs.readFileSync('dist/'+name+'.js','utf8'),ctx);
 return ctx.window;
}
const w=boot(),c=w.StremoninoCore;
const x={id:'tt1234567',name:'Title',type:'series',url:'https://test.invalid/secret',poster:'https://test.invalid/secret'};
assert(c.toggle('next',x));assert(c.has('next',x.id));assert(c.toggle('pin',x));assert(!JSON.stringify(storage).includes('secret'));
assert(w.StremoninoPersonal.rate(x,8));
w.StremoninoMedia.save({id:'x',title:'Film',type:'movie'},15,50,false);
assert(!c.select('0'));assert(c.select('2'));
const other=boot();assert.equal(other.StremoninoCore.list('next').length,0);assert(!other.StremoninoPersonal.rating(x.id));assert(!other.StremoninoMedia.list().length);
assert(other.StremoninoCore.rename('Kids'));assert(other.StremoninoCore.select(1));assert.equal(boot().StremoninoCore.profile(2),'Kids');assert.equal(boot().StremoninoPersonal.rating(x.id).score,8);
const a={url:'a',provider:'A',quality:1080,name:'A 720 MB',group:'one'},b={url:'b',provider:'B',quality:2160,name:'4K 6 GB'},d={url:'c',provider:'C',quality:720,name:'Green 1.5 GB'};
assert.equal(c.rank([a,b,d,b]).length,3);assert.equal(c.rank([a,b,d])[0],b);// The last release wins among equals, never over a better resolution (the core's rule).
const same=[{url:'s1',provider:'A',quality:1080,name:'1080p WEB-DL H.264 4 GB Show.S01E02.1080p-AAA',desc:''},{url:'s2',provider:'B',quality:1080,name:'1080p WEB-DL H.264 4 GB Show.S01E02.1080p-BBB',desc:''}];
c.release('ttshow',{...same[1],name:'1080p WEB-DL Show.S01E01.1080p-BBB'});assert.equal(c.rank(same,c.release('ttshow'),45)[0].url,'s2');const four={...b,name:'4K WEB-DL 6 GB'};assert.equal(c.rank(same.concat([four]),c.release('ttshow'),45)[0],four);
// Never by itself: a file the debrid service hasn't got yet, or a cinema recording. A foreign-language copy comes last.
assert.equal(c.out({url:'u',name:'[TB download] 1080p',desc:'',quality:1080}),'not cached yet');assert.equal(c.out({url:'u',name:'1080p',desc:'Film.2024.HDCAM.1080p',quality:1080}),'cam copy');
assert.equal(c.rank([{url:'i',name:'1080p',desc:'Film.iTALiAN.1080p.WEB-DL 5 GB',quality:1080},{url:'e',name:'720p',desc:'Film.720p.WEB-DL 2 GB',quality:720}],null,110)[0].url,'e');
c.groups('Green');assert.equal(c.rank([a,b,d])[0],d);c.cycle('limit');assert.equal(c.rank([a,b,d]).length,2);c.cycle('size');assert.equal(c.rank([a,{url:'z',quality:1080,bytes:4*1073741824}]).length,1);
assert(c.matches('English','en-GB'));assert(c.matches('Urdu','urd'));assert(!c.matches('English','es'));assert.equal(c.get('binge'),'Off');
const html=fs.readFileSync('dist/index.html','utf8');
for(const f of ['app','player','you'])for(const m of fs.readFileSync('dist/'+f+'.js','utf8').matchAll(/\bel\('([\w-]+)'\)/g))assert(html.includes('id="'+m[1]+'"'),m[1]);
console.log('PASS: profile isolation and migration, queues, ranking, limits, group preference, language and UI references');
assert(c.mark('tt1234567:1:1',123.5));assert(c.mark('tt1234567:1:1',124));assert.equal(c.marks('tt1234567:1:1').length,1);assert(!c.mark('https://example.invalid/key',10));assert(c.unmark('tt1234567:1:1',124));assert.equal(c.marks().length,0);
const code=c.code();assert(/^W2\d{6}$/.test(code));assert(!c.applyCode('W2999999'));assert.equal(c.code(),code);assert(c.applyCode('W2000000'));assert.equal(c.get('limit'),0);assert(c.applyCode(code));assert.equal(c.get('limit'),1080);assert.equal(c.groups(),'Green');
// Up to 1080p, a copy that's heavy on the TV's memory gives way to a lighter one, even a better-looking one.
{c.set('size',0);c.set('limit',0);c.groups('');const f=(url,gb,src)=>({url,provider:'x',quality:1080,name:'1080p '+src+' H.264 '+gb+' GB',desc:''}),r=[f('remux',30,'BluRay REMUX'),f('disc',18,'BluRay'),f('web',7,'WEB-DL')];assert.equal(c.rank(r,null,128)[0].url,'web');assert.equal(c.rank(r.slice(0,2),null,128)[0].url,'disc');assert(c.heavy(r[0],128)&&!c.heavy(r[2],128));}
console.log('memory: ok');
