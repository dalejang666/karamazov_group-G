(() => {
    const normalize=text=>String(text||'').normalize('NFC').replace(/\s+/g,'');
    const groups=new Map();
    let catalogue=null,unlocked=false,lastKey='',wanted=null,player=null,serial=0,lastPlayed=null;
    function grams(value){
        const result=new Set();for(let i=0;i<=value.length-8;i++)result.add(value.slice(i,i+8));return result;
    }
    function pageClip(entry,request){
        if(!entry.pageVariants?.length)return entry;
        const text=normalize(request.text),current=grams(text),candidates=new Map();
        candidates.set(entry.audio,{...entry,score:.02});
        for(const variant of entry.pageVariants){
            let score=0;
            for(const reference of variant.references){
                if(reference.text===text){score=2;break;}
                let shared=0;for(const gram of current)if(reference.grams.has(gram))shared++;
                score=Math.max(score,2*shared/Math.max(1,current.size+reference.grams.size));
            }
            if(!candidates.has(variant.audio)||candidates.get(variant.audio).score<score)candidates.set(variant.audio,{...variant,score});
        }
        const sorted=[...candidates.values()].sort((a,b)=>b.score-a.score);
        if(lastPlayed?.key===request.key)return candidates.get(lastPlayed.audio)||sorted[0];
        return sorted.find(candidate=>candidate.audio!==lastPlayed?.audio)||sorted[0];
    }
    function setSpeaking(active){window.gameMusic?.setNarrationActive?.(active);}
    function stop(forget=true){
        serial++;
        if(player){
            player.pause();
            try{player.currentTime=0;}catch{}
            player.removeAttribute('src');player.load();player=null;
        }
        setSpeaking(false);
        if(forget){lastKey='';wanted=null;}
    }
    function find(character,text,kind,sources){
        const group=groups.get(character+'|'+kind);
        if(!group)return null;
        const value=normalize(text),scores=new Map(),grams=new Set();
        if(!value)return null;
        const allowed=sources?.length?new Set(sources.map(normalize)):null;
        const eligible=entry=>!allowed||allowed.has(entry.normalized);
        for(let i=0;i<=value.length-8;i++)grams.add(value.slice(i,i+8));
        for(const gram of grams)for(const entry of group.index.get(gram)||[])if(eligible(entry))scores.set(entry,(scores.get(entry)||0)+1);
        let best=null,score=0;
        for(const [entry,count]of scores)if(count>score){best=entry;score=count;}
        if(!best)best=group.entries.find(entry=>eligible(entry)&&(value.includes(entry.normalized)||entry.normalized.includes(value)));
        return best||null;
    }
    function updateVolume(){if(player)player.volume=.85*(window.gameMusic?.getEffectVolume?.()??1);}
    function playWanted(){
        if(!wanted||!catalogue||!unlocked)return;
        const parent=find(wanted.character,wanted.text,wanted.kind,wanted.sources);
        if(!parent)return;
        const entry=pageClip(parent,wanted),ticket=serial,voice=catalogue.voices[wanted.character],audio=new Audio(entry.audio);
        lastPlayed={key:wanted.key,audio:entry.audio};
        player=audio;audio.preload='auto';audio.defaultPlaybackRate=voice.rate;audio.playbackRate=voice.rate;
        audio.preservesPitch=false;audio.webkitPreservesPitch=false;audio.mozPreservesPitch=false;
        updateVolume();
        const current=()=>ticket===serial&&player===audio;
        audio.addEventListener('playing',()=>{if(current())setSpeaking(true);});
        audio.addEventListener('ended',()=>{if(current()){player=null;setSpeaking(false);}});
        audio.addEventListener('error',()=>{if(current()){player=null;setSpeaking(false);console.warn('장면 음성을 불러오지 못했습니다.');}});
        try{Promise.resolve(audio.play()).catch(()=>{if(current()){player=null;setSpeaking(false);}});}
        catch{if(current()){player=null;setSpeaking(false);}}
    }
    window.gameNarration={
        unlock(){if(!unlocked){unlocked=true;playWanted();}},
        show(character,pageKey,text,kind='reading',sources){
            if(!normalize(text)){stop();return;}
            const key=character+'|'+kind+'|'+pageKey+'|'+normalize(text);
            if(key===lastKey)return;
            stop(false);lastKey=key;wanted={character,text,kind,sources,key};playWanted();
        },
        stop(){stop();},
        reset(){stop();lastPlayed=null;}
    };
    window.gameMusic?.onVolumeChange?.(updateVolume);
    fetch('narration-data.json?v=20261216-page-voices').then(response=>{
        if(!response.ok)throw Error('Narration data unavailable');
        return response.json();
    }).then(data=>{
        catalogue=data;
        for(const entry of data.entries){
            if(!entry.audio)continue;
            const key=entry.character+'|'+entry.kind;
            if(!groups.has(key))groups.set(key,{entries:[],index:new Map()});
            const group=groups.get(key),item={...entry,normalized:normalize(entry.source)},grams=new Set();
            item.pageVariants=(entry.pageVariants||[]).map(variant=>({...variant,references:(variant.pageSources||[]).map(source=>{
                const text=normalize(source),parts=new Set();for(let i=0;i<=text.length-8;i++)parts.add(text.slice(i,i+8));return{text,grams:parts};
            })}));
            group.entries.push(item);
            for(let i=0;i<=item.normalized.length-8;i++)grams.add(item.normalized.slice(i,i+8));
            for(const gram of grams){if(!group.index.has(gram))group.index.set(gram,[]);group.index.get(gram).push(item);}
        }
        playWanted();
    }).catch(()=>console.warn('장면 음성 자료를 불러오지 못했습니다.'));
})();
