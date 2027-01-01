import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';

const fail = msg => {throw new Error(msg)};
function inspect(path){
  const bytes=readFileSync(path);
  let data;
  try {data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
  catch {fail('JSON ou UTF-8 invalide')}
  for(const key of ['items','cities','tables','history']){
    if(!Array.isArray(data?.[key])) fail('Tableau absent ou invalide : '+key);
    console.log(key,data[key].length);
  }
  if(data.categories!==undefined && !Array.isArray(data.categories)) fail('categories invalide');
  for(const key of ['items','cities','tables']){
    if(data[key].some(x=>typeof x?.name!=='string')) fail('Nom invalide dans '+key);
  }
  if(data.tables.some(t=>!Array.isArray(t.events)||t.events.some(e=>
    !Array.isArray(e?.fields)||e.fields.some(f=>!Array.isArray(f?.options))))) fail('Structure de rencontre incomplète');
  console.log('SHA-256',createHash('sha256').update(bytes).digest('hex'));
  return data;
}
try{
  const files=process.argv.slice(2);
  if(files.length<1||files.length>2) fail('Usage : node tools/check-backup.mjs original.json [copie.json]');
  const first=inspect(files[0]);
  if(files.length===2){
    if(!isDeepStrictEqual(first,inspect(files[1]))) fail('Les contenus JSON diffèrent');
    console.log('Contenus JSON identiques');
  }
}catch(error){
  console.error(error.code||error.message);
  process.exitCode=1;
}
