import json,glob,math,os,sys
root=sys.argv[1] if len(sys.argv)>1 else "/tmp/arcshape-layout-proof"
def intersects(a,b,rect):
 x,y,w,h=rect
 if abs(a['x']-b['x'])<1e-4:
  return x+0.01<a['x']<x+w-0.01 and min(max(a['y'],b['y']),y+h-0.01)>max(min(a['y'],b['y']),y+0.01)
 if abs(a['y']-b['y'])<1e-4:
  return y+0.01<a['y']<y+h-0.01 and min(max(a['x'],b['x']),x+w-0.01)>max(min(a['x'],b['x']),x+0.01)
 return False
out={}
for path in sorted(glob.glob(root+'/*-baseline.json')+glob.glob(root+'/*-compound.json')+glob.glob(root+'/*-grouped.json')):
 d=json.load(open(path)); g=d['geometry']; ns={n['id']:n for n in g['nodes']}; specs={n['id']:n for n in d['elements']}; edges={e['id']:e for e in d['connectors']}; hits=[]; labels=[]; endpoints=[]; diagonals=[]
 for edge in g['edges']:
  c=edges[edge['id']]
  for a,b in zip(edge['points'],edge['points'][1:]):
   if abs(a['x']-b['x'])>0.01 and abs(a['y']-b['y'])>0.01: diagonals.append(edge['id'])
   for id,n in ns.items():
    if specs[id]['glyph']['kind']=='provided-interface':
     glyph=specs[id]['glyph']; r=glyph['radius']; box=(n['x']+glyph['cx']-r,n['y']+glyph['cy']-r,2*r,2*r)
     label=(n['x']+specs[id]['label']['x'],n['y'],n['width']-specs[id]['label']['x'],n['height'])
     if intersects(a,b,label): labels.append([edge['id'],id])
    else: box=(n['x'],n['y'],n['width'],n['height'])
    if id not in [c['from'],c['to']] and intersects(a,b,box): hits.append([edge['id'],id])
  t=ns[c['to']]; spec=specs[c['to']]
  if spec['glyph']['kind']=='provided-interface':
   gl=spec['glyph']; p=edge['points'][-1]; dist=math.hypot(p['x']-t['x']-gl['cx'],p['y']-t['y']-gl['cy'])
   if abs(dist-gl['radius'])>.02:endpoints.append([edge['id'],dist])
 out[os.path.basename(path)]=dict(width=g['width'],height=g['height'],shared=len(d['overlaps']),glyphHits=hits,labelHits=labels,badCircleEndpoints=endpoints,diagonals=diagonals)
json.dump(out,open(root+'/verification.json','w'),indent=2)
for k,v in out.items():print(k, 'glyph',len(v['glyphHits']),'label',len(v['labelHits']),'circle',len(v['badCircleEndpoints']),'shared',v['shared'])
