import { constants, openSync, fstatSync, readFileSync, readdirSync, closeSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { availableParallelism, loadavg, freemem } from 'node:os';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const root=realpathSync(process.argv[2]);
const mode=process.argv[3];
const sha=x=>createHash('sha256').update(x).digest('hex');
const stats={directoryOpens:0,fileOpens:0,fstats:0,reads:0,closes:0,realpaths:1};
const start=performance.now();
let files;
if(mode==='portable-scope'){
 const {loadProjectScope}=await import(pathToFileURL('/home/juan/.codex/worktrees/arcshape-129-candidate/arcshape/packages/cli/src/architecture-artifacts/graph.mjs'));
 const scope=await loadProjectScope(root);
 assert.deepEqual(scope.configDiagnostics,[]);assert.deepEqual(scope.traversalDiagnostics,[]);
 files=scope.inventory.map(x=>({path:x.path,bytes:x.bytes,sha256:x.rawSha256}));
}else{
 const rows=[];
 const nofollow=constants.O_NOFOLLOW,nonblock=constants.O_NONBLOCK,directory=constants.O_DIRECTORY;
 assert(nofollow&&nonblock&&directory);assert.equal(process.platform,'linux');
 function visit(fd,path=''){
  for(const entry of readdirSync(`/proc/self/fd/${fd}`,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   const logical=path?`${path}/${entry.name}`:entry.name;
   if(!path&&!['docs','packages'].includes(entry.name))continue;
   assert(!entry.isSymbolicLink(),'Diagnostic fixture must contain no symlinks');
   const descriptor=openSync(`/proc/self/fd/${fd}/${entry.name}`,constants.O_RDONLY|nofollow|nonblock|(entry.isDirectory()?directory:0));
   try{
    const info=fstatSync(descriptor);stats.fstats++;
    if(info.isDirectory()){stats.directoryOpens++;visit(descriptor,logical);}
    else{assert(info.isFile());stats.fileOpens++;const bytes=readFileSync(descriptor);stats.reads++;assert.equal(bytes.length,info.size);rows.push({path:logical,bytes:bytes.length,sha256:sha(bytes)});}
   }finally{closeSync(descriptor);stats.closes++;}
  }
 }
 const fd=openSync(root,constants.O_RDONLY|nofollow|directory);stats.directoryOpens++;
 try{visit(fd);}finally{closeSync(fd);stats.closes++;}
 files=rows;
}
const elapsedMs=performance.now()-start;
const manifest=JSON.parse(readFileSync(`${root}/manifest.json`,'utf8'));
const expected=new Map(manifest.files.map(x=>[x.path,x]));
for(const row of files){const want=expected.get(row.path);assert(want,row.path);assert.equal(row.bytes,want.bytes,row.path);if(row.sha256!==undefined)assert.equal(row.sha256,want.sha256,row.path);}
assert.equal(files.length,mode==='portable-scope'?12000:manifest.fileCount);
console.log(JSON.stringify({mode,node:process.version,platform:process.platform,availableParallelism:availableParallelism(),load:loadavg(),freeMemory:freemem(),elapsedMs,files:files.length,bytes:files.reduce((sum,x)=>sum+x.bytes,0),stats,claims:'diagnostic IO only; no source containment/alias/exclusion/race equivalence or query-SLO admission; not production code'}));
