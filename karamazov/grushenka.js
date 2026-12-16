// 그루셴카 시나리오 — 독립적인 대본 및 진행 상태
// 공통 화면 도구는 sketch.js에서 제공한다.
let grushenkaGame = createGrushenkaGame();

function createGrushenkaGame() {
    let characterData;

    function loadData() {
        characterData = loadJSON('grushenka.json?v=20261214-ending-review');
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
    let readingPages = new WeakMap();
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
    let finishing=false;
    let historyLimit=null;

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
    // 긴 문단은 책 아래쪽 글 칸에 맞게 나눈다.
    function paginate(lines) {
        return uiPaginateParagraphs(lines.filter(function(line) { return line; }), STORY_W, STORY_SIZE, STORY_LINES);
    }
    function readScene(newPhase,title,lines,path) {
        phase=newPhase;
        gameTitle=title;
        paragraphs=paginate(lines);
        page=0;
        gameTypingIndex=0;
        if (path!==gamePicture || phase==='opening') gameAlpha=0;
        gamePicture=path || gamePicture;
        let event={phase:phase,title:title,paragraphs:lines.slice(),image:gamePicture};
        events.push(event);
        readingPages.set(event,paragraphs);
        // 빈 연결 문단은 자동으로 다음 단계로 넘어간다.
        if (finishing || paragraphs.length===0) finishReading();
    }

    // 9. 인물별 시작 함수 (각 플레이 기록은 독립적이다.)
    function startStory() {
        resetChoiceAnimation();
        cancelEndingRequest();
        finishing=false; historyLimit=null;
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
        applyBridgeState(id);
        nextScene=resolveNext(bridge.next);
        let lines=readParts(bridge.parts);
        if (story.character==='이반' && nextScene==='END') {
            setEnding(bridge.id,bridge.title,lines,variant(bridge,'image',gamePicture));
        } else {
            readScene('bridge',bridge.title,lines,variant(bridge,'image',gamePicture));
        }
    }
    function applyBridgeState(id) {
        if (story.character==='그루셴카' && id==='B_ROUTE') {
            gameState.murder=gameState.travel && !gameState.informed;
            gameState.grigory_injured=gameState.murder;
        }
        if (story.character==='그루셴카' && id==='B_AFTER') gameState.rakitin_paid=25;
    }
    function applyOption(option) {
        Object.assign(gameState,option.set||{});
        for (let change of (option.conditional_set||[])) {
            if (matches(change.when)) Object.assign(gameState,change.set);
        }
    }
    function hasNextChoice(option) {
        let saved=gameState;
        gameState=Object.assign({},saved);
        try {
            applyOption(option);
            let id=resolveNext(currentScene.next), seen=new Set();
            while (id!=='END') {
                if (story.scenes.some(scene=>scene.id===id)) return true;
                if (seen.has(id)) throw new Error('순환하는 연결 장면: '+id);
                seen.add(id);
                let bridge=story.bridges.find(bridge=>bridge.id===id);
                if (!bridge) throw new Error('장면 누락: '+id);
                applyBridgeState(id);
                id=resolveNext(bridge.next);
            }
            return false;
        } finally {
            gameState=saved;
        }
    }

    // 11. A/B 선택 기록 및 상태 변경
    function choose(letter) {
        let option=currentScene.options[letter];
        let lastChoice=!hasNextChoice(option), choicePicture=gamePicture;
        if (lastChoice) { finishing=true; historyLimit=events.length; }
        let originalLetter=null;
        for (let key of ['A','B']) {
            let o=currentScene.options[key];
            if (o.original_if ? matches(o.original_if) : o.original===true) originalLetter=key;
        }
        let label=variant(option,'label');
        let lines=readParts(option.result);
        let path=variant(option,'image',gamePicture);
        choices.push({scene:currentScene.id,title:currentScene.chapter,
            question:variant(currentScene,'question'),choice:letter,label:label,effectHint:variant(option,'hint'),
            original:originalLetter===null?null:originalLetter===letter,
            originalLabel:originalLetter===null?null:variant(currentScene.options[originalLetter],'label'),
            result:lines.slice()});
        lastOption=option;
        readScene('result',currentScene.chapter,lines,path);
        if (lastChoice) gamePicture=choicePicture;
    }
    function finishReading() {
        if (phase==='opening') openScene(story.scenes[0].id);
        else if (phase==='setup') phase='choice';
        else if (phase==='result') {
            applyOption(lastOption);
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

    // 13. 네 인물의 공통 게임 화면 (그리는 방법은 sketch.js에 있다)
    function gameScreen() {
        if (isReplaying()) {
            dialogueReplayScreen(replayPages,replayIndex,phase==='finished');
            return;
        }
        if (phase==='finished') {
            finishedScreen({character:story.character, title:endingPayload.fixedEnding.title, count:choices.length,
                picture:gamePicture, hasPrevious:hasPreviousDialogue(), hasHistory:getReadingHistory().length>0});
            return;
        }
        gameAlpha=min(255,gameAlpha+5);
        if (phase==='choice') {
            choiceScreen({title:gameTitle, picture:gamePicture,
                text:readParts(currentScene.summary || []).join(' '),
                question:variant(currentScene,'question'),
                A:variant(currentScene.options.A,'label'), B:variant(currentScene.options.B,'label'),
                hintA:variant(currentScene.options.A,'hint'), hintB:variant(currentScene.options.B,'hint'),
                endingChoices:{A:!hasNextChoice(currentScene.options.A),B:!hasNextChoice(currentScene.options.B)},
                hasPrevious:hasPreviousDialogue()});
            return;
        }
        let line=paragraphs[page]||'';
        if (frameCount%typingSpeed===0 && gameTypingIndex<line.length) gameTypingIndex++;
        // 왼쪽 면을 다 쓰면 클릭 없이 오른쪽 면에 이어서 쓴다.
        if (page%2===0 && gameTypingIndex===line.length && page<paragraphs.length-1) {
            page++; gameTypingIndex=0; line=paragraphs[page];
        }
        // 진짜 책처럼 왼쪽 면을 다 읽으면 오른쪽 면으로 이어진다.
        let typed=line.substring(0,gameTypingIndex);
        let spreadStart=page-page%2;
        readingScreen({title:gameTitle, picture:gamePicture, alpha:gameAlpha,
            narration:{key:events.length+':'+spreadStart,text:paragraphs.slice(spreadStart,spreadStart+2).join(' '),sources:events.at(-1).paragraphs},
            left:page%2 ? paragraphs[page-1] : typed, right:page%2 ? typed : '',
            done:gameTypingIndex===line.length, hasPrevious:hasPreviousDialogue(), finished:false});
    }

    function gameMousePressed() {
        if (isReplaying()) {
            if (readAreaHit()) {
                if (replayIndex<replayPages.length-1) replayIndex++;
                else resumeDialogue();
            }
            return;
        }
        if (phase==='finished') {
            let i=finishedMenuIndex();
            if (i===0) { beginEnding(); requestAIEnding(); }
            else if (i===1) openReadingHistory();
            else if (i===2) { cancelEndingRequest(); screen=2; selectedCharacter=0; }
            return;
        }
        if (phase==='choice') {
            let key=choiceHit();
            if (key) startChoiceWriting(key, variant(currentScene,'question'), function() { choose(key); });
        } else if (readAreaHit()) advance();
    }

    // 공통 기록 화면에 읽기 전용 복사본을 전달한다.
    function getChoices() {
        return choices.map(function(choice) {
            let seen=events.filter(function(e){ return e.phase==='setup' && e.title===choice.title; }).pop();
            return Object.assign({image:seen ? seen.image : ''}, choice);
        });
    }
    function currentPicture() { return gamePicture; }
    function isChoosing() { return phase==='choice'; }
    function previousPages() {
        let records=getReadingHistory();
        // 지금 펼쳐진 두 면(왼쪽·오른쪽)은 '이전' 대화에서 뺀다.
        if (phase!=='choice' && phase!=='finished') {
            let n=page%2+(gameTypingIndex===(paragraphs[page]||'').length ? 1 : 0);
            records.splice(records.length-n,n);
        }
        return records;
    }
    function hasPreviousDialogue() {
        return isReplaying() ? replayIndex>0 : previousPages().length>0;
    }
    function previousDialogue() {
        if (isReplaying()) { if (replayIndex>0) replayIndex--; return; }
        replayPages=toSpreads(previousPages());
        replayIndex=replayPages.length-1;
    }
    function forwardDialogue() {
        if (isReplaying()) {
            if (replayIndex<replayPages.length-1) replayIndex++;
            else resumeDialogue();
        } else if (!['choice','finished'].includes(phase)) advance();
    }
    function resumeDialogue() { replayIndex=-1; replayPages=[]; }
    function isReplaying() { return replayIndex>=0; }
    function getReadingHistory() {
        let history=[];
        for (let i=0; i<(historyLimit===null ? events.length : historyLimit); i++) {
            let event=events[i];
            let lines=readingPages.get(event) || paginate(event.paragraphs);
            let count=lines.length;
            if (i===events.length-1 && phase!=='choice' && phase!=='finished') {
                count=page+(gameTypingIndex===(paragraphs[page]||'').length ? 1 : 0);
            }
            lines.slice(0,count).forEach(function(text,j) {
                history.push({title:event.title,text:text,image:event.image,side:j%2,narrationSources:event.paragraphs.slice()});
            });
        }
        return history;
    }
    function getEndingPayload() { return endingPayload ? JSON.parse(JSON.stringify(endingPayload)) : null; }
    function isFinished() { return phase === 'finished'; }

    return {loadData, loadPictures, portrait, startStory, gameScreen, gameMousePressed, getChoices, getReadingHistory, previousDialogue, forwardDialogue, resumeDialogue, isReplaying, isFinished, getEndingPayload, currentPicture, isChoosing};
}

function loadGrushenkaData() { grushenkaGame.loadData(); }
function loadGrushenkaPictures() { grushenkaGame.loadPictures(); }
function startGrushenka() { grushenkaGame.startStory(); }
function grushenkaGameScreen() { grushenkaGame.gameScreen(); }
function grushenkaMousePressed() { grushenkaGame.gameMousePressed(); }
