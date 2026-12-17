import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEndingResponse, validateEndingAmounts, validateRequiredFacts, validateChoiceNarration, endingFactInstructions } from '../ending-response.mjs';

const effects=[{scene:'C4',paragraph:1,text:'페냐에게 차분히 물었던 드미트리는 다시 찾아가 사과할 수 있었다.'},
    {scene:'C3',paragraph:2,text:'카테리나가 남긴 반환 확인증은 돈의 출처를 설명할 근거로 남았다.'}];
const ending=effects.map(e=>e.text).join('\n\n');
const response=(choiceEffects=effects)=>JSON.stringify({choiceEffects});

test('모든 선택의 결말 문장을 빠짐없이 문단으로 묶고 사용자에게는 본문만 전달한다',()=>{
    assert.equal(parseEndingResponse(response(),['C3','C4']),ending);
});

const paragraphs=[
    {text:'드미트리는 카테리나를 직접 만나 결별을 말한 뒤, 페냐를 다그치지 않고 물러났다. 정원에 가지 않아 충돌을 피했다.',scenes:['C1','C4','C5']},
    {text:'그는 숨긴 돈을 고백하고 1,500루블을 돌려주어 반환 확인서를 남겼다. 남은 빚은 따로 갚아야 했다.',scenes:['C2','C3']},
    {text:'그루셴카의 대답을 기다린 드미트리는 그녀와 생활을 정리하기로 했다. 상속금을 기다리는 대신 창고 일을 시작했다.',scenes:['C7','C8']}
];
const sceneList=paragraphs.flatMap(p=>p.scenes);
const plan=paragraphs.flatMap((p,i)=>p.scenes.map(scene=>({scene,paragraph:i+1})));

test('실제 생성 응답의 문단 끝 글자 수 표시는 빼고 금액과 본문은 유지한다',()=>{
    for(const [open,close] of [['(',')'],['[',']'],['（','）'],['【','】']]){
        const counted=paragraphs.map((p,i)=>({...p,text:p.text+' '+open+(150+i)+'자'+close}));
        assert.equal(parseEndingResponse(JSON.stringify({paragraphs:counted}),sceneList,plan),paragraphs.map(p=>p.text).join('\n\n'));
        assert(parseEndingResponse(JSON.stringify({paragraphs:counted}),sceneList,plan).includes('1,500루블'));
    }
});

test('선택지의 현재형 복사와 그루셴카에게 잘못 옮긴 돈의 주체를 거부한다',()=>{
    const dmitri={character:'드미트리',choices:[{label:'돈의 존재를 계속 숨긴다'}]};
    assert.throws(()=>validateChoiceNarration('드미트리는 돈의 존재를 계속 숨긴다. 재판은 끝났다.',dmitri),/선택지/);
    assert.doesNotThrow(()=>validateChoiceNarration('드미트리는 돈의 존재를 숨겨 돈의 출처를 뒷받침할 증언을 얻지 못했다.',dmitri));
    const grushenka={character:'그루셴카',choices:[]};
    assert.throws(()=>validateChoiceNarration('카테리나를 직접 찾아간 그루셴카는 자신이 맡겼던 돈의 문제를 꺼냈다.',grushenka),/맡긴 돈/);
    assert.doesNotThrow(()=>validateChoiceNarration('그루셴카는 카테리나가 드미트리에게 맡긴 돈의 존재를 뒤늦게 알았다.',grushenka));
});

test('실제로 생성된 위탁금 주체 역전과 잘못된 도구 표기를 거부한다',()=>{
    const payload={character:'드미트리',choices:[]};
    const invalid=[
        '드미트리는 카테리나에게 맡긴 1,500루블을 주머니에 숨긴 채 남겨 두었다.',
        '드미트리가 맡긴 돈을 카테리나가 보관했다.',
        '카테리나가 그루셴카에게 맡긴 돈은 3,000루블이었다.',
        '페냐를 만나 구글공이를 집어 들었다가 다시 내려놓았다.'
    ];
    for(const text of invalid)assert.throws(()=>validateChoiceNarration(text,payload),/맡긴|절굿공이/);
    const valid=[
        '카테리나가 드미트리에게 맡긴 돈은 3,000루블이었다.',
        '드미트리는 카테리나가 맡긴 돈 중 남은 1,500루블을 숨겼다.',
        '드미트리는 카테리나에게 남겨 둔 돈을 돌려주었다.',
        '드미트리는 구리 절굿공이를 내려놓고 돌아섰다.'
    ];
    for(const text of valid)assert.doesNotThrow(()=>validateChoiceNarration(text,payload));
});

test('그루셴카의 돈으로 설명한 부정문도 다시 생성하고 올바른 위탁 관계는 허용한다',()=>{
    const payload={character:'그루셴카',choices:[]};
    assert.throws(()=>validateChoiceNarration('카테리나가 맡긴 돈은 그루셴카가 빌린 돈이 아니었다.',payload),/맡긴/);
    assert.doesNotThrow(()=>validateChoiceNarration('그루셴카는 카테리나와 지난 모욕에 관해 이야기했다.',payload));
    assert.doesNotThrow(()=>validateChoiceNarration('카테리나가 드미트리에게 맡긴 돈의 반환 기록을 그루셴카도 확인했다.',payload));
});

test('위탁금 설명이 필요하지 않은 인물에게 드미트리의 액수를 지시하지 않는다',()=>{
    for(const character of ['이반','알료샤','그루셴카'])assert(!/1,500|3,000/.test(endingFactInstructions({character})));
    assert(endingFactInstructions({character:'드미트리'}).includes('맡긴 사람은 카테리나'));
});

test('세 문단 본문을 한 번만 표시하고 선택 누락 및 다른 문단 배치를 거부한다',()=>{
    assert.equal(parseEndingResponse(JSON.stringify({paragraphs}),sceneList,plan),paragraphs.map(p=>p.text).join('\n\n'));
    const missing=structuredClone(paragraphs);missing[0].scenes.pop();
    assert.throws(()=>parseEndingResponse(JSON.stringify({paragraphs:missing}),sceneList,plan),/C5/);
    const wrong=structuredClone(paragraphs);wrong[1].scenes.push(wrong[0].scenes.pop());
    assert.throws(()=>parseEndingResponse(JSON.stringify({paragraphs:wrong}),sceneList,plan),/지정된 문단/);
});

test('수도원을 나와라는 동사를 허용하고 나와 함께라는 화자 누출은 거부한다',()=>{
    const valid=structuredClone(paragraphs);valid[0].text='알료샤는 수도원을 나와 마을에 거처를 마련하고 형제들을 찾아가 도왔다.';
    assert(parseEndingResponse(JSON.stringify({paragraphs:valid}),sceneList,plan).includes('수도원을 나와'));
    valid[0].text='그루셴카는 나와 함께 남기로 하고 앞으로의 생활에 관해 이야기를 나누었다.';
    assert.throws(()=>parseEndingResponse(JSON.stringify({paragraphs:valid}),sceneList,plan),/3인칭/);
});

test('잘못된 금액과 필수 사실 누락은 거부한다',()=>{
    const payload={choices:[{result:['3,000루블을 건넸다.']}],fixedEnding:{text:['1,500루블을 돌려주었다.']},originalEnding:''};
    assert.doesNotThrow(()=>validateEndingAmounts('3,000루블과 1,500루블',payload));
    assert.throws(()=>validateEndingAmounts('3루블을 받았다.',payload),/자릿수/);
    const facts=[{paragraph:2,text:'남은 빚은 1,500루블이었다.'}];
    assert.throws(()=>validateRequiredFacts('첫 문단이다.\n\n나머지는 갚았다.\n\n마지막이다.',facts),/필수 사실/);
    assert.doesNotThrow(()=>validateRequiredFacts('첫 문단이다.\n\n남은 빚은 1,500루블이었다.\n\n마지막이다.',facts));
});

test('1인칭 서술과 네 번째 문단을 거부하고 인물의 직접 대사는 허용한다',()=>{
    assert.throws(()=>parseEndingResponse(response([{...effects[0],text:'나는 페냐를 찾아가 그날의 행동을 사과했다.'},effects[1]]),['C3','C4']),/3인칭/);
    const quoted={...effects[0],text:'드미트리는 “나는 빚을 갚겠다.”라고 카테리나에게 말했다.'};
    assert(parseEndingResponse(response([quoted,effects[1]]),['C3','C4']).includes('드미트리는'));
    const four=[1,2,3,4].map((paragraph,i)=>({scene:'S'+i,paragraph,text:'서로 다른 결과를 받아들인 인물 '+i+'는 그곳에 남았다.'}));
    assert.throws(()=>parseEndingResponse(response(four),four.map(e=>e.scene)),/3까지/);
});
test('작은 선택 누락, 같은 문장 재사용, 잘못된 문단과 형식을 거부한다',()=>{
    assert.throws(()=>parseEndingResponse(response([{...effects[1],paragraph:1}]),['C3','C4']),/C4/);
    assert.throws(()=>parseEndingResponse(response([{...effects[0],paragraph:4},effects[1]]),['C3','C4']));
    assert.throws(()=>parseEndingResponse(response([{...effects[0],scene:'C3'},effects[0]]),['C3','C4']));
    assert.throws(()=>parseEndingResponse(response([effects[0],effects[0]]),['C3','C4']));
    assert.throws(()=>parseEndingResponse(ending,['C3','C4']));
    assert.throws(()=>parseEndingResponse(response([{...effects[0],text:[]},effects[1]]),['C3','C4']));
});
