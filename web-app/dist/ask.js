(function(){
'use strict';
// Typing on a TV: one line and a keyboard for the remote. A tap or a mouse gets the device's own keyboard.
var kit=window.StremoninoKit,make=kit.make,box=null,open=null;
var PAGES=[['1234567890','qwertyuiop','asdfghjkl@','zxcvbnm.-_'],['1234567890','QWERTYUIOP','ASDFGHJKL@','ZXCVBNM.-_'],['!"#$%^&*()','/:;?=+[]{}','\\|~`<>\',€£']];
/** [o]: {title, line, value, secret, most}. [done] gets the text; Back closes without it. */
function ask(o,done){
 close();var back=document.activeElement,shell=make('div','ask'),card=make('div','ask-card'),input=make('input'),keys=make('div','ask-keys'),page=0,rows=[],at=[0,0],show=!o.secret;
 card.appendChild(make('h2','',o.title));if(o.line)card.appendChild(make('p','',o.line));input.type=o.secret?'password':'text';input.readOnly=true;input.maxLength=o.most||200;input.value=o.value||'';input.setAttribute('autocomplete','off');input.setAttribute('autocapitalize','off');input.setAttribute('spellcheck','false');input.setAttribute('aria-label',o.title);
 input.onclick=function(){input.readOnly=false;input.blur();input.focus();};card.appendChild(input);card.appendChild(keys);shell.appendChild(card);document.body.appendChild(shell);box=shell;
 function finish(ok){var v=input.value;close();if(back&&document.body.contains(back)&&back.getClientRects().length)back.focus();if(ok)done(v);}
 function type(c){if(input.value.length<input.maxLength)input.value+=c;}
 function draw(){
  keys.textContent='';rows=[];function row(list,wide){var r=make('div','skey-row'),stops=list.map(function(k){var b=make('button','skey'+(wide?' wide':'')+(k[2]?' main':''),k[0]);b.type='button';b.onclick=k[1];r.appendChild(b);return b;});keys.appendChild(r);rows.push(stops);}
  PAGES[page].forEach(function(line){row(line.split('').map(function(c){return [c,function(){type(c);}];}));});
  row([[page===1?'abc':'ABC',function(){page=page===1?0:1;draw();}],[page===2?'abc':'#+=',function(){page=page===2?0:2;draw();}],['Space',function(){type(' ');}],['Delete',function(){input.value=input.value.slice(0,-1);}]].concat(o.secret?[[show?'Hide':'Show',function(){show=!show;input.type=show?'text':'password';draw();}]]:[]),true);
  row([['Cancel',function(){finish(false);}],[o.ok||'Done',function(){finish(true);},true]],true);focus();
 }
 function focus(){at[0]=Math.min(at[0],rows.length-1);var r=rows[at[0]];at[1]=Math.min(at[1],r.length-1);r[at[1]].focus();}
 open=function(e){
  var k=e.keyCode||e.which,typing=document.activeElement===input&&!input.readOnly;
  if(k===27||k===461||k===10009||k===8&&!typing){e.preventDefault();finish(false);return;}
  if(k===13&&typing){e.preventDefault();finish(true);return;}if(typing&&k!==38&&k!==40)return;
  rows.forEach(function(r,n){var i=r.indexOf(document.activeElement);if(i>=0)at=[n,i];});
  if(k===37||k===39){e.preventDefault();at[1]=Math.max(0,Math.min(rows[at[0]].length-1,at[1]+(k===37?-1:1)));focus();}
  else if(k===38||k===40){e.preventDefault();if(typing){input.blur();focus();return;}var n=Math.max(0,Math.min(rows.length-1,at[0]+(k===38?-1:1)));if(n===at[0])return;at[1]=Math.round((at[1]+0.5)/rows[at[0]].length*rows[n].length-0.5);at[0]=n;at[1]=Math.max(0,at[1]);focus();}
  else if(e.key&&e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key!==' '){e.preventDefault();type(e.key);}
 };
 at=[1,0];draw();
}
function close(){if(box&&box.parentNode)box.parentNode.removeChild(box);box=null;open=null;}
document.addEventListener('keydown',function(e){if(!open)return;open(e);e.stopImmediatePropagation();},true);
window.StremoninoAsk={ask:ask,isOpen:function(){return !!open;}};
}());
