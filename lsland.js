// ===== 하늘 위 얼음섬 =====
// left·right: 양쪽 끝, height: 땅에서부터의 높이
const platforms = [
    { left: 170, right: 265, height: 55 },
    { left: 285, right: 380, height: 110 },
    { left: 935, right: 1030, height: 55 },
    { left: 820, right: 915, height: 110 },
    { left: 400, right: 800, height: 165, main: true }, // 큰 섬
    { left: 545, right: 655, height: 220, peak: true }  // 꼭대기
];
const PEAK = -220;

// 지금 밟을 수 있는 가장 높은 바닥 찾기 (0은 땅)
// 발이 발판보다 위에 있을 때만 밟혀서, 아래에서 점프하면 통과해요
function findFloor(x, feet){
    let floor = 0;
    if(!isArena()) return floor; // 마을에는 발판이 없어요
    for(const p of platforms){
        const isInside = x > p.left - 6 && x < p.right + 6;
        if(isInside && feet <= -p.height + 1 && -p.height < floor) floor = -p.height;
    }
    return floor;
}

// 결투장에서 내 캐릭터 근처를 누르면 던질 눈덩이 만들기
function grabOnIsland(mx, my, time){
    if(Math.hypot(mx - me.x, my - (groundY - 38 + me.y)) > 130) return;
    held = createBall(mx);
    held.y = my;
    held.radius = 14;
    held.ammo = true; // 땅에 떨어지면 부서지는 눈덩이
    balls.push(held);
    grabY = 0;
    lastX = mx;
    lastTime = time;
}

// 든 눈덩이가 손에서 너무 멀어지지 않게 하기
function keepNear(){
    if(!held || !held.ammo) return;
    const handY = groundY - 50 + me.y;
    const dx = held.x - me.x;
    const dy = held.y - handY;
    const distance = Math.hypot(dx, dy);
    if(distance <= 80) return;
    held.x = me.x + dx / distance * 80;
    held.y = handY + dy / distance * 80;
}

// 날아가던 눈덩이가 발판 윗면에 부딪혔나?
function hitsPlatform(ball, beforeY){
    const bottom = ball.y + ball.radius;
    const beforeBottom = beforeY + ball.radius;
    return platforms.some(function(p){
        const top = groundY - p.height;
        return ball.x > p.left && ball.x < p.right && beforeBottom <= top && bottom > top;
    });
}

// ----- 꼭대기 차지하기 -----
let kingStart = 0; // 꼭대기에 올라선 시각

function countKing(){
    if(me.floor !== PEAK){
        kingStart = 0;
        me.king = 0;
        return;
    }
    if(!kingStart) kingStart = performance.now();
    me.king = Math.floor((performance.now() - kingStart) / 1000) + 1; // 몇 초째인지
}

// ----- 그리기 (복붙용) -----
function drawIsland(){
    for(const p of platforms) drawPlatform(p);

    drawPine(435, groundY - 163, 1);
    drawPine(758, groundY - 163, 1.25);

    // 꼭대기 깃발
    const top = groundY - 220;
    const wave = Math.sin(performance.now() / 300) * 3;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#8a6a4a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(642, top);
    ctx.lineTo(642, top - 62);
    ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(643, top - 62);
    ctx.quadraticCurveTo(658, top - 60 + wave, 672, top - 52 + wave);
    ctx.quadraticCurveTo(658, top - 46 + wave, 643, top - 42);
    ctx.fill();
    ctx.restore();
}

function drawPlatform(p){
    const top = groundY - p.height;
    const width = p.right - p.left;
    const deep = p.main ? 46 : p.peak ? 55 : 26; // 얼음의 두께

    ctx.save();
    const ice = ctx.createLinearGradient(0, top, 0, top + deep);
    ice.addColorStop(0, "#d8f1fb");
    ice.addColorStop(1, p.peak ? "#b4dff2" : "#6fb4d8");
    ctx.fillStyle = ice;
    ctx.beginPath();
    ctx.moveTo(p.left, top);
    ctx.lineTo(p.right, top);
    if(p.peak){ // 큰 섬 위에 솟은 언덕
        ctx.lineTo(p.right + 22, top + deep);
        ctx.lineTo(p.left - 22, top + deep);
    }else{ // 아래로 뾰족한 고드름
        const count = Math.round(width / 22);
        for(let i = 0; i <= count; i++){
            const x = p.right - width * i / count;
            const edge = Math.sin(Math.PI * i / count); // 가운데가 더 두껍게
            ctx.lineTo(x, top + 8 + edge * deep * 0.5);
            if(i < count) ctx.lineTo(x - width / count / 2, top + 14 + edge * deep * (i % 2 ? 1 : 0.75));
        }
    }
    ctx.closePath();
    ctx.fill();

    // 얼음에 비친 빛
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for(let x = p.left + 24; x < p.right - 14; x += 46){
        ctx.moveTo(x, top + 12);
        ctx.lineTo(x - 7, top + 12 + deep * 0.3);
    }
    ctx.stroke();

    // 위에 쌓인 눈
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(p.left - 5, top - 2, width + 10, 11, 6);
    ctx.fill();
    for(let x = p.left + 6; x < p.right; x += 19) drawCircle(x, top + 7, 6);
    ctx.restore();
}

function drawPine(x, y, size){
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = "#6b4f3a";
    ctx.fillRect(-3, -10, 6, 12);
    for(let i = 0; i < 3; i++){
        const bottom = -8 - i * 14;
        const half = 18 - i * 4;
        ctx.fillStyle = "#2f7d6b";
        ctx.beginPath();
        ctx.moveTo(-half, bottom);
        ctx.lineTo(half, bottom);
        ctx.lineTo(0, bottom - 24);
        ctx.fill();
        ctx.fillStyle = "#fff"; // 가지 끝의 눈
        ctx.beginPath();
        ctx.moveTo(-half * 0.42, bottom - 14);
        ctx.lineTo(half * 0.42, bottom - 14);
        ctx.lineTo(0, bottom - 24);
        ctx.fill();
    }
    ctx.restore();
}
