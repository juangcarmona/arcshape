import fsp from 'node:fs/promises';import {syncBuiltinESMExports} from 'node:module';import {tmpdir} from 'node:os';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
const repo='/home/juan/.codex/worktrees/arcshape-141-runtime/arcshape';const root=await fsp.mkdtemp(join(tmpdir(),'sol141-vault-review-'));const cwd=process.cwd();const destination=join(root,'vault/export/README.md');let armed=false,hits=0;
const originalRead=fsp.readFile;
fsp.readFile=async(path,...args)=>{const bytes=await originalRead(path,...args);if(armed&&String(path)===destination){armed=false;hits++;await fsp.writeFile(destination,'# Concurrent custom vault edit\n');}return bytes;};syncBuiltinESMExports();
const {runSync}=await import(pathToFileURL(join(repo,'packages/cli/src/bin/sync.mjs')));
const stdout=process.stdout.write;process.stdout.write=()=>true;
try{await fsp.cp(join(repo,'packages/cli/assets/architecture'),join(root,'docs/architecture'),{recursive:true});await fsp.mkdir(join(root,'vault'));process.chdir(root);
const initial=await runSync(['obsidian','--vault','vault','--path','export']);
await fsp.writeFile(join(root,'docs/architecture/README.md'),'# Updated architecture source\n');armed=true;
const result=await runSync(['obsidian','--vault','vault','--path','export']);
const actual=await originalRead(destination,'utf8');stdout.call(process.stdout,JSON.stringify({initial:initial.exitCode,result,hits,actual},null,2)+'\n');
}finally{process.stdout.write=stdout;process.chdir(cwd);fsp.readFile=originalRead;syncBuiltinESMExports();await fsp.rm(root,{recursive:true,force:true});}
