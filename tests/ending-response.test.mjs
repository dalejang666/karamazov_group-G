import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEndingResponse } from '../ending-response.mjs';

const effects=[{scene:'C4',paragraph:1,text:'페냐에게 차분히 물었던 나는 다시 찾아가 사과할 수 있었다.'},
    {scene:'C3',paragraph:2,text:'카테리나가 남긴 반환 확인증은 돈의 출처를 설명할 근거로 남았다.'}];
const ending=effects.map(e=>e.text).join('\n\n');
const response=(choiceEffects=effects)=>JSON.stringify({choiceEffects});

test('모든 선택의 결말 문장을 빠짐없이 문단으로 묶고 사용자에게는 본문만 전달한다',()=>{
    assert.equal(parseEndingResponse(response(),['C3','C4']),ending);
});
test('작은 선택 누락, 같은 문장 재사용, 잘못된 문단과 형식을 거부한다',()=>{
    assert.throws(()=>parseEndingResponse(response([{...effects[1],paragraph:1}]),['C3','C4']),/C4/);
    assert.throws(()=>parseEndingResponse(response([{...effects[0],paragraph:4},effects[1]]),['C3','C4']));
    assert.throws(()=>parseEndingResponse(response([{...effects[0],scene:'C3'},effects[0]]),['C3','C4']));
    assert.throws(()=>parseEndingResponse(response([effects[0],effects[0]]),['C3','C4']));
    assert.throws(()=>parseEndingResponse(ending,['C3','C4']));
    assert.throws(()=>parseEndingResponse(response([{...effects[0],text:[]},effects[1]]),['C3','C4']));
});
