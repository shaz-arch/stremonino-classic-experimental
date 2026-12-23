
import json,random
from PIL import Image,ImageDraw,ImageFilter
random.seed(4)
ZZ=0;W=["Paper","Glass","Harbour","Night","Winter","Copper","Quiet","Second","Orchard","Signal"];X=["Moon","House","Road","Letters","Game","Tide","Company","Garden"]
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
cats+=[{"type":"movie","id":"f%d"%n,"name":f+": "+g} for n,(f,g) in enumerate([(f,g) for f in ["Streaming","Directors","Studios","Themes","Charts","World","Runtime","Releases","Pakistani"] for g in ["One","Two","Three","Four","Five"]])] #folders
for n in range(45): json.dump({"metas":[m((i*7+n)%80) for i in range(40)]},open("media/catalog/movie/f%d.json"%n,"w"))
cats+=[{"type":"movie","id":"find","name":"Search films","extra":[{"name":"search","isRequired":True}]}]
for n in range(2): json.dump({"metas":[m(i) for i in range(20)]},open("media/catalog/movie/i%d.json"%n,"w"))
for i in range(80): json.dump({"meta":m(i)},open("media/meta/movie/tt80%05d.json"%i,"w"))
man={"id":"test.rows","version":"1.0.0","name":"Test rows","resources":["catalog","meta"],"types":["movie","series"],"catalogs":cats}
json.dump(man,open("media/manifest.json","w")); json.dump({"addons":[{"transportUrl":"http://10.0.2.2:8000/manifest.json","transportName":"http","manifest":man}]},open("media/addons.json","w"))

import datetime
bg=Image.effect_noise((780,439),50).convert("RGB"); bg=Image.blend(bg,Image.new("RGB",(780,439),(40,110,130)),.7); d=ImageDraw.Draw(bg); d.ellipse((430,60,700,330),fill=(90,190,190)); bg.save("media/p/bg.jpg",quality=85)
for i in range(12):
    im=Image.new("RGB",(300,169),tuple(random.randint(30,150) for _ in range(3))); d=ImageDraw.Draw(im); d.ellipse((150,30,260,140),fill=(200,190,140)); im.save("media/p/e%d.jpg"%i,quality=85)
T=datetime.date.today(); vids=[]
for s_ in (0,1,2,3):
    for e in range(1,9):
        day=T-datetime.timedelta(days=700-s_*230-e*7) if s_<3 else T+datetime.timedelta(days=(e-3)*7-2)
        vids.append({"id":"tt9000001:%d:%d"%(s_,e),"title":["The Tide","Low Water","A Second Boat","Fog","The Letter","Night Shift","Homecoming","Lamplight"][e-1],"season":s_,"episode":e,"released":day.isoformat()+"T00:00:00.000Z","overview":"The crew find an old map in the wheelhouse, and an argument about where it leads turns into something bigger than any of them expected.","thumbnail":"http://10.0.2.2:8000/p/e%d.jpg"%((s_*3+e)%12)})
import os; os.makedirs("media/meta/series",exist_ok=True)
json.dump({"meta":{"id":"tt9000001","type":"series","name":"Harbour Lights","releaseInfo":"2024-","imdbRating":"8.1","runtime":"50 min","genres":["Drama","Mystery","Thriller"],"cast":["Ann Example","Bo Sample","Cy Person"],"director":["Dee Maker"],"description":"In a harbour town where the lighthouse has been dark for a year, four neighbours start noticing signals from an empty boat. A made-up show, used only to try the screen out with enough words to fill three lines of the page properly.","poster":"http://10.0.2.2:8000/p/7.jpg","background":"http://10.0.2.2:8000/p/bg.jpg","videos":vids}},open("media/meta/series/tt9000001.json","w"))
for i in range(80):
    f="media/meta/movie/tt80%05d.json"%i; o=json.load(open(f)); o["meta"]["background"]="http://10.0.2.2:8000/p/bg.jpg"; o["meta"]["cast"]=["Ann Example","Bo Sample"]; json.dump(o,open(f,"w"))

o=json.load(open("media/meta/movie/tt8000001.json"))
first=json.load(open("media/catalog/movie/r0.json"))["metas"][1]["id"]
f="media/meta/movie/%s.json"%first; o=json.load(open(f)); o["meta"]["name"]+=" Collection"; o["meta"]["videos"]=[{"id":"tt80%05d"%i,"title":names[i],"released":"%d-05-01T00:00:00.000Z"%(1999+i)} for i in range(5)]; json.dump(o,open(f,"w")) # collection

import shutil #streams
os.makedirs("media/h",exist_ok=True); os.makedirs("media/stream/movie",exist_ok=True); os.makedirs("media/stream/series",exist_ok=True)
for i in range(80): shutil.copy("media/p/%d.jpg"%i,"media/h/tt80%05d.jpg"%i)
shutil.copy("media/p/7.jpg","media/h/tt9000001.jpg"); shutil.copy("testmedia/test-clip.mp4","media/v.mp4")
st={"streams":[{"name":"Test 1080p","title":"A.Film.2025.1080p.WEB-DL.H264.English 4.2 GB","url":"http://10.0.2.2:8000/v.mp4","behaviorHints":{"filename":"A.Film.2025.1080p.WEB-DL.H264.mkv","videoSize":4500000000}}]}
for i in (1,2,9,20,21): json.dump(st,open("media/stream/movie/tt80%05d.json"%i,"w"))
man["resources"].append("stream"); man["idPrefixes"]=["tt"]
json.dump(man,open("media/manifest.json","w")); json.dump({"addons":[{"transportUrl":"http://10.0.2.2:8000/manifest.json","transportName":"http","manifest":man}]},open("media/addons.json","w"))

os.makedirs("media/catalog/movie/find",exist_ok=True)
json.dump({"metas":[m(i) for i in range(80) if "House" in names[i]]},open("media/catalog/movie/find/search=House.json","w")) 

shutil.copy("media/catalog/movie/find/search=House.json","media/catalog/movie/find/search=Qq.json"); shutil.copy("media/catalog/movie/find/search=House.json","media/catalog/movie/find/search=Two.json")

def S(n,t,gb,f="v.mp4"): return {"name":n,"title":t+" %.1f GB"%gb,"url":"http://10.0.2.2:8000/%s?%d"%(f,int(gb*100)),"behaviorHints":{"filename":t.replace(" ",".")+".mkv","videoSize":int(gb*1073741824)}}
many={"streams":[S("Test 4K","A.Film.2025.2160p.UHD.BluRay.REMUX.HEVC.DV.HDR.TrueHD.Atmos.7.1-ABC",61),S("Test 1080p","A.Film.2025.1080p.BluRay.REMUX.AVC.DTS-HD.MA.5.1-FGH",31.5),S("Test 1080p","A.Film.2025.1080p.WEB-DL.H264.DDP5.1.English-NTB",6.4),S("Test 1080p","A.Film.2025.1080p.WEBRip.x265.AAC.5.1.Multi-QRS",2.1),S("Test 720p","A.Film.2025.720p.WEB-DL.H264.AAC2.0-XYZ",1.9),S("Test 1080p","A.Film.2025.1080p.BluRay.x264.DTS.5.1.English.Hindi-LMN",11.2),S("Test","A.Film.2025.HDCAM.x264",1.2)]}
for i in range(80): json.dump(many,open("media/stream/movie/tt80%05d.json"%i,"w"))

import struct
n=80*1024*1024 # big enough to pass for a real release
open("media/v.mp4","ab").write(struct.pack(">I",n)+b"free"+bytes(n-8))

shutil.copy("testmedia/film.mkv","media/film.mkv"); v=46*1024*1024; open("media/film.mkv","ab").write(b"\xec\x01"+(v).to_bytes(7,"big")+bytes(v))
shutil.copy("testmedia/right.srt","media/right.srt")
os.makedirs("media/subtitles/movie",exist_ok=True)
for i in range(80):
    json.dump({"streams":[{"name":"Test 1080p","title":"A.Film.2025.1080p.WEB-DL.H264.English-NTB 4.2 GB","url":"http://10.0.2.2:8000/film.mkv","behaviorHints":{"filename":"A.Film.2025.1080p.WEB-DL.H264-NTB.mkv","videoSize":4500000000}}]},open("media/stream/movie/tt80%05d.json"%i,"w"))
    json.dump({"subtitles":[{"id":"1","lang":"eng","url":"http://10.0.2.2:8000/right.srt"},{"id":"2","lang":"eng","url":"http://10.0.2.2:8000/right.srt?2"}]},open("media/subtitles/movie/tt80%05d.json"%i,"w"))
man["resources"]=[r for r in man["resources"] if r!="subtitles"]+["subtitles"]; man["name"]="Stremonino streams"
json.dump(man,open("media/manifest.json","w")); json.dump({"addons":[{"transportUrl":"http://10.0.2.2:8000/manifest.json","transportName":"http","manifest":man}]},open("media/addons.json","w"))

shutil.copy("testmedia/big.mkv","media/big.mkv"); open("media/big.mkv","ab").write(b"\xec\x01"+(v).to_bytes(7,"big")+bytes(v))
for i,u in ((10,"big.mkv"),(11,"door/film.mkv")):
    f="media/stream/movie/tt80%05d.json"%i; o=json.load(open(f)); o["streams"][0]["url"]="http://10.0.2.2:8000/"+u; json.dump(o,open(f,"w"))
