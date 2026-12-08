import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const config=fs.readFileSync(new URL('../karamazov/ending-config.js',import.meta.url),'utf8');
const client=fs.readFileSync(new URL('../karamazov/ending-api.js',import.meta.url),'utf8');
for(const [name,location,override,expected] of [
    ['GitHub Pages',{protocol:'https:',hostname:'dalejang666.github.io',port:''},null,'https://karamazov-group-g-api.onrender.com/api/ending'],
    ['Render',{protocol:'https:',hostname:'karamazov-group-g-api.onrender.com',port:''},null,'/api/ending'],
    ['로컬 서버',{protocol:'http:',hostname:'localhost',port:'3000'},null,'/api/ending'],
    ['Live Server',{protocol:'http:',hostname:'localhost',port:'5500'},null,'http://localhost:3000/api/ending'],
    ['직접 설정',{protocol:'https:',hostname:'dalejang666.github.io',port:''},'https://custom.example/api/ending','https://custom.example/api/ending']
]){
    test(name+'에서 올바른 결말 서버 호출',async()=>{
        let seen;
        const context={window:override?{ENDING_API_URL:override}:{},location,AbortSignal,fetch:async(url,options)=>{
            seen={url,body:JSON.parse(options.body)};
            return {ok:true,json:async()=>({ok:true,ending:'테스트 결말'})};
        }};
        vm.createContext(context);vm.runInContext(config,context);vm.runInContext(client,context);
        const request={payload:{character:'드미트리',choices:[]},prompt:'선택 결과'};
        assert.equal(await context.window.generateLiteraryEnding(request),'테스트 결말');
        assert.equal(seen.url,expected);assert.deepEqual(seen.body,request);
    });
}
