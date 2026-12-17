(() => {
    const tracks = {
        title: new Audio('assets/audio/rachmaninoff-elegie.mp3'),
        story: new Audio('assets/audio/tchaikovsky-october.mp3')
    };
    const levels = {title:0.45, story:0.40};
    let stage='title', enabled=true, unlocked=false, duckUntil=0;
    let volume=1, muted=false, narrationActive=false;
    const volumeListeners=new Set();
    const pending=new Set();

    for (const track of Object.values(tracks)) {
        track.loop=true;
        track.preload='metadata';
        track.volume=0;
        track.addEventListener('error',()=>console.warn('배경음악을 불러오지 못했습니다.'));
    }
    function start() {
        const track=tracks[stage];
        if (!enabled || !unlocked || !track.paused || pending.has(track)) return;
        pending.add(track);
        Promise.resolve(track.play()).catch(()=>{}).finally(()=>{
            pending.delete(track);
            if (!enabled) track.pause();
        });
    }
    function setStage(next) {
        if (stage===next) return;
        stage=next;
        start();
    }
    function tick() {
        const ducked=performance.now()<duckUntil;
        for (const [name,track] of Object.entries(tracks)) {
            const target=enabled && unlocked && !muted && name===stage ? levels[name]*volume*(ducked?0.22:narrationActive?0.45:1) : 0;
            track.volume=Math.max(0,Math.min(1,track.volume+(target-track.volume)*0.16));
            if (target===0 && track.volume<0.0005) {
                track.volume=0;
                if (!enabled || name!==stage) track.pause();
            }
        }
    }
    function updateVolume() {
        for (const [name,track] of Object.entries(tracks)) {
            const ceiling=muted?0:levels[name]*volume;
            track.volume=Math.min(track.volume,ceiling);
        }
        volumeListeners.forEach(listener=>listener());
    }
    setInterval(tick,40);
    window.gameMusic={
        unlock() { unlocked=true; start(); },
        setStage,
        followScreen(screen) {
            if ([0,1,2].includes(screen)) setStage('title');
            else if (screen===4) setStage('story');
        },
        duck() {
            duckUntil=performance.now()+280;
            for (const [name,track] of Object.entries(tracks)) track.volume=Math.min(track.volume,levels[name]*volume*(muted?0:0.22));
        },
        toggle() {
            enabled=!enabled;
            if (enabled) { unlocked=true; start(); }
            else Object.values(tracks).forEach(track=>{track.volume=0;track.pause();});
        },
        isEnabled() { return enabled; },
        setVolume(value) {
            if (!Number.isFinite(value)) return;
            volume=Math.max(0,Math.min(1,value));
            if (volume>0) muted=false;
            unlocked=true;updateVolume();start();
        },
        getVolume() { return volume; },
        setNarrationActive(active) { narrationActive=Boolean(active); },
        toggleMute() {
            if (volume===0) { volume=1;muted=false; }
            else muted=!muted;
            unlocked=true;updateVolume();start();
        },
        isMuted() { return muted || volume===0; },
        getEffectVolume() { return muted?0:volume; },
        onVolumeChange(listener) {
            volumeListeners.add(listener);listener();
            return ()=>volumeListeners.delete(listener);
        }
    };
})();
