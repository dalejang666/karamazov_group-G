// 공개 주소만 설정한다. API 키는 Render 서버에만 보관한다.
if (location.hostname === 'dalejang666.github.io') {
    window.ENDING_API_URL = window.ENDING_API_URL || 'https://karamazov-group-g-api.onrender.com/api/ending';
}
