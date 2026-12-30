/* =====================================================
   nature.js : 눈밭과 하늘
   -----------------------------------------------------
   - 발자국과 눈 천사 자국 (눈이 와서 천천히 사라져요)
   - 별똥별과 소원
   ===================================================== */

// ===== 발자국 =====

const footprints = [];
const FOOTPRINT_TIME = 15000; // 15초 동안 천천히 사라짐

// 이 사람이 조금 걸었으면 발자국 하나 남기기 (캐릭터를 그릴 때마다 불러요)
function leaveFootprint(who){
    if(who.floor !== 0 || who.y !== 0) return; // 땅을 밟고 있을 때만
    if(who.printX === undefined) who.printX = who.x;

    const moved = Math.abs(who.x - who.printX);
    if(moved < 15) return;          // 15px마다 하나씩
    if(moved < 100){                // 100 이상이면 순간이동이니 안 남기기
        who.isLeft = !who.isLeft;   // 왼발, 오른발 번갈아
        footprints.push({
            x: who.x,
            y: groundY + (who.isLeft ? 8 : 13),
            zone: who.zone,
            time: performance.now()
        });
        playStep(who); // sound.js
    }
    who.printX = who.x;
}

// ===== 눈 천사 자국 =====

const angels = [];
const ANGEL_TIME = 90000; // 1분 30초 동안 남음

// 누워 있다가 일어나는 순간을 찾아서 자국 남기기
function leaveAngel(who){
    const isLying = who.pose === "angel";
    if(who.wasLying && !isLying) angels.push({ x: who.lieX, zone: who.zone, time: performance.now() });
    who.wasLying = isLying;
    if(isLying) who.lieX = who.x;
}

// 발자국과 천사 자국 그리기 (길을 칠한 바로 다음에 불러요)
function drawGroundMarks(){
    const now = performance.now();

    // 오래된 것부터 앞에 있으니, 시간이 지난 것만 앞에서 빼기
    while(footprints.length && now - footprints[0].time > FOOTPRINT_TIME) footprints.shift();
    while(angels.length && now - angels[0].time > ANGEL_TIME) angels.shift();

    ctx.save();
    ctx.fillStyle = "#a9bdd6";
    for(const print of footprints){
        if(print.zone !== me.zone) continue;
        ctx.globalAlpha = 0.6 * (1 - (now - print.time) / FOOTPRINT_TIME);
        ctx.beginPath();
        ctx.ellipse(print.x, print.y, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    for(const angel of angels){
        if(angel.zone !== me.zone) continue;
        ctx.globalAlpha = 1 - (now - angel.time) / ANGEL_TIME;
        drawAngelMark(angel.x);
    }
    ctx.restore();
}

// 날개(팔을 저은 자리)와 치마(다리를 저은 자리) 모양
function drawAngelMark(x){
    ctx.save();
    ctx.translate(x, groundY + 50);
    ctx.fillStyle = "#c3d3e6";
    ctx.beginPath();
    ctx.arc(0, -22, 13, 0, Math.PI * 2);                  // 머리
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.arc(0, -8, 36, -0.75, 0.6);    // 오른쪽 날개
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.arc(0, -8, 36, Math.PI - 0.6, Math.PI + 0.75); // 왼쪽 날개
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 2); ctx.arc(0, 2, 38, 0.95, Math.PI - 0.95);            // 치마
    ctx.fill();
    ctx.restore();
}

// 눈밭에 누워 팔다리를 젓는 모습 (복붙용)
function drawLying(who){
    const col = who.colors;
    const flap = Math.sin(performance.now() / 260); // -1 ↔ 1

    drawAngelMark(who.x);
    ctx.save();
    ctx.translate(who.x, groundY + 50);
    ctx.lineCap = "round";

    // 팔과 다리: 좌우(side)를 한 번씩 그리기
    for(const side of [-1, 1]){
        const arm = -0.1 + flap * 0.55;    // 팔의 각도
        const leg = 1.25 - flap * 0.18;    // 다리의 각도
        ctx.strokeStyle = col.coat;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(side * 8, -5);
        ctx.lineTo(side * (8 + Math.cos(arm) * 21), -5 + Math.sin(arm) * 21);
        ctx.stroke();
        ctx.strokeStyle = col.boots;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(side * 5, 16);
        ctx.lineTo(side * (5 + Math.cos(leg) * 14), 16 + Math.sin(leg) * 14);
        ctx.stroke();
    }

    // 몸, 얼굴, 모자, 목도리
    ctx.fillStyle = col.coat;
    ctx.beginPath(); ctx.roundRect(-12, -11, 24, 30, 10); ctx.fill();
    ctx.fillStyle = col.face;
    drawCircle(0, -22, 13);
    ctx.fillStyle = col.hat;
    ctx.beginPath(); ctx.arc(0, -26, 13, Math.PI, 0); ctx.roundRect(-14, -29, 28, 6, 3); ctx.fill();
    drawCircle(0, -41, 4);
    ctx.fillStyle = col.scarf;
    ctx.beginPath(); ctx.roundRect(-11, -12, 22, 6, 3); ctx.fill();

    // 행복한 얼굴
    ctx.strokeStyle = "#2b2b2b";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(-5, -20, 2.2, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(5, -20, 2.2, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -18, 2.6, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = "rgba(255, 110, 110, 0.6)";
    drawCircle(-8, -17, 2.2);
    drawCircle(8, -17, 2.2);
    ctx.restore();
}

// ===== 별똥별과 소원 =====

const STAR_EVERY = 90000; // 1분 30초마다 하나씩
const WISH_TIME = 9000;   // 별똥별이 보인 뒤 소원을 빌 수 있는 시간

// 지금 별똥별이 나타난 지 얼마나 됐나 (ms)
// 모두의 시계(Date.now)를 같은 간격으로 나눠서, 서버 없이도 같은 때에 보여요
function getStarAge(){
    return Date.now() % STAR_EVERY;
}

function canWish(){
    return getStarAge() < WISH_TIME;
}

function drawShootingStar(){
    const age = getStarAge();
    if(age > WISH_TIME) return;

    // 몇 번째 별인지로 위치를 정해요. 같은 번호면 모두에게 같은 자리
    const number = Math.floor(Date.now() / STAR_EVERY);
    const startX = 200 + (number * 397) % 600;

    ctx.save();
    if(age < 1600){ // 1.6초 동안 떨어지기
        const move = age / 1600;
        const x = startX + move * 380;
        const y = -skyTop * 0.5 + 30 + move * 170;
        const tail = ctx.createLinearGradient(x, y, x - 130, y - 58);
        tail.addColorStop(0, `rgba(255, 246, 200, ${1 - move * 0.6})`);
        tail.addColorStop(1, "rgba(255, 246, 200, 0)");
        ctx.strokeStyle = tail;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 130, y - 58);
        ctx.stroke();
        ctx.fillStyle = "#fffbe0";
        drawCircle(x, y, 4);
    }
    // 소원을 빌라는 안내
    ctx.globalAlpha = Math.min(1, (WISH_TIME - age) / 1500); // 끝날 때 서서히 사라지기
    ctx.font = "18px Jua, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff0b8";
    ctx.fillText("별똥별이다! 지금 채팅하면 소원이 돼요", canvas.width / 2, 125 - skyTop); // skyTop을 빼면 창이 길어도 항상 위쪽
    ctx.restore();
}

const wishes = []; // 하늘로 올라간 소원들

function addWish(who, text){
    wishes.push({
        text: String(text).slice(0, 30),
        x: who.x,
        fromY: groundY - 90 + who.y,
        toX: 120 + Math.random() * (canvas.width - 240), // 별이 되어 머물 자리
        toY: 30 + Math.random() * 60,
        zone: who.zone,
        time: performance.now()
    });
    if(wishes.length > 20) wishes.shift(); // 너무 많아지면 오래된 별부터 지우기
}

function drawWishes(){
    const now = performance.now();
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "17px Jua, sans-serif";
    for(const wish of wishes){
        if(wish.zone !== me.zone) continue;
        const age = now - wish.time;
        const move = Math.min(1, age / 7000);            // 7초 동안 올라가기
        const ease = 1 - (1 - move) * (1 - move);        // 처음엔 빠르고 끝은 느리게
        const x = wish.x + (wish.toX - wish.x) * ease;
        const y = wish.fromY + (wish.toY - wish.fromY) * ease;

        if(move < 1){ // 글자가 옅어지며 별로 바뀌어요
            ctx.globalAlpha = 1 - move;
            ctx.fillStyle = "#fff0b8";
            ctx.fillText(wish.text, x, y - 12);
        }
        ctx.globalAlpha = 0.65 + Math.sin(now / 400 + wish.toX) * 0.35; // 반짝반짝
        ctx.fillStyle = "#ffe98a";
        drawTinyStar(x, y, 4 + ease * 3);
    }
    ctx.restore();
}

// 네 방향으로 뾰족한 작은 별
function drawTinyStar(x, y, size){
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x, y, x + size, y);
    ctx.quadraticCurveTo(x, y, x, y + size);
    ctx.quadraticCurveTo(x, y, x - size, y);
    ctx.quadraticCurveTo(x, y, x, y - size);
    ctx.fill();
}
