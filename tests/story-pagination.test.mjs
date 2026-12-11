import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function paginate(lines,width=24,maxLines=3) {
    const c={BOLD:'bold',textWidth:s=>String(s).length,textSize:()=>{},textFont:()=>{},textStyle:()=>{},push:()=>{},pop:()=>{}};
    vm.createContext(c);
    vm.runInContext(fs.readFileSync(new URL('../karamazov/ui.js',import.meta.url),'utf8'),c);
    return Array.from(c.uiPaginateParagraphs(lines,width,1,maxLines));
}
const compact=s=>s.replace(/\s/g,'');

test('짧은 문단을 같은 면에 모아 한 줄짜리 페이지를 남발하지 않는다',()=>{
    const lines=['첫 번째 기억이다.','다음 이야기도 이어진다.','마지막 설명이다.'];
    const pages=paginate(lines);
    assert.equal(pages.length,1);
    assert.equal(compact(pages.join('')),compact(lines.join('')));
});

test('다음 문장을 온전히 옮길 수 있으면 문장 중간을 끊지 않는다',()=>{
    const pages=paginate(['Alpha is done. Beta has a sentence with several words.'],24,2);
    assert.equal(pages.length,2);
    assert(pages[0].endsWith('done.'));
    assert(pages[1].startsWith('Beta'));
});

test('긴 문장은 두 면에 나눌 때 마지막 한 단어만 남기지 않는다',()=>{
    const source='one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen';
    const pages=paginate([source],24,3);
    assert(pages.length>1);
    assert(pages.at(-1).split('\n').length>=2);
    assert.equal(compact(pages.join('')),compact(source));
});

test('페이지 수를 줄이려고 한 면에 들어가는 온전한 문장을 쪼개지 않는다',()=>{
    const sentences=['The first sentence is complete.','The second sentence is complete.','The third sentence is complete.'];
    const pages=paginate([sentences.join(' ')],20,3);
    for(const page of pages)assert(page.endsWith('.'));
    assert.equal(compact(pages.join('')),compact(sentences.join('')));
});

test('긴 단어와 따옴표가 있어도 본문을 보존하고 각 면의 줄 수를 지킨다',()=>{
    const lines=['“이것은아주길게이어져있는문장으로페이지너비를넘어간다.”','그는 말했다. 다음 이야기는 계속된다.'];
    const pages=paginate(lines,8,3);
    for(const page of pages)assert(page.split('\n').length<=3);
    assert.equal(compact(pages.join('')),compact(lines.join('')));
    assert.deepEqual(paginate(['','  ']),[]);
});
