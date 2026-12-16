import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('볼륨 버튼으로 패널을 열고 음소거와 슬라이더를 조작해도 게임 키 입력으로 전파하지 않는다',()=>{
    const elements=new Map();
    for (const id of ['sound-controls','sound-toggle','sound-panel','sound-mute','sound-volume','sound-level']) {
        elements.set(id,{
            hidden:id==='sound-panel',dataset:{},attributes:{},listeners:{},value:'100',
            setAttribute(key,value) { this.attributes[key]=value; },
            addEventListener(type,fn) { (this.listeners[type]??=[]).push(fn); },
            focus() { this.focused=true; },
            contains(target) { return [...elements.values()].includes(target); },
            fire(type,event={}) { for (const fn of this.listeners[type]??=[]) fn(event); }
        });
    }
    let outsideClick;
    const document={getElementById:id=>elements.get(id),addEventListener:(type,fn)=>{outsideClick=fn;}};
    class Audio {
        constructor(){this.paused=true;this.volume=0;}
        addEventListener(){}
        play(){this.paused=false;return Promise.resolve();}
        pause(){this.paused=true;}
    }
    const context=vm.createContext({window:{},Audio,document,performance:{now:()=>0},setInterval(){},console});
    for(const file of ['music','volume-controls']) vm.runInContext(fs.readFileSync(new URL('../karamazov/'+file+'.js',import.meta.url),'utf8'),context);
    const root=elements.get('sound-controls'),toggle=elements.get('sound-toggle'),panel=elements.get('sound-panel');
    const mute=elements.get('sound-mute'),slider=elements.get('sound-volume'),level=elements.get('sound-level');
    const audio=context.window.gameMusic;
    assert(panel.hidden);toggle.fire('click');assert(!panel.hidden);assert(slider.focused);
    assert.equal(toggle.attributes['aria-expanded'],'true');
    slider.value='35';slider.fire('input');assert.equal(audio.getEffectVolume(),0.35);assert.equal(level.textContent,'35%');
    mute.fire('click');assert.equal(audio.getEffectVolume(),0);assert.equal(level.textContent,'0%');
    assert.equal(root.dataset.muted,'true');assert.equal(mute.attributes['aria-label'],'음소거 해제');
    mute.fire('click');assert.equal(audio.getEffectVolume(),0.35);assert.equal(level.textContent,'35%');
    slider.value='0';slider.fire('input');assert.equal(root.dataset.muted,'true');
    mute.fire('click');assert.equal(audio.getEffectVolume(),1);assert.equal(slider.value,'100');
    for(const type of ['mousedown','mouseup','click','keydown','keyup']) {
        let stopped=false;root.fire(type,{key:'ArrowRight',stopPropagation(){stopped=true;}});assert(stopped,type);
    }
    root.fire('keydown',{key:'Escape',stopPropagation(){}});assert(panel.hidden);assert(toggle.focused);
    toggle.fire('click');outsideClick({target:{}});assert(panel.hidden);
    assert.equal(toggle.attributes['aria-expanded'],'false');
});
