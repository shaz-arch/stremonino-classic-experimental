
const V={id:'L1',name:'Friday films',code:'ABC234',owner:'me',me:'me',members:[{id:'me',name:'Test'},{id:'b',name:'Sam'}],items:[]};
const W=[['tt8000007','Paper Garden'],['tt8000015','Glass Garden'],['tt8000033','Winter House']];
W.forEach((x,i)=>V.items.push({title:x[0],type:'movie',name:x[1],year:'2024',by:i?'b':'me',byName:i?'Sam':'Test',added:i+1,watched:i==2?5:0,votes:i==1?1:0,voters:i==1?['Sam']:[],mine:false}));
module.exports=(q,r,J,L)=>{L(q.method+' '+q.url);const u=q.url.split('?')[0].split('/').slice(2);
if(q.url.startsWith('/mdb/'))return J({score:78,certification:'PG-13',ratings:[{source:'imdb',value:7.4,votes:52000},{source:'tomatoes',value:88},{source:'popcorn',value:81},{source:'metacritic',value:71},{source:'letterboxd',value:3.9},{source:'trakt',value:76},{source:'tmdb',value:74}]});
if(q.url.startsWith('/tmdb/')){if(u[0]==='find')return J({movie_results:[{id:5}],tv_results:[{id:6}]});if(u[2]==='recommendations')return J({results:Array.from({length:12},(_,i)=>({id:100+i,title:'Like number '+(i+1),name:'Like show '+(i+1),release_date:'2019-01-01',first_air_date:'2020-01-01'}))});if(u[2]==='external_ids')return J({imdb_id:'tt80000'+(Number(u[1])-60)});return J({results:[]});}
let b='';q.on('data',d=>b+=d);q.on('end',()=>{const it=u[3]&&V.items.find(x=>x.title===u[3]);if(u[2]==='votes'&&it){it.mine=!it.mine;it.votes+=it.mine?1:-1;it.voters=it.mine?it.voters.concat('Test'):it.voters.filter(x=>x!=='Test');}
if(u[2]==='items'&&q.method==='POST'){const o=JSON.parse(b);V.items.push({title:o.title,type:o.type,name:o.name,year:o.year,by:'me',byName:'Test',added:9,watched:0,votes:0,voters:[],mine:false});}
if(q.method==='DELETE'&&it)V.items=V.items.filter(x=>x!==it);if(u[2]==='watched'&&it)it.watched=it.watched?0:9;J(V);});};
