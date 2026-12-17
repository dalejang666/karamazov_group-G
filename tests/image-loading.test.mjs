import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function harness(fetch,loadImage,abortSignal=AbortSignal) {
    const created=[],revoked=[];
    const source=fs.readFileSync(new URL('../karamazov/sketch.js',import.meta.url),'utf8');
    const context=vm.createContext({fetch,loadImage,AbortSignal:abortSignal,URL:{
        createObjectURL(blob){created.push(blob);return 'blob:picture';},
        revokeObjectURL(url){revoked.push(url);}
    }});
    vm.runInContext(source.slice(source.indexOf('function loadStoryPicture('),source.indexOf('function pumpPictureQueue(')),context);
    return {load:context.loadStoryPicture,created,revoked};
}

test('한 번 받은 이미지 본문이 완료된 뒤 로컬 주소로 p5에 전달한다',async()=>{
    let finishDownload;const requests=[],decodes=[],loaded=[],errors=[];
    const blob={image:true};
    const h=harness(async path=>{
        requests.push(path);
        return {ok:true,blob:()=>new Promise(resolve=>finishDownload=resolve)};
    },(url,done)=>{decodes.push(url);done({decoded:true});});
    const pending=h.load('assets/test.png',img=>loaded.push(img),e=>errors.push(e));
    await Promise.resolve();await Promise.resolve();
    assert.deepEqual(requests,['assets/test.png']);assert.equal(decodes.length,0);
    finishDownload(blob);await pending;
    assert.deepEqual(decodes,['blob:picture']);assert.equal(loaded.length,1);
    assert.deepEqual(h.created,[blob]);assert.deepEqual(h.revoked,['blob:picture']);assert.equal(errors.length,0);
});

test('응답이 멈춘 이미지 다운로드를 제한 시간 뒤 중단하고 실패로 처리한다',async()=>{
    const controller=new AbortController();let deadline;const errors=[];
    const h=harness((path,{signal})=>new Promise((resolve,reject)=>{
        signal.addEventListener('abort',()=>reject(new Error('image timeout')));
        setTimeout(()=>controller.abort(),5);
    }),()=>assert.fail('Unexpected decode'),{timeout(ms){deadline=ms;return controller.signal;}});
    await h.load('assets/stalled.png',()=>assert.fail('Unexpected success'),error=>errors.push(error));
    assert.equal(deadline,45000);
    assert.equal(errors.length,1);assert.equal(errors[0].message,'image timeout');
});

test('이미지 응답 실패는 p5에서 다시 요청하지 않고 실패 콜백으로 전달한다',async()=>{
    const errors=[];let decoded=false;
    const h=harness(async()=>({ok:false,status:404}),()=>{decoded=true;});
    await h.load('assets/missing.png',()=>assert.fail('Unexpected success'),e=>errors.push(e));
    assert.equal(decoded,false);assert.equal(errors.length,1);assert.match(errors[0].message,/404/);
    assert.equal(h.created.length,0);
});

test('이미지 해석이 실패하거나 예외가 나도 임시 이미지 주소를 해제한다',async()=>{
    for(const throws of [false,true]) {
        const error=new Error('decode failure'),errors=[];
        const h=harness(async()=>({ok:true,blob:async()=>({})}),(url,done,failed)=>{
            if(throws)throw error;
            failed(error);
        });
        await h.load('assets/invalid.png',()=>assert.fail('Unexpected success'),e=>errors.push(e));
        assert.deepEqual(errors,[error]);assert.deepEqual(h.revoked,['blob:picture']);
    }
});
