import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {cp,mkdtemp,mkdir,readFile,realpath,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const repository=resolve(process.argv[2]);
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:repository,encoding:'utf8'}).trim();
const api=await import(pathToFileURL(join(repository,'packages/cli/src/architecture-artifacts/index.mjs')));
const {compileArchitectureGraph}=await import(pathToFileURL(join(repository,'packages/cli/src/architecture-artifacts/graph.mjs')));
const {loadDocs}=await import(pathToFileURL(join(repository,'packages/cli/src/arc42-site/loadDocs.mjs')));
const {createArchitectureCitation}=await import(pathToFileURL(join(repository,'packages/cli/src/architecture-artifacts/citations/create.mjs')));
const {runArchitectureQuery}=await import(pathToFileURL(join(repository,'packages/cli/src/architecture-artifacts/queries.mjs')));
const {resolveProductMetadata,expandProductContext}=await import(pathToFileURL(join(repository,'packages/cli/src/product-provider-v1.mjs')));
const productCli=createRequire(join(repository,'package.json')).resolve('@prodshape/cli/dist/bin.js');
const observed=[];
const metadata=(id,type,fields={})=>({id,type,title:id,summary:`${id} purpose`,'arc42-section':'05',status:'current',file:`docs/architecture/05-building-block-view/${id}.md`,...fields});
const a=metadata('BLK-a','building-block',{responsibility:'A','part-of':'BLK-b'});
const b=metadata('BLK-b','building-block',{responsibility:'B','part-of':'BLK-a'});
const quality=metadata('QA-a','quality-scenario',{stimulus:'Traffic',response:'Serve'});
const invalid=[a,b,{...a,'part-of':undefined},quality,metadata('LINK-wrong','connection',{source:{element:'BLK-a'},destination:{element:'QA-a'},interaction:'Calls'}),metadata('ADR-a','architecture-decision',{decision:'A',supersedes:['ADR-b']}),metadata('ADR-b','architecture-decision',{decision:'B',supersedes:['ADR-a']})];
const diagnostics=api.validateRelationships(invalid);
for(const [code,field] of [['ARTIFACT_ID_DUPLICATE','id'],['RELATIONSHIP_TARGET_KIND_INVALID','destination.element'],['COMPOSITION_CYCLE','part-of'],['ADR_SUPERSESSION_CYCLE','supersedes']]){
 const rows=diagnostics.filter(d=>d.code===code&&d.field===field);assert(rows.length,`${code}:${field}`);for(const row of rows)assert(row.file?.startsWith('docs/architecture/'),JSON.stringify(row));observed.push({code,field,sources:rows.map(d=>d.file)});
}
const participants=[metadata('PART-a','participant',{category:'external-system',boundary:'A'}),metadata('PART-b','participant',{category:'external-system',boundary:'B'})];
assert.deepEqual(api.validateRelationships([...participants,metadata('LINK-a','connection',{source:{element:'PART-a'},destination:{element:'PART-b'},interaction:'Call B'}),metadata('LINK-b','connection',{source:{element:'PART-b'},destination:{element:'PART-a'},interaction:'Call A'})]),[]);
observed.push({case:'runtime-call-cycle',valid:true});
const kinds=['context-definition','architecture-view','stakeholder','constraint','solution-approach','participant','building-block','interface','connection','runtime-scenario','deployment-environment','infrastructure-node','deployment','crosscutting-concept','architecture-decision','quality-scenario','risk','technical-debt','technical-term'];
assert.deepEqual(Object.keys(api.ARTIFACT_TYPES).sort(),kinds.sort());assert.equal(api.CONTRACT_VERSION,'arcshape/v1');assert.deepEqual(api.CURRENT_STATUSES,['draft','proposed','current','superseded','retired']);assert.notEqual(api.qualifyIdentity('arcshape','TERM-SAME'),api.qualifyIdentity('productshape','TERM-SAME'));
const owner=metadata('BLK-owner','building-block',{responsibility:'Own API'});
const child=metadata('BLK-child','building-block',{responsibility:'Storage','part-of':'BLK-owner'});
const iface=metadata('IF-a','interface',{owner:'BLK-owner','interface-contract':'HTTP'});
const endpoint=(id,element)=>metadata(id,'connection',{source:{element,interface:'IF-a'},destination:{element:'BLK-owner',interface:'IF-a'},interaction:'Use interface'});
const implicit=api.validateRelationships([owner,child,iface,endpoint('LINK-implicit','BLK-child')]);
assert(implicit.some(d=>d.code==='CONNECTION_INTERFACE_NOT_IMPLEMENTED'&&d.field==='source.interface'),JSON.stringify(implicit));
assert.deepEqual(api.validateRelationships([owner,{...child,'implements-interfaces':['IF-a']},iface,endpoint('LINK-explicit','BLK-child')]),[]);
observed.push({case:'explicit-descendant-implementation',implicit:implicit.map(d=>({code:d.code,field:d.field})),explicitValid:true});
const mismatch=api.validateArtifact(metadata('IF-mismatch','interface',{owner:'BLK-owner','interface-contract':'HTTP','arc42-section':'06'}),{file:'docs/architecture/05-building-block-view/IF-mismatch.md',containingSection:'05'});
assert(mismatch.some(d=>d.code==='ARTIFACT_SECTION_MISMATCH'&&d.field==='arc42-section'));
const {file:legacyPath,...legacy}=metadata('ADR-legacy','architecture-decision',{status:'Accepted',decision:'Retain history'});assert.deepEqual(api.validateLegacyArtifact(legacy),[]);assert.equal(legacy.status,'Accepted');assert.deepEqual(api.applicabilityFor(legacy,'decides-for'),{state:'unknown',targets:[]});assert(api.validateLegacyArtifact({...legacy,status:'Unrecognized'}).some(d=>d.code==='ARTIFACT_STATUS_UNSUPPORTED'));
const root=await realpath(await mkdtemp(join(tmpdir(),'arcshape-contract-acceptance-')));
try{
 const docsDir=join(root,'docs/architecture');await cp(join(repository,'tests/fixtures/architecture-artifacts/mixed'),docsDir,{recursive:true});await mkdir(join(root,'.arcshape'),{recursive:true});await writeFile(join(root,'.arcshape/config.yaml'),'schema: arcshape/v1\nsection-profile: ["05"]\n');
 const docs=await loadDocs(docsDir,{root});assert.equal(docs.sections.length,1);assert.equal(docs.sections[0].number,'05');assert(docs.sections[0].supporting.some(x=>x.file.endsWith('BLK-storage/README.md')));
 const graph=await compileArchitectureGraph(root);assert(graph.graph,JSON.stringify(graph.diagnostics));assert.deepEqual(graph.graph.nodes.map(x=>x.localId),['BLK-storage']);assert.equal(graph.graph.edges.length,0);
 const fixtureBody=await readFile(join(docsDir,'05-building-block-view/BLK-storage/README.md'),'utf8');const parsed=api.parseArtifactMarkdown(fixtureBody);assert.equal(parsed.metadata.id,'BLK-storage');assert(parsed.body.includes('id: narrative-example'));
 observed.push({case:'mixed-partial-profile',sections:docs.sections.map(x=>x.number),nodes:graph.graph.nodes.map(x=>x.id),edges:graph.graph.edges.length,bodyExampleAdditionalIdentities:0});
 const local='---\nid: CTX-local\ntype: context-definition\ntitle: Local capability\nsummary: Local implementation premise\narc42-section: "05"\nstatus: current\ncategory: capability\ndefinition: Reuse the local scheduler.\n---\nArchitecture-specific premise.\n';
 const bound='---\nid: CTX-product\ntype: context-definition\ntitle: Product capability binding\nsummary: Architectural allocation of a product capability\narc42-section: "05"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: CAP-LOCAL\n---\nAllocation only, no copied product definition.\n';
 await writeFile(join(docsDir,'05-building-block-view/CTX-local.md'),local);await writeFile(join(docsDir,'05-building-block-view/CTX-product.md'),bound);
 const citation=await createArchitectureCitation({root,id:'CTX-local'});assert.equal(citation.ok,true,JSON.stringify(citation));assert.match(citation.marker,/arcshape:cite id="CTX-local" hash="sha256-v1:[0-9a-f]{64}"/);
 const withContexts=await compileArchitectureGraph(root);assert(withContexts.graph,JSON.stringify(withContexts.diagnostics));const boundNode=withContexts.graph.nodes.find(x=>x.id==='arcshape:CTX-product');assert.equal(boundNode.metadata.definition,undefined);assert(withContexts.graph.edges.some(x=>x.from===boundNode.id&&x.to==='productshape:CAP-LOCAL'&&x.relation==='product-ref'));
 const source=await readFile(join(root,'.arcshape/config.yaml'),'utf8');assert(!source.includes('product-provider'));observed.push({case:'standalone-and-bound-context',localCitation:await api.validateArtifact({...api.parseArtifactMarkdown(local).metadata}),citable:!!citation.marker,providerInstalled:false,productBodyCopied:false,qualifiedBinding:'productshape:CAP-LOCAL'});
 let output='';const result=await runArchitectureQuery(['context','--id','CTX-product','--purpose','decision','--format','json'],{root,stdout:{write:x=>{output+=x}},stderr:{write:()=>{}}});observed.push({case:'required-product-context-before-repair',exitCode:result.exitCode,outputBytes:Buffer.byteLength(output),claims:'candidate excludes rejected135 source; no new completeness assertion'});

 await cp(join(repository,'docs/product/model'),join(root,'custom/product/model'),{recursive:true});await mkdir(join(root,'.product'),{recursive:true});await writeFile(join(root,'.product/config.yaml'),'version: v1alpha1\nproduct-root: custom/product\n');
 await writeFile(join(root,'.arcshape/config.yaml'),'schema: arcshape/v1\nsection-profile: ["05"]\nproduct-provider:\n  enabled: true\n');
 const equalId='TERM-ARCHITECTURE-DOCUMENTATION';
 await writeFile(join(docsDir,'05-building-block-view/CTX-product.md'),bound.replace('CAP-LOCAL',equalId));
 await writeFile(join(docsDir,'05-building-block-view/TERM-local.md'),'---\nid: TERM-ARCHITECTURE-DOCUMENTATION\ntype: technical-term\ntitle: Local implementation vocabulary\nsummary: Technical usage allocated to this architecture.\narc42-section: "05"\nstatus: current\ndefinition: A local implementation label, separate from the product definition.\nexternal-ref:\n  provider: productshape\n  id: TERM-ARCHITECTURE-DOCUMENTATION\n---\nLocal technical meaning.\n');
 const equalGraph=await compileArchitectureGraph(root);assert(equalGraph.graph,JSON.stringify(equalGraph.diagnostics));const qualifiedLocal=`arcshape:${equalId}`,qualifiedProduct=`productshape:${equalId}`;assert(equalGraph.graph.nodes.some(x=>x.id===qualifiedLocal));assert(!equalGraph.graph.nodes.some(x=>x.id===qualifiedProduct));assert(equalGraph.graph.edges.some(x=>x.from===qualifiedLocal&&x.to===qualifiedProduct&&x.relation==='external-ref'));
 const product=await resolveProductMetadata({root,id:equalId,cliPath:productCli});assert.equal(product.availability,'available',JSON.stringify(product));assert.equal(product.referenceState,'current');assert.equal(product.reference.type,'domain-term');assert.equal(product.reference.source,'custom/product/model/domain/terms/term-architecture-documentation.md');assert.equal(product.packageVersion,'0.26.0');
 const expanded=await expandProductContext({root,id:equalId,cliPath:productCli,maxRelated:0,maxEnvelopeBytes:8192});assert.equal(expanded.referenceState,'current',JSON.stringify(expanded));assert(expanded.content.body.includes('canonical Markdown narrative'));assert(!expanded.content.body.includes('A local implementation label'));assert(!equalGraph.graph.nodes.find(x=>x.id===qualifiedLocal).metadata.definition.includes('canonical Markdown narrative'));
 assert.equal(equalGraph.graph.nodes.find(x=>x.id==='arcshape:CTX-product').metadata.definition,undefined);assert(equalGraph.graph.edges.some(x=>x.from==='arcshape:CTX-product'&&x.to===qualifiedProduct&&x.relation==='product-ref'));
 observed.push({case:'actual-product-bound-context',providerVersion:product.packageVersion,qualifiedBinding:qualifiedProduct,providerSource:product.reference.source,localDefinitionAbsent:true,canonicalProductSources:1});
 observed.push({case:'equal-looking-local-and-public-product-term',localId:qualifiedLocal,externalId:qualifiedProduct,localType:'technical-term',providerType:product.reference.type,providerVersion:product.packageVersion,providerSource:product.reference.source,providerDigest:product.reference.digest,providerContextBodyBytes:Buffer.byteLength(expanded.content.body),copiedProviderBodyInNativeMetadata:false,approvalInferred:false});
 await mkdir(join(docsDir,'09-architecture-decisions'),{recursive:true});await writeFile(join(docsDir,'09-architecture-decisions/README.md'),'---\ntitle: Architecture decisions\narc42-section: "09"\ndescription: Decision history navigation.\n---\n# Decisions\n');
 const legacySource='docs/architecture/09-architecture-decisions/ADR-0019.md';
 await writeFile(join(root,legacySource),'---\nid: ADR-0019\ntitle: Unscoped legacy decision\nstatus: Accepted\n---\n# Unscoped legacy decision\nPreserve its history without inferring applicability.\n');
 await writeFile(join(root,'.arcshape/config.yaml'),'schema: arcshape/v1\nsection-profile: ["05", "09"]\nproduct-provider:\n  enabled: true\n');
 for(const acknowledge of [false,true]){let text='';let errors='';const args=['context','--id','BLK-storage','--purpose','decision','--format','json',...(acknowledge?['--acknowledge',legacySource]:[])];const response=await runArchitectureQuery(args,{root,stdout:{write:x=>text+=x},stderr:{write:x=>errors+=x}});assert.equal(response.exitCode,0,errors);const report=JSON.parse(text);assert.equal(report.coverage.reviewComplete,false);assert(report.coverage.unclassifiedSources.some(x=>x.path===legacySource),JSON.stringify(report.coverage));observed.push({case:'legacy-decision-applicability',acknowledged:acknowledge,reviewComplete:report.coverage.reviewComplete,unclassifiedSource:legacySource});}
 const config={schema:'arcshape/v1','architecture-roots':['docs/architecture'],'consumer-roots':['docs','openspec'],exclusions:['**/generated/**'],'section-profile':['01','05','09'],'product-provider':{enabled:false}};
 assert.deepEqual(api.validateProjectConfig(config),[]);assert(api.validateProjectConfig({...config,schema:'arcshape/v9'}).some(x=>x.code==='ARTIFACT_VERSION_UNSUPPORTED'));observed.push({case:'literal-r3-vocabulary-and-envelope',kinds:kinds.length,statuses:api.CURRENT_STATUSES,schema:api.CONTRACT_VERSION,ordinaryFolderTopologyInvented:false});

}finally{await rm(root,{recursive:true,force:true});}
assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:repository,encoding:'utf8'}).trim(),revision);
console.log(JSON.stringify({repository:'juangcarmona/arcshape',repositoryId:1421716074,revision,node:process.version,platform:process.platform,observed,limitations:['Linux source-level contract observations, not hosted platform or human qualification','Provider current metadata/content describes observed bytes, not human product approval','No full S/L performance, release eligibility or implementation conformance follows from these contract cases']},null,2));
