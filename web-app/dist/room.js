(function(){
'use strict';
// Room for the film. A TV closes an app that holds too much, and the screens behind a film (your whole library, every
// row and picture) are as much to hold as a good part of the film itself. So on a TV they're let go as a film starts,
// and the app opens afresh, on the same title, when it ends.
var core=window.StremoninoCore,NOTE='stw-back',gone=false;
function on(){var v=core.get('room');return v==='On'||v==='Auto'&&(core.isTV()||core.closed());}
/** Everything the player doesn't need. */
function clear(){
 if(gone||!on())return;gone=true;
 window.StremoninoCatalogueChanged=window.StremoninoRefreshContinue=function(){};
 [window.StremoninoBasket,window.StremoninoBrowse,window.StremoninoCatalogue,window.StremoninoQueue].forEach(function(x){if(x&&x.slim)x.slim();});
 ['basketScroll','browseScroll','bandPic','youPane','sidePanel','aCards'].forEach(function(id){var n=document.getElementById(id);if(n)n.textContent='';});
}
/** The film's over: open afresh where you were. [m]: the title; [said]: a word to show there. */
function back(m,said){
 var nav=document.querySelector('.rail [data-nav].active');
 try{window.sessionStorage.setItem(NOTE,JSON.stringify({at:Date.now(),nav:nav?nav.getAttribute('data-nav'):'',m:m,said:said||''}));}catch(e){}
 window.location.reload();
}
/** What the last page left for this one: {nav, m, said}, once. */
function left(){var x=null;try{x=JSON.parse(window.sessionStorage.getItem(NOTE)||'null');window.sessionStorage.removeItem(NOTE);}catch(e){}return x&&Date.now()-x.at<60000?x:null;}
window.StremoninoRoom={on:on,clear:clear,cleared:function(){return gone;},back:back,left:left};
}());
