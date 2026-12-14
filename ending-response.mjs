export function parseEndingResponse(raw, scenes) {
    let data;
    try { data=JSON.parse(raw); } catch { throw new Error('choiceEffects가 있는 JSON으로 반환해야 한다.'); }
    if (!data || !Array.isArray(data.choiceEffects)) {
        throw new Error('선택별 결말 문장이 없다.');
    }
    const covered=new Set(), sentences=new Set(), paragraphs=[];
    let lastParagraph=0;
    for (const effect of data.choiceEffects) {
        if (!effect || !scenes.includes(effect.scene) || covered.has(effect.scene)) throw new Error('선택 근거의 장면 번호가 중복되거나 잘못되었다.');
        if (typeof effect.text!=='string') throw new Error(effect.scene+'의 결말 문장이 없다.');
        const text=effect.text.trim();
        if (text.length<8 || sentences.has(text)) throw new Error(effect.scene+'의 고유한 결말 문장이 필요하다.');
        const narration=text.replace(/[“「][\s\S]*?[”」]|"[^"\n]*"/g,'');
        if (/(^|[\s.!?])(?:나는|내가|나를|나의|우리는|우리가|우리를|우리의)(?=\s)/.test(narration)) throw new Error('대사 밖의 서술은 원작 비교문과 같은 3인칭으로 작성해야 한다.');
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
