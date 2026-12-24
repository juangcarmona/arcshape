import assert from 'node:assert/strict';
import {constants as fsConstants} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cp,lstat,mkdir,mkdtemp,open,readFile,readdir,readlink,realpath,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const repository=resolve(process.argv[2]);
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:repository,encoding:'utf8'}).trim();
const {compileArchitectureGraph,createProposalGraph,loadFreshArchitectureGraph,runArchitectureIndex,selectArchitectureLifecycle}=await import(pathToFileURL(join(repository,'packages/cli/src/architecture-artifacts/graph.mjs')));
const {runArchitectureQuery}=await import(pathToFileURL(join(repository,'packages/cli/src/architecture-artifacts/queries.mjs')));
const {runValidate}=await import(pathToFileURL(join(repository,'packages/cli/src/bin/validate.mjs')));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const root=await realpath(await mkdtemp(join(tmpdir(),'arcshape-graph-acceptance-')));
const rows=[];let activeCase;const claims=['Linux bounded contract/invariance evidence only','Explicit index builds and fixture setup mutations are intentional and are outside each read-only before/after interval','No export-owner completeness, S/L latency, hosted platform, release or human qualification'];
async function put(path,bytes){const full=join(root,path);await mkdir(dirname(full),{recursive:true});await writeFile(full,bytes);}
async function inventory(){const entries=[];async function visit(path=''){for(const name of (await readdir(join(root,path))).sort()){const relative=path?`${path}/${name}`:name;const full=join(root,relative);const info=await lstat(full,{bigint:true});if(info.isDirectory()){entries.push({path:relative,type:'directory',mode:Number(info.mode)});await visit(relative);}else if(info.isSymbolicLink())entries.push({path:relative,type:'symlink',target:await readlink(full)});else{assert(info.isFile());const bytes=await readInventoryFile(full,info);entries.push({path:relative,type:'file',mode:Number(info.mode),bytes:bytes.length,sha256:sha(bytes)});}}}await visit();return entries;}
async function readOnlyCase(name,operation,check){activeCase=name;const before=await inventory();const result=await operation();check(result);const after=await inventory();assert.deepEqual(after,before,name);rows.push({name,unchanged:true,inventoryEntries:before.length,inventorySHA256:sha(JSON.stringify(before))});return result;}
try{
 await cp(join(repository,'packages/cli/src/templates/architecture/examples/f-core/artifacts'),join(root,'docs/architecture/artifacts'),{recursive:true});
 await put('.gitignore','.arcshape/cache/\ndocs/architecture/artifacts/CTX-ignored.md\n');await put('.arcshape/session.json','{"phase":"saved","owner":"fixture"}\n');await put('.hidden-untracked.bin',Buffer.from([0,255,1,2]));
 execFileSync('git',['init','-q'],{cwd:root});execFileSync('git',['add','--','docs/architecture','.gitignore'],{cwd:root});execFileSync('git',['-c','user.name=ArcShape fixture','-c','user.email=fixture@example.invalid','commit','-qm','canonical fixture'],{cwd:root});
 const target='docs/architecture/artifacts/IF-RESERVE.md';const original=await readFile(join(root,target));const fixedTime=new Date('2026-01-01T00:00:00.000Z');let h=await open(join(root,target),'r+');try{await h.utimes(fixedTime,fixedTime);}finally{await h.close();}
 let built=await runArchitectureIndex([],{root});assert.equal(built.exitCode,0,JSON.stringify(built));const cachePath=built.path;const base=await compileArchitectureGraph(root);assert(base.graph,JSON.stringify(base.diagnostics));const initialJSON=JSON.stringify(base.graph);const currentJSON=JSON.stringify(selectArchitectureLifecycle(base.graph).graph);const id='arcshape:IF-RESERVE';const digest=base.graph.nodes.find(n=>n.id===id).sourceDigest;
 await readOnlyCase('fresh current index',()=>runArchitectureIndex(['--check'],{root}),r=>assert.equal(r.status,'current'));
 const edited=Buffer.from(original);edited[edited.length-2]=edited[edited.length-2]===0x21?0x2e:0x21;h=await open(join(root,target),'r+');try{await h.write(edited,0,edited.length,0);await h.utimes(fixedTime,fixedTime);assert.equal((await h.stat()).mtime.getTime(),fixedTime.getTime());}finally{await h.close();}
 const fresh=await readOnlyCase('same-size changed body with exactly restored mtime rejects old cache',()=>loadFreshArchitectureGraph(root),r=>{assert(r.graph,JSON.stringify(r.diagnostics));assert.equal(r.source,'memory');assert.notEqual(r.graph.nodes.find(n=>n.id===id).sourceDigest,digest);assert.equal(r.graph.inventory.find(x=>x.path===target).bytes,original.length);});
 await put(target,original);
 await writeFile(cachePath,'{invalid-cache');await readOnlyCase('corrupt cache read-only memory fallback',()=>loadFreshArchitectureGraph(root),r=>{assert(r.graph);assert.equal(r.source,'memory');assert.equal(sha(JSON.stringify(r.graph)),sha(currentJSON),'same current-lifecycle graph');});await readOnlyCase('corrupt index check read-only',()=>runArchitectureIndex(['--check'],{root}),r=>assert.equal(r.status,'stale-or-corrupt'));
 await rm(cachePath);await readOnlyCase('missing cache read-only memory fallback',()=>loadFreshArchitectureGraph(root),r=>{assert(r.graph);assert.equal(r.source,'memory');assert.equal(sha(JSON.stringify(r.graph)),sha(currentJSON),'same current-lifecycle graph');});await readOnlyCase('missing index check read-only',()=>runArchitectureIndex(['--check'],{root}),r=>assert.equal(r.status,'missing'));
 built=await runArchitectureIndex([],{root});assert.equal(built.exitCode,0);
 const extra='---\nid: CTX-ignored\ntype: context-definition\ntitle: Ignored local premise\nsummary: An authored ignored source is still discoverable.\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Observe authored ignored sources.\n---\nLocally authored context.\n';await put('docs/architecture/artifacts/CTX-ignored.md',extra);
 await readOnlyCase('ignored untracked addition invalidates index and remains discoverable',()=>loadFreshArchitectureGraph(root),r=>{assert.equal(r.source,'memory');assert(r.graph.nodes.some(x=>x.id==='arcshape:CTX-ignored'));});await rm(join(root,'docs/architecture/artifacts/CTX-ignored.md'));
 const proposalPath='.arcshape/proposals/interface.md';const proposal=original.toString('utf8').replace('title: Reserve a resource','title: Reviewed interface proposal').replace('\n---\n',`\nreplaces:\n  id: ${id}\n  hash: ${digest}\n---\n`);await put(proposalPath,proposal);
 await readOnlyCase('guarded F-CORE interface replacement is virtual',()=>createProposalGraph(base.graph,[proposalPath],{root,expectBase:[`${id}=${digest}`]}),r=>{assert(r.graph,JSON.stringify(r.diagnostics));assert.equal(r.graph.nodes.find(x=>x.id===id).title,'Reviewed interface proposal');assert.equal(base.graph.nodes.find(x=>x.id===id).title,'Reserve a resource');});assert.deepEqual(await readFile(join(root,target)),original);assert.equal(JSON.stringify((await compileArchitectureGraph(root)).graph),initialJSON);
 await put('docs/architecture/native-proposal.md',`# Native consumer\n\n<!-- arcshape:cite id="IF-RESERVE" hash="${digest}" -->\n`);
 await readOnlyCase('actual impact retains valid F-CORE proposal and effective stale native pin',async()=>{let output='',error='';const result=await runArchitectureQuery(['impact','--id','IF-RESERVE','--proposal',proposalPath,'--expect-base',`${id}=${digest}`,'--format','json'],{root,stdout:{write:v=>output+=v},stderr:{write:v=>error+=v}});return {...result,error,report:output?JSON.parse(output):null};},r=>{assert.equal(r.exitCode,0,r.error);assert.equal(r.report.states.proposed.state,'available');assert.equal(r.report.citations.proposed.state,'available');assert(r.report.citations.proposed.observations.some(x=>x.targetId===id&&x.consumer==='docs/architecture/native-proposal.md'&&x.status==='stale'),JSON.stringify(r.report.citations));});
 await readOnlyCase('actual validator accepts F-CORE overlay with located stale proposal citation',()=>runValidate(['--proposal','.arcshape/proposals','--citations'],{cwd:root,emit:false}),r=>{assert.equal(r.result.checks.proposal.status,'verified',JSON.stringify(r.result.checks.proposal));assert.equal(r.result.checks.proposalCitations.status,'stale',JSON.stringify(r.result.checks.proposalCitations));assert.equal(r.result.checks.sourceSnapshot.status,'verified',JSON.stringify(r.result.checks.sourceSnapshot));assert.equal(r.result.checks.structure.status,'invalid','The intentionally artifact-only fixture has no narrative section baseline; do not claim whole validation success.');});
 await rm(join(root,'docs/architecture/native-proposal.md'));
 await put('.arcshape/proposals/duplicate.md',proposal);await readOnlyCase('same-layer proposal duplicate is diagnosed',()=>createProposalGraph(base.graph,[proposalPath,'.arcshape/proposals/duplicate.md'],{root,expectBase:[`${id}=${digest}`]}),r=>{assert.equal(r.graph,null);assert(r.diagnostics.some(x=>x.code==='PROPOSAL_DUPLICATE_ID'&&x.field==='id'));});
 await put('.arcshape/proposals/collision.md',original);await readOnlyCase('unguarded addition cannot replace existing identity',()=>createProposalGraph(base.graph,['.arcshape/proposals/collision.md'],{root}),r=>{assert.equal(r.graph,null);assert(r.diagnostics.some(x=>x.code==='PROPOSAL_ID_COLLISION'&&x.field==='id'));});
 const wrong=`sha256-v1:${'0'.repeat(64)}`;await put(proposalPath,proposal.replace(digest,wrong));await readOnlyCase('stale explicit replacement digest fails',()=>createProposalGraph(base.graph,[proposalPath],{root,expectBase:[`${id}=${wrong}`]}),r=>{assert.equal(r.graph,null);assert(r.diagnostics.some(x=>x.code==='PROPOSAL_BASE_STALE'));});
 await readOnlyCase('missing removal guard fails',()=>createProposalGraph(base.graph,[],{root,removals:[id]}),r=>{assert.equal(r.graph,null);assert(r.diagnostics.some(x=>x.code==='PROPOSAL_REMOVAL_GUARD_REQUIRED'));});
 await readOnlyCase('stale removal guard fails',()=>createProposalGraph(base.graph,[],{root,removals:[id],expectBase:[`${id}=${wrong}`]}),r=>{assert.equal(r.graph,null);assert(r.diagnostics.some(x=>x.code==='PROPOSAL_BASE_STALE'));});
 assert.equal(JSON.stringify((await compileArchitectureGraph(root)).graph),initialJSON);assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:repository,encoding:'utf8'}).trim(),revision);
 console.log(JSON.stringify({repository:'juangcarmona/arcshape',repositoryId:1421716074,revision,node:process.version,platform:process.platform,fixture:'canonical F-CORE25/44/44, real Git/index, hidden untracked bytes, saved state, real owned cache and ignored untracked authored addition',graphSHA256:sha(initialJSON),cases:rows,limitations:['Linux bounded contract/invariance evidence only','Explicit index builds and fixture setup mutations are intentional and are outside each read-only before/after interval','No export-owner completeness, S/L latency, hosted platform, release or human qualification']},null,2));
}catch(error){console.log(JSON.stringify({repository:'juangcarmona/arcshape',repositoryId:1421716074,revision,node:process.version,platform:process.platform,state:'failed',passedCases:rows,failedCase:activeCase,message:error.message,limitations:claims},null,2));throw error;}finally{await rm(root,{recursive:true,force:true});}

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
