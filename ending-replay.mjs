import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

// 화면에서 사용하는 팀 대본과 진행 코드를 그대로 실행해 실제 선택만 검증한다.
// 브라우저가 보낸 결말, 상태, 프롬프트는 신뢰하지 않는다.
const directory = path.join(path.dirname(fileURLToPath(import.meta.url)), 'karamazov');
const names = { '드미트리': 'dmitri', '이반': 'ivan', '알료샤': 'alyosha', '그루셴카': 'grushenka' };
const stories = Object.fromEntries(Object.values(names).map(name => [name + '.json', fs.readFileSync(path.join(directory, name + '.json'), 'utf8')]));
const scripts = ['ui', ...Object.values(names), 'sketch'].map(name => new vm.Script(fs.readFileSync(path.join(directory, name + '.js'), 'utf8'), { filename: name + '.js' }));
const replay = new vm.Script(`
    loadUIAssets=function(){};
    // 서버는 화면을 그리지 않는다. 원문 문단으로만 진행해 글꼴 배치 계산을 생략한다.
    uiPaginateParagraphs=function(lines){return lines.filter(Boolean);};
    preload();
    readingScreen=function(){};
    choiceScreen=function(){serverAtChoice=true;};
    finishedScreen=function(){};
    readAreaHit=function(){return true;};
    choiceHit=function(){return serverSelectedChoice;};
    startChoiceWriting=function(key,question,done){done();};
    const serverGame={dmitri:dmitriGame,ivan:ivanGame,alyosha:alyoshaGame,grushenka:grushenkaGame}[serverCharacter];
    serverGame.startStory();
    let serverChoiceIndex=0;
    let serverResult=null;
    for(let step=0;step<1800;step++){
        if(serverGame.isFinished()){
            if(serverChoiceIndex!==serverChoices.length) throw new Error('extra_choices');
            serverResult=makeEndingRequest(serverGame.getEndingPayload());
            break;
        }
        serverAtChoice=false;
        mouseX=-1;mouseY=-1;
        serverGame.gameScreen();
        if(serverAtChoice){
            const selected=serverChoices[serverChoiceIndex++];
            if(!selected) throw new Error('missing_choices');
            serverSelectedChoice=selected.choice;
            serverGame.gameMousePressed();
            const actual=serverGame.getChoices().at(-1);
            if(!actual || actual.scene!==selected.scene || actual.choice!==selected.choice) throw new Error('wrong_scene');
        }else{
            mouseX=300;mouseY=550;
            serverGame.gameMousePressed();
        }
    }
    if(!serverResult) throw new Error('incomplete_route');
    JSON.stringify(serverResult);
`);

export function replayEndingRequest(input) {
    const character = names[input?.character];
    if (!character || !Array.isArray(input.choices) || input.choices.length < 1 || input.choices.length > 24) throw new Error('invalid_choices');
    const choices = input.choices.map(choice => {
        if (!choice || typeof choice.scene !== 'string' || !/^[A-Za-z0-9_]{1,30}$/.test(choice.scene) || !['A','B'].includes(choice.choice)) throw new Error('invalid_choice');
        return { scene: choice.scene, choice: choice.choice };
    });
    const context = {
        serverCharacter: character, serverChoices: choices, serverAtChoice: false, serverSelectedChoice: null,
        mouseX: -1, mouseY: -1, frameCount: 1,
        CENTER: 'center', LEFT: 'left', RIGHT: 'right', TOP: 'top', ARROW: 'default', HAND: 'pointer', BOLD: 'bold',
        min: Math.min, max: Math.max, floor: Math.floor,
        loadJSON: file => JSON.parse(stories[file.split('?')[0]]),
        loadImage: () => null,
        textWidth: value => String(value).length * 20,
        confirm: () => false
    };
    for (const name of ['push','pop','fill','noFill','stroke','noStroke','strokeWeight','rect','line','textAlign','textSize','textLeading','textFont','textStyle','cursor','tint','image','noTint']) context[name] = () => {};
    context.text = value => { if (String(value).startsWith('A. ')) context.serverAtChoice = true; };
    vm.createContext(context, { codeGeneration: { strings: false, wasm: false } });
    for (const script of scripts) script.runInContext(context, { timeout: 1000 });
    return JSON.parse(replay.runInContext(context, { timeout: 1500 }));
}
