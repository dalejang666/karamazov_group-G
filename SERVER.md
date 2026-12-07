# 결말 서버 실행 방법

게임 마지막의 **AI 결말 생성** 버튼은 `server.mjs`가 켜져 있어야 작동한다. 서버를 켜지 않아도 게임 진행과 "대본 결말 미리보기"는 된다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `server.mjs` | 게임 화면을 `http://localhost:3000`에 띄우고, 선택 기록을 Gemini에 보내 결말을 받아 온다. API 키는 여기서만 쓴다. |
| `karamazov/ending-api.js` | `sketch.js`가 부르는 `window.generateLiteraryEnding()`. 선택 기록을 서버로 보내고 결말 문장을 돌려준다. |
| `.env.example` | 키를 넣는 설정 파일의 예시. 복사해서 `.env`로 쓴다. |

## 처음 한 번만

1. **Node.js 설치**: nodejs.org에서 LTS 버전을 받아 설치한다. 터미널에서 `node -v`를 쳤을 때 `v18` 이상이 나오면 된다.
2. **`.env` 만들기**: 저장소 맨 위 폴더에서 `.env.example`을 복사해 이름을 `.env`로 바꾸고, `GEMINI_API_KEY=` 뒤에 키를 붙여 넣는다.
   - `.env`는 깃허브에 올라가지 않는다. 키는 단톡방이나 깃허브에 올리지 말고, 필요한 사람에게만 따로 전달한다.

## 실행

```bash
cd karamazov_group-G     # 저장소 폴더 (server.mjs가 있는 곳)
node server.mjs
```

터미널에 `API 키: 설정됨`이 나오면 브라우저에서 **http://localhost:3000** 을 연다. 끌 때는 터미널에서 `Ctrl + C`.

- 키가 제대로 읽혔는지 확인: http://localhost:3000/api/health 에서 `"hasKey": true`
- VS Code Live Server 등으로 화면을 따로 열어도 된다. 그때도 `node server.mjs`는 켜 둬야 한다.

## 오류가 날 때

화면에는 "결말 생성에 실패했습니다"만 뜨고, 자세한 이유는 서버 터미널과 브라우저 개발자 도구(Console)에 나온다.

| 메시지 | 해결 |
|---|---|
| 결말 서버에 연결하지 못했습니다 | `node server.mjs`가 켜져 있는지 확인 |
| 서버에 Gemini API 키가 없습니다 | `.env` 파일 이름과 `GEMINI_API_KEY=` 줄 확인 후 서버 재실행 |
| API 키가 올바르지 않거나 사용이 막혔습니다 | 키를 AI Studio에서 다시 복사. 깃허브 등에 노출된 키는 막힐 수 있음 |
| 사용량 한도를 넘었습니다 | 1~2분 뒤 다시 시도. 무료 한도는 키가 아니라 프로젝트 단위 |
| 응답이 너무 늦습니다 / 서버가 바쁩니다 | 다시 시도. 서버가 예비 모델로 자동으로 한 번 더 시도한다 |
| 3000번 포트를 이미 다른 프로그램이 쓰고 있습니다 | 켜 둔 다른 서버 창을 닫거나 `.env`의 `PORT`를 바꿈 (`ending-api.js`의 `SERVER_PORT`도 같이) |

## 동작 순서

1. 게임이 끝나면 `sketch.js`가 선택 기록(`payload`)과 프롬프트를 만든다.
2. `ending-api.js`가 그 둘을 `POST /api/ending`으로 서버에 보낸다.
3. 서버가 키를 붙여 Gemini Interactions API(`gemini-3.8-flash`)에 요청한다. 한도 초과·바쁨이면 한 번 더, 시간 초과·모델 없음이면 예비 모델(`gemini-3.5-flash-lite`)로 넘어간다. 키가 잘못됐으면 바로 멈춘다.
4. 받은 소설 본문을 화면에 돌려주고, `sketch.js`가 "당신이 만든 결말"과 원작 비교 화면에 보여 준다.

> 지금 구조는 발표 때 노트북에서 직접 켜는 용도다. 서버를 인터넷에 공개하려면 프롬프트를 서버에서 만들도록 바꾸는 게 안전하다. (지금은 화면이 보낸 프롬프트를 그대로 쓰기 때문)
