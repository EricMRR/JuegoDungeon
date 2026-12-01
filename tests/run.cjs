const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const files=fs.readdirSync(__dirname).filter(file=>file.endsWith('.test.cjs')).sort();
const versions=process.argv.includes('--both')?['0.0.2','0.0.3']:[process.env.JUEGO_VERSION||'0.0.3'];
for(const version of versions){
 console.log(`Versión ${version}`);
 for(const file of files){
  if(version==='0.0.2'&&file==='architecture-v003.test.cjs')continue;
  const result=spawnSync(process.execPath,[path.join(__dirname,file)],{stdio:'inherit',env:{...process.env,JUEGO_VERSION:version}});
  if(result.status!==0)process.exit(result.status||1);
 }
}
