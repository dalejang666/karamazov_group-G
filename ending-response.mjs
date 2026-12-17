function checkNarration(text) {
    const narration=text.replace(/[“「][\s\S]*?[”」]|"[^"\n]*"/g,'');
    if (/(^|[\s.!?])(?:나는|내가|나를|나의|나도|나만|나에게|나에게는|내게는|내겐|우리는|우리가|우리를|우리의|우리와|우리도|우리에게)(?=\s)/.test(narration) || /(^|[\s.!?])나와\s+(함께|같이)/.test(narration)) throw new Error('대사 밖의 서술은 원작 비교문과 같은 3인칭으로 작성해야 한다.');
}
function cleanParagraph(text) {
    return text.replace(/\s*[（(\[【]\s*\d[\d,]*\s*자(?:\s*[\/／]\s*\d[\d,]*\s*자)?\s*[)）\]】]\s*$/u,'').trim();
}

export function validateChoiceNarration(text,payload) {
    const compact=value=>value.replace(/\s|[.!?。]/g,'');
    const body=compact(text);
    for(const choice of payload.choices || []) {
        const label=compact(choice.label || '');
        if(label.length>=10 && body.includes(label)) throw new Error('선택지 문구를 그대로 복사하지 말고 선택이 남긴 결과를 과거형 이야기로 서술한다.');
    }
    if(payload.character==='그루셴카' && /그루셴카(?:는|가)[^.!?\n]{0,35}(?:자신이\s*맡(?:긴|겼던)\s*돈|카테리나에게\s*맡(?:긴|겼던)\s*돈)/.test(text)) throw new Error('카테리나가 드미트리에게 맡긴 돈의 주체를 그루셴카로 바꾸지 않는다.');
}

export function parseEndingResponse(raw, scenes, plan) {
    let data;
    try { data=JSON.parse(raw); } catch { throw new Error('paragraphs가 있는 JSON으로 반환해야 한다.'); }
    if (Array.isArray(data?.paragraphs)) {
        if (data.paragraphs.length!==3) throw new Error('원작과 대응하는 본문 세 문단이 필요하다.');
        const covered=new Set(),texts=[];
        for (const [index, paragraph] of data.paragraphs.entries()) {
            if (typeof paragraph?.text!=='string' || paragraph.text.trim().length<20 || !Array.isArray(paragraph.scenes)) throw new Error('각 문단의 본문과 scenes 배열이 필요하다.');
            const text=cleanParagraph(paragraph.text);checkNarration(text);
            if (texts.includes(text)) throw new Error('같은 본문 문단을 반복하지 않는다.');
            texts.push(text);
            for (const scene of paragraph.scenes) {
                if (!scenes.includes(scene) || covered.has(scene)) throw new Error('선택 장면이 중복되거나 잘못되었다.');
                if (plan && plan.find(p=>p.scene===scene)?.paragraph!==index+1) throw new Error(scene+'의 영향을 지정된 문단에 넣어야 한다.');
                covered.add(scene);
            }
        }
        const missing=scenes.filter(scene=>!covered.has(scene));
        if (missing.length) throw new Error('다음 선택의 영향이 빠졌다: '+missing.join(', '));
        const total=texts.reduce((n,text)=>n+text.length,0);
        if (texts.some(text=>text.length<total*0.12)) throw new Error('어느 한 문단을 짧은 한마디로 끝내지 말고 대응 사건과 이후 관계를 설명해야 한다.');
        return texts.join('\n\n');
    }
    if (!data || !Array.isArray(data.choiceEffects)) {
        throw new Error('선택별 결말 문장이 없다.');
    }
    const covered=new Set(), sentences=new Set(), paragraphs=[];
    let lastParagraph=0;
    for (const effect of data.choiceEffects) {
        if (!effect || !scenes.includes(effect.scene) || covered.has(effect.scene)) throw new Error('선택 근거의 장면 번호가 중복되거나 잘못되었다.');
        if (typeof effect.text!=='string') throw new Error(effect.scene+'의 결말 문장이 없다.');
        const text=cleanParagraph(effect.text);
        if (text.length<8 || sentences.has(text)) throw new Error(effect.scene+'의 고유한 결말 문장이 필요하다.');
        checkNarration(text);
        if (!Number.isInteger(effect.paragraph) || effect.paragraph<1 || effect.paragraph>Math.min(3,scenes.length) || effect.paragraph<lastParagraph || effect.paragraph>lastParagraph+1) throw new Error('문단 번호는 1부터 3까지 차례대로 지정해야 한다.');
        if (effect.paragraph!==lastParagraph) paragraphs.push([]);
        paragraphs.at(-1).push(text);lastParagraph=effect.paragraph;
        covered.add(effect.scene); sentences.add(text);
    }
    const missing=scenes.filter(scene=>!covered.has(scene));
    if (missing.length) throw new Error('다음 선택의 영향이 빠졌다: '+missing.join(', '));
    if (paragraphs.length!==Math.min(3,scenes.length)) throw new Error('원작과 비교할 수 있도록 결말은 3문단으로 구성해야 한다.');
    return paragraphs.map(sentences=>sentences.join(' ')).join('\n\n');
}

export function validateEndingAmounts(text, payload) {
    const amounts=value=>Array.from(value.matchAll(/(\d[\d,]*)\s*루블/g),m=>Number(m[1].replaceAll(',','')));
    const reference=JSON.stringify([payload.choices,payload.fixedEnding,payload.originalEnding]);
    const allowed=new Set(amounts(reference));
    for (const amount of amounts(text)) if (!allowed.has(amount)) throw new Error('자료에 없는 금액 '+amount+'루블을 만들거나 원래 액수의 자릿수를 바꾸지 않는다.');
}

export function validateRequiredFacts(text, facts=[]) {
    const paragraphs=text.split(/\n\s*\n/),compact=value=>value.replace(/\s/g,'');
    for (const fact of facts) if (!compact(paragraphs[fact.paragraph-1] || '').includes(compact(fact.text))) throw new Error(fact.paragraph+'번째 문단에 필수 사실을 정확히 포함해야 한다: '+fact.text);
    if (/카테리나.{0,12}(?:빌린 돈|빌려준 돈|빌려 준 돈)/.test(text)) throw new Error('카테리나가 맡긴 돈을 단순히 빌린 돈으로 바꾸지 않는다.');
}
