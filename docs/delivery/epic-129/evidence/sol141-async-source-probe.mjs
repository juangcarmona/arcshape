import {cp,mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
const repo='/home/juan/.codex/worktrees/arcshape-141-runtime/arcshape';
const {syncConfluencePages}=await import(pathToFileURL(join(repo,'packages/cli/src/bin/confluence-pages.mjs')));
const root=await mkdtemp(join(tmpdir(),'sol141-async-review-'));const cwd=process.cwd();
await cp(join(repo,'packages/cli/assets/architecture'),join(root,'docs/architecture'),{recursive:true});
const pages=new Map();let writes=0;let mutatedAt=0;
const json=x=>new Response(JSON.stringify(x),{status:200,headers:{'content-type':'application/json'}});
global.fetch=async(input,init={})=>{const url=new URL(input),method=init.method??'GET';if(url.pathname.endsWith('/parent'))return json({id:'parent',spaceId:'space',version:{number:1},title:'Parent'});if(method==='POST'){const body=JSON.parse(init.body),id=String(++writes);pages.set(id,{id,title:body.title,spaceId:'space',version:{number:1},body:{storage:{value:body.body.value}}});if(writes===1){const file=join(root,'docs/architecture/README.md');await writeFile(file,(await readFile(file,'utf8'))+'\nCHANGED DURING FIRST REMOTE WRITE\n');mutatedAt=writes;}return json({id});}const page=pages.get(url.pathname.split('/').at(-1));if(method==='PUT'){writes++;const body=JSON.parse(init.body);page.version.number=body.version.number;page.body.storage.value=body.body.value;}return json(page);};
process.env.CONFLUENCE_EMAIL='review@example.test';process.env.CONFLUENCE_API_TOKEN='not-a-token';process.chdir(root);
const stdout=process.stdout.write;process.stdout.write=()=>true;
try{const result=await syncConfluencePages({baseUrl:'https://example.test/wiki',spaceId:'space',parentId:'parent'});stdout.call(process.stdout,JSON.stringify({result,mutatedAt,writes,writesAfterSourceChange:writes-mutatedAt},null,2)+'\n');}finally{process.stdout.write=stdout;process.chdir(cwd);await rm(root,{recursive:true,force:true});}
