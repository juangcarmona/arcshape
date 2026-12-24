import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {compileArchitectureGraph} from '/home/juan/.codex/worktrees/arcshape-129-candidate/arcshape/packages/cli/src/architecture-artifacts/graph.mjs';
import {runArchitectureQuery} from '/home/juan/.codex/worktrees/arcshape-129-candidate/arcshape/packages/cli/src/architecture-artifacts/queries.mjs';
const root=await mkdtemp(join(tmpdir(),'root-product-binding-graph-'));
try {
 await mkdir(join(root,'docs/architecture/01-introduction'),{recursive:true});
 await writeFile(join(root,'docs/architecture/01-introduction/context.md'),'---\nid: CTX-product\ntype: context-definition\ntitle: Product capability\nsummary: Reviewed external capability\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: CAP-RESERVATIONS\n---\n\nArchitecture allocation only.\n');
 const loaded=await compileArchitectureGraph(root);let output='';let errors='';
 const result=await runArchitectureQuery(['context','--id','CTX-product','--depth','1','--purpose','decision','--format','json'],{root,stdout:{write:v=>output+=v},stderr:{write:v=>errors+=v}});
 const report=JSON.parse(output);
 console.log(JSON.stringify({revision:'470421964ae4b61d03350093190a7eae4b27903d',diagnostics:loaded.diagnostics,binding:loaded.graph.nodes[0].metadata['product-ref'],edges:loaded.graph.edges,queryExit:result.exitCode,queryProvider:report.provider,queryCoverage:report.coverage,queryItems:report.items,queryEdges:report.edges,errors},null,2));
} finally {await rm(root,{recursive:true,force:true});}
