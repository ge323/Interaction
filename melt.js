/* =====================================================
   melt.js : 모닥불 옆에서 녹는 눈
   -----------------------------------------------------
   - 모닥불 가까이에 놓인 눈덩이와 눈사람은 서서히 작아져요
   - 녹으면서 가끔 말을 해요
   - 다른 곳으로 굴려 가면 그만 녹아요

   펭귄처럼 대표 한 명이 크기를 계산해서 모두에게 알려줘요.
   (각자 계산하면 화면마다 크기가 달라지니까요)
   ===================================================== */

const MELT_RANGE = 130;  // 모닥불에서 이 거리 안이면 녹기
const MELT_SPEED = 0.55; // 1초에 줄어드는 반지름. 클수록 빨리 녹아요
const MELT_END = 7;      // 이보다 작아지면 다 녹은 것

const meltLines = [
    "어... 나 땀나는데?", "따뜻하다... 잠깐, 나 눈이잖아!", "점점 작아지는 기분이야",
    "살 빠진 것 같지 않아?", "모닥불은 처음이야", "녹아도 좋아, 따뜻하니까",
    "나 좀 옮겨줄래...?", "여기가 말로만 듣던 여름?"
];
const lastLines = ["안녕... 즐거웠어", "다음 겨울에 또 만나", "나는 이제 물이야~"];

// 지금 녹고 있는 눈덩이인가?
function isMelting(ball){
    const base = getStack(ball).pop(); // 눈사람은 맨 아래 눈덩이의 위치로 판단
    return ball.zone === "village" && !ball.fly && !ball.holder && ball !== held
        && !base.holder && base !== held && Math.abs(base.x - FIRE_X) < MELT_RANGE;
}

// ----- 1초마다 크기 계산하기 (대표만) -----
let lastMelt = performance.now();
let lastMeltTalk = 0;
let meltCount = 0;

setInterval(function(){
    const now = performance.now();
    const seconds = Math.min(3, (now - lastMelt) / 1000); // 지난번부터 몇 초 지났나
    lastMelt = now;
    if(!room || !myName || !isPenguinHost()) return;

    const bases = balls.filter(function(ball){ return !ball.below && isMelting(ball); });
    if(bases.length === 0) return;
    meltCount++;

    const changed = []; // 작아진 눈덩이들
    const gone = [];    // 다 녹은 눈덩이들
    for(const base of bases){
        let below = null;
        for(const part of getStack(base).reverse()){ // 아래에서 위로
            const size = (part.goal ? part.goal.radius : part.radius) - MELT_SPEED * seconds;
            if(size < MELT_END){
                gone.push(part.id);
                continue; // 위의 눈덩이는 그 아래 눈덩이로 내려앉기
            }
            const y = below ? below.y - below.radius - size + 6 : groundY - size;
            below = { id: part.id, x: base.x, y: y, radius: size, below: below ? below.id : null };
            changed.push(below);
        }
    }

    // 7초에 한 번, 녹는 눈 하나가 말하기
    let talk = null;
    if(changed.length && now - lastMeltTalk > 7000){
        lastMeltTalk = now;
        const base = bases[Math.floor(Math.random() * bases.length)];
        const head = getStack(base)[0];
        const list = base.radius < 13 ? lastLines : meltLines; // 거의 다 녹았으면 작별 인사
        talk = { id: head.id, text: list[Math.floor(Math.random() * list.length)] };
    }

    const data = { type: "melt", changed: changed, gone: gone, talk: talk };
    applyMelt(data);
    room.send({ type: "broadcast", event: "act", payload: data });

    // 저장은 5초에 한 번만
    if(gone.length) removeSaved(gone);
    if(meltCount % 5 === 0){
        for(const base of bases) if(balls.includes(base)) saveStack(base);
    }
}, 1000);

// ----- 받은 크기를 화면에 반영하기 (모두) -----
function applyMelt(data){
    for(const id of data.gone){
        const ball = findBall(id);
        if(!ball || ball === held) continue;
        for(const other of balls) if(other.below === ball) other.below = null;
        balls.splice(balls.indexOf(ball), 1);
        brokenIds.add(id);
    }
    for(const item of data.changed){
        const ball = findBall(item.id);
        if(!ball || ball === held || ball.holder) continue;
        ball.goal = { x: item.x, y: item.y, radius: item.radius }; // 부드럽게 작아지기 (share.js)
        ball.below = findBall(item.below);
        ball.meltTime = performance.now();
    }
    if(data.talk && findBall(data.talk.id)){
        talker = findBall(data.talk.id);
        talkText = String(data.talk.text).slice(0, 30);
        talkTime = performance.now();
    }
}

// ----- 물방울과 웅덩이 그리기 (복붙용) -----
function drawMelting(){
    const now = performance.now();
    ctx.save();
    for(const ball of balls){
        if(!isVisible(ball) || !(now - ball.meltTime < 2500)) continue;

        if(!ball.below){ // 바닥의 물웅덩이
            ctx.fillStyle = "rgba(140, 190, 230, 0.55)";
            ctx.beginPath();
            ctx.ellipse(ball.x, groundY + 4, ball.radius * 1.15 + 6, 5, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = "rgba(120, 185, 235, 0.85)"; // 흘러내리는 물방울 세 개
        for(let i = 0; i < 3; i++){
            const drop = (now / 1600 + i / 3) % 1;
            const side = (i - 1) * 0.65;
            const x = ball.x + side * ball.radius;
            const top = ball.y - Math.sqrt(1 - side * side) * ball.radius * 0.5;
            const y = top + drop * ball.radius * 1.2;
            ctx.globalAlpha = Math.sin(drop * Math.PI);
            ctx.beginPath();
            ctx.moveTo(x, y - 6);
            ctx.quadraticCurveTo(x + 4, y + 1, x, y + 3);
            ctx.quadraticCurveTo(x - 4, y + 1, x, y - 6);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
    ctx.restore();
}
