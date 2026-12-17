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
let clickSound;
let clickTargets = [];
let storyText = "러시아의 한 지방 도시.\n" +
    "이곳에 카라마조프가의 세 형제가 모였다.\n\n" +
    "장남 드미트리는 아버지 표도르와 재산으로 다투고,\n" +
    "그루셴카라는 여자를 두고도 아버지와 경쟁한다.\n\n" +
    "둘째 이반은 대학을 나와 신문에 글을 쓴다.\n" +
    "죄 없는 아이들의 고통을 보며,\n" +
    "그런 희생을 요구하는 신의 질서에 반발한다.\n\n" +
    "막내 알료샤는 수도원의 수련생이다.\n" +
    "조시마 장로를 따르며 남을 쉽게 단죄하지 않고,\n" +
    "가족과 마을 사람들의 고민을 듣고 돕는다.";

// 인물 소개는 게임 시작 전 안내용 요약이다.
let characterInfo = [
    {name:"드미트리", fullName:"드미트리 카라마조프", role:"장남", theme:"욕망과 책임",
     intro:"충동적이고 열정적인 카라마조프가의 장남.\n아버지와 재산 문제로 갈등하고 있으며,\n약혼녀 카테리나가 있지만 그루셴카를 사랑한다.\n\n사랑과 돈, 명예와 양심 사이에서\n당신은 어떤 선택을 내릴 것인가?",
     relation:"표도르 : 아버지. 어머니의 유산을 두고 다투며, 그루셴카에게도 구애하는 연적이다.\n카테리나 : 약혼녀. 친척에게 보내 달라며 내게 3,000루블을 맡겼다.\n그루셴카 : 내가 사랑하는 여인. 아버지도 구애하지만 아직 누구와 살겠다고 약속하지 않았다.\n이반 : 어머니가 다른 동생. 대학을 마치고 신문에 글을 쓰는 청년이다.\n알료샤 : 어머니가 다른 막내동생. 수도원 수련생이며 내 고민을 털어놓는 상대다.", start:"아버지와의 재산 분쟁과 그루셴카를 둘러싼 갈등에서 시작한다."},
    {name:"이반", fullName:"이반 카라마조프", role:"차남", theme:"사상과 책임",
     intro:"모스크바에서 대학을 마치고 신문에 글을 쓰는 청년.\n아이들의 고통을 신의 뜻으로 받아들이지 못한다.\n영혼이 죽음 뒤에도 살아남지 않는다면,\n무엇을 근거로 선하게 살아야 하는지 고민한다.\n\n아버지 집에 머물지만 가족에게 쉽게 속내를 보이지 않는다.",
     relation:"드미트리 : 이복형. 충동적인 군인 출신\n알료샤 : 같은 어머니에게서 태어난 동생. 수도원 수련생\n스메르쟈코프 : 아버지 집 하인. 이복형제라는 소문이 있다", start:"마을의 술집에서 동생 알료샤와 대화를 나누게 된다."},
    {name:"알료샤", fullName:"알료샤 카라마조프", role:"막내", theme:"믿음과 행동",
     intro:"스무 살의 수도원 수련생. 본명은 알렉세이다.\n조시마 장로를 스승으로 따르며 살아간다.\n형들이 속내를 털어놓는 상대지만,\n누구의 말을 믿을지는 스스로 판단해야 한다.\n\n가족과 마을 사람들을 직접 찾아가 돕고자 한다.",
     relation:"조시마 장로 : 수도원의 노수도사. 정신적 스승\n드미트리 : 어머니가 다른 큰형. 군인 출신\n이반 : 같은 어머니에게서 태어난 형. 신문에 글을 쓴다\n표도르 : 아버지. 드미트리와 재산 문제로 다툰다\n라키틴 : 신학교 학생. 수도원을 드나드는 지인", start:"수도원에서 벌어지는 아버지와 드미트리의 갈등을 마주한다."},
    {name:"그루셴카", fullName:"그루셴카", role:"부자의 구애를 받는 여인", theme:"상처와 선택",
     intro:"본명은 아그라페나. 그루셴카는 애칭이다.\n옛 연인은 폴란드인 무샬로비치다.\n다섯 해 전 자신을 버린 그를 기다려 왔다.\n표도르와 드미트리 부자의 구애를 받지만,\n누구와 살겠다고 약속하지 않았다.\n옛 연인의 소식을 기다리며 카테리나를 만난다.",
     relation:"드미트리 : 자신에게 구애하는 군인 출신 청년\n표도르 : 드미트리의 아버지. 자신에게도 구애한다\n카테리나 : 드미트리의 약혼녀\n알료샤 : 드미트리의 막내동생. 수도원 수련생", start:"드미트리의 약혼녀 카테리나를 만나러 가면서 시작한다."}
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
let startCover;
function preload() {
    startCover = loadImage('assets/start_screen.webp');
    loadUIAssets();
    loadDmitriData();
    loadIvanData();
    loadAlyoshaData();
    loadGrushenkaData();
}

let loadingPictures = 0;
let totalPictures = 0;
let pictureProgress = 0;
let loadingCompleteFrames = 0;
let failedPictures = [];
let loadingReturnScreen = null;
let pictureQueue = [];
let activePictureLoads = 0;
let pendingPicturePaths = new Set();
const LOADING_START = {label:'시작하기', side:'R', y:893};
const LOADING_RETRY = {label:'다시 불러오기', side:'R', y:758};

function picturesLoading() {
    return loadingPictures>0 || (totalPictures>0 && loadingCompleteFrames<15);
}

function loadStoryPicture(path, done, failed) {
    const signal=typeof AbortSignal!=='undefined' && AbortSignal.timeout ? AbortSignal.timeout(45000) : undefined;
    return fetch(path,{signal}).then(response=>{
        if (!response.ok) throw new Error('이미지 응답: '+response.status);
        return response.blob();
    }).then(blob=>{
        const url=URL.createObjectURL(blob);
        try {
            loadImage(url, img=>{URL.revokeObjectURL(url);done(img);}, error=>{
                URL.revokeObjectURL(url);failed(error);
            });
        } catch (error) {
            URL.revokeObjectURL(url);failed(error);
        }
    }).catch(failed);
}

function pumpPictureQueue() {
    while (activePictureLoads<3 && pictureQueue.length) {
        const path=pictureQueue.shift();
        activePictureLoads++;
        let finished=false;
        const finish=(img,error)=>{
            if (finished) return;
            finished=true;
            pendingPicturePaths.delete(path);
            activePictureLoads--;
            loadingPictures--;
            if (error) {
                failedPictures.push(path);
                console.error('사진 경로 오류: '+path,error);
            } else pictures[path]=img;
            pumpPictureQueue();
        };
        try { loadStoryPicture(path,img=>finish(img),error=>finish(null,error || new Error('이미지 읽기 실패'))); }
        catch (error) { finish(null,error); }
    }
}

function loadStoryPictures(paths) {
    let pending=[...new Set(paths)].filter(path=>!pictures[path] && !pendingPicturePaths.has(path));
    if (!pending.length) return;
    if (loadingPictures===0) {
        totalPictures=0;
        pictureProgress=0;
        loadingCompleteFrames=0;
        failedPictures=[];
    }
    loadingPictures+=pending.length;
    totalPictures+=pending.length;
    for (let path of pending) { pictures[path]=null;pendingPicturePaths.add(path);pictureQueue.push(path); }
    pumpPictureQueue();
}
function retryFailedPictures() {
    if (loadingPictures===0 && failedPictures.length) loadStoryPictures(failedPictures.slice());
}
function setup() {
    createCanvas(1280, 720);
    textFont('Nanum Myeongjo');
    textStyle(BOLD);
    clickSound = loadSound('assets/audio/click.ogg', function() {
        clickSound.setVolume(0.60*(window.gameMusic?.getEffectVolume?.() ?? 1));
        clickSound.playMode('restart');
    }, function() { clickSound = null; });
    window.gameMusic?.onVolumeChange?.(()=>{
        if (clickSound) clickSound.setVolume(0.60*window.gameMusic.getEffectVolume());
    });
    loadStoryPictures([0,1,2,3].map(characterPortrait));
}

function characterPortrait(index) {
    if (index === 0) return dmitriGame.portrait();
    if (index === 1) return ivanGame.portrait();
    if (index === 2) return alyoshaGame.portrait();
    if (index === 3) return grushenkaGame.portrait();
}
// 모든 화면은 시안(1920×1080) 좌표로 그리고 캔버스(1280×720)에 맞게 줄인다.
function draw() {
    window.gameMusic?.followScreen(screen);
    if (screen!==4) window.gameNarration?.stop();
    textFont('Nanum Myeongjo');
    textStyle(BOLD);
    clickTargets.length = 0;
    background(25,21,18);
    noStroke();
    cursor(ARROW);
    push();
    scale(UI_SCALE);
    if (totalPictures>0) {
        pictureProgress=floor((totalPictures-loadingPictures)/totalPictures*100);
        if (loadingPictures===0) loadingCompleteFrames++;
    }
    if (screen===11 || (picturesLoading() && screen===3 && selectedCharacter>0)) {
        if (screen!==11) { loadingReturnScreen=screen; screen=11; }
        loadingBookScreen();
        drawPlayTools();
        pop();
        return;
    }
    if (picturesLoading() && screen!==0) {
        uiText('불러오는 중… '+pictureProgress+'%',960,540,36,UI_WHITE,CENTER,CENTER);
        drawPlayTools();
        pop();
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
    else if (screen === 10) readingHistoryScreen();
    else if (screen === 12) routeRelationshipScreen();
    else if (screen === 13) bookClosingScreen();
    else if (screen === 14) storyEndScreen();
    if (showPauseTab()) uiTab(TAB_PAUSE);
    drawPlayTools();
    pop();
}

// 3. 공통 화면 도구 (좌표는 모두 시안 기준)
function hit(x,y,w,h) {
    return uiOver(x,y,w,h);
}
function hoverOutline(x,y,w,h) {
    clickTargets.push({x:x,y:y,w:w,h:h});
    if (!hit(x,y,w,h)) return;
    push(); noFill(); stroke(255,239,207); strokeWeight(4);
    rect(x,y,w,h,14); cursor(HAND); pop();
}
function playClick() {
    if (!clickSound || !clickSound.isLoaded()) return;
    clickSound.setVolume(0.60*(window.gameMusic?.getEffectVolume?.() ?? 1));
    window.gameMusic?.duck();
    userStartAudio();
    clickSound.play();
}
// 4. 메인 화면: 책상 위 표지 그림. 책을 누르면 시작한다.
const START_BOOK = [604,28,690,999];
let bookOpening = null;
function mainScreen() {
    if (bookOpening !== null) { bookOpeningScreen(); return; }
    image(startCover,0,0,1920,1080);
    hoverOutline(...START_BOOK);
    uiText('책을 눌러 시작하기',950,1055,26,[242,229,206],CENTER,CENTER);
}
function loadingBookScreen() {
    uiBook();
    let L=BOOK.L, R=BOOK.R, complete=!picturesLoading(), ready=complete && failedPictures.length===0;
    // 원작 첫머리의 요한복음 12:24. 러시아어 원문을 직접 옮겼다.
    let quote='진실로, 진실로 너희에게 말한다.\n\n밀알 하나가 땅에 떨어져 죽지 않으면\n그대로 하나로 남지만,\n죽으면 많은 열매를 맺는다.';
    uiText(quote,L.x+L.w/2,L.y+250,28,UI_INK,CENTER,TOP);
    uiText('요한복음 12장 24절',L.x+L.w/2,L.y+520,23,UI_INK,CENTER,TOP);
    uiText(ready ? '준비 완료' : complete ? '다시 불러와 주세요' : '불러오는 중…',R.x+R.w/2,R.y+215,32,UI_INK,CENTER,TOP);
    uiText(pictureProgress+'%',R.x+R.w/2,R.y+285,50,UI_INK,CENTER,TOP);
    uiText('조작 방법',R.x+R.w/2,R.y+380,30,UI_INK,CENTER,TOP);
    uiText('좌우 방향키 (← / →): 이전 / 다음\n스페이스바 또는 ‘다음 페이지’ 클릭:\n다음 페이지로 진행\nESC: 일시정지',R.x+R.w/2,R.y+435,24,UI_INK,CENTER,TOP);
    if (complete && failedPictures.length) {
        uiText(failedPictures.length+'개 파일을 불러오지 못했습니다.',R.x+R.w/2,R.y+595,22,UI_INK,CENTER,TOP);
        uiTab(LOADING_RETRY);
    }
    uiTab(LOADING_START,ready);
}
function bookOpeningScreen() {
    let elapsed = millis()-bookOpening;
    let t = Math.min(1, Math.max(0, (elapsed-180)/1270));
    if (t === 1) {
        bookOpening = null;
        screen = 1;
        typingIndex = 0;
        storyScreen();
        return;
    }
    let p = t*t*(3-2*t), angle = Math.PI*p;
    let spine = 604+(960-604)*p, y = 28+(BOOK.y-28)*p;
    let w = 690+(BOOK.w/2-690)*p, h = 999+(BOOK.h-999)*p;
    let edge = spine+w*Math.cos(angle), lift = 58*Math.sin(angle);
    push();
    if (elapsed < 180) {
        tint(255,255*Math.max(0,1-elapsed/180));
        image(startCover,0,0,1920,1080);
        noTint();
    }
    fill(0,0,0,60);
    ellipse(spine,y+h+8,w*1.9,38);
    image(uiAssets.book,spine,y,w,h,uiAssets.book.width/2,0,uiAssets.book.width/2,uiAssets.book.height);
    if (p < 0.5) {
        let sx = startCover.width/1920, sy = startCover.height/1080;
        openingLeaf(startCover,[604*sx,28*sy,690*sx,999*sy],spine,y,h,edge,y-lift,h+2*lift,0.45*Math.sin(angle));
    } else {
        openingLeaf(uiAssets.book,[0,0,uiAssets.book.width/2,uiAssets.book.height],edge,y-lift,h+2*lift,spine,y,h,0.35*Math.sin(angle));
    }
    pop();
}
function openingLeaf(picture, source, x0, y0, h0, x1, y1, h1, shade) {
    let ctx = drawingContext, strips = 80;
    for (let i=0; i<strips; i++) {
        let u=i/strips, v=(i+1)/strips;
        let x=x0+(x1-x0)*u, y=y0+(y1-y0)*u;
        let nextX=x0+(x1-x0)*v, nextY=y0+(y1-y0)*v;
        if (Math.abs(nextX-x)<0.001) continue;
        ctx.save();
        ctx.transform(nextX-x,nextY-y,0,h0+(h1-h0)*u,x,y);
        ctx.drawImage(picture.canvas,source[0]+source[2]*u,source[1],source[2]/strips,source[3],0,0,1.12,1);
        ctx.restore();
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0,y0); ctx.lineTo(x1,y1);
    ctx.lineTo(x1,y1+h1); ctx.lineTo(x0,y0+h0); ctx.closePath();
    ctx.fillStyle='rgba(0,0,0,'+shade+')';
    ctx.fill();
    ctx.restore();
}

// 공통 북마크 위치 (책 가장자리에 붙는다)
const TAB_PREV = {label:'이전', side:'L', y:102};
const TAB_NEXT = {label:'다음', side:'R', y:893};

// 5. 줄거리 및 인물 관계도
function storyScreen() {
    uiBook();
    let L = BOOK.L, R = BOOK.R;
    uiPageTitle('이야기의 시작', L);
    uiPageSubtitle('카라마조프가의 형제들', L);
    if (frameCount % typingSpeed === 0 && typingIndex < storyText.length) typingIndex++;
    // 전체 글이 한 면에 들어가도록 크기를 맞춘다.
    let size = 26;
    while (size > 18 && uiTextHeight(storyText, L.w-60, size) > L.h-260) size--;
    uiText(storyText.substring(0,typingIndex), L.x+30, L.y+195, size, UI_INK);
    if (typingIndex < storyText.length) {
        uiText('화면을 클릭하면 전체 내용을 볼 수 있습니다.', L.x+L.w/2, L.y+L.h-30, 20, UI_INK, CENTER, CENTER, 150);
    }
    uiPageTitle('인물 관계도', R);
    drawRelationship(R);
    uiTab(TAB_PREV);
    uiTab(TAB_NEXT);
}
function relationBox(name,x,y) {
    noStroke(); fill(65,52,40); rect(x,y,160,70,8);
    fill(242,229,206); textSize(26); textAlign(CENTER,CENTER);
    text(name,x+80,y+35);
}
function drawRelationship(page) {
    push();
    translate(page.x+10, page.y+180);
    scale((page.w-20)/640);
    translate(-610,-200);
    stroke(120,98,70); strokeWeight(2);
    line(930,290,930,310); line(730,310,1130,310);
    line(730,310,730,350); line(930,310,930,350); line(1130,310,1130,350);
    stroke(150,80,50);
    line(850,255,630,255); line(630,255,630,385); line(630,385,650,385);
    stroke(140,105,50);
    line(690,420,690,555); line(690,555,850,555);
    line(850,555,838,548); line(850,555,838,562);
    line(1010,255,1230,255); line(1230,255,1230,555); line(1230,555,1010,555);
    line(1010,555,1022,548); line(1010,555,1022,562);
    relationBox('표도르',850,220); relationBox('드미트리',650,350);
    relationBox('이반',850,350); relationBox('알료샤',1050,350);
    relationBox('그루셴카',850,520);
    noStroke(); fill(UI_INK[0],UI_INK[1],UI_INK[2]); textSize(22); textAlign(CENTER,CENTER);
    text('아버지',930,205); text('장남',730,440); text('차남',930,440);
    text('막내',1130,440);
    text('연적',730,235); text('구애',790,535); text('구애',1190,535);
    pop();
}

// 6. 인물 선택 화면: 왼쪽 면에 두 명, 오른쪽 면에 두 명
function characterCards() {
    let L = BOOK.L, R = BOOK.R;
    return [L.x+L.w/4, L.x+L.w*3/4, R.x+R.w/4, R.x+R.w*3/4].map(function(cx) {
        return {x:cx-125, y:L.y+170, w:250, h:470};
    });
}
function characterScreen() {
    uiBook();
    uiPageTitle('인물 선택', BOOK.L);
    uiPageSubtitle('누구의 이야기를 따라갈까?', BOOK.L);
    characterCards().forEach(function(c, i) {
        let info = characterInfo[i];
        uiCover(characterPortrait(i), c.x+12, c.y+12, c.w-24, 300, 255, 0.2);
        uiText(info.role, c.x+c.w/2, c.y+345, 22, UI_INK, CENTER, CENTER);
        uiText(info.name, c.x+c.w/2, c.y+392, 32, UI_INK, CENTER, CENTER);
        uiText(info.theme, c.x+c.w/2, c.y+440, 22, UI_INK, CENTER, CENTER);
        let over = hit(c.x,c.y,c.w,c.h);
        // 카드 장식: 평소엔 흐리게, 마우스를 올리면 진하게, 고른 인물은 가장 진하게
        uiCardCorners(c.x, c.y, c.w, c.h, 0.3, selectedCharacter===i+1 ? 255 : over ? 200 : 90);
        clickTargets.push(c);
        if (over) cursor(HAND);
    });
    drawCharacterPreview();
    uiTab(TAB_PREV);
    uiTab(TAB_NEXT, selectedCharacter!==0);
}

// 7. 인물 상세 소개 화면
function setCharacterDetail() {
    detailTypingIndex = 0;
    photoAlpha = 0;
    activeGame().loadPictures();
}
function characterDetailLayout(info, page) {
    let width=page.w-40;
    let introHeight=uiTextHeight(info.intro,width,23);
    let relationHeight=uiTextHeight(info.relation,width,21);
    let startHeight=uiTextHeight(info.start,width,21);
    let gaps=95+introHeight+30+55+relationHeight+25+55+startHeight>page.h-10 ? [18,40,18,40] : [30,55,25,55];
    let introY=page.y+95, relationY=introY+introHeight+gaps[0];
    let relationTextY=relationY+gaps[1], startY=relationTextY+relationHeight+gaps[2];
    return {introY,relationY,relationTextY,startY,startTextY:startY+gaps[3]};
}
function characterDetailScreen() {
    let info = characterInfo[selectedCharacter-1];
    let L = BOOK.L, R = BOOK.R;
    uiBook();
    photoAlpha = min(255,photoAlpha+5);
    uiPageTitle(info.name, L);
    let hasFullName = info.fullName !== info.name;
    uiPageSubtitle(hasFullName ? info.fullName : info.role, L);
    uiCover(characterPortrait(selectedCharacter-1), L.x, L.y+175, L.w, 330, photoAlpha, 0.2);
    uiCorners(L.x, L.y+175, L.w, 330);
    uiText(hasFullName ? info.role+' / '+info.theme : info.theme, L.x+L.w/2, L.y+530, 26, UI_INK, CENTER, TOP);
    if (frameCount % typingSpeed === 0 && detailTypingIndex < info.intro.length) detailTypingIndex++;
    let w = R.w-40, x = R.x+20, layout=characterDetailLayout(info,R);
    uiText('캐릭터 설명', x, R.y+40, 32, UI_INK);
    uiTextBox(info.intro.substring(0,detailTypingIndex), x, layout.introY, w, 600, 23, UI_INK);
    if (detailTypingIndex === info.intro.length) {
        uiText('주요 관계', x, layout.relationY, 32, UI_INK);
        uiTextBox(info.relation, x, layout.relationTextY, w, 400, 21, UI_INK);
        uiText('이야기의 시작', x, layout.startY, 32, UI_INK);
        uiTextBox(info.start, x, layout.startTextY, w, 140, 21, UI_INK);
    }
    uiTab(TAB_PREV);
    uiTab(TAB_NEXT, detailTypingIndex===info.intro.length);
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

// ========================================
// 네 인물이 함께 쓰는 진행 화면 (시안: 진행화면 / 선택지 화면)
// ========================================
// 진행 화면: 장면 사진 위에 아래쪽으로 책이 펼쳐진다.
const READ_BOOK = uiBookAt(960, 758);
const STORY_W = 550, STORY_SIZE = 32, STORY_LINES = 4;   // 책 한 면 글 칸
const READ_TABS = {
    prev: {label:'이전대화', side:'L', y:850},
    pause: {label:'일시정지', side:'L', y:960},
    history: {label:'선택기록', side:'R', y:850}
};
function readAreaHit() { return hit(READ_BOOK.x, READ_BOOK.y, READ_BOOK.w, 1080-READ_BOOK.y); }
// st = {title, picture, alpha, left, right, done, hasPrevious, replay, finished}
// 왼쪽 면 → 오른쪽 면 순서로 읽는다.
function readingScreen(st) {
    if (st.narration) window.gameNarration?.show(['dmitri','ivan','alyosha','grushenka'][selectedCharacter-1],st.narration.key,st.narration.text,'reading',st.narration.sources);
    uiCover(st.picture, 0, 0, 1920, 1080, st.alpha);
    uiBook(READ_BOOK);
    let L = READ_BOOK.L, R = READ_BOOK.R;
    uiText(st.left || '', L.x+(L.w-STORY_W)/2, L.y+14, STORY_SIZE, UI_INK);
    uiText(st.right || '', R.x+(R.w-STORY_W)/2, R.y+14, STORY_SIZE, UI_INK);
    if (st.done) uiShadowText('다음 페이지', READ_BOOK.R.x+READ_BOOK.R.w-30, 1054, 26, RIGHT, CENTER);
    uiNamePlate(st.title, 960, 22, 500);
    clickTargets.push({x:READ_BOOK.x, y:READ_BOOK.y, w:READ_BOOK.w, h:1080-READ_BOOK.y});
    if (readAreaHit()) cursor(HAND);
    uiTab(READ_TABS.prev, st.hasPrevious);
    uiTab(READ_TABS.pause);
    uiTab(READ_TABS.history);
}

// 선택지 화면: 흐린 장면 위에 책 전체. 왼쪽 면은 장면, 오른쪽 면은 질문과 선택지.
const CHOICE_BOOK = BOOK;   // 선택 화면도 기본 책 위치·크기를 쓴다
const CHOICE_TABS = {
    prev: {label:'이전대화', side:'L', y:102},
    pause: {label:'일시정지', side:'L', y:212},
    history: {label:'선택기록', side:'R', y:102}
};
let choiceRects = {};
// st = {title, picture, text, question, A, B, hintA, hintB, hasPrevious}
// 진행 화면 → 선택 화면: 아래에 걸쳐 있던 책이 선택 화면 위치까지 올라온다.
const CHOICE_RISE_MS = 800;
let choiceRise = null;
function choiceRiseProgress() {
    return choiceRise ? constrain((millis() - choiceRise.start) / CHOICE_RISE_MS, 0, 1) : 1;
}
// 선택을 마치면 반대로 책이 진행 화면 위치까지 내려간 뒤 다음 장면으로 넘어간다.
let choiceFall = null;
function choiceRising() { return choiceRiseProgress() < 1 || choiceFall !== null; }
function easeInOut(t) { return t < 0.5 ? 4*t*t*t : 1 - pow(-2*t + 2, 3) / 2; }   // 천천히 출발해 천천히 멈춘다
// e = 0: 진행 화면 위치(아래, 선명한 장면), e = 1: 선택 화면 위치(위, 흐린 배경)
function drawBookMove(picture, e) {
    uiBlurBackground(picture);
    uiCover(picture, 0, 0, 1920, 1080, 255 * (1 - e));
    uiBook(uiBookAt(lerp(READ_BOOK.x + READ_BOOK.w/2, CHOICE_BOOK.x + CHOICE_BOOK.w/2, e), lerp(READ_BOOK.y, CHOICE_BOOK.y, e)));
}
function choiceScreen(st) {
    if (choiceFall) {
        window.gameNarration?.stop();
        let t = constrain((millis() - choiceFall.start) / CHOICE_RISE_MS, 0, 1);
        drawBookMove(st.picture, 1 - easeInOut(t));
        if (t >= 1) { let done = choiceFall.done; choiceFall = null; done(); }
        return;
    }
    if (!choiceRise || choiceRise.question !== st.question) choiceRise = {question: st.question, start: millis()};
    let t = choiceRiseProgress();
    if (t < 1) {
        window.gameNarration?.stop();
        drawBookMove(st.picture, easeInOut(t));
        return;
    }
    window.gameNarration?.show(['dmitri','ivan','alyosha','grushenka'][selectedCharacter-1],'choice:'+st.question,st.question,'choice');
    uiBlurBackground(st.picture);
    let endingChoices=st.endingChoices || {}, last=endingChoices.A && endingChoices.B;
    if (last) uiText('마지막 선택입니다. 이 선택 이후 결말을 확인해 보세요.',960,32,28,UI_WHITE,CENTER,CENTER);
    uiBook(CHOICE_BOOK);
    let L = CHOICE_BOOK.L, R = CHOICE_BOOK.R;
    uiNamePlate(st.title, L.x+L.w/2, L.y+4, 460);
    uiCover(st.picture, L.x, L.y+125, L.w, 336);
    uiCorners(L.x, L.y+125, L.w, 336);
    uiText('지금의 상황', L.x+20, L.y+490, 28, UI_INK);
    uiTextBox(st.text, L.x+20, L.y+545, L.w-40, L.h-565, 28, UI_INK);
    // 질문과 구분선
    let qw = R.w-60;
    uiTextBox(st.question, R.x+30, R.y+50, qw, 170, 36, UI_INK, CENTER);
    let lineY = R.y+60+min(170, uiTextHeight(st.question, qw, 36))+20;
    uiDivider(R.x+R.w/2, lineY, R.w-40);
    // 선택지: 양옆 열쇠 자리를 비워 두고 글을 놓는다.
    const KEY_H = 18, KEY_W = KEY_H*617/154;
    // 첫 줄은 들여 쓰고, 마우스를 올리면 선택지 바로 밑에 설명이 나온다 (자리는 미리 비워 둔다).
    const INDENT = '', HINT_SIZE = 22, HINT_ROWS = 3;
    let tx = R.x+KEY_W+14, ow = R.w-2*(KEY_W+14), y = lineY+70;
    choiceRects = {}; let textH = {}, hintY = {};
    for (let key of ['A','B']) {
        let h = uiTextHeight(INDENT+st[key], ow, 30);
        let hint = key === 'A' ? st.hintA : st.hintB;
        let hh = hint ? min(HINT_ROWS*HINT_SIZE*1.5, uiTextHeight(hint, ow, HINT_SIZE)) : 0;
        if (!last && endingChoices[key]) hh+=HINT_SIZE*1.5;
        textH[key] = h; hintY[key] = y+15+h+4;
        choiceRects[key] = {x:R.x, y:y-15, w:R.w, h:h+hh+34};
        y += h+hh+70;
    }
    // 고른 선택지를 다시 한 글자씩 써 내려간 뒤 다음으로 넘어간다.
    if (choiceWriting && choiceWriting.question !== st.question) choiceWriting = null;
    let w = choiceWriting;
    let hovered = w ? w.key : choiceHit();
    for (let key of ['A','B']) {
        let r = choiceRects[key];
        let alpha = !hovered || hovered === key ? 255 : 77;
        let str = st[key];
        if (w) {
            if (key === w.key) str = str.substring(0, w.shown);
            else alpha = max(0, 77 - w.shown*4);
        }
        uiTextBox(INDENT+str, tx, r.y+15, ow, textH[key], 30, UI_INK, LEFT, alpha);
        if (!last && endingChoices[key]) uiText('이 선택 이후 결말로 이어집니다.',tx,hintY[key],HINT_SIZE,UI_INK);
        if (!w) clickTargets.push(r);
    }
    if (hovered) {
        let r = choiceRects[hovered], ky = r.y+15+15;
        if (uiAssets.keyL) {
            image(uiAssets.keyL, R.x+4, ky-KEY_H/2, KEY_W, KEY_H);
            image(uiAssets.keyR, R.x+R.w-4-KEY_W, ky-KEY_H/2, KEY_W, KEY_H);
        }
    }
    if (w) {
        if (frameCount % 2 === 0 && w.shown < st[w.key].length) w.shown++;
        if (w.shown >= st[w.key].length) {
            if (!w.doneAt) w.doneAt = millis();
            else if (millis() - w.doneAt > 600) { choiceWriting = null; choiceFall = {start: millis(), done: w.done}; }
        }
    } else if (hovered) {
        cursor(HAND);
        let hint = hovered === 'A' ? st.hintA : st.hintB;
        if (hint) uiTextBox(hint, tx, hintY[hovered]+(!last && endingChoices[hovered] ? HINT_SIZE*1.5 : 0), ow, HINT_ROWS*HINT_SIZE*1.5, HINT_SIZE, UI_INK, LEFT, 150);
    }
    uiTab(CHOICE_TABS.prev, st.hasPrevious);
    uiTab(CHOICE_TABS.pause);
    uiTab(CHOICE_TABS.history);
}
// 선택지를 누르면 글씨가 써지는 효과가 끝난 뒤 done을 부른다.
let choiceWriting = null;
function resetChoiceAnimation() {
    choiceWriting = null;
    choiceRise = null;
    choiceFall = null;
    choiceRects = {};
}
function startChoiceWriting(key, question, done) {
    if (choiceWriting) return;
    choiceWriting = {key: key, question: question, shown: 0, doneAt: 0, done: done};
}
function choiceHit() {
    if (choiceWriting || choiceFall) return null;
    for (let key of ['A','B']) {
        let r = choiceRects[key];
        if (r && hit(r.x,r.y,r.w,r.h)) return key;
    }
    return null;
}

// 이야기가 끝난 화면: 일시정지 화면과 같은 반쪽 책
const FINISHED_MENU = ['나만의 AI 결말 생성하기','대화 목록','인물 다시 선택'];
const FINISHED_TABS = {
    prev: {label:'이전대화', side:'L', y:102},
    pause: {label:'일시정지', side:'L', y:212},
    history: {label:'선택기록', side:'R', y:102, edge:BOOK.halfRight, inset:0}
};
function menuTop() { return BOOK.L.y+330; }
// st = {character, title, count, picture, hasPrevious, hasHistory}
function finishedScreen(st) {
    window.gameNarration?.stop();
    uiBlurBackground(st.picture);
    uiBook(BOOK, true);
    let L = BOOK.L;
    uiPageTitle('이야기의 끝', L);
    uiPageSubtitle('마지막 선택을 마쳤습니다.', L);
    uiTextBox('이제 당신의 선택이 담긴 AI 결말로 넘어갑니다.', L.x+25, L.y+192, L.w-50, 90, 28, UI_INK, CENTER);
    uiDivider(L.x+L.w/2, menuTop()-45, L.w-80);
    uiMenu(FINISHED_MENU, L.x+L.w/2, menuTop(), [true,st.hasHistory,true]);
    uiTab(FINISHED_TABS.prev, st.hasPrevious);
    uiTab(FINISHED_TABS.history);
    uiTab(FINISHED_TABS.pause);
}
function finishedMenuIndex() { return uiMenuIndex(FINISHED_MENU, BOOK.L.x+BOOK.L.w/2, menuTop()); }

// 이전 대화 다시 보기: 진행 화면처럼 왼쪽·오른쪽 두 면을 한 번에 넘긴다.
function toSpreads(pages) {
    let spreads = [];
    for (let p of pages) {
        let last = spreads[spreads.length-1];
        if (p.side === 1 && last && last.title === p.title && !last.right) last.right = p.text;
        else spreads.push({title:p.title, image:p.image, left:p.text, right:'',narrationSources:p.narrationSources});
    }
    return spreads;
}
function dialogueReplayScreen(spreads,index,finished) {
    let spread = spreads[index];
    readingScreen({title:spread.title, picture:spread.image, alpha:255, left:spread.left, right:spread.right,
        narration:{key:'replay:'+index,text:[spread.left,spread.right].join(' '),sources:spread.narrationSources},
        done:true, hasPrevious:index>0, replay:true, finished:finished});
}

function mousePressed() {
    window.gameMusic?.unlock();
    window.gameNarration?.unlock();
    if (bookOpening !== null || bookClosing !== null) return;
    if (playToolsMouse()) return;
    if (screen===11) {
        if (!picturesLoading() && failedPictures.length && uiTabHit(LOADING_RETRY)) {
            playClick(); retryFailedPictures();
        } else if (!picturesLoading() && failedPictures.length===0 && uiTabHit(LOADING_START)) {
            playClick();
            window.gameMusic?.setStage('story');
            screen=loadingReturnScreen;
            loadingReturnScreen=null;
        }
        return;
    }
    if (picturesLoading() && screen!==0) return;
    if (clickTargets.some(function(a) { return hit(a.x,a.y,a.w,a.h); })) playClick();
    if (showPauseTab() && uiTabHit(TAB_PAUSE)) { togglePause(); return; }
    if (screen===0) {
        if (hit(...START_BOOK)) { bookOpening=millis(); }
    } else if (screen===1) {
        if (uiTabHit(TAB_PREV)) screen=0;
        else if (uiTabHit(TAB_NEXT)) { screen=2; selectedCharacter=0; }
        else typingIndex=storyText.length;
    } else if (screen===2) {
        let cards = characterCards();
        for (let i=0;i<4;i++) {
            if (hit(cards[i].x,cards[i].y,cards[i].w,cards[i].h)) { selectedCharacter=i+1; return; }
        }
        if (uiTabHit(TAB_PREV)) { screen=1; typingIndex=storyText.length; }
        else if (uiTabHit(TAB_NEXT) && selectedCharacter!==0) { setCharacterDetail(); screen=3; }
    } else if (screen===3) {
        let info=characterInfo[selectedCharacter-1];
        if (uiTabHit(TAB_PREV)) screen=2;
        else if (uiTabHit(TAB_NEXT) && detailTypingIndex===info.intro.length) {
            if (selectedCharacter===1) startDmitri();
            else if (selectedCharacter===2) startIvan();
            else if (selectedCharacter===3) startAlyosha();
            else if (selectedCharacter===4) startGrushenka();
            screen=4;
        } else { detailTypingIndex=info.intro.length; photoAlpha=255; }
    } else if (screen===4) {
        let game = activeGame();
        let tabs = game.isFinished() && !game.isReplaying() ? FINISHED_TABS
            : game.isChoosing() && !game.isReplaying() ? CHOICE_TABS : READ_TABS;
        if (tabs === CHOICE_TABS && choiceRising()) return;
        if (uiTabHit(tabs.prev)) {
            game.previousDialogue();
        } else if (uiTabHit(tabs.history)) {
            openChoiceHistory(4);
        } else if (tabs.pause && uiTabHit(tabs.pause)) {
            togglePause();
        } else {
            gameMousePressed();
        }
    } else if (screen===5) pauseMousePressed();
    else if (screen===6) historyMousePressed();
    else if (screen===7) endingRequestMouse();
    else if (screen===8) newEndingMouse();
    else if (screen===9) comparisonMouse();
    else if (screen===10) readingHistoryMouse();
    else if (screen===14) storyEndMouse();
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
let pauseReturnScreen=4;
let pauseStartedAt=0;
const TAB_PAUSE={label:'일시정지',side:'L',y:352};
function togglePause() {
    if (screen===5) {
        let elapsed=millis()-pauseStartedAt;
        if (choiceRise) choiceRise.start+=elapsed;
        if (choiceFall) choiceFall.start+=elapsed;
        if (choiceWriting && choiceWriting.doneAt) choiceWriting.doneAt+=elapsed;
        screen=pauseReturnScreen;
    }
    else if (selectedCharacter>0 && [4,6,7,8,9,10].includes(screen)) {
        // 일시정지 메뉴에서 연 목록(선택 기록·대화 목록)에서 다시 일시정지하면
        // 원래 게임 화면을 그대로 기억한다. (덮어쓰면 목록 ↔ 일시정지만 오가게 된다)
        if (!listOpenedFromPause()) {
            pauseReturnScreen=screen;
            pauseStartedAt=millis();
        }
        screen=5;
    }
}
// 일시정지에서 연 목록 화면에서는 "돌아가기"가 이미 일시정지로 가므로 일시정지 북마크를 숨긴다.
function listOpenedFromPause() {
    return (screen===6 && historyReturn===5) || (screen===10 && readingReturn===5);
}
// 진행 화면에서 연 목록도 "돌아가기"로 바로 진행 화면에 돌아가므로 일시정지 북마크를 숨긴다.
function listOpenedFromGame() {
    return (screen===6 && historyReturn===4) || (screen===10 && readingReturn===4);
}
function showPauseTab() {
    const fromEnd=(screen===6 && historyReturn===14) || (screen===10 && readingReturn===14);
    return [6,7,8,9,10].includes(screen) && !listOpenedFromPause() && !listOpenedFromGame() && !fromEnd;
}
const PAUSE_MENU = ['게임으로 돌아가기','선택 기록 확인','처음부터 다시 선택하기','메인 화면으로','대화 목록'];
function pauseItems() {
    return PAUSE_MENU;
}
function pauseScreen() {
    uiBlurBackground(activeGame().currentPicture());
    uiBook(BOOK, true);
    let L = BOOK.L;
    uiPageTitle('일시정지', L);
    uiPageSubtitle(characterInfo[selectedCharacter-1].name + '의 이야기', L);
    uiDivider(L.x+L.w/2, L.y+190, L.w-80);
    uiMenu(pauseItems(), L.x+L.w/2, L.y+250, [true,true,true,true,activeGame().getReadingHistory().length>0,true,true]);
}

function pauseMousePressed() {
    let i = uiMenuIndex(pauseItems(), BOOK.L.x+BOOK.L.w/2, BOOK.L.y+250);
    if (i === 0) {
        togglePause();
    } else if (i === 1) {
        openChoiceHistory(5);
    } else if (i === 2) {
        if (confirm('현재 인물의 선택을 지우고 첫 장면부터 다시 선택할까요?')) {
            activeGame().startStory();
            screen = 4;
        }
    } else if (i === 4) {
        openReadingHistory();
    } else if (i === 3) {
        if (confirm('현재 진행 기록을 잃게 됩니다. 메인 화면으로 돌아갈까요?')) {
            cancelEndingRequest();
            selectedCharacter = 0;
            screen = 0;
        }
    }
}

let readingHistory=[];
let readingPage=0;
let readingReturn=4;

function openReadingHistory() {
    let records=activeGame().getReadingHistory();
    if (!records.length) return;
    readingReturn=screen;
    // 진행 화면의 두 면(왼쪽·오른쪽) 분량을 한 페이지에 함께 보여 준다.
    readingHistory=toSpreads(records).map(function(s) {
        return {title:s.title, image:s.image, text:s.left + (s.right ? ' ' + s.right : '')};
    });
    readingPage=readingHistory.length-1;
    screen=10;
}

// 대화 목록: 왼쪽 면에 장면, 오른쪽 면에 그때의 글
const TAB_READING_BACK = {label:'돌아가기', side:'L', y:102};
function pageLinkPos() {
    return {prev:{x:BOOK.L.x+10, y:BOOK.L.y+BOOK.L.h-62}, next:{x:BOOK.R.x+BOOK.R.w-200, y:BOOK.R.y+BOOK.R.h-62}};
}
function readingHistoryScreen() {
    let entry=readingHistory[readingPage];
    let L = BOOK.L, R = BOOK.R, links = pageLinkPos();
    uiBlurBackground(entry.image);
    uiBook();
    uiPageTitle('이전 대화', L);
    uiNamePlate(entry.title, L.x+L.w/2, L.y+126, 420);
    uiCover(entry.image, L.x, L.y+215, L.w, 336);
    uiCorners(L.x, L.y+215, L.w, 336);
    uiTextBox('과거 대화를 살펴보세요. 선택과 진행 위치는 그대로 유지됩니다.', L.x+20, L.y+580, L.w-40, 80, 20, UI_INK, CENTER, 160);
    uiTextBox(entry.text.replace(/\n/g,' '), R.x+20, R.y+40, R.w-40, R.h-150, 28, UI_INK);
    uiText((readingPage+1)+' / '+readingHistory.length, R.x+R.w/2, R.y+R.h-34, 22, UI_INK, CENTER, CENTER, 160);
    uiPageLink('이전 페이지', links.prev.x, links.prev.y, readingPage>0);
    uiPageLink('다음 페이지', links.next.x, links.next.y, readingPage<readingHistory.length-1);
    uiTab(TAB_READING_BACK);
}

function readingHistoryMouse() {
    let links = pageLinkPos();
    if (uiTabHit(TAB_READING_BACK)) screen=readingReturn;
    else if (uiPageLinkHit(links.prev.x, links.prev.y) && readingPage>0) readingPage--;
    else if (uiPageLinkHit(links.next.x, links.next.y) && readingPage<readingHistory.length-1) readingPage++;
}

function openChoiceHistory(returnScreen) {
    historyReturn = returnScreen;
    historyPage = 0;
    screen = 6;
}

// 선택 기록: 펼친 두 면에 선택을 하나씩 보여 준다.
function historyTab() {
    return {label:'돌아가기', side:'L', y:102};
}
function historyRecord(record, page) {
    let cx = page.x+page.w/2;
    uiNamePlate(record.title, cx, page.y+235, 400);
    uiTextBox(record.question || '', page.x+60, page.y+345, page.w-120, 100, 22, UI_INK, CENTER, 190);
    if (record.image) { uiCover(record.image, cx-160, page.y+450, 320, 180); uiCorners(cx-160, page.y+450, 320, 180, 48); }
    uiTextBox(record.choice+'. '+record.label, page.x+50, page.y+655, page.w-100, 130, 24, UI_INK, CENTER);
}
function choiceHistoryScreen() {
    let records = activeGame().getChoices();
    let L = BOOK.L, R = BOOK.R, links = pageLinkPos();
    uiBlurBackground(activeGame().currentPicture());
    uiBook();
    uiPageTitle('선택 기록', L);
    uiPageSubtitle('전체 '+records.length+'개', L);
    uiTab(historyTab());
    if (records.length === 0) {
        uiText('아직 내린 선택이 없습니다.', L.x+L.w/2, L.y+L.h/2, 28, UI_INK, CENTER, CENTER);
        return;
    }
    let first = historyPage*2;
    historyRecord(records[first], L);
    if (records[first+1]) historyRecord(records[first+1], R);
    uiPageLink('이전 페이지', links.prev.x, links.prev.y, historyPage>0);
    uiPageLink('다음 페이지', links.next.x, links.next.y, first+2<records.length);
}

function historyMousePressed() {
    let records = activeGame().getChoices();
    let links = pageLinkPos();
    if (uiTabHit(historyTab())) {
        screen = historyReturn;
    } else if (uiPageLinkHit(links.prev.x, links.prev.y) && historyPage>0) {
        historyPage--;
    } else if (uiPageLinkHit(links.next.x, links.next.y) && historyPage*2+2<records.length) {
        historyPage++;
    }
}

// ESC로 일시정지하거나 이전 화면으로 복귀한다.
function keyPressed(event) {
    if (![27,32,37,39].includes(keyCode)) return;
    if (event && event.repeat) return false;
    window.gameMusic?.unlock();
    window.gameNarration?.unlock();
    if (bookOpening !== null || bookClosing !== null || picturesLoading() || screen===11) return false;
    if (screen===12) {
        if (keyCode===27 || (keyCode===37 && relationPage===0)) closeRouteRelationships();
        else relationPage=Math.max(0,Math.min(relationPage+(keyCode===37?-1:1),Math.ceil(ROUTE_RELATIONS[relationFocus].length/6)-1));
        return false;
    }
    if (keyCode===27 && ((screen===6 && historyReturn===14) || (screen===10 && readingReturn===14))) { screen=14; return false; }
    if (keyCode===27) { togglePause(); return false; }
    if (screen===4 && !choiceRising() && !choiceWriting) {
        if (keyCode===37) activeGame().previousDialogue();
        else activeGame().forwardDialogue();
    } else if (screen===1) {
        if (keyCode===37) screen=0;
        else if (typingIndex<storyText.length) typingIndex=storyText.length;
        else { screen=2; selectedCharacter=0; }
    } else if (screen===3) {
        if (keyCode===37) screen=2;
        else if (detailTypingIndex<characterInfo[selectedCharacter-1].intro.length) detailTypingIndex=characterInfo[selectedCharacter-1].intro.length;
        else { activeGame().startStory(); screen=4; }
    } else if (screen===8) {
        let last=ceil(endingPages.length/2)-1;
        endingPage=constrain(endingPage+(keyCode===37 ? -1 : 1),0,last);
    } else if (screen===9) {
        if (keyCode!==37 && comparisonPage===pairedComparisonPages().length-1) beginStoryClose();
        else comparisonPage=constrain(comparisonPage+(keyCode===37 ? -1 : 1),0,pairedComparisonPages().length-1);
    }
    else if (screen===10) readingPage=constrain(readingPage+(keyCode===37 ? -1 : 1),0,readingHistory.length-1);
    else if (screen===6) historyPage=constrain(historyPage+(keyCode===37 ? -1 : 1),0,max(0,ceil(activeGame().getChoices().length/2)-1));
    return false;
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
let originalComparisonPage = 0;
let requestNumber = 0;
function cancelEndingRequest() {
    requestNumber++;
    endingStatus='idle';
    endingError='';
}

// API 담당자에게 전달할 데이터와 프롬프트를 만든다.
function endingParagraphPlan(payload) {
    const groups={
        '드미트리':{C1:1,C2:2,C3:2,C4:1,C5:1,C6:1,C7:3,C8:3},
        '이반':{I1:1,I2:1,I3:1,I4:1,I5:2,I6:3,I7:1,I8:1,I9:3,I10:2,I11:3,R1:1,R2:2,R3:3},
        '알료샤':{S1:1,S2:2,S3:3,S4:3,M1:1,S5:1,M2:1,S7:3,M3:2,S6:2},
        '그루셴카':{G1:2,G2:3,G3:1,G4:1,G5:1,G6:1,G7:2,G9:3}
    }[payload.character];
    return payload.choices.map(c=>({scene:c.scene,paragraph:groups[c.scene]}));
}
function confirmedEndingFacts(payload) {
    let s=payload.finalState, facts=[];
    if (payload.character==='드미트리') {
        facts.push('카테리나가 친척에게 보내 달라며 드미트리에게 맡긴 원금은 3,000루블이다. 그중 드미트리가 쓰지 않고 남겨 둔 몫이 1,500루블이다.');
        facts.push(s.breakup==='direct'?'드미트리는 카테리나를 직접 만나 결별의 뜻을 말했다. 약혼을 유지하겠다고 말한 것이 아니다.':'드미트리는 알료샤에게 결별의 뜻을 전해 달라고 부탁했다.');
        facts.push(payload.choices.some(choice=>choice.scene==='C2' && choice.choice==='A')?'남겨 둔 1,500루블의 존재를 카테리나에게 미리 고백했다.':'처음 고백할 기회에는 남겨 둔 1,500루블을 숨겼다. 이후 반환하거나 수사에서 설명한 일까지 없애거나 끝까지 숨겼다고 단정하지 않는다.');
        facts.push(s.money_returned?'카테리나에게 1,500루블을 반환하고 확인서를 남겼다. 남은 빚은 1,500루블이다.':'카테리나에게 돈을 반환하지 않아 빚 3,000루블이 남았다.');
        facts.push(s.murder?'표도르는 스메르쟈코프에게 살해되었다. 드미트리가 직접 살해한 것이 아니다.':'표도르는 살아 있고 살인 사건과 살인 재판은 없다. 이 사실을 본문에서 분명히 말한다.');
        if (payload.fixedEnding.id==='END_CONVICTED') facts.push('유죄 평결은 드미트리가 실제로 저지르지 않은 부친 살해 혐의에 대한 것이다. 그리고리 폭행이나 빚 때문에 부친 살해죄 유죄를 받은 것처럼 인과관계를 바꾸지 않는다. 수사와 재판에서 남은 돈의 출처를 해명하지만 믿음을 얻지 못한다. 이 점을 본문에 분명히 쓴다.');
        if (payload.fixedEnding.id==='END_CONVICTED') facts.push('마지막 문단은 재판 이전 모크로예의 만남으로 되돌아가지 않는다. 평결 뒤 병원으로 옮겨진 처지와 그루셴카와의 관계를 정리한다. 탈주는 실행 완료가 아니라 논의된 계획이다.');
        facts.push(s.grigory_injured?'드미트리는 그리고리를 다치게 했다. 구조 여부는 선택 결과를 따른다.':'그리고리는 다치지 않았다.');
    } else if (payload.character==='이반' && s.I2==='B') facts.push('이반이 마을에 남아 위험을 막았으므로 표도르와 그리고리는 무사하다. 살인 고백, 체포와 살인 재판을 만들지 않는다.');
    else if (payload.character==='그루셴카') {
        facts.push(s.travel?'그루셴카는 모크로예에 가서 옛 연인을 직접 만났다.':'그루셴카는 모크로예에 가지 않고 옛 연인을 만나지 않았다.');
        facts.push(s.murder?'표도르가 살해되고 드미트리가 체포되었다. 그루셴카가 살해한 것이 아니다.':'표도르와 그리고리는 무사하다. 살인 심문과 살인 재판을 만들지 않는다.');
        facts.push('카테리나와의 만남은 두 사람의 관계를 다룬다. 그루셴카가 카테리나에게 돈을 맡기거나 빌리는 사건은 없다.');
    }
    return facts;
}
function referenceNarration(text, name) {
    const consonant=(name.charCodeAt(name.length-1)-0xAC00)%28!==0;
    const words={'나에게는':name+'에게는','내게는':name+'에게는','나는':name+(consonant?'은':'는'),'내가':name+(consonant?'이':'가'),'나를':name+(consonant?'을':'를'),'나에게':name+'에게','내게':name+'에게','나도':name+'도','나만':name+'만','나의':name+'의','내':name+'의','우리는':'그들은','우리가':'그들이','우리를':'그들을','우리의':'그들의','우리와':'그들과','우리도':'그들도','우리에게':'그들에게','우리':'그들'};
    // 직접 인용한 말은 화자가 달라질 수 있으므로 바꾸지 않는다.
    return String(text).split(/(“[^”]*”|「[^」]*」|"[^"\n]*")/g).map(part=>/^[“「"]/.test(part)?part:part.replace(/(^|[\s.,!?])(?:나에게는|내게는|나는|내가|나를|나에게|내게|나도|나만|나의|내|우리는|우리가|우리를|우리의|우리와|우리도|우리에게|우리)(?=\s|[.,!?]|$)/g,match=>{
        let prefix=match.match(/^[\s.,!?]/)?.[0] || '';
        return prefix+words[match.slice(prefix.length)];
    }).replace(/나와(?=\s+(함께|같이))/g,name+(consonant?'과':'와'))).join('');
}
function requiredEndingFacts(payload) {
    const s=payload.finalState, facts=[];
    if (payload.character==='드미트리') {
        facts.push({paragraph:2,text:'카테리나가 드미트리에게 맡긴 돈은 3,000루블이었다.'});
        if (s.money_returned) facts.push({paragraph:2,text:'카테리나에게 1,500루블을 돌려주었고, 남은 빚은 1,500루블이었다.'});
        if (!s.murder) facts.push({paragraph:1,text:'표도르는 살아 있었고 살인 사건은 일어나지 않았다.'});
        if (payload.fixedEnding.id==='END_CONVICTED') {
            facts.push({paragraph:2,text:'실제 살해범은 스메르쟈코프였지만 드미트리는 부친 살해 혐의로 유죄 평결을 받았다.'});
            facts.push({paragraph:3,text:'판결 뒤 드미트리는 열병으로 병원에 옮겨졌다.'});
        }
    } else if (payload.character==='이반' && s.I2==='B') facts.push({paragraph:1,text:'표도르와 그리고리는 무사했다.'});
    else if (payload.character==='그루셴카' && !s.murder) facts.push({paragraph:1,text:'그날 밤 살인 사건은 일어나지 않았다.'});
    else if (payload.character==='알료샤' && payload.fixedEnding.text.some(text=>/심리.{0,6}(미뤄|연기)/.test(text))) facts.push({paragraph:2,text:'심리는 연기되었고 판결은 나지 않았다.'});
    return facts;
}
function makeEndingRequest(payload) {
    const referenceLength=String(payload.originalEnding || '').trim().length || 500;
    const lengthTarget={target:referenceLength,min:Math.round(referenceLength*0.8),max:Math.round(referenceLength*1.2)};
    lengthTarget.perChoice=Math.floor(referenceLength/payload.choices.length);
    lengthTarget.maxPerChoice=Math.floor((lengthTarget.max-payload.choices.length-8)/payload.choices.length);
    const plan=endingParagraphPlan(payload);
    const material={
        character:payload.character,
        confirmedFacts:confirmedEndingFacts(payload),
        fixedEnding:{...payload.fixedEnding,text:payload.fixedEnding.text.map(text=>referenceNarration(text,payload.character))},
        finalState:payload.finalState,
        originalEnding:payload.originalEnding,
        comparisonStructure:endingOutline(payload.character),
        choiceConsequences:payload.choices.map(c=>({scene:c.scene,paragraph:plan.find(p=>p.scene===c.scene).paragraph,situation:c.question,action:c.label,consequence:c.result.map(text=>referenceNarration(text,payload.character)),effectHint:c.effectHint})),
        aiRules:payload.aiRules
    };
    const template=[1,2,3].map(paragraph=>({text:'',scenes:plan.filter(p=>p.paragraph===paragraph).map(p=>p.scene)}));
    const requiredFacts=requiredEndingFacts(payload);
    return {payload,lengthTarget,paragraphPlan:plan,requiredFacts,prompt:[
        '당신은 한국어 소설의 3인칭 서술자다. 《카라마조프가의 형제들》 게임에서 실제로 고른 행동 때문에 사건과 관계가 어떻게 달라졌는지 결말을 작성한다.',
        '원작 비교문과 같은 3인칭으로 쓰고 정확히 3문단으로 구성한다. comparisonStructure의 1, 2, 3번과 같은 주제를 같은 문단에 놓는다. 원작과 같은 경로라면 차이를 지어내지 않는다.',
        '공백과 문장부호를 포함해 '+lengthTarget.min+'~'+lengthTarget.max+'자, 목표 '+referenceLength+'자로 쓴다. 세 문단의 길이는 크게 치우치지 않게 하되, 같은 문단의 여러 선택을 자연스럽게 이어 쓴다.',
        'text 세 개가 본문 전체다. 한 문단은 약 '+Math.round(referenceLength/3)+'자다. 장면 대사를 재연하지 말고 선택 때문에 달라진 원인과 이후 결과를 압축해 자연스럽게 이어 쓴다.',
        '작은 선택도 생략하지 말고 모든 scene의 고유한 영향을 해당 문단 text에 담는다. 서로 연결된 선택은 한 문장으로 묶어도 된다. 행동의 단순 나열 대신 남은 증거, 상대의 반응, 도움과 거리감, 돈과 책임이 어떻게 달라졌는지 보여 준다.',
        'confirmedFacts와 fixedEnding의 사건 및 마지막 도착점은 반드시 지킨다. 아직 남은 빚과 이미 반환한 돈, 계획과 실행 완료, 심리 연기와 무죄를 구별한다. 마지막 문단은 인물이 어떤 처지와 관계로 남는지 분명히 마무리한다.',
        '선택하지 않은 행동과 건너뛴 장면을 끼워 넣지 않는다. 원작의 살인이 없는 경로에 살인이나 재판을 만들지 않는다. 입력의 action과 정반대 행동을 했다고 쓰지 않는다. 수식어와 교훈, 장황한 내면 독백, 선택 번호와 제작 설명은 쓰지 않는다.',
        '선택지의 현재형 문구를 그대로 복사하지 않는다. 전체를 원작 비교문과 같은 과거형 서술로 쓰고, 마지막 문단은 앞선 장면으로 되돌아가지 말고 fixedEnding의 최종 처지와 이후 관계를 마무리한다.',
        '아래 JSON은 참고 자료다. consequence와 fixedEnding에 남아 있는 나는, 내가, 내, 우리는 대본 속 화자의 말투이며 답변의 문체가 아니다. 그 문장을 그대로 복사하지 말고 인물의 이름이나 그 또는 그녀를 주어로 다시 서술한다.',
        JSON.stringify(material,null,2),
        '다음 문장은 실제 검토에서 혼동이 생긴 돈의 액수, 생존 및 판결을 분명히 하기 위한 사실 문장이다. 지정된 문단에 한 글자도 바꾸지 않고 정확히 한 번 포함하고 주변 문장은 자연스럽게 이어 쓴다. 이 문장도 전체 본문 분량에 포함한다. '+JSON.stringify(requiredFacts),
        '출력은 아래 골격의 JSON 하나다. 각 text에 완성된 본문 한 문단을 쓴다. scenes는 해당 문단에 반드시 반영할 선택 목록이며 배치를 바꾸지 않는다. 모든 선택의 고유한 영향을 실제 본문에 담아야 한다. 목록에 번호만 넣고 영향을 쓰지 않는 것은 잘못이다. 같은 설명을 여러 문단에 복사하지 않는다. 독자에게는 text 세 개만 보여 준다.',
        JSON.stringify({paragraphs:template}),
        '최종 점검: 위 자료의 1인칭 말투를 복사하지 않았는가? 각 action을 반대로 서술하지 않았는가? 모든 선택의 고유한 후속 영향과 확정된 마지막 사건이 있는가? 드미트리는, 이반은, 알료샤는, 그루셴카는 등 3인칭 문장으로 작성한 JSON만 반환한다.'
    ].join('\n\n')};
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

async function requestAIEnding() {
    if (endingStatus === 'loading') return;
    if (typeof window.generateLiteraryEnding !== 'function') {
        endingStatus = 'error';
        endingError = '결말 서버에 연결하지 못했습니다. 잠시 후 다시 시도하세요.';
        return;
    }
    let currentRequest = ++requestNumber;
    endingStatus = 'loading';
    endingError = '';
    try {
        let result = await window.generateLiteraryEnding(JSON.parse(JSON.stringify(endingRequest)));
        if (currentRequest !== requestNumber) return;
        if (typeof result !== 'string' || !result.trim()) throw new Error('빈 결말 응답');
        showNewEnding(result.trim(), '나의 결말');
    } catch (error) {
        if (currentRequest !== requestNumber) return;
        endingStatus = 'error';
        endingError = error && error.message ? error.message : '결말 생성에 실패했습니다. 잠시 후 다시 시도하세요.';
        console.error(error);
    }
}


// 글을 책 면 크기에 맞게 나눈다.
const ENDING_SIZE = 28;
function endingRows(content, width) {
    let rows = [];
    for (let paragraph of String(content).split('\n')) rows.push(...uiWrap(paragraph, width, ENDING_SIZE));
    return rows;
}
// capacities: 면마다 들어가는 줄 수를 차례로 반복한다.
function chunkRows(rows, capacities) {
    let pages = [], i = 0, k = 0;
    while (i < rows.length) {
        let cap = capacities[k % capacities.length];
        let page = rows.slice(i, i+cap);
        while (page.length && page[0] === '') page.shift();
        pages.push(page.join('\n'));
        i += cap; k++;
    }
    return pages.length ? pages : [''];
}
const ENDING_TEXT_TOP = 150, ENDING_TEXT_BOTTOM = 80;
function endingCapacity() {
    return floor((BOOK.L.h-ENDING_TEXT_TOP-ENDING_TEXT_BOTTOM)/(ENDING_SIZE*1.5));
}
function originalPages() {
    return chunkRows(endingRows(endingRequest.payload.originalEnding, BOOK.L.w-40), [endingCapacity()]);
}

function showNewEnding(content, source) {
    generatedEnding = content;
    endingSource = source;
    let cap = endingCapacity();
    endingPages = chunkRows(endingRows(content, BOOK.L.w-40), [cap, cap]);
    endingPage = 0;
    comparisonPages = chunkRows(endingRows(content, BOOK.R.w-40), [cap]);
    comparisonPage = 0;
    originalComparisonPage = 0;
    endingStatus = 'done';
    if (screen===7) screen=8;
    else if (screen===12 && relationReturn===7) relationReturn=8;
    else if (pauseReturnScreen===7) pauseReturnScreen=8;
}

function endingTitle() {
    return endingRequest.payload.character + '의 결말';
}

// 결말 만들기: 일시정지 화면과 같은 반쪽 책. 생성 중에는 펼친 책으로 바뀐다.
const TAB_CANCEL = {label:'생성 요청 취소', side:'L', y:212};
function endingMenu() {
    return [endingStatus==='error'?'AI 결말 다시 생성하기':'나만의 AI 결말 생성하기'];
}
function endingMenuTop() { return BOOK.L.y+400; }
function endingRequestScreen() {
    let L = BOOK.L, R = BOOK.R;
    uiBlurBackground(activeGame().currentPicture());
    if (endingStatus === 'loading') {
        uiBook();
        uiPageTitle('나의 결말', L);
        uiPageSubtitle(endingRequest.payload.character+'의 이야기', L);
        let dots = '.'.repeat(1 + floor(frameCount/20)%3);
        uiText('결말 생성 중'+dots, R.x+R.w-30, R.y+R.h-40, 32, UI_INK, RIGHT, CENTER);
        uiTab(TAB_PREV);
        uiTab(TAB_CANCEL);
        return;
    }
    uiBook(BOOK, true);
    uiPageTitle('나의 결말', L);
    uiPageSubtitle(endingRequest.payload.character+' / 선택 '+endingRequest.payload.choices.length+'개', L);
    uiTextBox('당신의 선택은 어떤 이야기를 남겼을까?', L.x+30, L.y+190, L.w-60, 100, 30, UI_INK, CENTER);
    if (endingError) uiTextBox(endingError, L.x+30, L.y+290, L.w-60, 100, 20, [120,40,30], CENTER);
    uiDivider(L.x+L.w/2, endingMenuTop()-45, L.w-80);
    uiMenu(endingMenu(), L.x+L.w/2, endingMenuTop());
    uiTab(TAB_PREV);
}

function endingRequestMouse() {
    if (uiTabHit(TAB_PREV)) { requestNumber++; screen=4; return; }
    if (endingStatus==='loading') {
        if (uiTabHit(TAB_CANCEL)) { requestNumber++; endingStatus='idle'; }
        return;
    }
    let i = uiMenuIndex(endingMenu(), BOOK.L.x+BOOK.L.w/2, endingMenuTop());
    if (i === 0) requestAIEnding();
}

// 새 결말: 두 면을 한 번에 넘긴다.
const TAB_COMPARE = {label:'원작과 비교', side:'R', y:785};
function newEndingScreen() {
    let L = BOOK.L, R = BOOK.R, links = pageLinkPos();
    uiBlurBackground(activeGame().currentPicture());
    uiBook();
    uiPageTitle('나의 결말', L);
    uiPageSubtitle(endingRequest.payload.character+'의 이야기', L);
    uiText(endingPages[endingPage*2] || '', L.x+20, L.y+ENDING_TEXT_TOP, ENDING_SIZE, UI_INK);
    uiText(endingPages[endingPage*2+1] || '', R.x+20, R.y+ENDING_TEXT_TOP, ENDING_SIZE, UI_INK);
    let spreads = ceil(endingPages.length/2);
    uiPageLink('이전 페이지', links.prev.x, links.prev.y, endingPage>0);
    uiPageLink('다음 페이지', links.next.x, links.next.y, endingPage<spreads-1);
    uiTab(TAB_PREV);
    uiTab(TAB_COMPARE);
}

function newEndingMouse() {
    let links = pageLinkPos(), spreads = ceil(endingPages.length/2);
    if (uiTabHit(TAB_PREV)) { endingStatus='idle'; screen=7; }
    else if (uiPageLinkHit(links.prev.x, links.prev.y) && endingPage>0) endingPage--;
    else if (uiPageLinkHit(links.next.x, links.next.y) && endingPage<spreads-1) endingPage++;
    else if (uiTabHit(TAB_COMPARE)) { comparisonPage=0; originalComparisonPage=0; screen=9; }
}

// 원작과 내 결말을 같은 주제끼리 짝지어 넘긴다.
const TAB_HISTORY = {label:'선택 기록', side:'L', y:212};
function comparisonLinks() {
    let L = BOOK.L, R = BOOK.R, y = L.y+L.h-62;
    return {lp:{x:L.x+10,y:y}, ln:{x:L.x+L.w-200,y:y}, rp:{x:R.x+10,y:y}, rn:{x:R.x+R.w-200,y:y}};
}
function comparisonScreen() {
    let L=BOOK.L, R=BOOK.R, k=comparisonLinks(), pairs=pairedComparisonPages();
    let pair=pairs[comparisonPage];
    uiBlurBackground(activeGame().currentPicture());
    uiBook();
    uiPageTitle(pair.background?'원작의 배경':'원작 결말', L);
    uiPageTitle(pair.background?'내가 바꾼 흐름':'나의 결말', R);
    for (let page of [L,R]) uiText(pair.heading,page.x+20,page.y+122,24,UI_INK);
    uiText(pair.original,L.x+20,L.y+185,ENDING_SIZE,UI_INK);
    uiText(pair.mine,R.x+20,R.y+185,ENDING_SIZE,UI_INK);
    uiPageLink('이전 페이지',k.lp.x,k.lp.y,comparisonPage>0);
    uiPageLink(comparisonPage===pairs.length-1?'마무리하기':'다음 페이지',k.rn.x,k.rn.y,true);
    uiTab(TAB_PREV); uiTab(TAB_HISTORY);
}

function comparisonMouse() {
    let k=comparisonLinks(), pairs=pairedComparisonPages();
    if (uiTabHit(TAB_PREV)) screen=8;
    else if (uiPageLinkHit(k.lp.x,k.lp.y) && comparisonPage>0) comparisonPage--;
    else if (uiPageLinkHit(k.rn.x,k.rn.y)) {
        if (comparisonPage===pairs.length-1) beginStoryClose();
        else comparisonPage++;
    }
    else if (uiTabHit(TAB_HISTORY)) openChoiceHistory(9);
}

let bookClosing=null;
const END_COVER={x:250,y:100,w:552,h:799};
const END_MENU_PANEL={x:1030,y:155,w:750,h:790};
const STORY_END_MENU=['메인화면으로 돌아가기','인물 다시 선택하기','처음부터 다시 선택하기','선택 기록 확인','대화 목록'];
function beginStoryClose() {
    if (bookClosing!==null) return;
    window.gameNarration?.stop();
    bookClosing=millis(); screen=13;
}
function bookClosingScreen() {
    const t=Math.max(0,Math.min(1,(millis()-bookClosing)/1350));
    if (t===1) { bookClosing=null; screen=14; storyEndScreen(); return; }
    uiBlurBackground(activeGame().currentPicture());
    const p=t*t*(3-2*t), angle=Math.PI*p;
    const spine=960+(END_COVER.x+END_COVER.w-960)*p, y=BOOK.y+(END_COVER.y-BOOK.y)*p;
    const w=BOOK.w/2+(END_COVER.w-BOOK.w/2)*p, h=BOOK.h+(END_COVER.h-BOOK.h)*p;
    const edge=spine+w*Math.cos(angle), lift=58*Math.sin(angle);
    image(uiAssets.book,spine-w,y,w,h,0,0,uiAssets.book.width/2,uiAssets.book.height);
    if (p<0.5) openingLeaf(uiAssets.book,[uiAssets.book.width/2,0,uiAssets.book.width/2,uiAssets.book.height],spine,y,h,edge,y-lift,h+2*lift,0.35*Math.sin(angle));
    else {
        openingLeaf(uiAssets.back,[0,0,uiAssets.back.width,uiAssets.back.height],edge,y-lift,h+2*lift,spine,y,h,0.45*Math.sin(angle));
    }
}
function storyEndScreen() {
    uiBlurBackground(activeGame().currentPicture());
    const b=END_COVER;
    image(uiAssets.back,b.x,b.y,b.w,b.h);
    uiText('이야기가 끝났습니다',b.x+b.w/2,b.y+b.h/2,32,[237,219,175],CENTER,CENTER);
    const panel=END_MENU_PANEL,cx=panel.x+panel.w/2;
    noStroke(); fill(25,21,18,210); rect(panel.x,panel.y,panel.w,panel.h,12);
    uiText('이야기의 끝',cx,panel.y+70,43,UI_WHITE,CENTER,CENTER);
    uiText(characterInfo[selectedCharacter-1].name+'의 이야기',cx,panel.y+135,25,UI_WHITE,CENTER,CENTER,170);
    uiMenu(STORY_END_MENU,cx,panel.y+250,undefined,UI_WHITE);
}
function storyEndMouse() {
    const panel=END_MENU_PANEL,i=uiMenuIndex(STORY_END_MENU,panel.x+panel.w/2,panel.y+250);
    if (i===0 || i===1) clearPlaySession(i===0?0:2);
    else if (i===2) {
        const character=selectedCharacter;
        clearPlaySession(4); selectedCharacter=character;
    } else if (i===3) openChoiceHistory(14);
    else if (i===4) openReadingHistory();
}

const CHARACTER_PREVIEWS = [
    '약혼녀의 돈, 아버지와의 갈등, 그루셴카를 향한 질투 사이에서 행동과 책임을 정합니다.',
    '가족의 위험 앞에 남을지 떠날지, 의심을 어떻게 확인하고 누구에게 전할지 정합니다.',
    '스승과 형제, 상처받은 아이들을 오가며 믿음을 어떤 도움과 행동으로 옮길지 정합니다.',
    '옛 연인의 부름과 두 부자의 구애 앞에서 자신의 마음, 관계와 생활을 직접 정합니다.'
];
function drawCharacterPreview() {
    let i=characterCards().findIndex(c=>hit(c.x,c.y,c.w,c.h));
    if (i<0) i=selectedCharacter-1;
    if (i<0) return;
    let page=i<2 ? BOOK.L : BOOK.R;
    uiTextBox(CHARACTER_PREVIEWS[i],page.x+20,page.y+695,page.w-40,115,25,UI_INK);
}

// 이름만 외우지 않아도 관계를 확인할 수 있도록 경로별로 구성한다.
const ROUTE_RELATIONS = [
    [
        ['표도르','아버지이자 연적','어머니의 유산을 두고 다툰다. 그루셴카에게도 구애해 아들과 경쟁한다.'],
        ['카테리나','약혼녀','친척에게 보내 달라며 드미트리에게 3,000루블을 맡겼다. 돈과 약혼 모두 정리되지 않았다.'],
        ['그루셴카','사랑하는 여인','드미트리와 표도르의 구애를 받는다. 아직 누구와 함께 살겠다고 약속하지 않았다.'],
        ['알료샤','어머니가 다른 막내동생','수도원 수련생이다. 드미트리가 자신의 돈 문제와 마음을 털어놓는 상대다.'],
        ['이반','어머니가 다른 동생','대학을 마치고 신문에 글을 쓴다. 아버지와 형 사이의 갈등을 지켜본다.'],
        ['그리고리','아버지 집의 오랜 하인','어린 드미트리를 돌본 사람이다. 표도르의 집과 정원을 지킨다.'],
        ['페냐','그루셴카 집의 하녀','그루셴카의 행방과 전갈을 아는 사람이다. 드미트리는 소식을 들으려 그녀를 찾는다.'],
        ['페르호틴','권총을 맡아 둔 젊은 관리','드미트리가 담보로 맡긴 권총을 보관한다. 갑자기 돈을 들고 온 그를 의아하게 여긴다.'],
        ['삼소노프','그루셴카를 후원한 부유한 상인','드미트리는 급히 돈을 구하려 그를 찾아간다. 그루셴카와 오래 알고 지낸 인물이다.'],
        ['호흘라코바 부인','마을의 부유한 과부','드미트리가 돈을 빌리려고 찾아가는 지인이다. 그의 기대와 다른 해결책을 제안한다.']
    ],
    [
        ['드미트리','어머니가 다른 형','군인 출신인 장남이다. 아버지와 재산 및 그루셴카 문제로 다툰다.'],
        ['알료샤','같은 어머니에게서 태어난 동생','수도원 수련생이다. 이반은 동생에게 신과 고통, 도덕에 관한 생각을 털어놓는다.'],
        ['표도르','아버지','이반이 머무는 집의 주인이다. 장남 드미트리와 심하게 대립한다.'],
        ['스메르쟈코프','집안의 하인, 이복형제라는 소문','표도르의 사생아라는 소문이 있다. 이반의 생각을 듣고 집안의 위험을 암시한다.'],
        ['카테리나','형 드미트리의 약혼녀','이반은 그녀에게 마음이 있다. 형의 약혼과 그녀를 향한 감정 사이에 놓여 있다.'],
        ['그리고리','아버지 집의 오랜 하인','표도르를 섬기고 집을 지킨다. 집안의 사정을 아는 또 한 사람이다.']
    ],
    [
        ['조시마 장로','수도원의 노수도사이자 스승','알료샤에게 믿음과 사랑을 행동으로 옮기도록 가르친다. 삶의 방향을 정해 준 인물이다.'],
        ['드미트리','어머니가 다른 큰형','아버지와 대립하는 군인 출신의 장남이다. 알료샤를 믿고 자신의 고민을 털어놓는다.'],
        ['이반','같은 어머니에게서 태어난 형','신문에 글을 쓴다. 알료샤와 신앙과 고통에 관해 서로 다른 생각을 나눈다.'],
        ['표도르','아버지','큰형 드미트리와 재산과 구애 문제로 다툰다. 수도원에서도 가족의 갈등을 드러낸다.'],
        ['그루셴카','큰형이 사랑하는 여인','드미트리와 표도르의 구애를 받는다. 알료샤와 만나 각자의 상처와 작은 선의를 나눈다.'],
        ['카테리나','드미트리의 약혼녀','알료샤에게 전갈과 도움을 부탁한다. 형의 말과 그녀의 기대 사이에서 판단해야 한다.'],
        ['스네기료프','가난한 퇴역 대위','일류샤의 아버지다. 드미트리에게 모욕당한 뒤 자존심과 가족의 생계 사이에서 괴로워한다.'],
        ['일류샤','스네기료프의 어린 아들','아버지를 아끼는 소년이다. 또래 아이들과 갈등하며 알료샤의 도움을 받는다.'],
        ['라키틴','수도원을 드나드는 신학교 학생','알료샤를 알고 지낸다. 그루셴카와의 만남을 주선하며 그의 믿음을 시험하려 한다.']
    ],
    [
        ['드미트리','자신에게 구애하는 군인 출신 청년','카테리나와 약혼한 상태다. 그루셴카를 두고 아버지와도 경쟁한다.'],
        ['표도르','드미트리의 아버지이자 또 다른 구애자','그루셴카가 찾아오기를 기다린다. 아들과 같은 여인에게 마음을 둔다.'],
        ['카테리나','드미트리의 약혼녀','드미트리를 사이에 두고 서로를 의식한다. 직접 마주한 말과 태도가 관계를 바꾼다.'],
        ['알료샤','드미트리의 막내동생','수도원 수련생이다. 그루셴카와 만나 각자의 상처와 작은 선의에 관해 이야기한다.'],
        ['무샬로비치','다섯 해 전 자신을 버린 옛 연인','폴란드인이다. 그루셴카는 오랫동안 그를 기다렸으며 다시 만날지 결정해야 한다.'],
        ['페냐','자신의 집에서 일하는 하녀','그루셴카의 행방과 전갈을 전한다. 소식이 드미트리에게 전해지는 과정에 관여한다.'],
        ['라키틴','친척인 신학교 학생','알료샤를 데려오겠다고 약속한다. 그루셴카는 그에게 약속한 돈을 건넨다.']
    ]
];
const RELATION_BUTTON={x:1580,y:22,w:215,h:58};
const RESET_BUTTON={x:1832,y:16,w:68,h:90};
let relationReturn=4, relationOpenedAt=0, relationFocus=0, relationPage=0;
function hasPlayTools() { return screen!==0; }
function hasRouteRelationships() { return screen===12 || selectedCharacter>0 && [4,5,6,7,8,9,10,14].includes(screen); }
function drawPlayTools() {
    if (!hasPlayTools()) return;
    push();
    if (hasRouteRelationships()) {
        fill(37,29,24,220); stroke(181,151,106); strokeWeight(2);
        rect(RELATION_BUTTON.x,RELATION_BUTTON.y,RELATION_BUTTON.w,RELATION_BUTTON.h,6);
        uiText(screen===12?'돌아가기':'인물관계',1687,51,26,UI_WHITE,CENTER,CENTER);
        hoverOutline(RELATION_BUTTON.x,RELATION_BUTTON.y,RELATION_BUTTON.w,RELATION_BUTTON.h);
    }
    fill(37,29,24,220); noStroke(); rect(RESET_BUTTON.x,RESET_BUTTON.y,RESET_BUTTON.w,RESET_BUTTON.h,8);
    noFill(); stroke(244,230,201); strokeWeight(3);
    arc(1866,45,35,35,-Math.PI*0.8,Math.PI*0.8);
    line(1849,35,1850,23); line(1850,23,1861,27);
    uiText('reset',1866,86,20,UI_WHITE,CENTER,CENTER);
    hoverOutline(RESET_BUTTON.x,RESET_BUTTON.y,RESET_BUTTON.w,RESET_BUTTON.h);
    pop();
}
function openRouteRelationships(index=selectedCharacter-1) {
    relationFocus=Math.max(0,index); relationPage=0;
    relationReturn=screen; relationOpenedAt=millis(); screen=12;
}
function closeRouteRelationships() {
    // 관계도를 읽는 동안 선택 애니메이션의 시간도 멈춘다.
    if (relationReturn!==5 && !((relationReturn===6 && historyReturn===5) || (relationReturn===10 && readingReturn===5))) {
        let elapsed=millis()-relationOpenedAt;
        if (choiceRise) choiceRise.start+=elapsed;
        if (choiceFall) choiceFall.start+=elapsed;
        if (choiceWriting && choiceWriting.doneAt) choiceWriting.doneAt+=elapsed;
    }
    screen=relationReturn;
}
function resetPlay() {
    if (!confirm('현재 선택과 진행을 지우고 첫 메인화면으로 돌아갈까요?')) return;
    clearPlaySession(0);
}
function clearPlaySession(nextScreen) {
    let game=activeGame();
    if (game) game.startStory();
    else { resetChoiceAnimation(); cancelEndingRequest(); }
    window.gameNarration?.reset();
    endingRequest=null; generatedEnding=''; endingSource='';
    endingPages=[]; comparisonPages=[];
    bookOpening=null; bookClosing=null; loadingReturnScreen=null;
    typingIndex=0; detailTypingIndex=0; photoAlpha=0;
    selectedCharacter=0; screen=nextScreen;
}
function playToolsMouse() {
    if (!hasPlayTools()) return false;
    if (hit(RESET_BUTTON.x,RESET_BUTTON.y,RESET_BUTTON.w,RESET_BUTTON.h)) { playClick(); resetPlay(); return true; }
    if (picturesLoading()) return false;
    if (hasRouteRelationships() && hit(RELATION_BUTTON.x,RELATION_BUTTON.y,RELATION_BUTTON.w,RELATION_BUTTON.h)) {
        playClick(); if (screen===12) closeRouteRelationships(); else openRouteRelationships(); return true;
    }
    if (screen===12) { relationshipMouse(); return true; }
    return false;
}
function routeRelationshipScreen() {
    const info=characterInfo[relationFocus];
    uiBlurBackground(activeGame()?.currentPicture() || characterPortrait(relationFocus));
    uiText('인물관계',130,67,42,UI_WHITE);
    fill(235,220,192); noStroke(); rect(80,140,1760,900,12);
    relationshipTabs().forEach((r,i)=>{
        fill(i===relationFocus?73:211,i===relationFocus?52:191,i===relationFocus?36:160);
        rect(r.x,r.y,r.w,r.h,5);
        uiText(characterInfo[i].name,r.x+r.w/2,r.y+r.h/2,29,i===relationFocus?UI_WHITE:UI_INK,CENTER,CENTER);
        hoverOutline(r.x,r.y,r.w,r.h);
    });
    uiCover(characterPortrait(relationFocus),130,250,400,440,255,0.18);
    uiText(info.name,130,730,42,UI_INK);
    uiText(info.role,130,795,25,UI_INK);
    uiTextBox(CHARACTER_PREVIEWS[relationFocus],130,850,400,150,24,UI_INK);
    for (const r of relationshipCards()) {
        fill(250,242,225); noStroke(); rect(r.x,r.y,r.w,r.h,6);
        uiText(r.node[0],r.x+22,r.y+16,33,UI_INK);
        uiText(r.node[1],r.x+22,r.y+65,23,[120,67,39]);
        uiTextBox(r.node[2],r.x+22,r.y+105,r.w-44,108,24,UI_INK);
    }
    const pages=Math.ceil(ROUTE_RELATIONS[relationFocus].length/6),nav=relationshipNavigation();
    uiText((relationPage+1)+' / '+pages,1190,992,23,UI_INK,CENTER,CENTER);
    relationshipPageButton('이전',nav.prev,relationPage>0);
    relationshipPageButton('다음',nav.next,relationPage<pages-1);
}
function relationshipTabs() { return characterInfo.map((info,i)=>({x:130+i*425,y:164,w:400,h:54})); }
function relationshipCards() {
    return ROUTE_RELATIONS[relationFocus].slice(relationPage*6,relationPage*6+6).map((node,i)=>({x:600+Math.floor(i/3)*610,y:245+i%3*235,w:570,h:216,node}));
}
function relationshipNavigation() { return {prev:{x:600,y:965,w:190,h:54},next:{x:1590,y:965,w:190,h:54}}; }
function relationshipPageButton(label,r,enabled) {
    if (!enabled) return;
    uiText(label,r.x+r.w/2,r.y+r.h/2,27,UI_INK,CENTER,CENTER);
    hoverOutline(r.x,r.y,r.w,r.h);
}
function relationshipMouse() {
    const tabs=relationshipTabs(),index=tabs.findIndex(r=>hit(r.x,r.y,r.w,r.h));
    if (index>=0) { playClick(); relationFocus=index; relationPage=0; return; }
    const nav=relationshipNavigation(),last=Math.ceil(ROUTE_RELATIONS[relationFocus].length/6)-1;
    if (relationPage>0 && hit(nav.prev.x,nav.prev.y,nav.prev.w,nav.prev.h)) { playClick(); relationPage--; }
    else if (relationPage<last && hit(nav.next.x,nav.next.y,nav.next.w,nav.next.h)) { playClick(); relationPage++; }
}

function endingOutline(character) {
    return {
        '드미트리':['그날 밤의 행방과 관계','돈과 사건의 결론','그 뒤의 삶과 관계'],
        '이반':['출발과 진실 확인','증거와 사건의 결론','그 뒤의 삶과 관계'],
        '알료샤':['믿음과 사람들 사이의 행동','형제들의 사건과 돌봄','소년들과 남은 사람들'],
        '그루셴카':['그날 밤의 관계와 행방','진술과 사건의 결론','그 뒤의 삶과 관계']
    }[character];
}
function comparisonBackground(payload) {
    const original={
        '드미트리':'드미트리는 어머니의 유산 문제로 아버지 표도르와 다투고, 그루셴카를 두고도 경쟁한다. 약혼녀 카테리나가 친척에게 보내 달라며 맡긴 3,000루블 중 절반을 그루셴카와 어울리며 쓰고 나머지 절반은 숨겨 두었다. 한편 표도르도 그루셴카가 찾아오면 주려고 별도의 3,000루블을 준비한다. 서로 다른 두 돈이 나중에 뒤섞여 의심받는 것이 사건의 핵심이다.',
        '이반':'이반은 카라마조프가의 둘째 아들로 아버지 표도르의 집에 머문다. 큰형 드미트리는 재산과 그루셴카 문제로 아버지와 충돌한다. 집안 하인 스메르쟈코프는 이반의 신과 도덕에 관한 생각을 들어 왔으며, 이반이 떠나면 아버지를 지킬 사람이 없어진다고 암시한다. 이반이 직접 명령한 것과 하인이 그의 말과 부재를 허락으로 받아들인 것은 구별해야 한다.',
        '알료샤':'막내 알료샤는 조시마 장로를 따르는 수도원 수련생이다. 큰형 드미트리에게 돈과 약혼 문제를 듣고, 다른 형 이반과는 아이들의 고통과 믿음에 관해 대화한다. 소년 일류샤는 드미트리에게 모욕당한 아버지 스네기료프를 지키려다 알료샤에게도 분노를 쏟는다. 알료샤의 이야기는 형제들의 사건을 돕는 일과 이 가족 및 소년들을 돌보는 일이 함께 이어진다.',
        '그루셴카':'그루셴카는 다섯 해 전 자신을 버린 옛 연인 무샬로비치를 기다려 왔다. 표도르와 아들 드미트리도 그녀에게 구애하지만, 그녀는 누구와 함께 살겠다고 약속하지 않았다. 드미트리의 약혼녀 카테리나까지 얽힌 가운데 옛 연인이 모크로예로 부르는 소식이 온다. 그녀가 어디로 가고 누구에게 행방을 전하는지가 드미트리의 그날 밤 행동과 연결된다.'
    }[payload.character];
    const s=payload.finalState, name=payload.character; let mine='';
    if (name==='드미트리') {
        mine=s.breakup==='direct'?'드미트리는 카테리나에게 직접 결별을 말했다. ':'드미트리는 결별의 뜻을 알료샤에게 전해 달라고 맡겼다. ';
        mine+=s.money_returned?'숨겨 두었던 돈 중 1,500루블을 반환하고 확인서를 남겼다. ':'남겨 둔 1,500루블을 반환하지 않고 그루셴카를 따라갈 돈으로 지녔다. ';
        mine+=!s.visited?'아버지의 정원으로 가지 않고 페냐에게 돌아가 그루셴카의 행방을 확인했다. ':s.rescued?'정원에서 그리고리를 다치게 했지만 달아나는 대신 사람을 불러 구조했다. ':'정원에서 그리고리를 다치게 하고 달아났다. ';
        mine+=s.murder?'원작처럼 살인이 일어난 경로에서 그의 돈과 행동이 어떻게 판단되는지 비교하게 된다.':'이 경로에서는 그날 밤 살인이 일어나지 않는다. 재판 대신 남은 빚과 재산 갈등, 그루셴카와의 생활을 어떻게 정리하는지가 결말의 문제가 된다.';
    } else if (name==='이반') {
        mine=s.I2==='B'?'이반은 불길한 암시를 듣고 마을에 남았다. 집을 지키며 드미트리와 아버지의 충돌을 막은 뒤에도 재산 다툼과 서로에 대한 불신은 남는다. 살인 범인을 밝히는 원작과 달리, 가족의 요구를 확인하고 자기 생활과 책임의 범위를 정하는 방향으로 읽어야 한다.':'이반은 암시를 들은 뒤 마을을 떠났다가 아버지의 죽음 이후 돌아왔다. 이후 누구와 의심을 나누었고, 고백과 돈을 어떻게 확인하고 전달했는지가 원작과 비교할 지점이다. 직접 본 사실, 들은 말과 자신의 죄책감이 어떻게 구별되는지 살펴볼 수 있다.';
    } else if (name==='알료샤') {
        mine='알료샤는 가족과 소년들을 돕는 과정에서 내린 선택을 이어 왔다. ';
        mine+=s.M2==='A'?'수도원 밖에서 생활하며 사람들을 직접 찾아갔다. ':'수도원에 머물면서 편지와 허락받은 외출로 사람들을 돌봤다. ';
        mine+=s.M3==='A'?'드미트리에게 들은 말과 가슴을 두드린 기억을 미리 정리했다. ':'드미트리를 위로하는 일을 먼저 하고 법정에서의 기억 정리는 나중으로 남겼다. ';
        mine+='형제들의 사건에 남긴 사실 확인과, 일류샤 곁을 지킨 방식이 각각 어떤 결과로 이어지는지 비교하면 된다.';
    } else {
        mine=s.travel?'그루셴카는 옛 연인의 부름에 응해 모크로예로 갔다. ':'그루셴카는 옛 연인을 만나러 가지 않고 집에 남았다. ';
        mine+=s.informed?'드미트리에게는 자신의 행방과 계획을 제때 알렸다. ':'드미트리에게 자신의 행방과 계획을 분명히 전하지 않았다. ';
        mine+=s.partner==='dmitri'?'이후 드미트리와 함께할 뜻을 밝혔다. ':s.partner==='former_pending'?'옛 연인과 재결합하기 전에 관계를 더 확인하겠다고 했다. ':'누구와도 바로 함께 살겠다고 약속하지 않았다. ';
        mine+=s.murder?'그날 밤 일어난 살인 이후, 무엇을 증언하고 어떤 관계를 이어 가는지가 원작과 비교할 지점이다.':'그날 밤 살인이 없는 경로이므로, 원작의 재판과 동행 대신 남아 있는 관계와 자기 생활을 어떻게 정하는지 비교하게 된다.';
    }
    return {original,mine};
}
function pairedComparisonPages() {
    let original=endingRequest.payload.originalEnding.split(/\n\s*\n/);
    let mine=generatedEnding.split(/\n\s*\n/);
    let headings=endingOutline(endingRequest.payload.character), pairs=[];
    let cap=floor((BOOK.L.h-185-80)/(ENDING_SIZE*1.5));
    const background=comparisonBackground(endingRequest.payload);
    let bgLeft=chunkRows(endingRows(background.original,BOOK.L.w-40),[cap]);
    let bgRight=chunkRows(endingRows(background.mine,BOOK.R.w-40),[cap]);
    for (let j=0;j<max(bgLeft.length,bgRight.length);j++) pairs.push({background:true,heading:'결말에 이르기까지',original:bgLeft[j] || '',mine:bgRight[j] || ''});
    for (let i=0;i<max(original.length,mine.length);i++) {
        let left=chunkRows(endingRows(original[i] || '',BOOK.L.w-40),[cap]);
        let right=chunkRows(endingRows(mine[i] || '',BOOK.R.w-40),[cap]);
        for (let j=0;j<max(left.length,right.length);j++) pairs.push({
            heading:headings[min(i,headings.length-1)],original:left[j] || '',mine:right[j] || ''
        });
    }
    return pairs;
}
