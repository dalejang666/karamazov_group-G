import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const catalogue={voices:{dmitri:{voice:'Charon',rate:.88},ivan:{voice:'Orus',rate:.92},alyosha:{voice:'Fenrir',rate:.94},grushenka:{voice:'Kore',rate:1}},entries:[
    {character:'dmitri',kind:'reading',source:'나는 막내동생 알료샤를 만나 돈에 관한 이야기를 털어놓았다.',audio:'assets/audio/narration/dmitri/one.wav'},
    {character:'dmitri',kind:'reading',source:'그루셴카가 있는지 알아보러 아버지의 집으로 향했다.',audio:'assets/audio/narration/dmitri/two.wav'},
    {character:'dmitri',kind:'choice',source:'남은 돈을 카테리나에게 돌려줄까?',audio:'assets/audio/narration/dmitri/choice.wav'},
    ...['ivan','alyosha','grushenka'].map(character=>({character,kind:'reading',source:'나는 막내동생 알료샤를 만나 돈에 관한 이야기를 털어놓았다.',audio:'assets/audio/narration/'+character+'/one.wav'})),
    {character:'dmitri',kind:'reading',source:'나는 막내동생 알료샤를 만나 돈에 관한 이야기를 숨겼다.',audio:'assets/audio/narration/dmitri/variant.wav'}
]};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function harness(delayed=false,data=catalogue){
    const players=[],ducked=[];let volume=1,volumeChanged,resolveCatalog;
    class Audio {
        constructor(src){this.src=src;this.events={};this.paused=true;this.currentTime=0;this.stops=0;players.push(this);}
        addEventListener(event,fn){this.events[event]=fn;}
        play(){this.paused=false;this.events.playing?.();return Promise.resolve();}
        pause(){this.paused=true;this.stops++;}
        removeAttribute(name){if(name==='src')this.src='';}
        load(){this.released=true;}
    }
    const context=vm.createContext({Audio,console,fetch:()=>delayed?new Promise(resolve=>resolveCatalog=resolve):Promise.resolve({ok:true,json:async()=>data}),window:{gameMusic:{
        getEffectVolume:()=>volume,onVolumeChange:fn=>{volumeChanged=fn;fn();},setNarrationActive:active=>ducked.push(active)
    }}});
    vm.runInContext(fs.readFileSync(new URL('../karamazov/narration.js',import.meta.url),'utf8'),context);
    return {narration:context.window.gameNarration,players,ducked,ready:()=>resolveCatalog({ok:true,json:async()=>data}),volume:value=>{volume=value;volumeChanged();}};
}

test('한 페이지는 한 번만 말하며 줄바꿈과 글자 표시 진행으로 재생을 반복하지 않는다',async()=>{
    const h=harness();await flush();h.narration.unlock();
    const source='나는 막내동생 알료샤를 만나\n돈에 관한 이야기를 털어놓았다.';
    for(let i=0;i<30;i++)h.narration.show('dmitri','page1',source,'reading');
    assert.equal(h.players.length,1);assert(h.players[0].src.endsWith('one.wav'));
    h.players[0].events.ended();h.narration.show('dmitri','page1',source,'reading');
    assert.equal(h.players.length,1);assert.equal(h.ducked.at(-1),false);
});

test('다음 페이지가 나오면 앞 음성을 중지하고 늦은 재생 이벤트도 무시한다',async()=>{
    const h=harness();await flush();h.narration.unlock();
    h.narration.show('dmitri','page1',catalogue.entries[0].source,'reading');const old=h.players[0];
    h.narration.show('dmitri','page2',catalogue.entries[1].source,'reading');const current=h.players[1];
    assert(old.paused && old.released);assert.equal(old.currentTime,0);assert(!current.paused);
    const events=h.ducked.length;old.events.playing();old.events.ended();assert.equal(h.ducked.length,events);
    h.narration.stop();assert(current.paused && current.released);assert.equal(h.ducked.at(-1),false);
});

test('선택한 네 목소리와 낮춘 속도를 적용하고 전체 음소거와 음량을 따른다',async()=>{
    const h=harness();await flush();h.narration.unlock();
    for(const [character,rate]of [['dmitri',.88],['ivan',.92],['alyosha',.94],['grushenka',1]]){
        h.narration.show(character,'page1',catalogue.entries[0].source,'reading');
        const player=h.players.at(-1);assert.equal(player.playbackRate,rate);assert.equal(player.preservesPitch,false);
        assert(player.src.includes('/'+character+'/'));h.volume(0);assert.equal(player.volume,0);
        h.volume(.5);assert.equal(player.volume,.425);
    }
});

test('자료를 기다리다가 페이지를 넘기면 새 페이지만 말하고 메뉴에서는 뒤늦게 말하지 않는다',async()=>{
    const h=harness(true);h.narration.unlock();
    h.narration.show('dmitri','page1',catalogue.entries[0].source,'reading');
    h.narration.show('dmitri','page2',catalogue.entries[1].source,'reading');
    h.ready();await flush();assert.equal(h.players.length,1);assert(h.players[0].src.endsWith('two.wav'));
    const other=harness(true);other.narration.unlock();other.narration.show('dmitri','page1',catalogue.entries[0].source,'reading');
    other.narration.stop();other.ready();await flush();assert.equal(other.players.length,0);
});

test('선택 화면의 질문도 별도 음성을 사용하며 맞는 문장이 없으면 다른 장면을 대신 말하지 않는다',async()=>{
    const h=harness();await flush();h.narration.unlock();
    h.narration.show('dmitri','choice1',catalogue.entries[2].source,'choice');assert(h.players[0].src.endsWith('choice.wav'));
    h.narration.show('dmitri','missing','존재하지 않는 전혀 다른 장면입니다.','reading');
    assert.equal(h.players.length,1);assert(h.players[0].paused);
});

test('문장의 앞부분이 같아도 현재 선택 경로에서 실제로 나온 문단의 목소리만 고른다',async()=>{
    const h=harness();await flush();h.narration.unlock();
    const variant=catalogue.entries.at(-1);
    h.narration.show('dmitri','page1','나는 막내동생 알료샤를 만나 돈에 관한','reading',[variant.source]);
    assert(h.players[0].src.endsWith('variant.wav'));
});

function pageCatalogue(){
    const data=structuredClone(catalogue),first='나는 알료샤를 만나 돈에 관한 이야기를 털어놓았다.',second='동생은 나를 재촉하지 않고 내 말을 조용히 들었다.';
    data.entries[0].source=first+' '+second;
    data.entries[0].pageVariants=[
        {pageSources:[first],ru:'Я рассказываю брату о своих долгах.',audio:'assets/audio/narration/dmitri/first-page.wav'},
        {pageSources:[second],ru:'Брат внимательно слушает меня без упрёков.',audio:'assets/audio/narration/dmitri/second-page.wav'}
    ];
    return{data,first,second};
}

test('긴 문단이 두 페이지로 갈리면 음성을 생략하지 않고 각 페이지의 다른 문장을 말한다',async()=>{
    const {data,first,second}=pageCatalogue(),h=harness(false,data);await flush();h.narration.unlock();
    h.narration.show('dmitri','page1',first,'reading',[data.entries[0].source]);const one=h.players[0].src;
    h.players[0].events.ended();
    h.narration.show('dmitri','page2',second,'reading',[data.entries[0].source]);
    assert.equal(h.players.length,2,'두 번째 페이지도 반드시 말해야 한다');
    assert(one.endsWith('first-page.wav'));assert(h.players[1].src.endsWith('second-page.wav'));
    assert.notEqual(one,h.players[1].src);
});

test('글꼴 차이로 줄바꿈이 달라도 페이지 내용을 대조하고 연속된 같은 파일을 대체한다',async()=>{
    const {data,first,second}=pageCatalogue(),h=harness(false,data);await flush();h.narration.unlock();
    h.narration.show('dmitri','page1',first,'reading',[data.entries[0].source]);const before=h.players[0].src;
    h.narration.show('dmitri','page2',first+' 동생은','reading',[data.entries[0].source]);
    assert.equal(h.players.length,2);assert.notEqual(h.players[1].src,before);
    h.narration.reset();h.narration.show('dmitri','page3',second.replaceAll(' ','\n'),'reading',[data.entries[0].source]);
    assert(h.players.at(-1).src.endsWith('second-page.wav'));
});

test('같은 페이지에서 메뉴를 열었다 돌아오면 문장을 바꾸지 않고 기존 페이지 음성을 다시 쓴다',async()=>{
    const {data,first}=pageCatalogue(),h=harness(false,data);await flush();h.narration.unlock();
    h.narration.show('dmitri','page1',first,'reading',[data.entries[0].source]);const before=h.players[0].src;
    h.narration.stop();h.narration.show('dmitri','page1',first,'reading',[data.entries[0].source]);
    assert.equal(h.players.length,2);assert.equal(h.players[1].src,before);
});
