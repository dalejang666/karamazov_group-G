(() => {
    const audio=window.gameMusic;
    const root=document.getElementById('sound-controls');
    const toggle=document.getElementById('sound-toggle');
    const panel=document.getElementById('sound-panel');
    const mute=document.getElementById('sound-mute');
    const slider=document.getElementById('sound-volume');
    const level=document.getElementById('sound-level');
    function close() {
        panel.hidden=true;
        toggle.setAttribute('aria-expanded','false');
        toggle.setAttribute('aria-label','볼륨 조절 열기');
    }
    toggle.addEventListener('click',()=>{
        if (!panel.hidden) { close();return; }
        audio.unlock();panel.hidden=false;
        toggle.setAttribute('aria-expanded','true');
        toggle.setAttribute('aria-label','볼륨 조절 닫기');
        slider.focus();
    });
    mute.addEventListener('click',()=>audio.toggleMute());
    slider.addEventListener('input',()=>audio.setVolume(Number(slider.value)/100));
    audio.onVolumeChange(()=>{
        const muted=audio.isMuted();
        const percent=Math.round(audio.getVolume()*100);
        root.dataset.muted=String(muted);
        mute.setAttribute('aria-pressed',String(muted));
        mute.setAttribute('aria-label',muted?'음소거 해제':'음소거');
        mute.title=muted?'음소거 해제':'음소거';
        toggle.title=muted?'음소거 중 — 볼륨 조절':'볼륨 조절';
        slider.value=String(percent);
        level.textContent=muted?'0%':percent+'%';
        slider.setAttribute('aria-valuetext',muted?'음소거 중':percent+'퍼센트');
    });
    for (const event of ['pointerdown','pointerup','mousedown','mouseup','click','dblclick','touchstart','touchend','keydown','keyup','keypress']) {
        root.addEventListener(event,e=>e.stopPropagation());
    }
    root.addEventListener('keydown',e=>{
        if (e.key==='Escape') { close();toggle.focus(); }
    });
    document.addEventListener('click',e=>{ if (!root.contains(e.target)) close(); });
})();
