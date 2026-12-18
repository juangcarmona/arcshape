import pathlib,json,hashlib,ctypes,os,selectors,struct,signal
base=pathlib.Path(__file__).parent
roots=[base/'fixture',pathlib.Path('/home/juan/.cache/a140-finalnav/b/adopter/node_modules/@arcshape/cli')]
def inventory(root):
 return [{'path':str(p.relative_to(root)),'kind':'symlink','target':os.readlink(p)} if p.is_symlink() else {'path':str(p.relative_to(root)),'kind':'file','bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in sorted(root.rglob('*')) if p.is_symlink() or p.is_file()]
(base/'before.json').write_text(json.dumps({str(p):inventory(p) for p in roots},indent=2)+'\n')
lib=ctypes.CDLL(None,use_errno=True);fd=lib.inotify_init1(os.O_NONBLOCK|os.O_CLOEXEC);assert fd>=0
mask=0x2|0x4|0x8|0x40|0x80|0x100|0x200|0x400|0x800
watches={}
for root in roots:
 for p in [root,*[p for p in root.rglob('*') if p.is_dir() and not p.is_symlink()]]:
  wd=lib.inotify_add_watch(fd,str(p).encode(),mask);assert wd>=0,(p,ctypes.get_errno());watches[wd]=str(p)
(base/'watch-ready.json').write_text(json.dumps({'pid':os.getpid(),'watches':len(watches),'mask':mask})+'\n')
stop=False
def done(*_):
 global stop
 stop=True
signal.signal(signal.SIGTERM,done)
sel=selectors.DefaultSelector();sel.register(fd,selectors.EVENT_READ)
with (base/'filesystem-events.jsonl').open('a',buffering=1) as log:
 while not stop:
  for _,_ in sel.select(.2):
   data=os.read(fd,1024*1024);off=0
   while off<len(data):
    wd,event,cookie,n=struct.unpack_from('iIII',data,off);off+=16;name=data[off:off+n].rstrip(b'\0').decode(errors='replace');off+=n
    log.write(json.dumps({'directory':watches.get(wd),'mask':event,'cookie':cookie,'name':name})+'\n')
(base/'after.json').write_text(json.dumps({str(p):inventory(p) for p in roots},indent=2)+'\n')
os.close(fd)
