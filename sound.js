/* =====================================================
   sound.js : 소리 (처음에는 꺼져 있어요)
   -----------------------------------------------------
   소리 파일 없이, 브라우저가 직접 소리를 만들어요.
   - 눈 밟는 뽀드득, 모닥불 타닥타닥 : 지지직거리는 잡음을 아주 짧게
   - 하트, 쓰다듬기                  : 맑은 음 두 개
   ===================================================== */

const soundButton = document.getElementById("soundButton");
let audio = null;                                          // 소리를 만드는 기계
let isSoundOn = localStorage.getItem("sound") === "on";    // 지난번 설정 기억하기

function showSoundButton(){
    soundButton.textContent = isSoundOn ? "🔊" : "🔇";
    soundButton.title = isSoundOn ? "소리 끄기 (M)" : "소리 켜기 (M)";
    soundButton.setAttribute("aria-label", soundButton.title); // 화면을 읽어주는 프로그램용
}
showSoundButton();

function toggleSound(){
    isSoundOn = !isSoundOn;
    localStorage.setItem("sound", isSoundOn ? "on" : "off");
    showSoundButton();
    startAudio();
}

soundButton.addEventListener("click", function(){
    soundButton.blur();
    toggleSound();
});

window.addEventListener("keydown", function(event){
    if(!myName || event.repeat || event.ctrlKey || event.metaKey || event.target.tagName === "INPUT") return;
    if(event.code === "KeyM") toggleSound();
});

// 브라우저는 사용자가 누르거나 입력한 뒤에만 소리를 허락해요.
// 그래서 버튼을 누르거나 입장할 때 준비해요
function startAudio(){
    if(!isSoundOn) return;
    if(!audio) audio = new AudioContext();
    audio.resume();
}

// 잡음 소리: length(초) 동안, tone(높을수록 날카로움), volume(크기)
function playNoise(length, tone, volume){
    if(!isSoundOn || !audio) return;
    const size = Math.floor(audio.sampleRate * length);
    const buffer = audio.createBuffer(1, size, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for(let i = 0; i < size; i++){
        data[i] = (Math.random() * 2 - 1) * (1 - i / size); // 점점 작아지는 잡음
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter(); // 원하는 높이의 소리만 통과
    filter.type = "bandpass";
    filter.frequency.value = tone;
    const gain = audio.createGain();           // 소리 크기
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);           // 스피커
    source.start();
}

// 맑은 음 하나: pitch(음 높이), delay(몇 초 뒤에)
function playTone(pitch, delay){
    if(!isSoundOn || !audio) return;
    const start = audio.currentTime + delay;
    const sound = audio.createOscillator();
    const gain = audio.createGain();
    sound.frequency.value = pitch;
    gain.gain.setValueAtTime(0.05, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35); // 서서히 사라지기
    sound.connect(gain);
    gain.connect(audio.destination);
    sound.start(start);
    sound.stop(start + 0.36);
}

// ----- 상황별 소리 -----

// 발소리: 내 발소리는 또렷하게, 친구 발소리는 작게
function playStep(who){
    if(who.zone !== me.zone) return;
    playNoise(0.09, 1500 + Math.random() * 700, who === me ? 0.12 : 0.04);
}

function playPop(zone){
    if(zone !== me.zone) return;
    playTone(660, 0);
    playTone(880, 0.1);
}

// 모닥불: 가까울수록 크게, 불규칙하게 타닥타닥
function crackle(){
    const fireX = isArena() ? 168 : FIRE_X;
    const near = Math.max(0, 1 - Math.abs(me.x - fireX) / 350); // 0(멀다) → 1(바로 앞)
    if(myName && near > 0) playNoise(0.03 + Math.random() * 0.03, 900 + Math.random() * 2200, near * 0.13);
    setTimeout(crackle, 80 + Math.random() * 420);
}
setTimeout(crackle, 1000); // 다른 파일을 모두 불러온 뒤에 시작
