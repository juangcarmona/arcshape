import { generatePerformanceSeed } from '/home/juan/.codex/worktrees/arcshape-133-snapshot-lookup/arcshape/scripts/architecture-performance-seed.mjs';
import { openArchitectureMetadataSnapshot } from '/home/juan/.codex/worktrees/arcshape-133-snapshot-lookup/arcshape/packages/cli/src/architecture-artifacts/queries.mjs';
import { mkdtemp, mkdir, readFile, writeFile, rm, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { cpus, totalmem, platform, release, arch } from 'node:os';
const out='/home/juan/.cache/arcshape-133-snapshot-lookup/metadata-lookup';
const digest=b=>createHash('sha256').update(b).digest('hex');
const report={schema:'arcshape/local-metadata-lookup-observation-v1',diagnostic:true,qualificationEligible:false,limitations:['Shared active host; no reference-host qualification.','In-process metadata lookup only; no spawned CLI query, context or impact result.','Imported SDK before preparation timing; OS cache not flushed.'],source:'17e6856c8865b5d1274b2641336e61f08626d536',runtime:{node:process.version,platform:platform(),release:release(),arch:arch(),cpus:cpus().length,totalMemory:totalmem()},warmups:5,timedSamples:100,profiles:[]};
report.sources={};
for(const path of ['packages/cli/src/architecture-artifacts/queries.mjs','scripts/architecture-performance-seed.mjs'])report.sources[path]=digest(await readFile('/home/juan/.codex/worktrees/arcshape-133-snapshot-lookup/arcshape/'+path));
report.observationScriptSha256=digest(await readFile(new URL(import.meta.url)));
const temporary=await mkdtemp(out+'/fixtures-');
const checkpoint=()=>writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');
try{
 for(const profile of ['S','L']){
  const root=temporary+'/'+profile;await mkdir(root);
  const {manifest,manifestPath}=await generatePerformanceSeed({profile,outputDir:root});
  const manifestBytes=await readFile(manifestPath);await writeFile(out+'/manifest-'+profile+'.json',manifestBytes);
  const requestedIds=[...new Set([manifest.fixedQueries.find(q=>q.id==='show-first-artifact').input.id,...manifest.boundedDecisionNeighborhood.expectedContextArtifactIds])].map(id=>id.includes(':')?id:'arcshape:'+id);
  const row={profile,operation:'metadata-lookup',requestedIds,manifestSha256:digest(manifestBytes),generatorVersion:manifest.generatorVersion,seed:manifest.seed,artifactCount:manifest.artifactCount,fileCount:manifest.fileCount,inventorySha256:manifest.inventorySha256,sourceBytes:manifest.authoredUtf8Bytes.total,samples:[],warmupSamples:[]};report.profiles.push(row);await checkpoint();
  for(const file of manifest.files){const bytes=await readFile(root+'/'+file.path);if(digest(bytes)!==file.sha256||bytes.length!==file.bytes)throw Error('Manifest source mismatch '+file.path);}
  try{await stat(root+'/.arcshape/cache/index-v2.json');row.initialCache='present';}catch(e){if(e.code!=='ENOENT')throw e;row.initialCache='absent';}
  const start=performance.now();const handle=await openArchitectureMetadataSnapshot({root});row.preparationMs=performance.now()-start;row.snapshot=handle.snapshot;
  for(let i=0;i<105;i++){
   const id=requestedIds[i%requestedIds.length];const t=performance.now();
   const result=handle.lookupArtifactMetadata(id,{maxBytes:16384});const serialized=JSON.stringify(result);const bytes=Buffer.byteLength(serialized,'utf8');const elapsedMs=performance.now()-t;
   if(result.item?.id!==id||result.freshness!=='snapshot-as-of'||bytes>16384||Object.hasOwn(result.item,'body'))throw Error('Lookup contract mismatch');
   const sample={id,elapsedMs,outputBytes:bytes,outputSha256:digest(serialized)};
   (i<5?row.warmupSamples:row.samples).push(sample);
  }
  const sorted=row.samples.map(s=>s.elapsedMs).sort((a,b)=>a-b);row.medianMs=sorted[Math.ceil(sorted.length*.5)-1];row.p95Ms=sorted[Math.ceil(sorted.length*.95)-1];row.maximumMs=sorted.at(-1);
  for(const file of manifest.files){const bytes=await readFile(root+'/'+file.path);if(digest(bytes)!==file.sha256||bytes.length!==file.bytes)throw Error('Manifest changed '+file.path);}
  row.manifestSourcesPreserved=true;await checkpoint();console.log(JSON.stringify({profile,preparationMs:row.preparationMs,p95Ms:row.p95Ms,maxMs:row.maximumMs,samples:row.samples.length,ids:requestedIds.length}));
 }
}finally{await rm(temporary,{recursive:true,force:true});report.generatedFixturesRemoved=true;await checkpoint();}
