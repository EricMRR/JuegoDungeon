const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const version=process.env.JUEGO_VERSION || '0.0.3';
if(!['0.0.2','0.0.3'].includes(version))throw new Error('JUEGO_VERSION debe ser 0.0.2 o 0.0.3.');
const entry=path.join(root,`index-${version}.html`),html=fs.readFileSync(entry,'utf8');
function scripts(includePresentation=false){
 const result=[];
 for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
  const id=match[1].match(/\bid="([^"]+)"/)?.[1],src=match[1].match(/\bsrc="([^"]+)"/)?.[1];
  if(!includePresentation && (id==='terrain-ui'||src?.includes('/presentation/')))continue;
  const filename=src?path.resolve(path.dirname(entry),src):`${entry}#${id}`;
  if(src&&!filename.startsWith(root+path.sep))throw new Error('Script fuera del proyecto.');
  result.push({filename,code:src?fs.readFileSync(filename,'utf8'):match[2]});
 }
 return result;
}
function load(context,includePresentation=false){for(const script of scripts(includePresentation))vm.runInContext(script.code,context,{filename:script.filename});return context;}
module.exports={html,load,scripts,version,entry};
