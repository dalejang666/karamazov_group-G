// 그루셴카 시나리오 — 독립적인 대본 및 진행 상태
// 공통 화면 도구는 sketch.js에서 제공한다.
let grushenkaGame = createGrushenkaGame();

function createGrushenkaGame() {
    let characterData;

    function loadData() {
        characterData = loadJSON('grushenka.json');
    }

    function loadPictures() {
        let paths = [];
        collectPictures(characterData, paths);
        loadStoryPictures(paths);
    }

    function portrait() {
        return characterData.portrait;
    }

    // 8. 네 인물에 공통으로 사용하는 시나리오 진행 변수
    let story = null;
    let gameState = {};
    let choices = [];
    let events = [];
    let currentScene = null;
    let phase = '';
    let gameTitle = '';
    let gamePicture = '';
    let gameAlpha = 0;
    let paragraphs = [];
    let page = 0;
    let gameTypingIndex = 0;
    let nextScene = '';
    let endingPayload = null;
    let lastOption = null;
    let replayPages=[];
    let replayIndex=-1;

    // 현재 상태와 조건 비교. 배열 조건도 지원한다.
    function matches(when = {}) {
        for (let key in when) {
            if (Array.isArray(when[key])) {
                if (!when[key].includes(gameState[key])) return false;
            } else if (gameState[key] !== when[key]) return false;
        }
        return true;
    }
    function variant(item,key,fallback='') {
        for (let v of (item[key+'_variants'] || [])) {
            if (matches(v.when)) return v[key] ?? v.text;
        }
        return item[key] ?? fallback;
    }
    function resolveNext(next) {
        if (typeof next === 'string') return next;
        for (let rule of next || []) if (matches(rule.when)) return rule.target;
        throw new Error('분기 조건이 없습니다.');
    }
    // 대본의 조건부 문단을 선택한다.
    function readParts(parts) {
        let result = [];
        for (let part of (parts || [])) {
            if (typeof part === 'string') result.push(part);
            else if (part.case) {
                let c = 3;
                if (gameState.I9==='B' && gameState.I10==='A') c=1;
                else if (gameState.I7==='B' || gameState.I10==='A') c=2;
                if (part.case===c) result.push(...part.text);
            } else if (matches(part.when)) {
                if (Array.isArray(part.text)) result.push(...part.text);
                else if (part.text) result.push(part.text);
            }
        }
        // PDF 변환본에 들어 있는 명시적인 선택 조건 및 제작 안내를 처리한다.
        let clean = [];
        for (let s of result) {
            if (!s || /^(해당 조건:|아래에서 M1과 M2|M2B의 방문 장소에는)/.test(s)) continue;
            if (s.includes('.jpg') && s.includes('사용한다')) s=s.replace(/[^.]*\.jpg[^.]*사용한다\./g,'');
            let m=s.match(/^(?:선택 |잔류 )?(\d+|[SM]\d)([AB])였다면:\s*/);
            if (m) {
                let key=s.startsWith('잔류')?'R'+m[1]:/^\d+$/.test(m[1])?'I'+m[1]:m[1];
                if (gameState[key]!==m[2]) continue;
                s=s.slice(m[0].length);
            }
            if (s.trim()) clean.push(s.trim());
        }
        return clean;
    }
    // 긴 문단은 화면을 벗어나지 않도록 약 210자씩 나눈다.
    function paginate(lines) {
        let result=[];
        for (let line of lines) {
            let rest=line;
            while (rest.length>210) {
                let cut=rest.lastIndexOf(' ',210);
                if (cut<100) cut=210;
                result.push(rest.slice(0,cut));
                rest=rest.slice(cut).trimStart();
            }
            if (rest) result.push(rest);
        }
        return result;
    }
    function readScene(newPhase,title,lines,path) {
        phase=newPhase;
        gameTitle=title;
        paragraphs=paginate(lines);
        page=0;
        gameTypingIndex=0;
        if (path!==gamePicture || phase==='opening') gameAlpha=0;
        gamePicture=path || gamePicture;
        events.push({phase:phase,title:title,paragraphs:lines.slice(),image:gamePicture});
        // 빈 연결 문단은 자동으로 다음 단계로 넘어간다.
        if (paragraphs.length===0) finishReading();
    }

    // 9. 인물별 시작 함수 (각 플레이 기록은 독립적이다.)
    function startStory() {
        story=characterData;
        gameState=Object.assign({},story.initial_state);
        choices=[]; events=[]; endingPayload=null; currentScene=null; lastOption=null;
        gamePicture=''; nextScene=''; replayPages=[]; replayIndex=-1;
        readScene('opening','PROLOGUE',readParts(story.opening),story.opening_image);
    }

    // 10. 선택 장면과 연결 장면 진입
    function openScene(id) {
        if (id==='END') { openEnding(); return; }
        let scene=story.scenes.find(function(s){return s.id===id;});
        if (scene) {
            if (scene.only_if && !matches(scene.only_if)) throw new Error('등장 조건 오류: '+id);
            currentScene=scene;
            let lines=readParts([...(scene.setup||[]),...(scene.setup_variants||[])]);
            readScene('setup',scene.chapter,lines,variant(scene,'image',gamePicture));
            return;
        }
        let bridge=story.bridges.find(function(b){return b.id===id;});
        if (!bridge) throw new Error('장면 누락: '+id);
        // 그루셴카 대본에 명시된 고정 사건을 상태에 기록한다.
        if (story.character==='그루셴카' && id==='B_ROUTE') {
            gameState.murder=gameState.travel && !gameState.informed;
            gameState.grigory_injured=gameState.murder;
        }
        if (story.character==='그루셴카' && id==='B_AFTER') gameState.rakitin_paid=25;
        nextScene=resolveNext(bridge.next);
        let lines=readParts(bridge.parts);
        // 이반의 연결 장면은 그 자체로 결말이다.
        if (story.character==='이반' && nextScene==='END') {
            setEnding(bridge.id,bridge.title,lines,variant(bridge,'image',gamePicture));
        } else {
            readScene('bridge',bridge.title,lines,variant(bridge,'image',gamePicture));
        }
    }

    // 11. A/B 선택 기록 및 상태 변경
    function choose(letter) {
        let option=currentScene.options[letter];
        let originalLetter=null;
        for (let key of ['A','B']) {
            let o=currentScene.options[key];
            if (o.original_if ? matches(o.original_if) : o.original===true) originalLetter=key;
        }
        let label=variant(option,'label');
        let lines=readParts(option.result);
        let path=variant(option,'image',gamePicture);
        choices.push({scene:currentScene.id,title:currentScene.chapter,
            question:variant(currentScene,'question'),choice:letter,label:label,
            original:originalLetter===null?null:originalLetter===letter,
            originalLabel:originalLetter===null?null:variant(currentScene.options[originalLetter],'label'),
            result:lines.slice()});
        lastOption=option;
        readScene('result',currentScene.chapter,lines,path);
    }
    function finishReading() {
        if (phase==='opening') openScene(story.scenes[0].id);
        else if (phase==='setup') phase='choice';
        else if (phase==='result') {
            Object.assign(gameState,lastOption.set||{});
            for (let change of (lastOption.conditional_set||[])) {
                if (matches(change.when)) Object.assign(gameState,change.set);
            }
            openScene(resolveNext(currentScene.next));
        } else if (phase==='bridge') openScene(nextScene);
        else if (phase==='ending') phase='finished';
    }
    function advance() {
        let line=paragraphs[page]||'';
        if (gameTypingIndex<line.length) { gameTypingIndex=line.length; return; }
        if (page<paragraphs.length-1) { page++; gameTypingIndex=0; return; }
        finishReading();
    }

    // 12. 원본 대본이 확정한 결말 및 API 전달용 데이터 (API 호출 없음)
    function openEnding() {
        let e;
        if (story.ending_rules) {
            let id=resolveNext(story.ending_rules);
            e=story.endings.find(function(x){return x.id===id;});
        } else e=(story.endings||[]).find(function(x){return matches(x.when);});
        if (e) {
            let lines=readParts(e.parts).concat(readParts(story.ending_suffix));
            setEnding(e.id,e.title,lines,variant(e,'image',gamePicture));
        } else if (story.character==='알료샤') {
            // 알료샤는 마지막 세 연결 장면에 결말이 포함되어 있다.
            let lines=events.slice(-3).flatMap(function(event){return event.paragraphs;});
            makePayload('END','알료샤의 선택이 남긴 것',lines);
            phase='finished';
        } else throw new Error('결말 누락');
    }
    function setEnding(id,title,lines,path) {
        readScene('ending',title,lines,path);
        makePayload(id,title,lines);
    }
    function makePayload(id,title,lines) {
        endingPayload={character:story.character,choices:choices.slice(),
            finalState:Object.assign({},gameState),events:events.slice(),
            fixedEnding:{id:id,title:title,text:lines.slice()},
            originalEnding:story.original_ending,aiRules:(story.ai_rules||[]).slice()};
    }

    // 13. 네 인물의 공통 게임 화면
    function gameScreen() {
        if (isReplaying()) {
            dialogueReplayScreen(replayPages[replayIndex],replayIndex,replayPages.length,phase==='finished');
            return;
        }
        if (phase==='finished') {
            textAlign(CENTER,CENTER); fill(242,229,206); textSize(38);
            text(story.character+'의 이야기가 끝났습니다.',640,200);
            textSize(25); text(endingPayload.fixedEnding.title,640,285);
            textSize(18); text('기록된 선택: '+choices.length+'개',640,350);
            button('새로운 결말 만들기',470,390,340,60);
            button('선택 기록 저장',470,465,340,55);
            button('선택 기록 보기',1030,20,200,50);
            button('대화 목록',195,20,150,50,getReadingHistory().length>0);
            previousDialogueButton(hasPreviousDialogue());
            button('인물 다시 선택',470,535,340,55);
            return;
        }
        textAlign(CENTER,CENTER); fill(195,174,143); textSize(21);
        textLeading(26); text(gameTitle,360,12,650,60);
        button('대화 목록',195,20,150,50,getReadingHistory().length>0);
        button('선택 기록 '+choices.length+'개',1030,20,200,50);
        button('일시정지',50,20,130,50);
        gameAlpha=min(255,gameAlpha+5);
        pictureFit(gamePicture,60,80,1160,390,gameAlpha);
        if (phase==='choice') {
            fill(0,190); rect(0,75,1280,645);
            textAlign(CENTER,CENTER); fill(195,174,143); textSize(24);
            text('선택',640,210);
            fill(242,229,206); textSize(29); textLeading(36);
            text(variant(currentScene,'question'),150,245,980,95);
            button('A. '+variant(currentScene.options.A,'label'),180,365,920,72);
            button('B. '+variant(currentScene.options.B,'label'),180,465,920,72);
            let hovered = hit(180,365,920,72) ? currentScene.options.A :
                hit(180,465,920,72) ? currentScene.options.B : null;
            if (hovered) choiceHint(variant(hovered,'hint'));
            previousDialogueButton(hasPreviousDialogue(),true);
            return;
        }
        fill(48,40,32); rect(60,485,1160,190,10);
        hoverOutline(60,485,1160,190);
        let line=paragraphs[page]||'';
        if (frameCount%typingSpeed===0 && gameTypingIndex<line.length) gameTypingIndex++;
        fill(242,229,206); textAlign(LEFT,TOP); textSize(22); textLeading(30);
        text(line.substring(0,gameTypingIndex),85,505,1110,145);
        fill(195,174,143); textAlign(RIGHT,CENTER); textSize(16);
        text((page+1)+' / '+paragraphs.length,1195,660);
        if (gameTypingIndex===line.length) text('클릭하여 계속 ▼',1100,660);
        previousDialogueButton(hasPreviousDialogue());
    }

    function gameMousePressed() {
        if (isReplaying()) {
            if (hit(1030,422,170,45)) resumeDialogue();
            else if (hit(60,485,1160,190)) {
                if (replayIndex<replayPages.length-1) replayIndex++;
                else resumeDialogue();
            }
            return;
        }
        if (phase==='finished') {
            if (hit(470,390,340,60)) beginEnding();
            else if (hit(470,465,340,55)) saveJSON(endingPayload,story.character+'_choices.json');
            else if (hit(470,535,340,55)) { screen=2; selectedCharacter=0; }
            return;
        }
        if (hit(50,20,130,50)) {
            if (choices.length===0 || confirm('진행 중인 선택을 잃게 됩니다. 돌아갈까요?')) screen=3;
            return;
        }
        if (phase==='choice') {
            if (hit(180,365,920,72)) choose('A');
            else if (hit(180,465,920,72)) choose('B');
        } else if (hit(60,485,1160,190)) advance();
    }


    // 공통 기록 화면에 읽기 전용 복사본을 전달한다.
    function getChoices() {
        return choices.map(function(choice) { return Object.assign({}, choice); });
    }
    function previousPages() {
        let records=getReadingHistory();
        if (phase!=='choice' && phase!=='finished' && gameTypingIndex===(paragraphs[page]||'').length) records.pop();
        return records;
    }
    function hasPreviousDialogue() {
        return isReplaying() ? replayIndex>0 : previousPages().length>0;
    }
    function previousDialogue() {
        if (isReplaying()) { if (replayIndex>0) replayIndex--; return; }
        replayPages=previousPages();
        replayIndex=replayPages.length-1;
    }
    function resumeDialogue() { replayIndex=-1; replayPages=[]; }
    function isReplaying() { return replayIndex>=0; }
    function getReadingHistory() {
        let history=[];
        for (let i=0; i<events.length; i++) {
            let event=events[i];
            let lines=paginate(event.paragraphs);
            let count=lines.length;
            if (i===events.length-1 && phase!=='choice' && phase!=='finished') {
                count=page+(gameTypingIndex===(paragraphs[page]||'').length ? 1 : 0);
            }
            for (let text of lines.slice(0,count)) {
                history.push({title:event.title,text:text,image:event.image});
            }
        }
        return history;
    }
    function getEndingPayload() { return endingPayload ? JSON.parse(JSON.stringify(endingPayload)) : null; }
    function isFinished() { return phase === 'finished'; }

    return {loadData, loadPictures, portrait, startStory, gameScreen, gameMousePressed, getChoices, getReadingHistory, previousDialogue, resumeDialogue, isReplaying, isFinished, getEndingPayload};
}

function loadGrushenkaData() { grushenkaGame.loadData(); }
function loadGrushenkaPictures() { grushenkaGame.loadPictures(); }
function startGrushenka() { grushenkaGame.startStory(); }
function grushenkaGameScreen() { grushenkaGame.gameScreen(); }
function grushenkaMousePressed() { grushenkaGame.gameMousePressed(); }
