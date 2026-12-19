import json,glob,math,sys
root=sys.argv[1] if len(sys.argv)>1 else "/tmp/arcshape-bounded-geometry"
out={}
def hit(a,b,r):
 x,y,w,h=r
 if abs(a['x']-b['x'])<.01:return x+.01<a['x']<x+w-.01 and min(max(a['y'],b['y']),y+h-.01)>max(min(a['y'],b['y']),y+.01)
 if abs(a['y']-b['y'])<.01:return y+.01<a['y']<y+h-.01 and min(max(a['x'],b['x']),x+w-.01)>max(min(a['x'],b['x']),x+.01)
 return False
for path in sorted(glob.glob(root+'/VIEW-*.json')):
 d=json.load(open(path));g=d['geometry'];nodes={n['id']:n for n in g['nodes']};specs={n['id']:n for n in d['elements']};edges={e['id']:e for e in d['connectors']};issues=[];segments=[]
 for edge in g['edges']:
  c=edges[edge['id']]
  for a,b in zip(edge['points'],edge['points'][1:]):
   if abs(a['x']-b['x'])>.01 and abs(a['y']-b['y'])>.01:issues.append(['diagonal',edge['id']])
   if abs(a['x']-b['x'])+abs(a['y']-b['y'])>.01:segments.append((edge['id'],a,b))
   for id,n in nodes.items():
    s=specs[id];glyph=s['glyph']
    rect=(n['x'],n['y'],n['width'],n['height']) if glyph['kind']=='component' else (n['x']+glyph['cx']-9,n['y'],18,18)
    if id not in [c['from'],c['to']] and hit(a,b,rect):issues.append(['glyph-hit',edge['id'],id])
    if glyph['kind']=='provided-interface' and hit(a,b,(n['x']+s['label']['x'],n['y'],n['width']-s['label']['x'],n['height'])):issues.append(['interface-label-hit',edge['id'],id])
   for label in [e.get('label') for e in g['edges'] if e.get('label')]:
    if hit(a,b,(label['x'],label['y'],label['width'],label['height'])):issues.append(['edge-label-hit',edge['id']])
  target=nodes[c['to']];gl=specs[c['to']]['glyph'];end=edge['points'][-1]
  if gl['kind']=='provided-interface' and abs(math.hypot(end['x']-target['x']-gl['cx'],end['y']-target['y']-gl['cy'])-gl['radius'])>.01:issues.append(['circle',edge['id']])
 for i,(id,a,b) in enumerate(segments):
  for other,c,d2 in segments[i+1:]:
   if id==other:continue
   vertical=abs(a['x']-b['x'])<.01 and abs(c['x']-d2['x'])<.01 and abs(a['x']-c['x'])<.01
   horizontal=abs(a['y']-b['y'])<.01 and abs(c['y']-d2['y'])<.01 and abs(a['y']-c['y'])<.01
   if vertical or horizontal:
    axis='y' if vertical else 'x';overlap=min(max(a[axis],b[axis]),max(c[axis],d2[axis]))-max(min(a[axis],b[axis]),min(c[axis],d2[axis]))
    if overlap>.01:issues.append(['shared',id,other])
 out[path.rsplit('/',1)[1]]={'width':g['width'],'height':g['height'],'issues':issues}
json.dump(out,open(root+'/verification.json','w'),indent=2)
for name,result in out.items():print(name,len(result['issues']),result['issues'][:5])
