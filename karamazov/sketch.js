// STEP 1~9 메인 화면 및 인물별 게임 연결 — p5.js
// 각 인물의 대본과 진행 코드는 별도 JS/JSON 파일에 있다.

// 1. 화면 및 연출 변수
let screen = 0;
let selectedCharacter = 0;
let typingSpeed = 2;
let typingIndex = 0;
let detailTypingIndex = 0;
let photoAlpha = 0;
let pictures = {};
let storyText = "탐욕스러운 아버지 표도르와\n" +
    "서로 다른 성격을 지닌 세 아들.\n\n" +
    "돈과 사랑, 신앙을 둘러싼 갈등 속에서\n" +
    "아버지 표도르가 살해되고,\n" +
    "장남 드미트리가 용의자로 체포된다.\n\n" +
    "당신이 그들의 입장이었다면\n" +
    "어떤 선택을 했을까?";

// 인물 소개는 게임 시작 전 안내용 요약이다.
let characterInfo = [
    {name:"드미트리", fullName:"드미트리 카라마조프", role:"장남", theme:"욕망과 책임",
     intro:"충동적이고 열정적인 카라마조프가의 장남.\n아버지와 재산 문제로 갈등하고 있으며,\n약혼녀 카테리나가 있지만 그루셴카를 사랑한다.\n\n사랑과 돈, 명예와 양심 사이에서\n당신은 어떤 선택을 내릴 것인가?",
     relation:"표도르 : 아버지\n카테리나 : 약혼녀\n그루셴카 : 사랑하는 여인", start:"아버지와의 재산 분쟁과 그루셴카를 둘러싼 갈등에서 시작한다."},
    {name:"이반", fullName:"이반 카라마조프", role:"차남", theme:"사상과 책임",
     intro:"신과 인간의 도덕에 끊임없이 질문하는 지식인.\n가족들의 갈등을 이성적으로 판단하려 하지만,\n자신의 사상이 타인에게 미치는 영향을 마주한다.\n\n생각을 말하는 것과 행동에 책임지는 것.\n그 사이에서 당신은 무엇을 선택할 것인가?",
     relation:"알료샤 : 동생\n드미트리 : 형\n스메르자코프 : 자신의 사상에 영향을 받은 인물", start:"마을의 술집에서 동생 알료샤와 대화를 나누게 된다."},
    {name:"알료샤", fullName:"알료샤 카라마조프", role:"막내", theme:"믿음과 행동",
     intro:"사랑과 믿음을 중요하게 여기는 카라마조프가의 막내.\n조시마 장로의 가르침을 따르며,\n갈등하는 가족들 중 누구도 버리고 싶어 하지 않는다.\n\n그러나 선한 마음만으로 모든 문제를 해결할 수는 없다.\n당신은 믿음을 어떻게 행동으로 옮길 것인가?",
     relation:"조시마 장로 : 정신적 스승\n드미트리 : 큰형\n이반 : 둘째 형", start:"수도원에서 벌어지는 아버지와 드미트리의 갈등을 마주한다."},
    {name:"그루셴카", fullName:"그루셴카", role:"내연녀", theme:"상처와 선택",
     intro:"과거 사랑했던 남자에게 버림받은 상처를 지닌 여인.\n표도르와 드미트리 부자의 구애를 받으며,\n오래전 자신을 떠났던 남자의 소식을 듣게 된다.\n\n복수와 사랑, 그리고 자신의 삶 사이에서\n당신은 어떤 미래를 선택할 것인가?",
     relation:"드미트리 : 자신을 사랑하는 남자\n표도르 : 드미트리의 아버지이자 구애자\n카테리나 : 드미트리의 약혼녀", start:"드미트리의 약혼녀 카테리나를 만나러 가면서 시작한다."}
];

// 2. 대본 속 사진 경로를 모아서 불러오기
function collectPictures(value, paths) {
    if (typeof value === 'string' && value.startsWith('assets/')) {
        if (!paths.includes(value)) paths.push(value);
    } else if (value !== null && typeof value === 'object') {
        for (let key in value) collectPictures(value[key], paths);
    }
}
// JSON은 preload에서 먼저 읽고, 장면 사진은 setup에서 불러온다.
function preload() {
    loadDmitriData();
    loadIvanData();
    loadAlyoshaData();
    loadGrushenkaData();
}

let loadingPictures = 0;
let failedPictures = [];

function loadStoryPictures(paths) {
    for (let path of paths) {
        if (Object.prototype.hasOwnProperty.call(pictures, path)) continue;
        pictures[path] = null;
        loadingPictures++;
        loadImage(path, function(img) {
            pictures[path] = img;
            loadingPictures--;
        }, function() {
            failedPictures.push(path);
            loadingPictures--;
            console.error('사진 경로 오류: ' + path);
        });
    }
}
function setup() {
    createCanvas(1280, 720);
    loadDmitriPictures();
    loadIvanPictures();
    loadAlyoshaPictures();
    loadGrushenkaPictures();
}

function characterPortrait(index) {
    if (index === 0) return dmitriGame.portrait();
    if (index === 1) return ivanGame.portrait();
    if (index === 2) return alyoshaGame.portrait();
    if (index === 3) return grushenkaGame.portrait();
}
function draw() {
    background(25,21,18);
    noStroke();
    if (loadingPictures > 0) {
        fill(242,229,206); textAlign(CENTER,CENTER); textSize(25);
        text('장면 사진 불러오는 중… ' + loadingPictures,640,360);
        return;
    }
    if (screen === 0) mainScreen();
    else if (screen === 1) storyScreen();
    else if (screen === 2) characterScreen();
    else if (screen === 3) characterDetailScreen();
    else if (screen === 4) gameScreen();
    else if (screen === 5) pauseScreen();
    else if (screen === 6) choiceHistoryScreen();
    else if (screen === 7) endingRequestScreen();
    else if (screen === 8) newEndingScreen();
    else if (screen === 9) comparisonScreen();
}

// 3. 공통 화면 도구
function button(label,x,y,w,h,enabled=true) {
    noStroke();
    if (enabled) fill(185,154,101); else fill(80,75,70);
    rect(x,y,w,h,8);
    fill(25,21,18);
    textAlign(CENTER,CENTER);
    textSize(20);
    textLeading(24);
    // 긴 선택지도 버튼 안에서 줄바꿈
    text(label,x+12,y+4,w-24,h-8);
}
function hit(x,y,w,h) {
    return mouseX>=x && mouseX<=x+w && mouseY>=y && mouseY<=y+h;
}
function pictureFit(path,x,y,w,h,opacity=255) {
    let img = pictures[path];
    if (!img || !img.width || !img.height) {
        fill(65,52,40); rect(x,y,w,h);
        fill(195,174,143); textSize(16); textAlign(CENTER,CENTER);
        text('사진 파일 확인 필요',x+w/2,y+h/2);
        return;
    }
    let ratio = min(w/img.width,h/img.height);
    let iw = img.width*ratio;
    let ih = img.height*ratio;
    tint(255,opacity);
    image(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
    noTint();
}

// 4. 메인 화면 (요청한 제목 및 크기 유지)
function mainScreen() {
    textAlign(CENTER,CENTER);
    fill(195,174,143); textSize(38);
    text('도스토옙스키 《카라마조프가의 형제들》',640,220);
    fill(242,229,206); textSize(55);
    text('당신이라면',640,300);
    text('같은 결말에 도착했을까?',640,370);
    fill(190,175,150); textSize(20);
    text('등장인물이 되어 선택하고, 원작과 다른 이야기를 만들어 보세요.',640,450);
    button('시작하기',490,520,300,70);
}

// 5. 줄거리 및 인물 관계도
function storyScreen() {
    textAlign(CENTER,CENTER); fill(242,229,206); textSize(45);
    text('이야기의 시작',640,80);
    stroke(140,120,90); strokeWeight(1); line(60,120,1220,120); noStroke();
    textAlign(LEFT,TOP); fill(195,174,143); textSize(30);
    text('카라마조프가의 형제들',70,160);
    if (frameCount % typingSpeed === 0 && typingIndex < storyText.length) typingIndex++;
    fill(242,229,206); textSize(23); textLeading(38);
    text(storyText.substring(0,typingIndex),70,220);
    if (typingIndex < storyText.length) {
        fill(150,135,115); textSize(16);
        text('화면을 클릭하면 전체 내용을 볼 수 있습니다.',70,600);
    }
    drawRelationship();
    button('이전',50,40,130,50);
    button('다음',950,610,260,65);
}
function relationBox(name,x,y) {
    noStroke(); fill(65,52,40); rect(x,y,160,70,8);
    fill(242,229,206); textSize(23); textAlign(CENTER,CENTER);
    text(name,x+80,y+35);
}
function drawRelationship() {
    noStroke(); fill(195,174,143); textSize(28); textAlign(CENTER,CENTER);
    text('인물 관계도',930,175);
    stroke(150,130,100); strokeWeight(2);
    line(930,270,930,310); line(730,310,1130,310);
    line(730,310,730,350); line(930,310,930,350); line(1130,310,1130,350);
    // 연인 연결선은 왼쪽으로 우회해 글자와 겹치지 않게 한다.
    line(650,385,630,385); line(630,385,630,515); line(630,515,650,515);
    relationBox('표도르',850,200); relationBox('드미트리',650,350);
    relationBox('이반',850,350); relationBox('알료샤',1050,350);
    relationBox('그루셴카',650,480);
    fill(195,174,143); textSize(16);
    text('아버지',1050,235); text('장남',730,440); text('차남',930,440);
    text('막내',1130,440); text('연인',675,465);
}

// 6. 인물 선택 화면
function characterScreen() {
    textAlign(CENTER,CENTER); fill(242,229,206); textSize(40);
    text('누구의 이야기를 따라갈까?',640,80);
    for (let i=0; i<4; i++) {
        let x = 60+i*300;
        let info = characterInfo[i];
        noStroke(); fill(48,40,32); rect(x,150,260,420,10);
        pictureFit(characterPortrait(i),x+20,170,220,260);
        textAlign(CENTER,CENTER);
        fill(195,174,143); textSize(18); text(info.role,x+130,455);
        fill(242,229,206); textSize(32); text(info.name,x+130,495);
        fill(195,174,143); textSize(20); text(info.theme,x+130,540);
        if (selectedCharacter === i+1) {
            noFill(); stroke(220,185,115); strokeWeight(5);
            rect(x,150,260,420,10); noStroke();
        }
    }
    button('이전',50,40,130,50);
    button('다음',950,610,260,65,selectedCharacter!==0);
}

// 7. 인물 상세 소개 화면
function setCharacterDetail() {
    detailTypingIndex = 0;
    photoAlpha = 0;
}
function characterDetailScreen() {
    let info = characterInfo[selectedCharacter-1];
    photoAlpha = min(255,photoAlpha+5);
    pictureFit(characterPortrait(selectedCharacter-1),80,130,380,520,photoAlpha);
    textAlign(LEFT,TOP); fill(195,174,143); textSize(20);
    text(info.role+' · '+info.theme,530,100);
    fill(242,229,206); textSize(45); text(info.fullName,530,140);
    stroke(140,120,90); strokeWeight(1); line(530,210,1210,210); noStroke();
    if (frameCount % typingSpeed === 0 && detailTypingIndex < info.intro.length) detailTypingIndex++;
    fill(242,229,206); textSize(22); textLeading(30);
    text(info.intro.substring(0,detailTypingIndex),530,235);
    if (detailTypingIndex === info.intro.length) {
        fill(195,174,143); textSize(25); text('주요 관계',530,435);
        fill(242,229,206); textSize(19); textLeading(27); text(info.relation,530,475);
        fill(195,174,143); textSize(25); text('이야기의 시작',530,570);
        fill(242,229,206); textSize(18); textLeading(24); text(info.start,530,605,390,80);
    }
    button('이전',50,40,130,50);
    button('이야기 시작',950,630,260,65,detailTypingIndex===info.intro.length);
}


// 선택한 인물의 게임 화면과 클릭 처리 연결
function gameScreen() {
    if (selectedCharacter === 1) dmitriGameScreen();
    else if (selectedCharacter === 2) ivanGameScreen();
    else if (selectedCharacter === 3) alyoshaGameScreen();
    else if (selectedCharacter === 4) grushenkaGameScreen();
}
function gameMousePressed() {
    if (selectedCharacter === 1) dmitriMousePressed();
    else if (selectedCharacter === 2) ivanMousePressed();
    else if (selectedCharacter === 3) alyoshaMousePressed();
    else if (selectedCharacter === 4) grushenkaMousePressed();
}

function mousePressed() {
    if (loadingPictures > 0) return;
    if (screen===0) {
        if (hit(490,520,300,70)) { screen=1; typingIndex=0; }
    } else if (screen===1) {
        if (hit(50,40,130,50)) screen=0;
        else if (hit(950,610,260,65)) { screen=2; selectedCharacter=0; }
        else typingIndex=storyText.length;
    } else if (screen===2) {
        for (let i=0;i<4;i++) {
            if (hit(60+i*300,150,260,420)) { selectedCharacter=i+1; return; }
        }
        if (hit(50,40,130,50)) { screen=1; typingIndex=storyText.length; }
        else if (hit(950,610,260,65) && selectedCharacter!==0) { setCharacterDetail(); screen=3; }
    } else if (screen===3) {
        let info=characterInfo[selectedCharacter-1];
        if (hit(50,40,130,50)) screen=2;
        else if (hit(950,630,260,65) && detailTypingIndex===info.intro.length) {
            if (selectedCharacter===1) startDmitri();
            else if (selectedCharacter===2) startIvan();
            else if (selectedCharacter===3) startAlyosha();
            else if (selectedCharacter===4) startGrushenka();
            screen=4;
        } else { detailTypingIndex=info.intro.length; photoAlpha=255; }
    } else if (screen===4) {
        if (hit(1030,20,200,50)) {
            openChoiceHistory(4);
        } else if (!activeGame().isFinished() && hit(50,20,130,50)) {
            screen = 5;
        } else {
            gameMousePressed();
        }
    } else if (screen===5) pauseMousePressed();
    else if (screen===6) historyMousePressed();
    else if (screen===7) endingRequestMouse();
    else if (screen===8) newEndingMouse();
    else if (screen===9) comparisonMouse();
}


// ========================================
// STEP 10~11. 일시정지 및 선택 기록
// ========================================
let historyReturn = 4;
let historyPage = 0;

function activeGame() {
    if (selectedCharacter === 1) return dmitriGame;
    else if (selectedCharacter === 2) return ivanGame;
    else if (selectedCharacter === 3) return alyoshaGame;
    else if (selectedCharacter === 4) return grushenkaGame;
}

// 화면 번호만 바꾸므로 기존 대사 위치와 선택은 유지된다.
function pauseScreen() {
    textAlign(CENTER, CENTER);
    fill(195,174,143); textSize(22);
    text(characterInfo[selectedCharacter-1].name + '의 이야기',640,100);
    fill(242,229,206); textSize(45);
    text('일시정지',640,170);
    button('이어하기',450,245,380,65);
    button('선택 기록 확인',450,330,380,65);
    button('처음부터 다시 시작',450,415,380,65);
    button('메인 화면으로',450,500,380,65);
}

function pauseMousePressed() {
    if (hit(450,245,380,65)) {
        screen = 4;
    } else if (hit(450,330,380,65)) {
        openChoiceHistory(5);
    } else if (hit(450,415,380,65)) {
        if (confirm('현재 진행 기록을 지우고 처음부터 시작할까요?')) {
            activeGame().startStory();
            screen = 4;
        }
    } else if (hit(450,500,380,65)) {
        if (confirm('현재 진행 기록을 잃게 됩니다. 메인 화면으로 돌아갈까요?')) {
            selectedCharacter = 0;
            screen = 0;
        }
    }
}

function openChoiceHistory(returnScreen) {
    historyReturn = returnScreen;
    historyPage = 0;
    screen = 6;
}

// 한 페이지에 하나의 선택을 보여 주어 긴 문구도 읽을 수 있게 한다.
function choiceHistoryScreen() {
    let records = activeGame().getChoices();
    let majorCount = records.filter(function(record) { return record.major; }).length;
    textAlign(CENTER,CENTER);
    fill(242,229,206); textSize(40);
    text('선택 기록',640,75);
    button('이전',50,40,130,50);
    fill(195,174,143); textSize(20);
    text('전체 '+records.length+'개  ·  중대한 선택 '+majorCount+'개',640,130);
    if (records.length === 0) {
        fill(242,229,206); textSize(26);
        text('아직 내린 선택이 없습니다.',640,350);
        return;
    }
    let record = records[historyPage];
    fill(48,40,32); rect(100,175,1080,390,10);
    textAlign(LEFT,TOP);
    fill(195,174,143); textSize(22);
    text(record.major ? '◆ 중대한 선택' : '일반 선택',135,200);
    fill(242,229,206); textSize(28); textLeading(35);
    text((historyPage+1)+'. '+record.title,135,245,1010,75);
    fill(195,174,143); textSize(20); textLeading(26);
    text(record.question || '',135,325,1010,85);
    fill(242,229,206); textSize(26); textLeading(33);
    text(record.choice+'. '+record.label,135,420,1010,125);
    button('이전 선택',100,610,220,65,historyPage>0);
    button('다음 선택',960,610,220,65,historyPage<records.length-1);
    fill(195,174,143); textAlign(CENTER,CENTER); textSize(20);
    text((historyPage+1)+' / '+records.length,640,642);
}

function historyMousePressed() {
    let records = activeGame().getChoices();
    if (hit(50,40,130,50)) {
        screen = historyReturn;
    } else if (hit(100,610,220,65) && historyPage>0) {
        historyPage--;
    } else if (hit(960,610,220,65) && historyPage<records.length-1) {
        historyPage++;
    }
}

// ESC로 일시정지하거나 이전 화면으로 복귀한다.
function keyPressed() {
    if (keyCode !== ESCAPE || loadingPictures > 0) return;
    if (screen === 4 && !activeGame().isFinished()) screen = 5;
    else if (screen === 5) screen = 4;
    else if (screen === 6) screen = historyReturn;
}

// ========================================
// STEP 12~13. 결말 생성 및 원작 비교
// ========================================
let endingRequest = null;
let endingStatus = 'idle';
let endingError = '';
let endingSource = '';
let generatedEnding = '';
let endingPages = [];
let endingPage = 0;
let comparisonPages = [];
let comparisonPage = 0;
let requestNumber = 0;

// API 담당자에게 전달할 데이터와 프롬프트를 만든다.
function makeEndingRequest(payload) {
    return {
        payload: payload,
        prompt: '도스토옙스키 《카라마조프가의 형제들》의 선택형 게임 결말을 한국어로 약 1500자 작성하라. ' +
            '선택한 인물의 관점에서 실제 선택과 사건, 확정 결말을 유지하고 심리 및 묘사만 확장하라. ' +
            '원작 결말은 비교용이며 플레이어 경로에 강제로 적용하지 마라. ' +
            '건너뛴 선택이나 다른 인물의 플레이 기록을 추정하지 마라. ' +
            '소설 본문만 반환하라. 아래 자료의 aiRules도 지켜라.\n' + JSON.stringify(payload, null, 2)
    };
}

function beginEnding() {
    let payload = activeGame().getEndingPayload();
    if (!payload) return;
    requestNumber++;
    endingRequest = makeEndingRequest(payload);
    endingStatus = 'idle';
    endingError = '';
    generatedEnding = '';
    endingSource = '';
    screen = 7;
}

// 실제 API는 별도 담당자가 구현한다. 연결 전에는 호출하지 않는다.
async function requestAIEnding() {
    if (endingStatus === 'loading') return;
    if (typeof window.generateLiteraryEnding !== 'function') {
        endingStatus = 'error';
        endingError = 'Gemini API가 아직 연결되지 않았습니다. 대본 결말로 미리 볼 수 있습니다.';
        return;
    }
    let currentRequest = ++requestNumber;
    endingStatus = 'loading';
    endingError = '';
    try {
        let result = await window.generateLiteraryEnding(JSON.parse(JSON.stringify(endingRequest)));
        if (currentRequest !== requestNumber || screen !== 7) return;
        if (typeof result !== 'string' || !result.trim()) throw new Error('빈 결말 응답');
        showNewEnding(result.trim(), 'AI 생성 결말');
    } catch (error) {
        if (currentRequest !== requestNumber || screen !== 7) return;
        endingStatus = 'error';
        endingError = '결말 생성에 실패했습니다. 다시 시도하거나 대본 결말을 확인하세요.';
        console.error(error);
    }
}

// 한 페이지의 실제 글자 폭을 고려해 줄을 나눈다.
function endingPaginate(content, widthLimit, maxLines) {
    push();
    textSize(23);
    let lines = [];
    for (let paragraph of String(content).split('\n')) {
        let line = '';
        for (let char of paragraph) {
            if (line && textWidth(line + char) > widthLimit) {
                lines.push(line);
                line = '';
            }
            line += char;
        }
        lines.push(line);
    }
    pop();
    let pages = [];
    for (let i = 0; i < lines.length; i += maxLines) {
        pages.push(lines.slice(i, i + maxLines).join('\n'));
    }
    return pages.length ? pages : [''];
}

function showNewEnding(content, source) {
    generatedEnding = content;
    endingSource = source;
    endingPages = endingPaginate(content, 1040, 11);
    endingPage = 0;
    comparisonPages = endingPaginate(content, 490, 9);
    comparisonPage = 0;
    endingStatus = 'done';
    screen = 8;
}

function endingHeader(title) {
    textAlign(CENTER,CENTER); fill(242,229,206); textSize(40);
    text(title,640,75);
    button('이전',50,40,130,50);
}

function endingRequestScreen() {
    endingHeader('새로운 결말');
    textAlign(CENTER,CENTER); fill(195,174,143); textSize(24);
    text(endingRequest.payload.character+' · 선택 '+endingRequest.payload.choices.length+'개',640,150);
    fill(242,229,206); textSize(30);
    if (endingStatus === 'loading') {
        let dots = '.'.repeat(1 + floor(frameCount/20)%3);
        text('결말을 생성하고 있습니다'+dots,640,320);
        button('생성 요청 취소',450,500,380,65);
        return;
    }
    text('당신의 선택은 어떤 이야기를 남겼을까?',640,240);
    if (endingError) {
        fill(195,174,143); textSize(20); textLeading(28);
        text(endingError,180,290,920,80);
    }
    button(endingStatus==='error'?'다시 시도':'AI 결말 생성',450,385,380,65);
    button('대본 결말 미리보기',450,465,380,65);
    button('API 전달 데이터 저장',450,545,380,65);
}

function endingRequestMouse() {
    if (hit(50,40,130,50)) { requestNumber++; screen=4; return; }
    if (endingStatus==='loading') {
        if (hit(450,500,380,65)) { requestNumber++; endingStatus='idle'; }
        return;
    }
    if (hit(450,385,380,65)) requestAIEnding();
    else if (hit(450,465,380,65)) {
        showNewEnding(endingRequest.payload.fixedEnding.text.join('\n\n'),'대본 결말 · AI 미생성');
    } else if (hit(450,545,380,65)) saveJSON(endingRequest,'ending_request.json');
}

function newEndingScreen() {
    endingHeader('당신이 만든 결말');
    textAlign(CENTER,CENTER); fill(195,174,143); textSize(20);
    text(endingSource,640,125);
    fill(48,40,32); rect(80,160,1120,390,10);
    fill(242,229,206); textAlign(LEFT,TOP); textSize(23); textLeading(32);
    text(endingPages[endingPage],120,180);
    button('이전 페이지',80,565,180,50,endingPage>0);
    button('다음 페이지',1020,565,180,50,endingPage<endingPages.length-1);
    fill(195,174,143); textAlign(CENTER,CENTER); textSize(18);
    text((endingPage+1)+' / '+endingPages.length,640,590);
    button('원작과 비교',450,635,380,55);
    button('결말 저장',80,635,180,55);
}

function newEndingMouse() {
    if (hit(50,40,130,50)) { endingStatus='idle'; screen=7; }
    else if (hit(80,565,180,50) && endingPage>0) endingPage--;
    else if (hit(1020,565,180,50) && endingPage<endingPages.length-1) endingPage++;
    else if (hit(450,635,380,55)) { comparisonPage=0; screen=9; }
    else if (hit(80,635,180,55)) saveStrings([endingSource,generatedEnding],'ending.txt');
}

function comparisonScreen() {
    endingHeader('원작과 당신의 결말');
    fill(48,40,32); rect(60,150,560,400,10); rect(660,150,560,400,10);
    textAlign(LEFT,TOP); fill(195,174,143); textSize(25);
    text('원작 결말',85,175); text(endingSource,685,175);
    let originals = endingPaginate(endingRequest.payload.originalEnding,490,9);
    fill(242,229,206); textSize(23); textLeading(32);
    text(originals[Math.min(comparisonPage,originals.length-1)],85,225);
    text(comparisonPages[Math.min(comparisonPage,comparisonPages.length-1)],685,225);
    let count = Math.max(originals.length,comparisonPages.length);
    button('이전 페이지',60,565,180,50,comparisonPage>0);
    button('다음 페이지',1040,565,180,50,comparisonPage<count-1);
    fill(195,174,143); textAlign(CENTER,CENTER); textSize(18);
    text((comparisonPage+1)+' / '+count,640,590);
    button('선택 기록',60,635,240,55);
    button('다른 인물 선택',450,635,380,55);
    button('메인 화면',980,635,240,55);
}

function comparisonMouse() {
    let count = Math.max(endingPaginate(endingRequest.payload.originalEnding,490,9).length,comparisonPages.length);
    if (hit(50,40,130,50)) screen=8;
    else if (hit(60,565,180,50) && comparisonPage>0) comparisonPage--;
    else if (hit(1040,565,180,50) && comparisonPage<count-1) comparisonPage++;
    else if (hit(60,635,240,55)) openChoiceHistory(9);
    else if (hit(450,635,380,55)) { selectedCharacter=0; screen=2; }
    else if (hit(980,635,240,55)) { selectedCharacter=0; screen=0; }
}
