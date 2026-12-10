import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const directory=new URL('../karamazov/',import.meta.url);
const names=['dmitri','ivan','alyosha','grushenka'];
function harness() {
    const state={letter:'A',atChoice:false,afterChoice:[],clock:1000,lastChoiceHistory:[],picture:''};
    const context={console,mouseX:-1,mouseY:-1,frameCount:1,keyCode:27,ESCAPE:27,
        CENTER:'center',LEFT:'left',RIGHT:'right',TOP:'top',BOLD:'bold',ARROW:'arrow',HAND:'pointer',
        min:Math.min,max:Math.max,floor:Math.floor,ceil:Math.ceil,millis:()=>state.clock,
        loadJSON:file=>JSON.parse(fs.readFileSync(new URL(file,directory),'utf8')),
        loadImage:()=>null,textWidth:value=>String(value).length*20,confirm:()=>true,window:{}};
    for(const name of ['push','pop','fill','noFill','stroke','noStroke','strokeWeight','rect','line','text','textAlign','textSize','textLeading','textFont','textStyle','cursor','tint','image','noTint'])context[name]=()=>{};
    vm.createContext(context);
    for(const name of ['ui',...names,'sketch'])vm.runInContext(fs.readFileSync(new URL(name+'.js',directory),'utf8'),context);
    const run=code=>vm.runInContext(code,context);
    run('loadUIAssets=function(){};preload();readAreaHit=function(){return true;};uiTabHit=function(){return false;};startChoiceWriting=function(key,question,done){done();};');
    context.readingScreen=st=>state.afterChoice.push(st);
    context.finishedScreen=()=>{};
    context.choiceScreen=st=>{state.atChoice=true;state.picture=st.picture;};
    context.choiceHit=()=>state.letter;
    return {context,state,run};
}
function play(h,name,letter='A') {
    const game=h.run(name+'Game');game.startStory();let index=0;
    for(let step=0;step<1800;step++){
        if(game.isFinished())return game;
        h.state.atChoice=false;game.gameScreen();
        if(h.state.atChoice){
            h.state.letter=typeof letter==='function'?letter(index++):letter;
            h.state.lastChoiceHistory=JSON.stringify(game.getReadingHistory());
            game.gameMousePressed();h.state.afterChoice=[];
        }else game.gameMousePressed();
    }
    throw Error('Incomplete '+name);
}

test('네 인물 모두 마지막 선택 직후 결말 안내로 가고 대본 결말을 화면과 대화 목록에 노출하지 않는다',()=>{
    for(const name of names)for(const letters of ['A','B',i=>i%2?'B':'A']){
        const h=harness(),game=play(h,name,letters);
        assert.equal(h.state.afterChoice.length,0,name+' displayed post-choice ending');
        assert.equal(JSON.stringify(game.getReadingHistory()),h.state.lastChoiceHistory,name+' leaked hidden ending into history');
        assert(game.getEndingPayload().fixedEnding.text.length>0,'Missing internal ending facts');
    }
});

test('드미트리가 알료샤를 만났다고 설명할 때 두 사람의 만남 이미지를 사용한다',()=>{
    const h=harness(),game=h.run('dmitriGame');game.startStory();
    for(let i=0;i<100;i++){
        h.state.atChoice=false;game.gameScreen();
        if(h.state.atChoice)break;
        game.gameMousePressed();
    }
    assert.equal(h.state.picture,'assets/dmitri/02_선택1A_알료샤에게전한다.png');
});

test('ESC는 플레이, 과거 대화, 기록, AI 화면에서 같은 일시정지 화면을 왕복하고 진행을 보존한다',()=>{
    const h=harness(),game=play(h,'dmitri');h.run('selectedCharacter=1;');
    const choices=JSON.stringify(game.getChoices());
    for(const screen of [4,6,7,8,9,10]){
        h.run('screen='+screen);h.context.keyPressed();assert.equal(h.run('screen'),5);
        h.context.keyPressed();assert.equal(h.run('screen'),screen);
    }
    game.previousDialogue();assert(game.isReplaying());h.run('screen=4;');
    h.context.keyPressed();assert.equal(h.run('screen'),5);h.context.keyPressed();
    assert.equal(h.run('screen'),4);assert(game.isReplaying());
    assert.equal(JSON.stringify(game.getChoices()),choices);
    assert.equal(h.run('READ_TABS.pause.label'),'일시정지');
    assert.equal(h.run('typeof READ_TABS.resume'),'undefined');
});

test('AI 생성 버튼을 누르면 바로 요청하며 생성 중 일시정지해도 응답을 보존한다',async()=>{
    const h=harness(),game=play(h,'dmitri');h.run('selectedCharacter=1;screen=4;');
    let resolve,requests=0;
    h.context.window.generateLiteraryEnding=()=>{requests++;return new Promise(r=>resolve=r);};
    h.context.finishedMenuIndex=()=>0;game.gameMousePressed();
    assert.equal(requests,1);assert.equal(h.run('screen'),7);assert.equal(h.run('endingStatus'),'loading');
    h.context.keyPressed();assert.equal(h.run('screen'),5);
    resolve('선택에 따른 최종 결과.');await new Promise(r=>setImmediate(r));
    assert.equal(h.run('screen'),5);assert.equal(h.run('pauseReturnScreen'),8);
    h.context.keyPressed();assert.equal(h.run('screen'),8);
    assert.equal(h.run('generatedEnding'),'선택에 따른 최종 결과.');
});

test('저장과 대본 미리보기 메뉴를 없애고 모든 작은 선택을 분량 제한과 함께 요청한다',()=>{
    const h=harness(),game=play(h,'ivan');
    assert.equal(h.run('FINISHED_MENU[0]'),'나만의 AI 결말 생성하기');
    assert(!h.run('FINISHED_MENU.join()').includes('저장'));
    assert.equal(h.run('endingMenu().length'),1);
    assert.equal(h.run('typeof TAB_SAVE'),'undefined');
    h.context.payload=game.getEndingPayload();
    const request=h.run('makeEndingRequest(payload)');
    assert.equal(request.lengthTarget.target,h.context.payload.originalEnding.length);
    assert(request.lengthTarget.max<650);
    for(const choice of h.context.payload.choices)assert(request.prompt.includes('"scene": "'+choice.scene+'"'));
    assert(request.prompt.includes('작은 선택도 생략하지 말고'));
    assert(!request.prompt.includes('1500~2000'));
});

test('관계도는 기존 배치에서 이름과 관계 설명 글씨만 소폭 확대한다',()=>{
    const h=harness(),labels=[];
    let size=0;
    h.context.translate=()=>{};h.context.scale=()=>{};
    h.context.textSize=value=>{size=value;};
    h.context.text=(text,x,y)=>labels.push({text,x,y,size});
    h.run('drawRelationship(BOOK.R)');
    const nameLabels=labels.filter(x=>['표도르','드미트리','이반','알료샤','그루셴카'].includes(x.text));
    assert.equal(nameLabels.length,5);
    for(const label of nameLabels)assert(label.size>23 && label.size<=27);
    for(const text of ['아버지','장남','차남','막내','연적','구애'])assert(labels.some(x=>x.text===text && x.size>16 && x.size<=23));
    assert.equal(h.run('typeof relationLabel'),'undefined');
});
