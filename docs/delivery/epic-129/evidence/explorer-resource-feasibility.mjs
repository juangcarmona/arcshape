import { createRequire } from 'node:module';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
const require=createRequire('/home/juan/.codex/worktrees/arcshape-129-candidate/arcshape/package.json');
const {chromium,firefox}=require('@playwright/test');
const {default:puppeteer}=await import(require.resolve('puppeteer'));
const directory=await mkdtemp(join(tmpdir(),'arcshape-explorer-resource-probe-'));
const detail='globalThis.arcshapeReceiveDetail({id:"arcshape:IF-RESERVE",text:"Synthetic reservation interface"});';
const loader='globalThis.arcshapeReceiveDetail=function(value){document.querySelector("output").textContent=value.id;};document.querySelector("button").addEventListener("click",function(){const script=document.createElement("script");script.src=new URL("detail.js",location.href).href;document.head.appendChild(script);});';
const hash=createHash('sha256').update(loader).digest('base64');
for(const [name,source] of [['self',"'self'"],['local',"'self' file:"]]){
const policy=`default-src 'none'; script-src 'sha256-${hash}' ${source}; img-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`;
await writeFile(join(directory,name+'.html'),`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27/%3E"><title>Throwaway CSP resource experiment</title><button>Load selected detail</button><output></output><script>${loader}</script>`);
}
await writeFile(join(directory,'detail.js'),detail);
const server=createServer(async(req,res)=>{try{const name=req.url.replace(/^\/preview\/docs\//,'').split('?')[0];if(!['self.html','local.html','detail.js'].includes(name)){res.writeHead(404);res.end();return;}res.setHeader('content-type',name.endsWith('.js')?'text/javascript':'text/html');res.end(await readFile(join(directory,name)));}catch{res.writeHead(500);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const port=server.address().port;
const results=[];
try{
for(const [engine,browserType,extra] of [['Chromium',chromium,{executablePath:await puppeteer.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']}],['Firefox',firefox,{}]]){
const browser=await browserType.launch({headless:true,...extra});
try{
for(const mode of ['file','static'])for(const policy of ['self','local']){
const page=await browser.newPage();const errors=[];const requests=[];
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});page.on('request',req=>requests.push(req.url()));
const target=mode==='file'?pathToFileURL(join(directory,policy+'.html')).href:`http://127.0.0.1:${port}/preview/docs/${policy}.html`;
await page.goto(target);await page.locator('button').click();
let loaded=false;try{await page.waitForFunction(()=>document.querySelector('output').textContent==='arcshape:IF-RESERVE',{},{timeout:2000});loaded=true;}catch{}
results.push({engine,version:browser.version(),mode,policy,loaded,externalRequests:requests.filter(url=>!url.startsWith('file:')&&!url.startsWith(`http://127.0.0.1:${port}/`)).length,errors});await page.close();
}
}finally{await browser.close();}
}
console.log(JSON.stringify({scope:'Isolated resource/CSP feasibility only; no Explorer qualification',results},null,2));
}finally{await new Promise(resolve=>server.close(resolve));await rm(directory,{recursive:true,force:true});}
