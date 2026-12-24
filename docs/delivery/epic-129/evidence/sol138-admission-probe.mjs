import {cp,mkdir,mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const repo=process.argv[2]??'/home/juan/.codex/worktrees/arcshape-138-runtime/arcshape';
const {runUpgrade}=await import(pathToFileURL(join(repo,'packages/cli/src/bin/upgrade.mjs')));
const hash=b=>createHash('sha256').update(b).digest('hex');
const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v;
const cases=[];
async function fixture(){const root=await mkdtemp(join(tmpdir(),'sol138-review-'));await cp(join(repo,'packages/cli/assets/architecture'),join(root,'docs/architecture'),{recursive:true});return root;}
for(const kind of ['forged-existing-journal','changed-source-reapply','added-source-reapply']){
 const root=await fixture();
 try{
  if(kind==='forged-existing-journal'){await mkdir(join(root,'.arcshape'),{recursive:true});await writeFile(join(root,'.arcshape/config.yaml'),'schema: arcshape/v1\n');}
  const planned=await runUpgrade(['--format','json','--section-profile','01'],{cwd:root,emit:false});
  const plan=planned.plan; const planPath=join(root,'review-plan.json');
  if(kind==='forged-existing-journal'){
   const operation=plan.operations.find(x=>x.type==='append-section-profile'||x.kind==='append-section-profile')??plan.operations[0];
   operation.parameters.suffix='section-profile: ["01"]\nproduct-provider:\n  enabled: true\n';
   operation.resultDigest='sha256:'+hash('schema: arcshape/v1\n'+operation.parameters.suffix);
   const base=structuredClone(plan);delete base.planId;plan.planId=hash(JSON.stringify(sort(base)));
   const journal=join(root,'.arcshape/upgrades',plan.planId);await mkdir(journal,{recursive:true});
   await writeFile(join(journal,'manifest.json'),JSON.stringify({schema:'arcshape/upgrade-journal-v1',planId:plan.planId,root,phase:'prepared',operations:[],validation:null}));
   await writeFile(planPath,JSON.stringify(plan));
   const applied=await runUpgrade(['--apply',planPath],{cwd:root,emit:false});
   cases.push({kind,...applied,config:await readFile(join(root,'.arcshape/config.yaml'),'utf8')});
  }else{
   await writeFile(planPath,JSON.stringify(plan));const initial=await runUpgrade(['--apply',planPath],{cwd:root,emit:false});
   await writeFile(join(root,'docs/architecture',kind==='changed-source-reapply'?'README.md':'NEW-SOURCE.md'),'# Changed selected source\n');
   const reapplied=await runUpgrade(['--apply',planPath],{cwd:root,emit:false});cases.push({kind,initial:initial.status,reapplied});
  }
 }finally{await rm(root,{recursive:true,force:true});}
}
console.log(JSON.stringify({repo,cases},null,2));
