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
    for(const name of ['push','pop','fill','noFill','stroke','noStroke','strokeWeight','rect','line','arc','text','textAlign','textSize','textLeading','textFont','textStyle','cursor','tint','image','noTint'])context[name]=()=>{};
    vm.createContext(context);
    for(const name of ['ui',...names,'sketch'])vm.runInContext(fs.readFileSync(new URL(name+'.js',directory),'utf8'),context);
    const run=code=>vm.runInContext(code,context);
    run('loadUIAssets=function(){};preload();loadStoryPicture=function(path,done,failed){return loadImage(path,done,failed);};readAreaHit=function(){return true;};uiTabHit=function(){return false;};startChoiceWriting=function(key,question,done){done();};');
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

test('클릭음도 전체 음량과 음소거 설정을 따른다',()=>{
    const h=harness(),levels=[];
    h.context.window.gameMusic={getEffectVolume:()=>0.5,duck(){}};
    h.context.userStartAudio=()=>{};
    h.context.sound={isLoaded:()=>true,setVolume:level=>levels.push(level),play(){}};
    h.run('clickSound=sound;playClick();');
    h.context.window.gameMusic.getEffectVolume=()=>0;
    h.run('playClick();');
    assert.deepEqual(levels,[0.3,0]);
});

test('네 인물은 타이핑 중에도 펼쳐진 두 면 전체를 같은 음성 페이지로 전달한다',()=>{
    for(const name of names){
        const h=harness(),game=h.run(name+'Game'),seen=new Map();let count=0;
        h.context.readingScreen=st=>{
            assert(st.narration?.text.length>0,name);
            const {key,text}=st.narration;
            if(seen.has(key))assert.equal(text,seen.get(key));else seen.set(key,text);
            count++;
        };
        game.startStory();
        for(let i=0;i<60;i++){
            h.state.atChoice=false;game.gameScreen();if(h.state.atChoice)break;
            game.gameMousePressed();
        }
        assert(count>seen.size,name+' needs repeated render frames');assert(seen.size>0);
    }
});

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

test('인물관계 설명은 넓은 카드 안에 나누며 서로 겹치지 않고 모든 사람을 넘겨 볼 수 있다',()=>{
    const h=harness();
    for(let character=0;character<4;character++){
        h.run('relationFocus='+character+';relationPage=0;');
        const count=h.run('ROUTE_RELATIONS[relationFocus].length'),seen=[];
        for(let page=0;page<Math.ceil(count/6);page++){
            h.run('relationPage='+page+';');
            const cards=h.run('relationshipCards()');
            for(const a of cards){
                assert(a.x>=570 && a.y>=235 && a.x+a.w<=1810 && a.y+a.h<=950);
                assert(a.node[1].length>0 && a.node[2].length>20);
                seen.push(a.node[0]);
                for(const b of cards)if(a!==b)assert(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+a.h<=b.y || b.y+b.h<=a.y);
            }
        }
        assert.equal(seen.length,count);assert.equal(new Set(seen).size,count);
    }
});

test('일시정지는 다섯 메뉴만 보이고 다시 선택하기는 현재 인물의 첫 장면으로 간다',()=>{
    const h=harness(),game=play(h,'dmitri');
    h.run('selectedCharacter=1;screen=5;');
    assert.deepEqual(Array.from(h.run('pauseItems()')),['게임으로 돌아가기','선택 기록 확인','처음부터 다시 선택하기','메인 화면으로','대화 목록']);
    h.context.uiMenuIndex=()=>2;h.run('pauseMousePressed();');
    assert.equal(h.run('selectedCharacter'),1);assert.equal(h.run('screen'),4);assert.equal(game.getChoices().length,0);
});

test('마지막 비교 페이지는 마무리하기를 누르면 책을 닫고 종료 메뉴로 간다',()=>{
    const h=harness(),game=play(h,'dmitri');
    h.context.uiBlurBackground=()=>{};h.context.ellipse=()=>{};h.context.openingLeaf=()=>{};
    h.context.uiTab=()=>{};h.context.drawingContext={};
    h.context.pairedComparisonPages=()=>[{heading:'비교',original:'원작',mine:'선택 결과'}];
    const labels=[];h.context.uiPageLink=(label,x,y,enabled)=>{if(enabled)labels.push(label);};
    h.run('selectedCharacter=1;screen=9;comparisonPage=0;startCover={width:1672,height:941};uiAssets.book={width:1112,height:776};comparisonScreen();');
    assert(labels.includes('마무리하기'));assert(!labels.includes('다음 페이지'));
    h.context.uiTabHit=()=>false;h.context.uiPageLinkHit=(x,y)=>x>1000;
    const choices=JSON.stringify(game.getChoices());
    h.run('comparisonMouse();');assert.equal(h.run('screen'),13);
    h.state.clock=1400;h.run('bookClosingScreen();');assert.equal(h.run('screen'),13);
    h.state.clock=2600;h.run('bookClosingScreen();');assert.equal(h.run('screen'),14);
    assert.equal(JSON.stringify(game.getChoices()),choices);
    assert(h.run('STORY_END_MENU.includes("메인화면으로 돌아가기")'));
    assert(h.run('STORY_END_MENU.includes("인물 다시 선택하기")'));
    h.context.uiMenuIndex=()=>3;h.run('storyEndMouse();');
    assert.equal(h.run('screen'),6);h.context.keyCode=27;h.context.keyPressed();assert.equal(h.run('screen'),14);
    h.context.uiMenuIndex=()=>4;h.run('storyEndMouse();');
    assert.equal(h.run('screen'),10);h.context.keyPressed();assert.equal(h.run('screen'),14);
    h.context.uiMenuIndex=()=>1;h.run('storyEndMouse();');
    assert.equal(h.run('screen'),2);assert.equal(h.run('selectedCharacter'),0);
});

test('마지막 비교는 스페이스로도 마무리하고 책을 닫는 중에는 입력을 막는다',()=>{
    const h=harness();h.context.pairedComparisonPages=()=>[{},{}];
    h.context.constrain=(v,a,b)=>Math.max(a,Math.min(b,v));
    h.run('selectedCharacter=1;screen=9;comparisonPage=0;');
    h.context.keyCode=39;h.context.keyPressed();assert.equal(h.run('comparisonPage'),1);
    h.context.keyCode=32;h.context.keyPressed();assert.equal(h.run('screen'),13);
    h.context.keyCode=27;h.context.keyPressed();h.context.hit=()=>true;h.run('mousePressed();');
    assert.equal(h.run('screen'),13);assert.equal(h.run('selectedCharacter'),1);
});

test('책은 뒷면을 보이며 닫히고 종료 문구는 뒷면 안에 표시한다',()=>{
    const h=harness(),images=[],texts=[],leaves=[];
    h.context.uiBlurBackground=()=>{};h.context.uiMenu=()=>{};h.context.uiDivider=()=>{};
    h.context.uiPageTitle=()=>{};h.context.uiPageSubtitle=()=>{};
    h.context.image=(...args)=>images.push(args);h.context.uiText=(...args)=>texts.push(args);
    h.context.openingLeaf=(...args)=>leaves.push(args);
    h.run('selectedCharacter=1;screen=13;bookClosing=0;uiAssets.book={width:1112,height:776};uiAssets.back={width:1024,height:1536};');
    h.state.clock=1000;h.run('bookClosingScreen();');assert.equal(leaves.at(-1)[0],h.run('uiAssets.back'));
    images.length=0;
    h.state.clock=1500;h.run('bookClosingScreen();');
    assert(images.some(args=>args[0]===h.run('uiAssets.back')));
    assert(!images.some(args=>args[0]===h.run('startCover')));
    assert(!images.some(args=>args[0]===h.run('uiAssets.book')),'종료 메뉴에 펼친 책을 한 권 더 그리지 않는다');
    const message=texts.find(args=>args[0]==='이야기가 끝났습니다'),box=h.run('END_COVER');
    assert(message && message[1]>box.x && message[1]<box.x+box.w && message[2]>box.y && message[2]<box.y+box.h);
});

test('일시정지 북마크 아래에는 작은 ESC 안내를 표시한다',()=>{
    const h=harness(),labels=[];h.context.translate=()=>{};h.context.scale=()=>{};
    h.context.uiText=(text,x,y,size)=>labels.push({text,x,y,size});
    h.run('uiAssets.brass={width:289,height:90};uiTab(TAB_PAUSE);');
    const pause=labels.find(x=>x.text==='일시정지'),hint=labels.find(x=>x.text==='ESC');
    assert(hint && hint.y>pause.y && hint.size<pause.size && hint.size<=18);
});

test('캐릭터 로딩에 좌우 방향키와 스페이스 및 클릭과 ESC 안내를 표시한다',()=>{
    const h=harness(),labels=[],positions=[];
    h.context.uiText=(value,x,y,size,col,align)=>{labels.push(String(value));positions.push({text:String(value),x,align});};h.context.uiTab=()=>{};
    h.run('screen=11;loadingBookScreen();');
    const text=labels.join('\n');
    for(const phrase of ['좌우 방향키','이전 / 다음','스페이스바','다음 페이지','클릭','ESC','일시정지'])assert(text.includes(phrase));
    const guide=positions.find(row=>row.text.includes('좌우 방향키'));
    assert.equal(guide.x,h.run('BOOK.R.x+BOOK.R.w/2'));assert.equal(guide.align,'center');
});

test('인물 선택 전 관계도는 기존 연결선과 가족 관계 표시를 유지한다',()=>{
    const h=harness(),labels=[],lines=[];
    h.context.translate=()=>{};h.context.scale=()=>{};
    h.context.text=value=>labels.push(String(value));h.context.line=(...args)=>lines.push(args);
    h.run('drawRelationship(BOOK.R);');
    for(const label of ['표도르','드미트리','이반','알료샤','그루셴카','아버지','장남','차남','막내','연적','구애'])assert(labels.includes(label));
    assert(lines.length>5);assert.equal(h.run('typeof introRelationshipLink'),'undefined');
});

test('진행 화면 버튼은 인물관계로 표시하고 첫 화면의 제목은 인물 관계도로 구분한다',()=>{
    const h=harness(),labels=[];h.context.uiText=value=>labels.push(String(value));
    h.run('selectedCharacter=1;screen=4;drawPlayTools();');
    assert(labels.includes('인물관계'));assert(!labels.includes('인물관계도'));
    h.context.uiPageTitle=value=>labels.push(value);h.context.uiTab=()=>{};h.context.drawRelationship=()=>{};
    h.run('screen=1;typingIndex=storyText.length;storyScreen();');
    assert(labels.includes('인물 관계도'));
});

test('관계도에서 다른 인물을 살펴봐도 플레이 인물과 선택은 바뀌지 않는다',()=>{
    const h=harness(),game=play(h,'dmitri');h.run('selectedCharacter=1;screen=4;openRouteRelationships();');
    const before=JSON.stringify(game.getChoices());
    h.context.hit=(x,y)=>x===1405 && y===164;
    h.run('relationshipMouse();');
    assert.equal(h.run('relationFocus'),3);assert.equal(h.run('selectedCharacter'),1);
    h.run('closeRouteRelationships();');
    assert.equal(h.run('screen'),4);assert.equal(JSON.stringify(game.getChoices()),before);
});

test('일시정지에서 목록을 여러 번 오가도 멈춘 시간 전체를 애니메이션에 반영한다',()=>{
    const h=harness();
    h.run('selectedCharacter=1;screen=4;choiceRise={start:800};choiceFall={start:850};choiceWriting={doneAt:900};');
    h.state.clock=1000;h.run('togglePause();openChoiceHistory(5);');
    h.state.clock=6000;h.run('togglePause();');
    h.state.clock=7000;h.run('togglePause();');
    assert.equal(h.run('screen'),4);
    assert.equal(h.run('choiceRise.start'),6800);
    assert.equal(h.run('choiceFall.start'),6850);
    assert.equal(h.run('choiceWriting.doneAt'),6900);
});

test('자세한 드미트리 소개의 마지막 문장까지 종이 영역 안에 배치한다',()=>{
    const h=harness(),boxes=[];
    h.context.uiTextHeight=(text,width,size)=>size===23 ? 207 : text.startsWith('표도르 :') ? 315 : 63;
    h.context.uiTextBox=(text,x,y,width,height,size)=>boxes.push({text,y,bottom:y+h.context.uiTextHeight(text,width,size)});
    h.context.uiTab=()=>{};
    h.run('selectedCharacter=1;detailTypingIndex=characterInfo[0].intro.length;characterDetailScreen();');
    const start=boxes.find(box=>box.text===h.run('characterInfo[0].start'));
    assert(start.bottom<=h.run('BOOK.R.y+BOOK.R.h-10'));
});

test('시작할 때는 초상화만 받고 선택한 인물의 장면을 나중에 중복 없이 불러온다',()=>{
    const h=harness(),requested=[];
    h.context.createCanvas=()=>{};h.context.loadSound=()=>null;
    h.context.loadImage=(path,done)=>{requested.push(path);if(done)done({});return {};};
    h.run('setup();');
    assert.equal(requested.length,4);
    for(let i=0;i<4;i++)assert(requested.includes(h.run('characterPortrait('+i+')')));
    h.run('selectedCharacter=4;setCharacterDetail();');
    assert(requested.some(path=>path.includes('/grushenka/')));
    assert(!requested.some(path=>path.includes('/ivan/')&&!path.includes('00_')));
    assert(!requested.some(path=>path.includes('/alyosha/')&&!path.includes('00_')));
    const count=requested.length;
    h.run('setCharacterDetail();');assert.equal(requested.length,count);
});

test('다른 인물의 이미지 묶음을 새로 받으면 진행률을 다시 계산한다',()=>{
    const h=harness();let complete;
    h.context.loadImage=(path,done)=>{complete=done;return {};};
    h.run('pictureProgress=100;loadingCompleteFrames=15;totalPictures=4;loadStoryPictures(["assets/test-batch.png"]);');
    assert.equal(h.run('pictureProgress'),0);
    assert.equal(h.run('loadingCompleteFrames'),0);
    assert.equal(h.run('totalPictures'),1);
    assert.equal(h.run('loadingPictures'),1);
    complete({});assert.equal(h.run('loadingPictures'),0);
});

test('장면 이미지는 세 장씩 받고 대기 중인 파일도 전체 진행률에 포함한다',()=>{
    const h=harness(),requests=[];
    h.context.loadImage=(path,done,fail)=>{requests.push({path,done,fail});};
    h.run('loadStoryPictures(["assets/1.png","assets/2.png","assets/3.png","assets/4.png","assets/5.png","assets/6.png","assets/1.png"]);');
    assert.equal(requests.length,3);assert.equal(h.run('totalPictures'),6);
    assert.equal(h.run('loadingPictures'),6);
    requests[0].done({});assert.equal(requests.length,4);assert.equal(h.run('loadingPictures'),5);
    requests[0].done({});assert.equal(h.run('loadingPictures'),5,'중복 콜백은 한 번만 계산한다');
    h.context.console={...console,error(){}};
    requests[1].fail(new Error('test failure'));assert.equal(requests.length,5);
    assert.equal(h.run('failedPictures.length'),1);assert.equal(h.run('loadingPictures'),4);
    requests[2].done({});assert.equal(requests.length,6);
    for(const request of requests.slice(3))request.done({});
    assert.equal(h.run('loadingPictures'),0);assert.equal(h.run('totalPictures'),6);
});

test('첫 표지를 펼치면 성경 구절이나 시작 버튼을 거치지 않고 이야기로 간다',()=>{
    const h=harness(),leaves=[],images=[];
    h.context.hit=()=>true;
    h.context.ellipse=()=>{};
    h.context.openingLeaf=(...args)=>leaves.push(args);
    h.context.image=(...args)=>images.push(args);
    h.context.storyScreen=()=>{};
    h.context.loadingBookScreen=()=>{};
    h.run('startCover={width:1672,height:941};uiAssets.book={width:1112,height:776};screen=0;');
    h.state.clock=0;h.run('mousePressed();');
    assert.equal(h.run('bookOpening'),0);
    assert.equal(h.run('screen'),0);
    h.state.clock=100;h.run('bookOpeningScreen();');
    assert.equal(leaves.at(-1)[2],604,'배경이 사라지는 동안 표지는 움직이지 않는다');
    images.length=0;
    h.state.clock=400;h.run('mousePressed();bookOpeningScreen();');
    assert.equal(h.run('bookOpening'),0);
    assert.equal(h.run('screen'),0);
    assert.equal(leaves.at(-1)[0],h.run('startCover'));
    assert(!images.some(args=>args[0]===h.run('startCover')),'표지가 움직일 때 원래 닫힌 책 배경은 그리지 않는다');
    h.state.clock=1100;h.run('bookOpeningScreen();');
    assert.equal(leaves.at(-1)[0],h.run('uiAssets.book'));
    h.state.clock=1450;h.run('bookOpeningScreen();');
    assert.equal(h.run('bookOpening'),null);
    assert.equal(h.run('screen'),1);
    assert.equal(h.run('loadingReturnScreen'),null);
    assert.equal(h.run('typingIndex'),0);
    h.run('screen=0;mousePressed();');
    assert.equal(h.run('bookOpening'),1450);
});

test('인물 장면 로딩이 끝나도 구절 화면을 유지하고 시작 버튼으로 원래 화면에 들어간다',()=>{
    const h=harness(),musicStages=[];
    h.context.window.gameMusic={unlock(){},followScreen(){},setStage:stage=>musicStages.push(stage)};
    h.context.background=()=>{};h.context.scale=()=>{};
    h.context.loadingBookScreen=()=>{};
    h.context.uiTabHit=()=>true;
    h.run('screen=3;selectedCharacter=2;loadingPictures=2;totalPictures=4;draw();mousePressed();');
    assert.equal(h.run('screen'),11);
    assert.equal(h.run('loadingReturnScreen'),3);
    assert.equal(h.run('pictureProgress'),50);
    h.run('loadingPictures=0;loadingCompleteFrames=15;draw();');
    assert.equal(h.run('screen'),11);
    assert.equal(h.run('pictureProgress'),100);
    assert.equal(musicStages.length,0);
    h.run('mousePressed();');
    assert.equal(h.run('screen'),3);
    assert.equal(h.run('selectedCharacter'),2);
    assert.deepEqual(musicStages,['story']);
});

test('초상화가 로딩 중이어도 첫 표지는 펼칠 수 있다',()=>{
    const h=harness();h.context.hit=()=>true;
    h.run('screen=0;loadingPictures=4;totalPictures=4;mousePressed();');
    assert.equal(h.run('bookOpening'),1000);
    assert.equal(h.run('screen'),0);
});

test('캐릭터를 고르기 전의 로딩에는 성경 구절과 시작 버튼을 표시하지 않는다',()=>{
    const h=harness();h.context.background=()=>{};h.context.scale=()=>{};
    let epigraphs=0;h.context.loadingBookScreen=()=>epigraphs++;
    h.run('loadingPictures=2;totalPictures=4;screen=1;draw();');
    assert.equal(h.run('screen'),1);
    h.run('screen=2;draw();');
    assert.equal(h.run('screen'),2);
    assert.equal(h.run('loadingReturnScreen'),null);
    assert.equal(epigraphs,0);
});

test('새 페이지 나눔에서도 이전 대화는 앞의 두 면을 보여주고 현재 두 면으로 돌아온다',()=>{
    for(const name of names){
        const h=harness(),game=h.run(name+'Game');game.startStory();
        const readSpread=()=>{
            game.gameMousePressed();game.gameScreen();
            game.gameMousePressed();game.gameScreen();
            const st=h.state.afterChoice.at(-1);
            assert(st.done && st.left && st.right,name+' incomplete spread');
            return {left:st.left,right:st.right};
        };
        const first=readSpread();
        game.gameMousePressed();
        const current=readSpread();
        game.previousDialogue();game.gameScreen();
        let st=h.state.afterChoice.at(-1);
        assert.deepEqual({left:st.left,right:st.right},first,name+' previous spread');
        game.resumeDialogue();game.gameScreen();st=h.state.afterChoice.at(-1);
        assert.deepEqual({left:st.left,right:st.right},current,name+' current spread');
        assert.equal(game.getChoices().length,0);
    }
});

test('관계도를 읽고 닫아도 선택과 대화 위치를 보존하고 애니메이션의 시계만 멈춘다',()=>{
    const h=harness(),game=play(h,'ivan');
    h.run('selectedCharacter=2;screen=4;choiceRise={start:800};');
    const before=JSON.stringify(game.getChoices());
    h.run('openRouteRelationships();'); assert.equal(h.run('screen'),12);
    h.state.clock=5000;h.context.keyCode=27;h.context.keyPressed();
    assert.equal(h.run('screen'),4);assert.equal(h.run('choiceRise.start'),4800);
    assert.equal(JSON.stringify(game.getChoices()),before);
    assert(h.run("ROUTE_RELATIONS[1].some(n=>n[0]==='스메르쟈코프')"));
    assert(h.run("ROUTE_RELATIONS[2].some(n=>n[0]==='일류샤')"));
    assert(h.run("ROUTE_RELATIONS[3].some(n=>n[0]==='무샬로비치')"));
});

test('스페이스와 오른쪽 키는 대화를 넘기고 왼쪽은 읽은 대화로 가며 선택은 대신 누르지 않는다',()=>{
    for(const [i,name] of names.entries()){
        const h=harness(),game=h.run(name+'Game');game.startStory();
        h.run('selectedCharacter='+(i+1)+';screen=4;');
        for(let j=0;j<10;j++){h.context.keyCode=j%2?39:32;assert.equal(h.context.keyPressed(),false);game.gameScreen();}
        const before=JSON.stringify(game.getChoices());
        h.context.keyCode=37;h.context.keyPressed();assert(game.isReplaying(),name);
        for(let j=0;j<20 && game.isReplaying();j++){h.context.keyCode=39;h.context.keyPressed();}
        assert(!game.isReplaying(),name);assert.equal(JSON.stringify(game.getChoices()),before);
        for(let j=0;j<100 && !game.isChoosing();j++){h.context.keyCode=32;h.context.keyPressed();game.gameScreen();}
        assert(game.isChoosing(),name);
        for(const code of [32,39,32]){h.context.keyCode=code;h.context.keyPressed();}
        assert(game.isChoosing());assert.equal(game.getChoices().length,0);
    }
});

test('reset 취소는 보존하고 확인하면 첫 책 표지로 돌아가 인물 선택과 진행을 초기화한다',()=>{
    const h=harness(),game=play(h,'dmitri');h.run('selectedCharacter=1;screen=9;');
    h.context.confirm=()=>false;h.run('resetPlay();');assert(game.isFinished());assert.equal(h.run('screen'),9);
    h.context.confirm=()=>true;h.run('resetPlay();');
    assert.equal(game.getChoices().length,0);assert(!game.isFinished());assert.equal(h.run('screen'),0);
    assert.equal(h.run('selectedCharacter'),0);assert.equal(h.run('bookOpening'),null);
    assert.equal(h.run('endingStatus'),'idle');
});

test('reset 뒤 늦게 도착한 AI 응답은 첫 메인화면을 바꾸지 않는다',async()=>{
    const h=harness(),game=play(h,'dmitri');h.run('selectedCharacter=1;beginEnding();');
    let resolve;h.context.window.generateLiteraryEnding=()=>new Promise(r=>resolve=r);
    const pending=h.run('requestAIEnding();');assert.equal(h.run('endingStatus'),'loading');
    h.run('resetPlay();');resolve('뒤늦게 도착한 결말');await pending;
    assert.equal(h.run('screen'),0);assert.equal(h.run('selectedCharacter'),0);
    assert.equal(h.run('generatedEnding'),'');assert.equal(game.getChoices().length,0);
});

test('선택 화면은 별도로 쓴 요약을 사용하고 그루셴카의 사촌 공개 선택은 제거한다',()=>{
    for(const name of names){
        const d=JSON.parse(fs.readFileSync(new URL(name+'.json',directory)));
        for(const scene of d.scenes)assert(scene.summary?.length,name+' '+scene.id);
        const h=harness(),game=h.run(name+'Game');let choice;
        h.context.choiceScreen=st=>choice=st;game.startStory();
        for(let j=0;j<100&&!game.isChoosing();j++)game.gameMousePressed();
        game.gameScreen();assert(choice.text && choice.text.length<180,name);
        assert.notEqual(choice.text,d.scenes[0].setup.join(' '));
    }
    for(const letter of ['A','B']){
        const h=harness(),game=play(h,'grushenka',letter);
        assert(!game.getChoices().some(c=>c.scene==='G8'));
        assert(!game.getEndingPayload().fixedEnding.text.join(' ').includes('친척이라는 사실을 밝힌 뒤'));
    }
});

test('알료샤가 두 여인을 본 장면과 가슴 몸짓을 처음 본 장면의 이미지가 분리된다',()=>{
    const h=harness(),game=play(h,'alyosha');
    const events=game.getEndingPayload().events;
    const women=events.find(e=>e.paragraphs.some(p=>p.startsWith('카테리나의 집에서는')));
    const chest=events.find(e=>e.paragraphs.some(p=>p.startsWith('그날 저녁, 수도원으로')));
    assert.equal(women.image,'assets/grushenka/02_G1A_입맞춤을거절하다.png');
    assert.equal(chest.image,'assets/alyosha/05_드미트리의 고백.jpg');
    assert.notEqual(women,chest);
});

test('결말은 원작의 3인칭과 세 문단 구조를 요청하고 비교 화면도 문단별로 짝지어 넘긴다',()=>{
    const h=harness(),game=play(h,'dmitri');h.context.payload=game.getEndingPayload();
    const req=h.run('makeEndingRequest(payload)');
    assert(req.prompt.includes('같은 3인칭'));assert(req.prompt.includes('정확히 3문단'));
    assert(req.prompt.includes(JSON.stringify(h.context.payload.originalEnding)));
    h.run("endingRequest=makeEndingRequest(payload);generatedEnding='바뀐 첫 사건.\\n\\n바뀐 판결.\\n\\n남은 사람들의 삶.';");
    const all=h.run('pairedComparisonPages()');assert(all[0].background);assert(all[0].original.includes('서로 다른 두 돈'));
    const pairs=all.filter(pair=>!pair.background);
    assert.equal(pairs.length,3);assert.equal(pairs[0].mine,'바뀐 첫 사건.');
    assert.equal(pairs[1].heading,'돈과 사건의 결론');assert.equal(pairs[2].mine,'남은 사람들의 삶.');
    assert(pairs[1].original.includes('1,500루블'));
});

test('대본의 나는을 요청 자료에서 바꾸되 나와라는 동사와 직접 대사는 보존한다',()=>{
    const h=harness();
    assert.equal(h.run("referenceNarration('나는 수도원을 나와 마을에 머물렀다.','알료샤')"),'알료샤는 수도원을 나와 마을에 머물렀다.');
    assert.equal(h.run("referenceNarration('그녀는 나와 함께 남았다.','드미트리')"),'그녀는 드미트리와 함께 남았다.');
    assert.equal(h.run("referenceNarration('그녀는 “나와 함께 남아 줘.”라고 말했다.','드미트리')"),'그녀는 “나와 함께 남아 줘.”라고 말했다.');
});

test('마지막 선택 안내는 마우스를 올리지 않아도 표시한다',()=>{
    const h=harness(),labels=[];
    for(const f of ['uiBlurBackground','uiBook','uiNamePlate','uiCover','uiCorners','uiDivider','uiTab'])h.context[f]=()=>{};
    h.context.uiText=(text)=>labels.push(text);h.context.uiTextBox=()=>{};h.context.choiceRiseProgress=()=>1;
    h.run("choiceRise={question:'마지막 질문',start:0};");
    // harness가 가린 실제 화면 함수를 다시 가져와 마우스 밖의 상태에서 그린다.
    const source=fs.readFileSync(new URL('sketch.js',directory),'utf8');
    const fn=source.slice(source.indexOf('function choiceScreen(st) {'),source.indexOf('// 선택지를 누르면',source.indexOf('function choiceScreen(st) {')));
    h.run(fn);h.context.choiceHit=()=>null;
    h.run("choiceScreen({title:'마지막',picture:'',text:'요약',question:'마지막 질문',A:'첫 선택',B:'둘째 선택',endingChoices:{A:true,B:true}});");
    assert(labels.some(s=>s.includes('마지막 선택입니다. 이 선택 이후 결말을 확인해 보세요.')));
    labels.length=0;
    h.run("choiceScreen({title:'마지막',picture:'',text:'요약',question:'마지막 질문',A:'첫 선택',B:'둘째 선택',endingChoices:{A:true,B:false}});");
    assert(labels.includes('이 선택 이후 결말로 이어집니다.'));
});

test('처음 숨겼다가 나중에 반환한 돈을 미리 고백한 선택으로 바꾸지 않는다',()=>{
    const h=harness(),game=play(h,'dmitri',index=>index===1?'B':'A');
    const payload=game.getEndingPayload();
    assert.equal(payload.finalState.kat_knows,true);
    assert.equal(payload.choices.find(choice=>choice.scene==='C2').choice,'B');
    h.context.payload=payload;
    const facts=h.run('confirmedEndingFacts(payload)');
    assert(facts.some(text=>text.includes('처음 고백할 기회에는')));
    assert(!facts.some(text=>text.includes('미리 고백했다')));
});

test('인물 선택 전과 이미지 로딩 중에도 reset으로 첫 화면에 돌아간다',()=>{
    for(const [selected,screen] of [[0,1],[0,2],[1,3],[1,11]]){
        const h=harness();
        h.run('selectedCharacter='+selected+';screen='+screen+';loadingPictures=1;');
        assert.equal(h.run('hasPlayTools()'),true);
        h.context.mouseX=1866*2/3;h.context.mouseY=45*2/3;
        assert.equal(h.run('playToolsMouse()'),true);
        assert.equal(h.run('screen'),0);
        assert.equal(h.run('selectedCharacter'),0);
    }
});

test('다운로드에 실패한 이미지는 다시 받고 진행률과 실패 표시를 갱신한다',()=>{
    const h=harness(),calls=[],pending=[];
    h.context.loadImage=(file,done,failed)=>{calls.push(file);pending.push({done,failed});};
    h.run('loadStoryPictures(["assets/retry.png"]);');
    pending.shift().failed(new Error('temporary network failure'));
    assert.equal(h.run('failedPictures.length'),1);
    h.run('retryFailedPictures();');
    assert.equal(calls.length,2);
    assert.equal(h.run('failedPictures.length'),0);
    assert.equal(h.run('loadingPictures'),1);
    pending.shift().done({width:100,height:100});
    assert.equal(h.run('loadingPictures'),0);
    assert.equal(h.run('pictures["assets/retry.png"].width'),100);
    assert.equal(h.run('pendingPicturePaths.size'),0);
});
