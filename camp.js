// ===== 모닥불과 앉기 =====
const FIRE_X = 135;                 // 마을 모닥불의 위치
const seats = [48, 78, 192, 222];   // 통나무 의자의 자리 (한 개에 두 명)

// 비어 있는 가장 가까운 자리 찾기
function findSeat(x){
    if(isArena()) return null;
    let best = null;
    for(const seat of seats){
        const isTaken = Object.values(others).some(function(who){
            return who.zone === me.zone && who.pose === "bench" && Math.abs(who.x - seat) < 12;
        });
        if(isTaken || Math.abs(seat - x) > 40) continue;
        if(best === null || Math.abs(seat - x) < Math.abs(best - x)) best = seat;
    }
    return best;
}

function sitDown(){
    if(held || clingBall || me.y !== me.floor) return; // 공중이거나 바쁘면 못 앉기
    const seat = findSeat(me.x);
    me.pose = seat === null ? "sit" : "bench"; // 의자가 가까우면 의자에, 아니면 바닥에
    if(seat !== null){
        me.x = seat;
        me.dir = seat < FIRE_X ? 1 : -1; // 모닥불 쪽 보기
    }
    if(isArena() && me.floor < -200 && Math.abs(me.x - 168) < 60) me.dir = me.x < 168 ? 1 : -1; // 섬의 모닥불 보기
    me.sitting = true;
    me.step = 0;
}

function standUp(){
    me.sitting = false;
}

// 앉아 있는 동안의 움직임. 계속 앉아 있으면 true
function staySitting(){
    if(!me.sitting) return false;
    const isMoving = useKeys && (keys.ArrowLeft || keys.ArrowRight || keys.KeyA || keys.KeyD);
    const isHit = performance.now() - me.hitTime < 200;
    applyGravity(me);
    if(isMoving || isHit || held || me.y !== me.floor) standUp();
    return me.sitting;
}

// 통나무를 누르면 가서 앉기. 다른 곳을 누르면 일어나기
function clickBench(mx, my){
    const isLog = !isArena() && my > groundY - 60 && my < groundY + 8
        && (Math.abs(mx - 63) < 38 || Math.abs(mx - 207) < 38);
    const onBall = balls.some(function(ball){ // 의자 앞에 눈덩이가 있으면 눈덩이 먼저
        return isVisible(ball) && Math.hypot(mx - ball.x, my - ball.y) <= ball.radius;
    });
    if(!isLog || onBall || held || clingBall){
        standUp();
        return false;
    }
    const seat = findSeat(mx);
    if(seat === null) return false;
    me.x = seat;
    sitDown();
    return true;
}

// ----- 그리기 (복붙용) -----
function drawCamp(){
    if(isArena()){
        drawFire(168, groundY - 220, 0.8); // 왼쪽 섬 꼭대기
        return;
    }
    for(let i = 45; i < 225; i++) snowHeight[i] *= 0.9; // 따뜻해서 눈이 녹아요
    drawLog(63);
    drawLog(207);
    drawFire(FIRE_X, groundY + 4, 1);
}

function drawLog(x){
    ctx.save();
    ctx.translate(x, groundY + 4);
    ctx.fillStyle = "#7d5a3c";
    ctx.beginPath();
    ctx.roundRect(-34, -18, 68, 18, 9);
    ctx.fill();
    ctx.fillStyle = "#94704d";
    ctx.beginPath();
    ctx.roundRect(-32, -17, 60, 6, 3);
    ctx.fill();
    ctx.fillStyle = "#d9b98c"; // 잘린 면
    ctx.beginPath();
    ctx.ellipse(28, -9, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a9835a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(28, -9, 3, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

function drawFire(x, y, size){
    const time = performance.now() / 130;
    const flicker = Math.sin(time) * 0.06 + Math.sin(time * 1.7) * 0.05;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);

    // 주변을 밝히는 빛
    const glow = ctx.createRadialGradient(0, -20, 5, 0, -20, 130);
    glow.addColorStop(0, `rgba(255, 180, 90, ${0.42 + flicker})`);
    glow.addColorStop(1, "rgba(255, 160, 70, 0)");
    ctx.fillStyle = glow;
    drawCircle(0, -20, 130);

    // 장작
    ctx.strokeStyle = "#6b4a30";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-20, -4); ctx.lineTo(16, -12);
    ctx.moveTo(20, -4); ctx.lineTo(-16, -12);
    ctx.stroke();

    // 불꽃: 바깥부터 안쪽 순서로
    const flames = [["#ff7b3d", 17, 50], ["#ffb03d", 12, 36], ["#ffe48a", 7, 21]];
    for(let i = 0; i < flames.length; i++){
        const [color, half, tall] = flames[i];
        const top = -8 - tall * (1 + flicker * 1.5);
        const sway = Math.sin(time * 0.8 + i) * 4;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.bezierCurveTo(-half * 1.7, -8, -half, top * 0.55, sway, top);
        ctx.bezierCurveTo(half, top * 0.55, half * 1.7, -8, 0, -5);
        ctx.fill();
    }

    // 날아오르는 불씨
    for(let i = 0; i < 4; i++){
        const rise = (time / 14 + i / 4) % 1;
        ctx.fillStyle = `rgba(255, 200, 110, ${1 - rise})`;
        drawCircle(Math.sin(time / 4 + i * 2) * 12, -45 - rise * 50, 1.8);
    }
    ctx.restore();
}
