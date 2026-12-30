// ===== 눈덩이 함께 굴리기 =====
const brokenIds = new Set(); // 이미 부서진 눈덩이 번호
let gotWorld = false;        // 지금까지의 거리를 받았나?

function findBall(id){
    return balls.find(function(ball){ return ball.id === id; }) || null;
}

// 눈덩이를 보낼 수 있는 모양으로 바꾸기
function packBall(ball){
    return {
        id: ball.id,
        x: Math.round(ball.x),
        y: Math.round(ball.y),
        radius: Math.round(ball.radius * 10) / 10,
        below: ball.below ? ball.below.id : null, // 밑에 있는 눈덩이의 번호
        holder: ball === held ? me.id : ball.holder,
        ammo: Boolean(ball.ammo), // 던지기용 눈덩이인가?
        zone: ball.zone           // 어느 동네에 있나
    };
}

// 받은 눈덩이를 내 화면에 반영하기
function applyBall(data){
    if(brokenIds.has(data.id)) return;

    let ball = findBall(data.id);
    if(ball === held && ball) return; // 내가 잡고 있으면 무시

    if(!ball){ // 처음 보는 눈덩이면 만들기
        ball = createBall(data.x);
        ball.id = data.id;
        ball.y = data.y;
        ball.radius = data.radius;
        balls.push(ball);
    }
    ball.goal = { x: data.x, y: data.y, radius: data.radius };
    ball.ammo = Boolean(data.ammo);
    ball.zone = data.zone || "village";
    ball.holder = data.holder;
    ball.below = findBall(data.below);
}

// 다른 사람의 눈덩이를 부드럽게 움직이기
function moveBalls(){
    for(const ball of balls){
        if(!ball.goal || ball === held) continue;

        const beforeX = ball.x;
        ball.x += (ball.goal.x - ball.x) * 0.15;
        ball.y += (ball.goal.y - ball.y) * 0.15;
        ball.radius += (ball.goal.radius - ball.radius) * 0.15;

        // 땅에서 구르면 돌리고, 지나간 자리의 눈 치우기
        if(ball.holder && ball.y >= groundY - ball.radius - 4){
            ball.angle += (ball.x - beforeX) / ball.radius;
            const start = Math.max(0, Math.floor(Math.min(beforeX, ball.x)));
            const end = Math.min(canvas.width - 1, Math.floor(Math.max(beforeX, ball.x)));
            for(let i = start; i <= end && isVisible(ball); i++) snowHeight[i] = 0;
        }
    }
}

// ----- 부수기 -----
function sendBreak(ball, hit){
    if(!room) return;
    room.send({ type: "broadcast", event: "break", payload: { ball: packBall(ball), hit: hit.id } });

    // 부서질 눈덩이를 저장 목록에서도 지우기
    const parts = [ball, ...getStack(hit)];
    removeSaved(parts.map(function(part){ return part.id; }));
}

function onBreak(message){
    const data = message.payload;
    applyBall(data.ball);
    const ball = findBall(data.ball.id);
    const hit = findBall(data.hit);
    if(!ball || !hit) return;

    ball.x = data.ball.x;
    ball.y = data.ball.y;
    breakAll(ball, hit);
}

// ----- 숫자 6: 눈사람 흔들기 -----
let lastShake = -9999; // 마지막으로 흔든 시각

// 매달린 눈사람, 또는 바로 옆에 있는 눈사람을 흔들기
function shakeSnowman(){
    if(performance.now() - lastShake < 400) return; // 연타로 한 번에 부서지지 않게

    let base = null;
    if(clingBall) base = getStack(clingBall).pop(); // 목록의 마지막이 맨 아래 눈덩이
    else base = balls.find(function(ball){
        return isSteady(ball) && !ball.below && isCovered(ball) // 2단 이상 눈사람의 맨 아래
            && Math.abs(ball.x - me.x) < ball.radius + 35;
    });
    if(!base){
        showHint("눈사람 옆에서 흔들 수 있어요");
        return;
    }
    lastShake = performance.now();
    sendAct({ type: "bump", ball: base.id, side: me.x < base.x ? 1 : -1 });
}

// 높이 쌓을수록 여러 번 흔들어야 부서져요. 잠시 쉬면 눈사람이 다시 튼튼해져요
const BUMP_REST = 10000; // 10초 동안 안 흔들면 처음부터 다시

// 몇 번 흔들어야 부서지나? 2단은 2번, 3단은 3번... 최대 5번
// 맨 아래 눈덩이가 아주 크면 한 번 더 버텨요
function getToughness(base){
    const height = Math.min(5, getStack(base).length);
    return base.radius >= 40 ? height + 1 : height;
}

function bumpSnowman(who, data){
    const base = findBall(data.ball);
    if(!base) return;
    const side = data.side < 0 ? -1 : 1;
    const now = performance.now();

    if(now - (base.bumpTime || 0) > BUMP_REST) base.hitCount = 0; // 쉬는 동안 회복
    base.hitCount = (base.hitCount || 0) + 1; // 부딪힌 횟수
    base.bumpTime = now;

    const left = getToughness(base) - base.hitCount; // 앞으로 몇 번 더?
    if(left <= 0){
        if(who === me) smashSnowman(base, side); // 마지막에 흔든 사람이 모두에게 알리기
        return;
    }

    // 흔들리면서 눈가루 떨어뜨리기
    const stack = getStack(base);
    for(const part of stack){
        part.shakeTime = now;
        if(!isVisible(part)) continue;
        for(let i = 0; i < 4; i++){
            pieces.push({
                x: part.x + (Math.random() - 0.5) * part.radius * 2,
                y: part.y,
                vx: (Math.random() - 0.5) * 2,
                vy: -Math.random() * 2,
                size: 1 + Math.random() * 1.5
            });
        }
    }

    // 눈사람이 직접 말하기 (snow.js의 말풍선)
    talker = stack[0];
    talkText = left === 1 ? "한 번만 더 하면 무너져!" : bumpLines[Math.floor(Math.random() * bumpLines.length)];
    talkTime = now;
}

const bumpLines = ["으앗, 흔들려!", "깜짝이야!", "살살 해줘~", "나 아직 튼튼해!", "간지러워!"];

// 부딪힌 뒤 0.6초 동안 좌우로 흔들리는 거리. 점점 잦아들어요
function getShake(ball){
    const age = performance.now() - ball.shakeTime;
    if(!(age < 600)) return 0;
    return Math.sin(age / 35) * 5 * (1 - age / 600);
}

// ----- 눈사람 부수기 -----
// onlyOne이 true면 그 눈덩이 하나만 부수기
function smashSnowman(base, side, onlyOne){
    const parts = onlyOne ? [base] : getStack(base);
    if(room) room.send({ type: "broadcast", event: "smash", payload: { id: base.id, side: side, onlyOne: Boolean(onlyOne) } });
    removeSaved(parts.map(function(part){ return part.id; }));
    showSmash(base, side, onlyOne);
}

function showSmash(base, side, onlyOne){
    const parts = onlyOne ? [base] : getStack(base);
    for(const part of parts) breakOne(part, side);
    if(!balls.includes(held)) held = null;
    if(!isVisible(base)) return;
    shockTime = performance.now();
    speak(shockLines);
}

function onSmash(message){
    const data = message.payload;
    const base = findBall(data.id);
    if(base) showSmash(base, data.side < 0 ? -1 : 1, data.onlyOne);
}

// ----- 늦게 들어온 사람에게 거리 보여주기 -----
function askWorld(turn){
    if(gotWorld || turn > 3) return;
    room.send({ type: "broadcast", event: "hello", payload: { id: me.id, turn: turn } });
    setTimeout(function(){ askWorld(turn + 1); }, 1500); // 답이 없으면 다시 묻기
}

// 누가 들어오면 한 명만 대표로 대답하기
function onHello(message){
    const data = message.payload;
    const ids = [me.id, ...Object.keys(others)].filter(function(id){ return id !== data.id; }).sort();
    if(ids[data.turn % ids.length] !== me.id) return;

    const snow = [];
    const village = isArena() ? savedSnow.village : snowHeight; // 새로 온 사람은 마을에서 시작
    for(let i = 0; i < village.length; i += 10) snow.push(Math.round(village[i]));

    room.send({ type: "broadcast", event: "world", payload: {
        to: data.id, balls: balls.map(packBall), snow: snow
    } });
}

function onWorld(message){
    const data = message.payload;
    if(data.to !== me.id || gotWorld) return;
    gotWorld = true;

    for(const item of data.balls) applyBall(item);
    for(const item of data.balls){ // 모두 만든 다음 위아래를 연결
        const ball = findBall(item.id);
        if(ball) ball.below = findBall(item.below);
    }
    for(let i = 0; i < snowHeight.length; i++) snowHeight[i] = data.snow[Math.floor(i / 10)] || 0;
}

// 눈덩이를 잡은 채 나간 사람이 있으면 내려놓기
function dropBalls(id){
    for(const ball of [...balls]){
        if(ball.holder !== id) continue;
        ball.holder = null;
        if(ball.ammo){ // 결투장 눈덩이는 그냥 없애기
            balls.splice(balls.indexOf(ball), 1);
            continue;
        }
        ball.goal = { x: ball.x, y: groundY - ball.radius, radius: ball.radius };
    }
}
