import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'karamazov/narration-data.json');
const source=JSON.parse(fs.readFileSync(path.resolve(process.argv[2]||output),'utf8'));
const translations=process.argv[3]?JSON.parse(fs.readFileSync(path.resolve(process.argv[3]),'utf8')):Object.fromEntries(source.entries.map(e=>[e.id,e.ru]));
const voices={
    dmitri:{voice:'Charon',rate:.88},ivan:{voice:'Orus',rate:.92},
    alyosha:{voice:'Fenrir',rate:.94},grushenka:{voice:'Kore',rate:1}
};
const seen=new Set();
function clipAudio(character,ru){
    if(typeof ru!=='string'||!/[А-Яа-яЁё]/.test(ru)||/[가-힣]/.test(ru)||(ru.match(/[.!?]/g)||[]).length!==1)throw Error('Invalid Russian line');
    const hash=crypto.createHash('sha256').update(voices[character].voice+'|'+ru).digest('hex').slice(0,20);
    const audio='assets/audio/narration/'+character+'/'+hash+'.wav',file=path.join(root,'karamazov',audio);
    if(!fs.existsSync(file))throw Error('Missing voice clip '+audio);
    const bytes=fs.readFileSync(file);
    if(bytes.length<1000||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WAVE')throw Error('Invalid WAV '+audio);
    return audio;
}
const entries=source.entries.map(entry=>{
    if(!voices[entry.character]||!['reading','choice'].includes(entry.kind))throw Error('Invalid entry '+entry.id);
    if(seen.has(entry.id))throw Error('Duplicate entry '+entry.id);
    seen.add(entry.id);
    const ru=translations[entry.id];
    const audio=clipAudio(entry.character,ru);
    const pageVariants=(entry.pageVariants||[]).map(variant=>{
        if(!variant.id||!variant.pageSources?.length||variant.pageSources.some(s=>typeof s!=='string'||!s.trim()))throw Error('Invalid page variant '+entry.id);
        return{id:variant.id,pageSources:variant.pageSources,ru:variant.ru,audio:clipAudio(entry.character,variant.ru),model:variant.model||source.model};
    });
    return{id:entry.id,character:entry.character,kind:entry.kind,title:entry.title,source:entry.source,ru,audio,...(pageVariants.length?{pageVariants}:{})};
});
fs.writeFileSync(output,JSON.stringify({version:entries.some(e=>e.pageVariants?.length)?2:1,language:'ru-RU',model:'gemini-3.8-flash-tts',voices,entries},null,2));
console.log(JSON.stringify({entries:entries.length,clips:new Set(entries.flatMap(e=>[e.audio,...(e.pageVariants||[]).map(v=>v.audio)])).size,output}));
