# 결말 서버 실행 방법

마지막 선택을 마치면 대본 결말을 먼저 보여 주지 않고 **나만의 AI 결말 생성하기** 버튼을 표시한다. 버튼을 누르면 `server.mjs`에 요청한다. 원작 결말은 AI 결말 생성 후 비교 화면에서 볼 수 있다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `server.mjs` | 게임 화면을 `http://localhost:3000`에 띄우고, 선택 기록을 Gemini에 보내 결말을 받아 온다. API 키는 여기서만 쓴다. |
| `karamazov/ending-api.js` | `sketch.js`가 부르는 `window.generateLiteraryEnding()`. 선택 기록을 서버로 보내고 결말 문장을 돌려준다. |
| `ending-response.mjs` | 세 문단과 선택 장면 연결, 흔한 1인칭 표현, 핵심 사실과 금액을 검사한다. |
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
| 3000번 포트를 이미 다른 프로그램이 쓰고 있습니다 | 켜 둔 다른 서버 창을 닫거나 `.env`의 `PORT`를 바꿈 |

## 동작 순서

1. 게임이 끝나면 `sketch.js`가 선택 기록(`payload`)과 프롬프트를 만든다.
2. `ending-api.js`가 `POST /api/ending`으로 서버에 보낸다.
3. `ending-replay.mjs`가 팀의 기존 JS 진행 코드와 JSON 대본으로 선택 순서를 다시 실행한다. 사용자가 실제로 갈 수 있는 경로인지 확인하고, 확정된 결과로 프롬프트를 다시 만든다. 화면에서 보낸 임의의 프롬프트나 수정한 결말은 사용하지 않는다.
4. 기존 Gemini 호출과 재시도 처리를 사용한다. 원작 비교문과 인물별 세 문단 구성을 함께 보내 3인칭으로 같은 사건 순서에 맞춰 쓰게 한다. 요청에는 모든 선택의 행동, 결과와 영향 지점을 넣는다. 참고 대본의 1인칭 서술은 이름으로 바꾸되 인용 대사는 유지한다.
5. AI는 `paragraphs` 세 개에 완성된 본문 `text`와 반영한 선택의 장면 번호 `scenes`를 담는다. 서버는 장면 번호의 누락과 중복, 정해진 문단 배치, 본문 중복, 흔한 1인칭 표현을 검사한다. 생존 여부, 돈 반환과 남은 빚, 유죄 혐의, 심리 연기 등 해당 경로의 중요한 사실은 지정 문단에 정확히 쓰게 하고 검사한다. 자료에 없는 숫자 금액도 거부한다. 장면 번호가 모두 있다는 사실만으로 선택의 의미가 충분히 반영되었다고 보장할 수는 없어 실제 본문 검토가 필요하다.
6. 완성된 본문이 원작 비교문 길이의 80~120% 안인지 확인한다. 형식, 누락 또는 분량에 문제가 있으면 다시 요청하며 임의로 문장을 잘라내지 않는다.
7. 본문만 화면에 돌려주고 원작 비교 화면에서도 보여 준다. 비교 앞에는 원작의 배경과 사용자가 바꾼 흐름을 설명하는 페이지를 둔다. 내부 확정 결말 자료는 사건의 모순을 막는 기준으로만 사용한다.

## 팀원용 공개 서버 배포

기존 `server.mjs`를 Render의 무료 Node.js Web Service로 실행한다. 별도의 유료 데이터베이스나 서버 패키지는 필요하지 않다.

공개 서버: https://karamazov-group-g-api.onrender.com

팀원용 게임: https://dalejang666.github.io/karamazov_group-G/karamazov/

팀원들은 게임 링크를 열고 마지막에 **AI 결말 생성**을 누르면 된다. 각자 Node.js를 설치하거나 API 키를 입력할 필요가 없다. GitHub Pages의 `ending-config.js`가 공개 서버 주소를 지정한다. 로컬 개발 실행은 기존 방식대로 사용할 수 있다.

1. Render에 로그인하고 저장소 `dalejang666/karamazov_group-G`를 연결한다. 저장소 접근 권한은 이 저장소만 선택한다.
2. Blueprint로 `render.yaml`을 사용하거나 Web Service를 직접 만든다. 직접 만들 때는 Node, main 브랜치, Free 요금제, 빌드 명령 `node --check server.mjs && node --check ending-replay.mjs`, 시작 명령 `node server.mjs`를 설정한다.
3. 비밀 환경 변수 `GEMINI_API_KEY`에 키를 넣는다. 파일이나 GitHub에는 키를 올리지 않는다. 나머지 설정은 `render.yaml`을 따른다. `PORT`는 Render가 정하므로 별도로 고정하지 않는다.
4. 배포 후 `/api/health`에서 `ok: true`, `hasKey: true`를 확인한다.
5. 서버 주소를 GitHub 게임의 `ending-config.js`에 넣으면 기존 GitHub Pages에서도 같은 서버를 사용할 수 있다. 서버 자체 주소에서도 게임을 실행할 수 있다.

무료 서버는 사용하지 않으면 잠들 수 있어 첫 접속이나 결말 생성 요청이 늦을 수 있다. 발표 전에 서버 주소를 열어 두고 실제 결말 생성까지 확인한다. Gemini 무료 한도는 팀원 전체가 함께 사용한다.

동일한 선택의 생성 결과는 메모리에 30분 보관한다. 같은 선택으로 동시에 요청하면 한 번만 생성하며, 다른 결말은 기본 두 개까지 동시에 생성한다. 서버를 재시작하면 보관 결과가 사라진다. 한 시간의 새 생성 요청은 기본 40회이며 `MAX_HOURLY_REQUESTS`로 조절한다. CORS는 GitHub Pages와 로컬 개발 주소를 허용한다. 이 설정은 팀 발표용 사용량 제한이며 사용자 인증을 대신하지 않는다.

현재 Render 서비스는 공개 저장소 URL로 연결했다. 서버나 대본을 수정한 뒤에는 Render 대시보드에서 **Manual Deploy → Deploy latest commit**으로 최신 main을 다시 배포한다. GitHub Pages 배포와 서버 배포는 별개다. 현재 서버는 미국 Oregon 지역을 사용한다. 처음 시도한 Singapore 서버에서는 Google의 위치 인식 오류가 발생하여 이전했다.

검사: `node --test tests/*.test.mjs`
