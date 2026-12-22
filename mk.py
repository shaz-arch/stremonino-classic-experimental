
import json,random
from PIL import Image,ImageDraw,ImageFilter
random.seed(4)
W=["Paper","Glass","Harbour","Night","Winter","Copper","Quiet","Second","Orchard","Signal"];X=["Moon","House","Road","Letters","Game","Tide","Company","Garden"]
names=[a+" "+b for a in W for b in X]
for i in range(80):
    im=Image.effect_noise((500,750),60).convert("RGB"); c=[random.randint(20,230) for _ in range(3)]
    im=Image.blend(im,Image.new("RGB",(500,750),tuple(c)),.75); d=ImageDraw.Draw(im); r=random.randint(80,190); d.ellipse((250-r,300-r,250+r,300+r),fill=tuple(255-x for x in c)); d.rectangle((40,600,460,680),fill=(250,250,240)); d.text((60,630),names[i],fill=(0,0,0)); im.save("media/p/%d.jpg"%i,quality=88)
m=lambda i:{"id":"tt80%05d"%i,"type":"movie","name":names[i],"poster":"http://10.0.2.2:8000/p/%d.jpg"%i,"releaseInfo":str(1990+i%36),"imdbRating":"%.1f"%(5+i%50/10),"runtime":"%d min"%(80+i),"genres":["Drama","Mystery"],"description":"A made-up film about "+names[i].lower()+", used only to try the screen out. "*2}
R=["Trending films","Top rated","New this week","British comedies","Crime dramas","Hidden gems","Family night","Sports documentaries","True stories","Space","Heists","Nineties","Short films","Quiet Sundays"]
cats=[]
for n,r in enumerate(R):
    cid="r%d"%n; cats.append({"type":"movie","id":cid,"name":r}); q=list(range(80)); random.shuffle(q); json.dump({"metas":[m(i) for i in q[:60]]},open("media/catalog/movie/%s.json"%cid,"w"))
cats+= [{"type":"movie","id":"i%d"%n,"name":"Genres: "+g} for n,g in enumerate(["Comedy","Drama"])]
for n in range(2): json.dump({"metas":[m(i) for i in range(20)]},open("media/catalog/movie/i%d.json"%n,"w"))
for i in range(80): json.dump({"meta":m(i)},open("media/meta/movie/tt80%05d.json"%i,"w"))
man={"id":"test.rows","version":"1.0.0","name":"Test rows","resources":["catalog","meta"],"types":["movie","series"],"catalogs":cats}
json.dump(man,open("media/manifest.json","w")); json.dump({"addons":[{"transportUrl":"http://10.0.2.2:8000/manifest.json","transportName":"http","manifest":man}]},open("media/addons.json","w"))
