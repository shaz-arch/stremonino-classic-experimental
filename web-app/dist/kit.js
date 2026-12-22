(function(){
'use strict';
// Small shared pieces for the screens: making elements, one icon set, late pictures and one glide.
var SVG='http://www.w3.org/2000/svg',glide=null;
function el(id){return document.getElementById(id);}
function make(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
/** One outline icon set, all the same weight. */
var PATHS={
 basket:'M4 10h16l-1.6 9H5.6z M8 10l4-6 4 6 M12 13.2v2.6',pin:'M9 4h6l-.8 6 2.8 3H7l2.8-3z M12 13v7',history:'M4.5 12a7.5 7.5 0 1 0 2.4-5.5 M4.5 4.5v3.8h3.8 M12 8v4.4l3 1.8',next:'M4 7h11 M4 12h7 M4 17h7 M15 12.2v6.6l5-3.3z',
 ready:'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17 M8.3 12.2l2.6 2.6 4.8-5',waiting:'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17 M12 7.5v5l3.2 1.9',calendar:'M4.5 6h15v14h-15z M4.5 10.2h15 M8.5 3.8V7 M15.5 3.8V7',
 show:'M4 7.5h16V19H4z M8.5 3.5L12 7.5l3.5-4',film:'M4 5h16v14H4z M8 5v14 M16 5v14 M4 9.6h4 M4 14.4h4 M16 9.6h4 M16 14.4h4',better:'M4 6h16v12H4z M7.6 9.5v5 M11 9.5v5 M7.6 12H11 M13.8 9.5v5h1.2a2.5 2.5 0 0 0 0-5z',
 list:'M6.5 4h11v16L12 16l-5.5 4z',playlist:'M5 5h6v6H5z M13.5 5h6v6h-6z M5 13.5h6v6H5z M13.5 13.5h6v6h-6z',all:'M4 8.5h16V20H4z M3.5 4.5h17v4h-17z M9.5 12h5',watched:'M2.8 12S6.2 6 12 6s9.2 6 9.2 6-3.4 6-9.2 6-9.2-6-9.2-6z M12 9.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6',
 heart:'M12 19.8S4 15 4 9.4A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 8 1.8C20 15 12 19.8 12 19.8z',refresh:'M19.5 12a7.5 7.5 0 1 1-2.4-5.5 M19.5 4.5v3.8h-3.8',tv:'M3.5 5.5h17v11h-17z M8.5 20h7',
 folder:'M3 6.5h6l2 2h10V19H3z',rows:'M4 5.5h3.4v3.4H4z M11 7.2h9 M4 14.6h3.4V18H4z M11 16.3h9',search:'M11 5a6 6 0 1 0 0 12a6 6 0 1 0 0-12 M20 20l-4.6-4.6'
};
function icon(name){var s=document.createElementNS(SVG,'svg'),p=document.createElementNS(SVG,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','ico');s.setAttribute('aria-hidden','true');p.setAttribute('d',PATHS[name]);s.appendChild(p);return s;}
/** The size a picture is shown at, where its source makes several. [kind]: poster, tiny, wide or band. */
var SIZES={poster:'w300_and_h450_bestv2',tiny:'w154',wide:'w1280',band:'w780'};
function small(url,kind){return (url||'').replace(/^(https:\/\/image\.tmdb\.org\/t\/p\/)[^\/]+\//,function(all,start){return start+SIZES[kind||'poster']+'/';});}
/** A picture fetched only as the remote comes near it (an old TV holds few at once). */
function picture(url,cls){
 var im=make('img',cls),s=small(url,cls==='brow-img'?'tiny':'poster');im.alt='';if(url)im.setAttribute('data-src',s);
 im.onerror=function(){if(s!==url&&this.getAttribute('src')===s){s=url;this.src=url;return;}this.style.visibility='hidden';};return im;
}
function fetchPictures(root,from,to){var a=root.querySelectorAll('img[data-src]');for(var i=a.length-1;i>=0;i--){var n=Number(a[i].getAttribute('data-n')||0);if(n>=from&&n<=to){a[i].src=a[i].getAttribute('data-src');a[i].removeAttribute('data-src');}}
 a=root.querySelectorAll('img[data-n][src]');for(i=a.length-1;i>=0;i--){n=Number(a[i].getAttribute('data-n'));if(n<from-10||n>to+10)drop(a[i]);}}
/** Lets a picture go; it's fetched again (from the browser's own store) when the remote is near. */
function drop(im){im.setAttribute('data-src',im.getAttribute('src'));im.removeAttribute('src');}
function dropPictures(root){var a=root.querySelectorAll('img[data-n][src]');for(var i=a.length-1;i>=0;i--)drop(a[i]);}
/** While a film plays, every picture behind it is let go: the film needs the room. */
function rest(on){
 var a=document.querySelectorAll(on?'.app img[src],#detail img[src]':'img[data-held]'),i,u;
 for(i=a.length-1;i>=0;i--){if(on){a[i].setAttribute('data-held',a[i].getAttribute('src'));a[i].removeAttribute('src');}else{u=a[i].getAttribute('data-held');a[i].removeAttribute('data-held');if(!a[i].getAttribute('src'))a[i].src=u;}}
}
/** One short glide for every move; a held key simply re-aims it. */
var moves=[],glides=[],frames=0,begun=0,still=false;
function calm(){var c=window.StremoninoCore,s=c?c.get('slide'):'Auto',v=s==='Off'||s==='Auto'&&glides.length>=6&&glides.filter(function(ms){return ms>50;}).length>=5;if(v!==still){still=v;document.body.classList[v?'add':'remove']('still');}return v;}
/** How long each frame of a glide took: a TV that can't slide smoothly goes straight there instead. */
function timed(){if(frames>1){glides.push((Date.now()-begun)/frames);glides=glides.slice(-8);}frames=0;}
function move(node,prop,to){
 to=Math.round(to);moves=moves.filter(function(m){return !(m.node===node&&m.prop===prop);});if(Math.abs(node[prop]-to)<2||calm()){node[prop]=to;return;}
 moves.push({node:node,prop:prop,from:node[prop],to:to,start:Date.now()});if(!glide){frames=0;begun=Date.now();glide=requestAnimationFrame(step);}
}
function step(){glide=null;frames++;var now=Date.now();moves=moves.filter(function(m){var t=Math.min(1,(now-m.start)/200),k=1-Math.pow(1-t,3);m.node[m.prop]=Math.round(m.from+(m.to-m.from)*k);return t<1;});if(moves.length)glide=requestAnimationFrame(step);else timed();}
window.StremoninoKit={el:el,make:make,icon:icon,picture:picture,small:small,dropPictures:dropPictures,rest:rest,calm:calm,fetchPictures:fetchPictures,move:move};
}());
