'use strict';
// Intro and credits times, as the two free services send them (Skips.kt).
const assert=require('assert'),fs=require('fs'),vm=require('vm'),v={window:{}};vm.createContext(v);vm.runInContext(fs.readFileSync('dist/skips.js','utf8'),v);const S=v.window.StremoninoSkips,j=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(j(S.first({intro:[{start_ms:null,end_ms:45000}],credits:[{start_ms:3000000,end_ms:null}],recap:[{start_ms:9000,end_ms:2000}]})),[{kind:'intro',start:0,end:45},{kind:'credits',start:3000,end:-1}]);
assert.deepEqual(j(S.second({intro:{start_sec:10,end_sec:70},outro:{start_sec:3000,end_sec:3060}})),[{kind:'intro',start:10,end:70},{kind:'credits',start:3000,end:3060}]);assert.equal(S.second({segments:[{segment_type:'recap',start_ms:0,end_ms:30000}]})[0].end,30);assert.equal(S.first(null).length+S.second(null).length,0);
const a=[{kind:'intro',start:10,end:70},{kind:'credits',start:3000,end:-1}];assert.equal(S.at(a,9),null);assert.equal(S.at(a,30).end,70);assert.equal(S.at(a,69.5),null);assert.equal(S.credits(a),3000);assert.equal(S.credits([]),0);
console.log('PASS: intro, recap and credits times from both services');
