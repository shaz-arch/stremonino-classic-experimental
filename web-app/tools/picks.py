#!/usr/bin/env python3
"""Makes dist/picks.js: the catalogue's Browse picks and refiled rows (the rest of the file isn't needed on a TV)."""
import json,os
here=os.path.dirname(os.path.abspath(__file__))
o=json.load(open(os.path.join(here,'../../core/src/main/resources/stremonino-catalogue.json'),encoding='utf-8'))
out={'browse':o.get('browse',[]),'refile':o.get('refile',{})}
open(os.path.join(here,'../dist/picks.js'),'w',encoding='utf-8').write('// Made by tools/picks.py from core/src/main/resources/stremonino-catalogue.json. Don\'t edit by hand.\nwindow.StremoninoPicks='+json.dumps(out,separators=(',',':'),ensure_ascii=True)+';\n')
