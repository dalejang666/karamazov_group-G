// 공통 화면 도구 — 피그마 시안(1920×1080) 좌표로 그리고 draw()에서 캔버스 크기로 줄인다.
// 디자인 그림은 펼친 책(assets/ui/book_open.png)과 북마크(assets/ui/bookmark_tab*.png)만 사용한다.
const UI_SCALE = 2 / 3;              // 1280×720 캔버스 = 시안 × 2/3
const UI_FONT = 'Nanum Myeongjo';
const UI_INK = [43, 33, 24];         // 종이 위 글자색
const UI_WHITE = [255, 248, 236];

let uiAssets = {};
let uiCache = {};

function loadUIAssets() {
    uiAssets.book = loadImage('assets/ui/book_open.png');
    uiAssets.back = loadImage('assets/ui/book_back.png');
    uiAssets.brass = loadImage('assets/ui/bookmark_tab.png');
    uiAssets.blue = loadImage('assets/ui/bookmark_tab_history.png');
    uiAssets.plate = loadImage('assets/ui/scene_name_plate.png');
    uiAssets.frame = loadImage('assets/ui/page_title_frame.png');
    uiAssets.cornerTL = loadImage('assets/ui/photo_corner_top_left.png');
    uiAssets.cornerTR = loadImage('assets/ui/photo_corner_top_right.png');
    uiAssets.divider = loadImage('assets/ui/divider_line.png');
    uiAssets.keyL = loadImage('assets/ui/hover_key_left.png');
    uiAssets.keyR = loadImage('assets/ui/hover_key_right.png');
    let cardCorners = {tl: 'top_left', tr: 'top_right', bl: 'bottom_left', br: 'bottom_right'};
    for (let c in cardCorners) uiAssets['card_' + c] = loadImage('assets/ui/character_card_corner_' + cardCorners[c] + '.png');
}

// ---------- 마우스 ----------
function uiMouse() { return {x: mouseX / UI_SCALE, y: mouseY / UI_SCALE}; }
function uiOver(x, y, w, h) {
    let m = uiMouse();
    return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
}

// ---------- 글자 ----------
function uiFill(col, alpha) {
    if (Array.isArray(col)) fill(col[0], col[1], col[2], alpha); else fill(col, alpha);
}
function uiText(str, x, y, size, col = UI_INK, alignX = LEFT, alignY = TOP, alpha = 255) {
    textFont(UI_FONT); textStyle(BOLD); textSize(size); textLeading(size * 1.5);
    noStroke(); uiFill(col, alpha);
    textAlign(alignX, alignY);
    text(str, x, y);
}
// 상자 안에서 줄을 나누어 쓴다.
function uiTextBox(str, x, y, w, h, size, col = UI_INK, alignX = LEFT, alpha = 255) {
    let rows = [];
    for (let p of String(str).split('\n')) rows.push(...uiWrap(p, w, size));
    let maxRows = max(1, floor(h / (size * 1.5)));
    uiText(rows.slice(0, maxRows).join('\n'), alignX === CENTER ? x + w / 2 : x, y, size, col, alignX, TOP, alpha);
}
// 단어 단위로 줄을 나눈다. (긴 단어는 글자 단위)
function uiWrap(paragraph, width, size) {
    push();
    textFont(UI_FONT); textStyle(BOLD); textSize(size);
    let rows = [];
    let line = '';
    for (let word of String(paragraph).split(' ')) {
        let next = line ? line + ' ' + word : word;
        if (textWidth(next) <= width) { line = next; continue; }
        if (line) rows.push(line);
        line = '';
        for (let ch of word) {
            if (line && textWidth(line + ch) > width) { rows.push(line); line = ''; }
            line += ch;
        }
    }
    rows.push(line);
    pop();
    return rows;
}
function uiTextHeight(str, width, size) {
    let rows = 0;
    for (let p of String(str).split('\n')) rows += uiWrap(p, width, size).length;
    return rows * size * 1.5;
}
// 문단들을 한 장(maxLines 줄)씩 나눈다. 문단 사이 빈 줄은 유지한다.
function uiPaginate(lines, width, size, maxLines, keepBlank = false) {
    let rows = [];
    lines.forEach(function(paragraph, i) {
        if (keepBlank && i > 0) rows.push('');
        rows.push(...uiWrap(paragraph, width, size));
    });
    let pages = [];
    for (let i = 0; i < rows.length; i += maxLines) {
        let page = rows.slice(i, i + maxLines);
        while (page.length && page[0] === '') page.shift();
        pages.push(page.join('\n'));
    }
    return pages.length ? pages : [''];
}
// 장면 안에서 문장 끝과 문단 경계를 우선해 나누고 짧은 꼬리를 줄인다.
function uiPaginateParagraphs(lines, width, size, maxLines) {
    let words = [];
    for (let paragraph of lines.flatMap(line=>String(line).split('\n'))) {
        let first=true;
        for (let word of paragraph.trim().split(/\s+/).filter(Boolean)) {
            let pieces=uiWrap(word,width,size);
            pieces.forEach((text,i)=>words.push({text,separator:i===0 ? (first ? '\n' : ' ') : ''}));
            first=false;
        }
    }
    let count=words.length, costs=Array(count+1).fill(Infinity), cuts=[];
    let sentenceEnd=word=>/[.!?…][”’"'»)\]]*$/.test(word);
    let protectedBreaks=new Set(), sentenceStarts=[];
    for (let start=0; start<count;) {
        let end=start, sentence=words[start].text;
        while (end<count-1 && !sentenceEnd(words[end].text) && words[end+1].separator!=='\n') {
            end++; sentence+=words[end].separator+words[end].text;
        }
        let fits=uiWrap(sentence,width,size).length<=maxLines;
        for (let i=start; i<=end; i++) {
            sentenceStarts[i]=start;
            if (fits && i<end) protectedBreaks.add(i);
        }
        start=end+1;
    }
    costs[count]=0;
    for (let start=count-1; start>=0; start--) {
        let text='';
        for (let end=start; end<count; end++) {
            text+=(end===start ? '' : words[end].separator)+words[end].text;
            let rows=text.split('\n').flatMap(part=>uiWrap(part,width,size));
            if (rows.length>maxLines) break;
            if (protectedBreaks.has(end)) continue;
            let last=end===count-1, word=words[end].text;
            let sentence=sentenceEnd(word);
            if (!last && !sentence && start<sentenceStarts[end]) {
                let beginning=words.slice(sentenceStarts[end],end+1).map((w,i)=>(i ? w.separator : '')+w.text).join('');
                if (uiWrap(beginning,width*0.8,size).length===1) continue;
            }
            let boundary=last || sentence ? 0 : words[end+1].separator==='\n' ? 8
                : /[,;:，、]$/.test(word) ? 28
                : /(지만|하며|하고|으며|면서|거나|때문에|뒤|후|때)$/.test(word) ? 45 : 200;
            let cost=120+12*(maxLines-rows.length)**2+boundary+costs[end+1];
            if (last && start>0 && rows.length===1) cost+=40;
            if (last && start>0 && text.replace(/\s/g,'').length<12) cost+=60;
            if (cost<costs[start]) {
                costs[start]=cost;
                cuts[start]={end:end+1,text:rows.join('\n')};
            }
        }
    }
    let pages=[];
    for (let i=0; i<count; i=cuts[i].end) pages.push(cuts[i].text);
    return pages;
}
// 그림 위에 쓰는 글자는 그림자를 넣어 읽기 쉽게 한다.
function uiShadowText(str, x, y, size, alignX = CENTER, alignY = TOP) {
    push();
    drawingContext.shadowColor = 'rgba(0,0,0,0.85)';
    drawingContext.shadowBlur = 12;
    uiText(str, x, y, size, UI_WHITE, alignX, alignY);
    pop();
}

// ---------- 사진 ----------
function uiImage(path) {
    let img = pictures[path];
    return img && img.width && img.height ? img : null;
}
// 상자를 꽉 채우도록 잘라서 그린다. focusY: 0 위쪽 ~ 1 아래쪽
function uiCover(path, x, y, w, h, alpha = 255, focusY = 0.5) {
    let img = uiImage(path);
    if (!img) {
        noStroke(); fill(65, 52, 40, alpha); rect(x, y, w, h);
        uiText('사진 파일 확인 필요', x + w / 2, y + h / 2, 22, UI_WHITE, CENTER, CENTER, alpha);
        return;
    }
    let ratio = max(w / img.width, h / img.height);
    let sw = w / ratio, sh = h / ratio;
    let sx = (img.width - sw) / 2, sy = (img.height - sh) * focusY;
    tint(255, alpha);
    image(img, x, y, w, h, sx, sy, sw, sh);
    noTint();
}
// 흐린 장면 배경 (일시정지·기록·결말 화면)
function uiBlurBackground(path) {
    let img = uiImage(path);
    if (!img) return;
    let key = 'blur:' + path;
    if (!uiCache[key]) {
        let g = createGraphics(384, 216);
        g.pixelDensity(1);
        let ratio = max(384 / img.width, 216 / img.height);
        let sw = 384 / ratio, sh = 216 / ratio;
        g.image(img, 0, 0, 384, 216, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh);
        g.filter(BLUR, 2);
        uiCache[key] = g;
    }
    image(uiCache[key], 0, 0, 1920, 1080);
    noStroke(); fill(0, 90); rect(0, 0, 1920, 1080);
}

// ---------- 펼친 책 ----------
// 책 그림(1112×776)을 높이 984에 맞춰 그린다. 비율은 유지한다.
const BOOK_S = 984 / 776;
const BOOK_W = 1112 * BOOK_S, BOOK_H = 984;
const BOOK_HALF_W = 556 * BOOK_S;           // 왼쪽 면까지 (일시정지형 화면)
function uiBookAt(cx, y) {
    let x = cx - BOOK_W / 2;
    // 그림 속 종이의 글 영역 (장식 띠 위까지)
    return {
        x: x, y: y, w: BOOK_W, h: BOOK_H, left: x, right: x + BOOK_W, halfRight: x + BOOK_HALF_W,
        L: {x: x + 62 * BOOK_S, y: y + 46 * BOOK_S, w: 466 * BOOK_S, h: 642 * BOOK_S},
        R: {x: x + 592 * BOOK_S, y: y + 46 * BOOK_S, w: 456 * BOOK_S, h: 642 * BOOK_S}
    };
}
const BOOK = uiBookAt(960, 64);            // 기본 위치 (시안 image 3)
function uiBook(b = BOOK, half = false) {
    if (!uiAssets.book) return;
    if (half) image(uiAssets.book, b.x, b.y, BOOK_HALF_W, b.h, 0, 0, 556, 776);
    else image(uiAssets.book, b.x, b.y, b.w, b.h);
}

// ---------- 북마크 ----------
// t = {label, side:'L'|'R', y, edge, inset}
// 북마크 끝은 책장 사이에 끼워진 것처럼 종이 가장자리에서 잘라 그린다.
// edge: 책 바깥 가장자리 (생략하면 기본 책), inset: 가장자리에서 종이까지 거리
const TAB_W = 289, TAB_H = 90, TAB_H2 = 120, TAB_SHOW = 250;   // TAB_SHOW: 책 밖으로 보이는 길이, TAB_H2: 두 줄 라벨일 때 높이
const TAB_INSET = 22 * BOOK_S;                       // 책 표지 가장자리 ~ 종이 묶음 사이 (페이지 장식선 바깥)
const TAB_TEXT_W = TAB_SHOW - 118;
function uiTabRect(t) {
    let edge = t.edge !== undefined ? t.edge : (t.side === 'L' ? BOOK.left : BOOK.right);
    let inset = t.inset !== undefined ? t.inset : TAB_INSET;
    let cut = t.side === 'L' ? edge + inset : edge - inset;
    let x = t.side === 'L' ? cut - TAB_SHOW : cut;
    let h = uiTabLabel(t.label, TAB_TEXT_W).text.indexOf('\n') >= 0 ? TAB_H2 : TAB_H;
    return {x: x, y: t.y, w: TAB_SHOW, h: h};
}
// 북마크 안쪽 글자 칸에 한 줄로 들어가면 한 줄, 아니면 두 줄로 나눈다.
function uiTabLabel(label, w) {
    push(); textFont(UI_FONT); textStyle(BOLD);
    let fit = null;
    for (let size = 30; size >= 24 && !fit; size -= 2) {
        textSize(size);
        if (textWidth(label) <= w) fit = {text: label, size: size};
    }
    if (!fit) {
        let words = label.split(' ');
        let half = ceil(words.length / 2);
        let two = words.length > 1 ? words.slice(0, half).join(' ') + '\n' + words.slice(half).join(' ') : label;
        let size = 28;
        textSize(size);
        while (size > 18 && max(...two.split('\n').map(function(s) { return textWidth(s); })) > w) { size -= 2; textSize(size); }
        fit = {text: two, size: size};
    }
    pop();
    return fit;
}
function uiTab(t, enabled = true) {
    let r = uiTabRect(t);
    let hovered = enabled && uiOver(r.x, r.y, r.w, r.h);
    let img = t.label.replace(/\s/g, '') === '선택기록' ? uiAssets.blue : uiAssets.brass;
    if (enabled) clickTargets.push(r);
    // 그림의 도장 쪽 끝부터 보이는 길이만큼만 그린다 (나머지는 책장 사이로 들어간 것처럼 잘림).
    let src = img.width * TAB_SHOW / TAB_W;
    push();
    tint(hovered ? 255 : 225, enabled ? 255 : 120);
    if (t.side === 'L') translate(r.x, r.y);
    else { translate(r.x + r.w, r.y); scale(-1, 1); }
    image(img, 0, 0, r.w, r.h, 0, 0, src, img.height);
    if (r.h !== TAB_H) {
        // 세로로 늘어난 가죽 위에 도장은 원래 비율 그대로 다시 그린다.
        let k = TAB_H / img.height, sx = 84, sy = img.height / 2, sr = 48;
        let cx = sx * k, cy = r.h / 2, dr = sr * k;
        drawingContext.save();
        drawingContext.beginPath();
        drawingContext.arc(cx, cy, dr, 0, Math.PI * 2);
        drawingContext.clip();
        image(img, cx - dr, cy - dr, dr * 2, dr * 2, sx - sr, sy - sr, sr * 2, sr * 2);
        drawingContext.restore();
    }
    pop();
    // 글자 칸: 도장과 책 사이의 어두운 가죽 부분
    let tx = t.side === 'L' ? r.x + 108 : r.x + 10;
    let fit = uiTabLabel(t.label, TAB_TEXT_W);
    uiText(fit.text, tx + TAB_TEXT_W / 2, r.y + r.h / 2 - 2, fit.size, UI_WHITE, CENTER, CENTER, enabled ? 255 : 120);
    if (t.label==='일시정지') uiText('ESC',tx+TAB_TEXT_W/2,r.y+r.h+12,16,UI_WHITE,CENTER,CENTER,enabled?230:120);
    if (hovered) cursor(HAND);
}
function uiTabHit(t) {
    let r = uiTabRect(t);
    return uiOver(r.x, r.y, r.w, r.h);
}

// ---------- 메뉴 (일시정지형 목록) ----------
const MENU_GAP = 88, MENU_W = 472, MENU_H = 64;
function uiMenuIndex(items, cx, top) {
    for (let i = 0; i < items.length; i++) {
        if (uiOver(cx - MENU_W / 2, top + i * MENU_GAP, MENU_W, MENU_H)) return i;
    }
    return -1;
}
// enabled: 항목별 사용 가능 여부 (생략하면 모두 가능)
function uiMenu(items, cx, top, enabled, col = UI_INK) {
    let hover = uiMenuIndex(items, cx, top);
    if (hover >= 0 && enabled && !enabled[hover]) hover = -1;
    items.forEach(function(label, i) {
        let on = !enabled || enabled[i];
        let alpha = !on ? 60 : hover < 0 ? 230 : hover === i ? 255 : 110;
        uiText(label, cx, top + i * MENU_GAP + MENU_H / 2, 34, col, CENTER, CENTER, alpha);
        if (hover === i) uiKeys(label, cx, top + i * MENU_GAP + MENU_H / 2, 34);
        if (on) clickTargets.push({x: cx - MENU_W / 2, y: top + i * MENU_GAP, w: MENU_W, h: MENU_H});
    });
    if (hover >= 0) cursor(HAND);
}

// ---------- 흰 글씨 쪽 넘김 ("이전 페이지" / "다음 페이지") ----------
// 넘길 쪽이 없으면 그리지 않는다.
function uiPageLink(label, x, y, enabled) {
    if (!enabled) return;
    clickTargets.push({x: x, y: y, w: 190, h: 56});
    uiShadowText(label, x + 95, y + 28, 32, CENTER, CENTER);
    if (uiOver(x, y, 190, 56)) cursor(HAND);
}
function uiPageLinkHit(x, y) { return uiOver(x, y, 190, 56); }

// 책 면의 제목 (장식 이미지는 아직 없으므로 위치만)
// 페이지 제목과 그 아래 한 줄 설명: 모든 화면에서 같은 크기·같은 위치로 그린다.
const TITLE_SIZE = 38, TITLE_FRAME_W = 540, TITLE_FRAME_H = TITLE_SIZE * 3.2;
const TITLE_Y = 59, SUBTITLE_Y = 124, SUBTITLE_SIZE = 24;   // 면(page) 위쪽에서 잰 거리
function uiPageTitle(str, page) {
    uiTitleFrame(str, page.x + page.w / 2, page.y + TITLE_Y);
}
function uiPageSubtitle(str, page) {
    uiText(str, page.x + page.w / 2, page.y + SUBTITLE_Y, SUBTITLE_SIZE, UI_INK, CENTER, TOP, 170);
}

// ---------- 장식 ----------
// 제목 장식 테두리: 크기는 늘 같고, 가운데 글자 칸 너비는 장식 없는 막대 두 곳을 늘려서 맞춘다.
const FRAME_SRC = {w: 1202, h: 325, inW: 644, midY: 172, stretch: [[345, 395], [806, 856]]};
function uiTitleFrame(str, cx, cy) {
    let h = TITLE_FRAME_H, s = h / FRAME_SRC.h, total = TITLE_FRAME_W;
    let extra = max(0, total - FRAME_SRC.w * s);
    // 글자가 칸보다 길 때만 줄인다 (제목은 짧게 쓰는 것을 원칙으로 한다)
    let size = TITLE_SIZE, room = FRAME_SRC.inW * s + extra - TITLE_SIZE * 1.2;
    push(); textFont(UI_FONT); textStyle(BOLD); textSize(size);
    while (size > 24 && textWidth(str) > room) { size -= 1; textSize(size); }
    pop();
    let img = uiAssets.frame;
    if (img) {
        let top = cy - FRAME_SRC.midY * s, x = cx - total / 2;
        let cuts = [0, FRAME_SRC.stretch[0][0], FRAME_SRC.stretch[0][1], FRAME_SRC.stretch[1][0], FRAME_SRC.stretch[1][1], FRAME_SRC.w];
        for (let i = 0; i < 5; i++) {
            let sw = cuts[i + 1] - cuts[i];
            let dw = sw * s + (i === 1 || i === 3 ? extra / 2 : 0);
            image(img, x, top, dw + 0.5, h, cuts[i], 0, sw, FRAME_SRC.h);
            x += dw;
        }
    }
    uiText(str, cx, cy, size, UI_INK, CENTER, CENTER);
}
// 구분선
function uiDivider(cx, y, w) {
    let img = uiAssets.divider;
    if (!img) return;
    let h = w * img.height / img.width;
    image(img, cx - w / 2, y - h / 2, w, h);
}
// 사진 네 귀퉁이 장식 (귀퉁이 꼭짓점이 사진 모서리에 오도록)
function uiCorners(x, y, w, h, size = 64) {
    let tl = uiAssets.cornerTL, tr = uiAssets.cornerTR;
    if (!tl || !tr) return;
    let k = size / tl.width, ax = 35 * k, ay = 35 * k, ch = tl.height * k, o = 6;
    let trAx = (tr.width - 33) * k, cw2 = tr.width * k;
    image(tl, x - o - ax, y - o - ay, size, ch);
    image(tr, x + w + o - trAx, y - o - ay, cw2, ch);
    push(); translate(0, y + h + o); scale(1, -1);
    image(tl, x - o - ax, -ay, size, ch);
    image(tr, x + w + o - trAx, -ay, cw2, ch);
    pop();
}
// 인물 카드 네 귀퉁이 장식. 각 그림의 꺾인 모서리(ax, ay)가 카드 모서리에 온다.
const CARD_CORNERS = {
    tl: {ax: 44, ay: 42}, tr: {ax: 357 - 44, ay: 42},
    bl: {ax: 44, ay: 347 - 48}, br: {ax: 358 - 45, ay: 347 - 51}
};
function uiCardCorners(x, y, w, h, k = 0.3, alpha = 255, out = 4) {
    let pos = {tl: [x - out, y - out], tr: [x + w + out, y - out], bl: [x - out, y + h + out], br: [x + w + out, y + h + out]};
    push(); tint(255, alpha);
    for (let c in CARD_CORNERS) {
        let img = uiAssets['card_' + c];
        if (!img) continue;
        let p = pos[c], a = CARD_CORNERS[c];
        image(img, p[0] - a.ax * k, p[1] - a.ay * k, img.width * k, img.height * k);
    }
    pop();
}
// 메뉴에 마우스를 올리면 글자 양옆에 열쇠를 놓는다.
function uiKeys(label, cx, cy, size, keyH = 26) {
    let l = uiAssets.keyL, r = uiAssets.keyR;
    if (!l || !r) return;
    push(); textFont(UI_FONT); textStyle(BOLD); textSize(size);
    let half = textWidth(label) / 2;
    pop();
    let kw = keyH * l.width / l.height, gap = 14;
    image(l, cx - half - gap - kw, cy - keyH / 2, kw, keyH);
    image(r, cx + half + gap, cy - keyH / 2, kw, keyH);
}

// ---------- 장면 이름표 ----------
// "1. 술집에서의 대화" → 위 줄 "1.", 아래 줄 장면 이름. 번호가 없으면 한 줄.
function uiNamePlate(title, cx, top, w = 460) {
    let h = w * 156 / 880;
    if (uiAssets.plate) image(uiAssets.plate, cx - w / 2, top, w, h);
    let s = String(title || '');
    let m = s.match(/^(\d+\.)\s*(.+)$/);
    let inner = w * 0.82;
    // 이름표 안쪽 폭에 맞게 글자 크기를 줄인다.
    function fitSize(str, size) {
        push(); textFont(UI_FONT); textStyle(BOLD); textSize(size);
        while (size > 12 && textWidth(str) > inner) { size--; textSize(size); }
        pop();
        return size;
    }
    if (m) {
        uiText(m[1], cx, top + h * 0.31, fitSize(m[1], h * 0.3), UI_INK, CENTER, CENTER);
        uiText(m[2], cx, top + h * 0.67, fitSize(m[2], h * 0.34), UI_INK, CENTER, CENTER);
    } else {
        uiText(s, cx, top + h / 2, fitSize(s, h * 0.36), UI_INK, CENTER, CENTER);
    }
}
