// 결말 생성 API 연결 — 담당: 민서정
//
// sketch.js의 requestAIEnding()이 window.generateLiteraryEnding(request)를 부른다.
//   request = { payload, prompt }  (sketch.js의 makeEndingRequest()가 만든 것)
// 이 함수는 request를 결말 서버(server.mjs)에 보내고,
//   - 성공하면 Gemini가 쓴 소설 본문(문자열)을 돌려주고
//   - 실패하면 이유를 담은 Error를 던진다. (sketch.js가 받아서 '다시 시도' 화면을 띄운다)
// API 키는 여기 없다. 키는 서버의 비밀 환경 변수에만 있다.

(function () {
    const SERVER_PORT = '3000';
    // node server.mjs로 연 화면이면 같은 서버로, Live Server 등 다른 방법으로 열었으면 localhost:3000으로 보낸다.
    const localPage = !location.hostname || ['localhost', '127.0.0.1'].includes(location.hostname);
    const hostedGame = !localPage && location.hostname !== 'dalejang666.github.io';
    const openedFromServer = location.protocol.startsWith('http') && (hostedGame || location.port === SERVER_PORT);
    const ENDPOINT = window.ENDING_API_URL ||
        (openedFromServer ? '/api/ending' : 'http://localhost:' + SERVER_PORT + '/api/ending');
    const CLIENT_TIMEOUT_MS = 240000;   // 무료 서버 시작과 예비 모델 시도를 기다린다

    window.generateLiteraryEnding = async function (request) {
        let response;
        try {
            response = await fetch(ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ payload: request.payload, prompt: request.prompt }),
                signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
            });
        } catch (error) {
            if (error && error.name === 'TimeoutError') {
                throw new Error('결말 서버의 응답이 너무 늦습니다. 다시 시도하세요.');
            }
            throw new Error(localPage && !window.ENDING_API_URL
                ? '결말 서버에 연결하지 못했습니다. 터미널에서 node server.mjs가 실행 중인지 확인하세요.'
                : '결말 서버에 연결하지 못했습니다. 서버가 시작되는 데 시간이 걸릴 수 있으니 잠시 뒤 다시 시도하세요.');
        }

        let data = null;
        try { data = await response.json(); } catch (error) { /* JSON이 아닌 응답 */ }

        if (!response.ok || !data || data.ok !== true) {
            throw new Error((data && data.error) || '결말 서버 오류 (' + response.status + ')');
        }
        if (typeof data.ending !== 'string' || !data.ending.trim()) {
            throw new Error('결말 내용이 비어 있습니다. 다시 시도하세요.');
        }
        return data.ending;
    };
})();
