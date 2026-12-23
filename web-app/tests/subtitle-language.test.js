'use strict';
// The subtitle language follows the account; a choice only this TV has stays until the account's changes.
const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path');
let ready=false,n=-1;const store={},open=()=>{const v={localStorage:{getItem:k=>store[k]||null,setItem:(k,x)=>store[k]=x},document:{createElement:()=>({})},setTimeout,Date};v.window={StremoninoQueue:{ready:()=>ready,settings:()=>({subLang:n})}};
 vm.createContext(v);['best','core','media'].forEach(f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/'+f+'.js'),'utf8'),v));return [v.window.StremoninoMedia,v.window.StremoninoCore];};
let [m,c]=open();const cap=()=>m.pref('captions');
assert.equal(cap(),'English');n=2;assert.equal(cap(),'English');ready=true;assert.equal(cap(),'Urdu');
m.set('captions','First available');assert.equal(cap(),'First available');[m]=open();assert.equal(cap(),'First available');
n=6;assert.equal(cap(),'French');n=0;assert.equal(cap(),'Off');n=-1;assert.equal(cap(),'Off');n=40;assert.equal(cap(),'Off');
assert.deepEqual([...m.subtitleLanguages],JSON.parse(fs.readFileSync(path.join(__dirname,'basket.fixture.json'))).languages);
m.subtitleLanguages.slice(1).forEach(l=>assert(c.languages.includes(l),l));
console.log('PASS: the subtitle language follows your account, in the core\'s order');
