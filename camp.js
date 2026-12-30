// ===== 모닥불과 앉기 =====
const FIRE_X = 150;     // 마을 모닥불의 위치
const logs = [62, 238]; // 통나무 의자의 가운데 위치
const seats = [];       // 앉을 수 있는 자리들

// 통나무 하나에 세 자리씩 만들기 (왼쪽, 가운데, 오른쪽)
// 통나무를 더 놓고 싶으면 위의 logs에 숫자만 더하면 돼요
for(const log of logs) seats.push(log - 30, log, log + 30);

// 누가 앉아 있는 자리인가? (그 사람의 id를 돌려주고, 비어 있으면 null)
// 화면 속 위치(x)는 천천히 따라가니까, 서버가 알려준 위치(goal)로 확인해요
function isTaken(seat){
    for(const id in others){
        const who = others[id];
        if(who.zone === me.zone && who.pose === "bench" && Math.abs(who.goal - seat) < 12) return id;
    }
    return null;
}

// 비어 있는 가장 가까운 자리 찾기
function findSeat(x){
    if(isArena()) return null;
    let best = null;
    for(const seat of seats){
        if(isTaken(seat) || Math.abs(seat - x) > 75) continue;
        if(best === null || Math.abs(seat - x) < Math.abs(best - x)) best = seat;
    }
    return best;
}

function sitDown(){
    if(held || clingBall || me.y !== me.floor) return; // 공중이거나 바쁘면 못 앉기
    const seat = findSeat(me.x);
    me.pose = seat === null ? "sit" : "bench"; // 의자가 가까우면 의자에, 아니면 바닥에
    me.seatX = seat === null ? me.x : seat;       // 여기로 부드럽게 옮겨 앉기
    if(seat === null && isTaken(me.x)) me.seatX = 315; // 의자가 꽉 찼으면 옆 바닥에 앉기
    if(seat !== null){
        me.dir = seat < FIRE_X ? 1 : -1; // 모닥불 쪽 보기
    }
    if(isArena() && me.floor < -200 && Math.abs(me.x - 168) < 60) me.dir = me.x < 168 ? 1 : -1; // 섬의 모닥불 보기
    if(!isArena() && Math.abs(me.x - FIRE_X) < 180) me.dir = me.x < FIRE_X ? 1 : -1; // 바닥에 앉아도 불 보기
    me.sitting = true;
    stopWalk();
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
    me.x += (me.seatX - me.x) * 0.2;
    applyGravity(me);
    if(isMoving || isHit || held || me.y !== me.floor) standUp();

    // 둘이 동시에 같은 자리에 앉았으면, 번호가 뒤인 사람이 옆으로 옮기기
    const rival = me.sitting && me.pose === "bench" ? isTaken(me.seatX) : null;
    if(rival && rival < me.id){
        standUp();
        sitDown(); // 빈자리가 있으면 의자에, 없으면 바닥에
    }
    return me.sitting;
}

// 통나무를 누르면 가서 앉기. 다른 곳을 누르면 일어나기
function clickBench(mx, my){
    const isLog = !isArena() && my > groundY - 60 && my < groundY + 8
        && logs.some(function(log){ return Math.abs(mx - log) < 52; });
    const onBall = balls.some(function(ball){ // 의자 앞에 눈덩이가 있으면 눈덩이 먼저
        return isVisible(ball) && Math.hypot(mx - ball.x, my - ball.y) <= ball.radius;
    });
    if(!isLog || onBall || held || clingBall){
        standUp();
        return false;
    }
    const seat = findSeat(mx);
    if(seat === null){
        showHint("자리가 다 찼어요. C를 누르면 바닥에 앉을 수 있어요");
        return true;
    }
    if(Math.abs(seat - me.x) < 20) sitDown();
    else walkTo(seat, 8, sitDown); // 걸어가서 앉기
    return true;
}

// ----- 그리기 (복붙용) -----
function drawCamp(){
    if(isArena()){
        drawFire(168, groundY - 220, 0.8); // 왼쪽 섬 꼭대기
        return;
    }
    for(let i = 10; i < 290; i++) snowHeight[i] *= 0.9; // 따뜻해서 눈이 녹아요
    for(const log of logs) drawLog(log);
    drawFire(FIRE_X, groundY + 4, 1);
}

function drawLog(x){
    ctx.save();
    ctx.translate(x, groundY + 4);
    ctx.fillStyle = "#7d5a3c";
    ctx.beginPath();
    ctx.roundRect(-50, -18, 100, 18, 9);
    ctx.fill();
    ctx.fillStyle = "#94704d";
    ctx.beginPath();
    ctx.roundRect(-48, -17, 92, 6, 3);
    ctx.fill();
    ctx.fillStyle = "#d9b98c"; // 잘린 면
    ctx.beginPath();
    ctx.ellipse(44, -9, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a9835a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(44, -9, 3, 5, 0, 0, Math.PI * 2);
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
