import assert from 'node:assert/strict';
import { constants as fsConstants } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, writeFile, readFile, open, readdir, lstat, readlink, rm, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const candidate='/home/juan/.codex/worktrees/arcshape-129-candidate/arcshape';
const candidateRuntime=execFileSync('git',['rev-parse','HEAD'],{cwd:candidate,encoding:'utf8'}).trim();
const {runValidate}=await import(pathToFileURL(join(candidate,'packages/cli/src/bin/validate.mjs')));
const {compileArchitectureGraph,runArchitectureIndex}=await import(pathToFileURL(join(candidate,'packages/cli/src/architecture-artifacts/graph.mjs')));
const hash=b=>createHash('sha256').update(b).digest('hex');
const root=await mkdtemp(join(tmpdir(),'arcshape-136-dirty-invariance-'));
const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8'});
const unit=(id,title,extra='')=>`---\nid: ${id}\ntype: context-definition\ntitle: ${title}\nsummary: ${title} fixture\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: ${title}\n${extra}---\n\nArchitecture allocation.\n`;
async function put(path,bytes){await mkdir(join(root,path,'..'),{recursive:true});await writeFile(join(root,path),bytes);}
async function inventory(){
 const rows=[];
 async function visit(path=''){
  for(const name of (await readdir(join(root,path))).sort()){
   const relative=path?`${path}/${name}`:name;const full=join(root,relative);const info=await lstat(full,{bigint:true});
   if(info.isSymbolicLink()) rows.push({path:relative,type:'symlink',target:await readlink(full)});
   else if(info.isDirectory()){rows.push({path:relative,type:'directory',mode:Number(info.mode)});await visit(relative);}
   else {assert(info.isFile());rows.push({path:relative,type:'file',mode:Number(info.mode),bytes:Number(info.size),sha256:hash(await readInventoryFile(full,info))});}
  }
 }
 await visit();return rows;
}
try{
 await cp(join(candidate,'packages/cli/assets/architecture'),join(root,'docs/architecture'),{recursive:true});
 await put('docs/adr/README.md','# Historical ADR index\n');
 await put('.gitignore','.arcshape/cache/\nignored/\n');
 await put('tracked.txt','committed baseline\n');
 git(['init','-q']);git(['-c','user.name=ArcShape fixture','-c','user.email=fixture@example.invalid','add','.']);
 git(['-c','user.name=ArcShape fixture','-c','user.email=fixture@example.invalid','commit','-qm','fixture baseline']);
 await put('tracked.txt','staged adopter change\n');git(['add','tracked.txt']);await put('tracked.txt','unstaged adopter change\n');
 await put('ignored/private.bin',Buffer.from([0,1,2,255]));await put('.arcshape/session.json','{"owner":"fixture","phase":"saved"}\n');
 await put('untracked.txt','do not touch\n');await symlink('untracked.txt',join(root,'untracked-alias'));
 const target='docs/architecture/01-introduction-and-goals/target.md';
 const remove='docs/architecture/01-introduction-and-goals/remove.md';
 await put(target,unit('CTX-TARGET','Current target'));await put(remove,unit('CTX-REMOVE','Removal candidate'));
 const base=await compileArchitectureGraph(root);assert(base.graph);assert.equal(base.diagnostics.length,0);
 const targetNode=base.graph.nodes.find(n=>n.id==='arcshape:CTX-TARGET');const removeNode=base.graph.nodes.find(n=>n.id==='arcshape:CTX-REMOVE');
 await put('.arcshape/proposals/replacement.md',unit('CTX-TARGET','Replacement',`replaces:\n  id: ${targetNode.id}\n  hash: ${targetNode.sourceDigest}\n`));
 await put('.arcshape/proposals/addition.md',unit('CTX-ADDED','Addition'));
 const indexed=await runArchitectureIndex([],{root});assert.equal(indexed.exitCode,0);
 const before=await inventory();const beforeHash=hash(JSON.stringify(before));const beforeIndex=hash(await readFile(join(root,'.git/index')));
 const cases=[
  {name:'compatibility',args:[],exit:0},
  {name:'strict links and native pins',args:['--strict','--links','--citations'],exit:0},
  {name:'guarded replacement and addition',args:['--strict','--citations','--proposal','.arcshape/proposals'],exit:0},
  {name:'guarded removal',args:['--strict','--citations','--remove',removeNode.id,'--expect-base',`${removeNode.id}=${removeNode.sourceDigest}`],exit:0},
  {name:'invalid removal guard',args:['--strict','--remove',removeNode.id,'--expect-base',`${removeNode.id}=sha256-v1:${'0'.repeat(64)}`],exit:1},
 ];
 const outcomes=[];
 for(const item of cases){
  const result=await runValidate(item.args,{cwd:root,emit:false});assert.equal(result.exitCode,item.exit,JSON.stringify({name:item.name,diagnostics:result.result.diagnostics}));
  const after=await inventory();assert.deepEqual(after,before,item.name);assert.equal(hash(await readFile(join(root,'.git/index'))),beforeIndex);
  outcomes.push({name:item.name,exitCode:result.exitCode,valid:result.result.valid,inventoryEntries:after.length,inventorySHA256:hash(JSON.stringify(after)),gitIndexSHA256:beforeIndex,unchanged:true});
 }
 assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:candidate,encoding:'utf8'}).trim(),candidateRuntime,'candidate changed during probe');
 console.log(JSON.stringify({candidateRuntime,node:process.version,platform:process.platform,observedAt:new Date().toISOString(),fixture:'actual Git repository with staged/unstaged tracked edits, hidden saved state, real graph cache, ignored binary, untracked source and symlink; no provider installed',beforeInventorySHA256:beforeHash,cases:outcomes,claims:'five controlled native validation cases only; no provider/platform/performance/release qualification'},null,2));
}finally{await rm(root,{recursive:true,force:true});}

// Descriptor-bound inventory reader matches the independently reviewed test helper.
async function readInventoryFile(path, pathStat) {
  const flags =
    fsConstants.O_RDONLY |
    (fsConstants.O_NOFOLLOW ?? 0) |
    (fsConstants.O_NONBLOCK ?? 0);
  const handle = await open(path, flags);
  try {
    const before = await handle.stat({ bigint: true });
    assertSameInventoryFile(path, pathStat, before);

    const pathBeforeRead = await lstat(path, { bigint: true });
    assertSameInventoryFile(path, pathStat, pathBeforeRead);
    const bytes = await handle.readFile();

    const after = await handle.stat({ bigint: true });
    const pathAfterRead = await lstat(path, { bigint: true });
    assertSameInventoryFile(path, before, after);
    assertSameInventoryFile(path, before, pathAfterRead);
    if (BigInt(bytes.length) !== after.size)
      throw new Error(`File changed while inventorying '${path}'.`);

    return bytes;
  } finally {
    await handle.close();
  }
}

function assertSameInventoryFile(path, expected, actual) {
  const sameFile =
    !actual.isSymbolicLink() &&
    actual.isFile() &&
    expected.dev === actual.dev &&
    expected.ino === actual.ino;
  const sameVersion =
    expected.size === actual.size &&
    expected.mtimeNs === actual.mtimeNs &&
    expected.ctimeNs === actual.ctimeNs;
  if (!sameFile || !sameVersion)
    throw new Error(`File changed while inventorying '${path}'.`);
}
