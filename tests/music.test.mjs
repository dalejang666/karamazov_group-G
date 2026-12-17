import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function musicHarness() {
    const players=[];let tick,now=0;
    class Audio {
        constructor(src) { this.src=src;this.paused=true;this.volume=1;this.currentTime=0;this.plays=0;players.push(this); }
        addEventListener() {}
        play() { this.paused=false;this.plays++;return Promise.resolve(); }
        pause() { this.paused=true; }
    }
    const context={window:{},Audio,performance:{now:()=>now},console,setInterval:fn=>{tick=fn;}};
    vm.runInNewContext(fs.readFileSync(new URL('../karamazov/music.js',import.meta.url),'utf8'),context);
    return {music:context.window.gameMusic,players,tick:(n=1)=>{for(let i=0;i<n;i++)tick();},time:value=>{now=value;}};
}

test('처음 누르기 전에는 무음이며 엘레지로 시작하고 두 음원은 반복 재생한다',()=>{
    const h=musicHarness(),[title,story]=h.players;
    assert(title.loop && story.loop);assert(title.paused && story.paused);
    h.tick(50);assert.equal(title.volume,0);
    h.music.unlock();h.tick(60);
    assert(title.src.includes('rachmaninoff-elegie'));assert(!title.paused);assert(story.paused);
    assert(title.volume<=0.45 && title.volume>0.449);assert.equal(title.plays,1);
});

test('로딩의 시작하기에서 곡을 전환하고 이후 대화와 선택 및 메뉴에서 재시작하지 않는다',()=>{
    const h=musicHarness(),[title,story]=h.players;h.music.unlock();h.tick(60);
    h.music.followScreen(11);h.tick();assert(story.paused);
    h.music.setStage('story');h.tick(3);assert(title.volume>0 && story.volume>0);
    h.tick(60);assert(title.paused);assert(!story.paused);
    story.currentTime=87;
    for(const screen of [3,4,4,5,6,7,8,9,10,11,12,4]){h.music.followScreen(screen);h.music.unlock();h.tick();}
    assert.equal(story.currentTime,87);assert.equal(story.plays,1);assert(!story.paused);
    assert(story.volume<=0.40 && story.volume>0.399);
});

test('클릭하면 음악만 즉시 작아지고 반복 클릭 뒤 원래 음량으로 돌아온다',()=>{
    const h=musicHarness(),[title]=h.players;h.music.unlock();h.tick(60);
    h.music.duck();assert(title.volume<=0.45*0.22);h.time(200);h.tick(10);assert(title.volume<=0.45*0.22);
    h.music.duck();h.time(400);h.tick();assert(title.volume<=0.45*0.22);
    h.time(700);h.tick(60);assert(title.volume>0.449);assert.equal(title.plays,1);
});

test('음악을 끈 상태에서는 화면을 넘겨도 무음이며 다시 켜면 현재 곡을 이어 재생한다',async()=>{
    const h=musicHarness(),[title,story]=h.players;h.music.unlock();h.tick(60);
    await new Promise(resolve=>setImmediate(resolve));
    h.music.toggle();assert(!h.music.isEnabled());assert(title.paused);assert.equal(title.volume,0);
    h.music.followScreen(4);h.music.unlock();h.tick(60);assert(story.paused);assert.equal(story.volume,0);
    h.music.toggle();h.tick(60);assert(h.music.isEnabled());assert(!story.paused);assert.equal(story.plays,1);
    h.music.followScreen(0);h.tick(60);assert(!title.paused);assert(story.paused);
});

test('전체 음량은 배경음악과 효과음에 함께 적용되며 0에서 100퍼센트로 제한한다',()=>{
    const h=musicHarness(),[title]=h.players;h.music.unlock();h.tick(60);
    const changes=[];h.music.onVolumeChange(()=>changes.push(h.music.getEffectVolume()));
    h.music.setVolume(0.5);h.tick(60);
    assert(Math.abs(title.volume-0.225)<0.001);
    assert.equal(h.music.getEffectVolume(),0.5);
    h.music.setVolume(-1);h.tick(60);assert.equal(title.volume,0);
    h.music.setVolume(9);h.tick(60);assert(title.volume>0.449 && title.volume<=0.45);
    assert.deepEqual(changes,[1,0.5,0,1]);
});

test('음소거와 해제는 음악 위치와 지정한 음량을 보존하고 효과음도 음소거한다',()=>{
    const h=musicHarness(),[title]=h.players;h.music.unlock();h.music.setVolume(0.4);h.tick(60);
    title.currentTime=87;
    h.music.toggleMute();assert(h.music.isMuted());assert.equal(title.volume,0);
    assert.equal(h.music.getEffectVolume(),0);h.tick(60);assert.equal(title.volume,0);
    h.music.followScreen(11);assert.equal(title.currentTime,87);
    h.music.toggleMute();h.tick(60);
    assert(!h.music.isMuted());assert.equal(h.music.getVolume(),0.4);
    assert(Math.abs(title.volume-0.18)<0.001);
    assert.equal(title.currentTime,87);assert.equal(title.plays,1);
    h.music.toggleMute();h.music.setVolume(0.7);h.tick(60);
    assert(!h.music.isMuted());assert(Math.abs(title.volume-0.315)<0.001);
});

test('장면 목소리가 나오는 동안 음악만 낮추고 끝나면 재생 위치를 유지하며 복구한다',()=>{
    const h=musicHarness(),[title]=h.players;h.music.unlock();h.tick(60);title.currentTime=37;
    h.music.setNarrationActive(true);h.tick(60);assert(Math.abs(title.volume-.2025)<.001);
    h.music.duck();h.time(400);h.tick(60);assert(Math.abs(title.volume-.2025)<.001);
    h.music.setNarrationActive(false);h.tick(60);assert(title.volume>.449);
    assert.equal(title.currentTime,37);assert.equal(title.plays,1);
});
