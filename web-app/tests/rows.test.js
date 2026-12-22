'use strict';
// Which row goes where. rows.fixture.json holds made-up setups with the answers the phone app's own
// shared core (Folders, Layout, BrowsePicks) gave for them; the TV must give the same.
const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path'),v={window:{}};vm.createContext(v);
for(const f of ['picks','rows'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f+'.js'),'utf8'),v);const R=v.window.StremoninoRows;
for(const {case:c,want} of JSON.parse(fs.readFileSync(path.join(__dirname,'rows.fixture.json')))){
 const m=R.arrange(c.addons.map(a=>R.addon(a.transportUrl,a.manifest)).concat([R.coming()]),{layout:c.layout,hidden:c.hidden}),out=[],S=e=>e.key+'~'+e.name+'~'+e.cat.type;
 m.front.forEach(e=>out.push('B '+S(e)));(function w(n){out.push('F '+n.path+' '+n.count);n.folders.forEach(w);n.rows.forEach(e=>out.push('R '+n.path+' '+S(e)));})(m.tree);assert.deepEqual(out,want);assert(R.places(m,'a',8).length<=8);
}
// A "stick rows" copy: the live rows take the place of the same add-on's.
const row=(id)=>({type:'movie',id,name:id}),stick=R.addon('https://b.test/stremio/x/manifest.json',{id:'aio',name:'AIOMetadata',catalogs:[row('new')]},null,true),plain=R.addon('https://a.test/manifest.json',{id:'aio',name:'AIOMetadata',catalogs:[row('old')]});
assert.deepEqual(Array.from(R.arrange([plain,stick],{}).front,e=>e.name),['new']);
const t=(name,o)=>Object.assign({id:name,type:'movie',name,year:'',released:'',rating:'',runtime:'',genres:[]},o),n=a=>Array.from(a,m=>m.name).join();
const a=[t('The Beta',{released:'2026-02-01',rating:'7'}),t('Alpha',{year:'2026',rating:'8.1'}),t('Gamma')];
assert.equal(n(R.sort(a,1)),'Alpha,The Beta,Gamma');assert.equal(n(R.sort(a,2)),'The Beta,Alpha,Gamma');assert.equal(n(R.sort(a,3)),'Alpha,The Beta,Gamma');assert.equal(n(R.sort(a,4)),'Alpha,The Beta,Gamma');
assert.equal(n(R.byDay([t('a',{released:'2026-12-01'}),t('b'),t('c',{released:'2027-01-02'}),t('d',{released:'2026-12-22'}),t('e',{released:'2026-01-01'}),t('f',{released:'2026-12-10'})],'2026-12-22','2026-11-21')),'d,c,f,a,b');
assert.equal(R.genreLine(t('x',{genres:['Comedy','Drama'],runtime:'1h33min'})),'Comedy · Drama · 1h 33m');assert.equal(R.genreLine(t('x',{runtime:'93 min'})),'1h 33m');
assert.deepEqual(['Heat','Heat 2','The Heat','Wheaten','No'].map(x=>R.score(x,'heat')),[0,1,2,3,4]);const g=R.group([t('Wheaten'),t('Heat'),t('Heat Collection',{collection:true}),t('The Heat',{type:'series'})],'heat');assert.equal(n(g.best),'Heat,Heat Collection');assert.equal(n(g.films),'Heat,Wheaten');assert.equal(n(g.shows),'The Heat');
console.log('PASS: rows filed as the phone app files them, stick rows, sorting, coming soon, search ranking');
