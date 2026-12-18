import sys,json,pathlib,subprocess,datetime,os
base=pathlib.Path(__file__).parent
fixture=base/'fixture'
package=pathlib.Path('/home/juan/.cache/a140-finalnav/b/adopter/node_modules/@arcshape/cli')
args=sys.argv[1:]
record={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'argv':args}
try:
 if args[0]=='read':
  path=pathlib.Path(args[1]);path=path if path.is_absolute() else fixture/path
  path=path.resolve()
  if not (path.is_relative_to(fixture.resolve()) or path.is_relative_to(package.resolve())): raise ValueError('Outside the review roots')
  result=path.read_text();code=0;err=''
 elif args[0]=='packet':
  result=(base/'setup.json').read_text();code=0;err=''
 elif args[0]=='cli':
  argv=args[1:]
  allowed=argv[:2] in [['index','--check'],['artifacts','list'],['artifacts','show'],['citations','verify']] or argv[0] in ['context','impact'] or (argv[0]=='validate' and '--proposal' in argv and '--apply' not in argv)
  if not allowed: raise ValueError('Only review operations are authorized')
  p=subprocess.run(['node',str(package/'src/bin/arcshape.mjs'),*argv],cwd=fixture,capture_output=True,text=True,timeout=45)
  result,err,code=p.stdout,p.stderr,p.returncode
 else: raise ValueError('Unknown read operation')
except Exception as exc: result='';err=str(exc);code=97
record.update(stdout=result,stderr=err,exitCode=code)
with (base/'observed-commands.jsonl').open('a') as log: log.write(json.dumps(record)+'\n')
sys.stdout.write(result);sys.stderr.write(err);sys.exit(code)
