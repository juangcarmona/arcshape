import { createRequire } from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const require=createRequire(process.cwd()+'/package.json');
const {chromium}=require('@playwright/test');
const folder='/home/juan/.cache/arcshape-176-preview';
const output=folder+'/ux-check-db16';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
for(const width of[1440,1920]){
const page=await browser.newPage({viewport:{width,height:width===1440?900:1080}});
await page.goto(pathToFileURL(folder+'/site-ux-final-camera/index.html').href+'#/explorer');
await page.locator('.explorer-node').first().waitFor();
await page.screenshot({path:output+'/'+width+'-overview.png'});
const snapshot=()=>page.evaluate(()=>({hash:location.hash,appearance:document.documentElement.getAttribute('data-appearance'),columns:[...document.querySelector('.explorer-workspace').children].map(e=>({class:e.className,width:e.getBoundingClientRect().width})),canvas:document.querySelector('.explorer-canvas').getBoundingClientRect().toJSON(),nodes:[...document.querySelectorAll('.explorer-node')].map(e=>({id:e.getAttribute('data-id'),rect:e.getBoundingClientRect().toJSON()}))}));
const before=await snapshot();await page.locator('.explorer-node').first().click();
await page.locator('.explorer-detail .detail-body .doc-body').waitFor();await page.screenshot({path:output+'/'+width+'-selected.png'});
const after=await snapshot();
await page.getByText('Filter by arc42 section',{exact:false}).click();
await page.screenshot({path:output+'/'+width+'-sections.png'});
await page.getByText('Filter by arc42 section',{exact:false}).click();
await page.getByRole('button',{name:'Hide filters'}).click();
await page.getByRole('button',{name:'Fit visible graph'}).click();
await page.screenshot({path:output+'/'+width+'-map-space.png'});
if(width===1440){await page.getByRole('button',{name:'Dark',exact:true}).click();await page.waitForFunction(()=>document.documentElement.getAttribute('data-appearance')==='dark');await page.screenshot({path:output+'/'+width+'-dark.png'});}
await writeFile(output+'/'+width+'.json',JSON.stringify({before,after},null,2));await page.close();
}
console.log('Captured current qualified-build composition at both desktop sizes.');await browser.close();
