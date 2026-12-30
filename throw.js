// ===== 눈싸움 =====
// 규칙: 들어 올린 눈덩이를 놓으면 항상 날아가요. 세게 휘두를수록 멀리!
const recent = [];        // 최근 마우스 움직임
let handX = 0, handY = 0, handTime = 0;
let handVx = 0, handVy = 0; // 마우스 속도 (1ms에 몇 px)

window.addEventListener("mousemove", function(event){
    if(!held || event.target !== canvas) return;
    const mouse = toWorld(event);
    const time = Math.max(1, event.timeStamp - handTime);
    if(time < 200){ // 최근 움직임을 섞어서 부드럽게
        handVx = handVx * 0.5 + (mouse.x - handX) / time * 0.5;
        handVy = handVy * 0.5 + (mouse.y - handY) / time * 0.5;
    }else{
        handVx = 0;
        handVy = 0;
    }
    handX = mouse.x;
    handY = mouse.y;
    handTime = event.timeStamp;
    recent.push({ vx: handVx, vy: handVy, time: handTime });
    if(recent.length > 30) recent.shift();
});

// 놓기 직전 0.15초 동안 가장 빨랐던 순간 찾기
function getHandSpeed(now){
    let best = { vx: 0, vy: 0, speed: 0 };
    for(const item of recent){
        const speed = Math.hypot(item.vx, item.vy);
        if(now - item.time < 150 && speed > best.speed) best = { vx: item.vx, vy: item.vy, speed: speed };
    }
    recent.length = 0;
    return best;
}

// 날렸으면 true, 쌓거나 땅에 놓는 거면 false
function tryThrow(ball, time){
    const hand = getHandSpeed(time);
    if(!ball.ammo && ball.y >= groundY - ball.radius - 1) return false; // 들지 않았으면 그냥 놓기

    const isOver = !ball.ammo && balls.some(function(other){ // 쌓을 수 있는 눈덩이 위에 있나?
        return other !== ball && isVisible(other) && !other.ammo && !other.fly && !other.holder && !isCovered(other)
            && Math.abs(ball.x - other.x) < other.radius && ball.y < other.y;
    });
    if(isOver && hand.speed < 1.5) return false; // 쌓기

    const weight = Math.max(0.5, 1.1 - ball.radius / 100); // 클수록 덜 날아가기
    const limit = function(value){ return Math.max(-15, Math.min(15, value * 10 * weight)); };
    startFly(ball, limit(hand.vx), limit(hand.vy) - Math.min(2, hand.speed * 3), me.id);

    if(room) room.send({ type: "broadcast", event: "throw", payload: {
        ball: packBall(ball), vx: ball.fly.vx, vy: ball.fly.vy, by: me.id, ammo: ball.ammo
    } });
    return true;
}

function startFly(ball, vx, vy, by){
    ball.fly = { vx: vx, vy: vy, by: by, age: 0 }; // by: 던진 사람
    ball.goal = null;
    ball.holder = null;
    ball.below = null;
}

function onThrow(message){
    const data = message.payload;
    applyBall(data.ball);
    const ball = findBall(data.ball.id);
    if(!ball) return;
    ball.x = data.ball.x;
    ball.y = data.ball.y;
    ball.ammo = data.ammo;
    startFly(ball, data.vx, data.vy, data.by);
}

// 날아가는 눈덩이 움직이기
function moveFlying(){
    for(const ball of [...balls]){
        const fly = ball.fly;
        if(!fly) continue;

        const beforeY = ball.y;
        fly.age++;
        fly.vy += 0.35; // 중력
        ball.x += fly.vx;
        ball.y += fly.vy;
        ball.angle += fly.vx / ball.radius;

        if(ball.x < ball.radius || ball.x > canvas.width - ball.radius){ // 벽에 튕기기
            ball.x = Math.max(ball.radius, Math.min(canvas.width - ball.radius, ball.x));
            fly.vx *= -0.4;
        }

        if(fly.by === me.id && checkHit(ball)) continue; // 맞았는지는 던진 사람이 판단

        // 섬에 부딪히거나, 섬에서 만든 눈덩이가 땅에 떨어지면 부서지기
        const isDown = ball.y >= groundY - ball.radius;
        const isBlocked = ball.zone === "arena" && hitsPlatform(ball, beforeY);
        const isShielded = ball.ammo && fly.age > 6 && balls.some(function(other){ // 눈사람이 막아줌
            return other !== ball && other.zone === ball.zone && !other.ammo && !other.fly
                && Math.hypot(ball.x - other.x, ball.y - other.y) < ball.radius + other.radius;
        });
        if(isBlocked || isShielded || (ball.ammo && isDown)){
            breakOne(ball, fly.vx < 0 ? 1 : -1);
            if(fly.by === me.id) removeSaved([ball.id]);
            continue;
        }

        // 땅에 떨어지면 다시 굴릴 수 있는 눈덩이로
        if(isDown){
            ball.y = groundY - ball.radius;
            ball.fly = null;
            if(fly.by === me.id){
                sendMove(ball);
                saveStack(ball);
            }
        }
    }
}

// 눈덩이가 캐릭터의 발끝부터 머리까지 어디든 닿았나?
function isTouchingPlayer(ball, who){
    const feet = groundY - 10 + who.y;
    const head = groundY - 60 + who.y;
    const nearY = Math.max(head, Math.min(feet, ball.y)); // 몸에서 가장 가까운 높이
    return Math.hypot(ball.x - who.x, ball.y - nearY) < ball.radius + 16;
}

// 내가 던진 눈덩이가 무언가에 맞았나?
function checkHit(ball){
    const fly = ball.fly;

    for(const id in others){
        if(others[id].goal === null || others[id].zone !== me.zone || !isTouchingPlayer(ball, others[id])) continue;
        const data = { ball: ball.id, who: id, dir: fly.vx < 0 ? -1 : 1, by: me.id };
        room.send({ type: "broadcast", event: "hit", payload: data });
        removeSaved([ball.id]);
        showHit(data);
        return true;
    }

    if(ball.ammo || fly.age <= 6 || Math.abs(fly.vx) < 4) return false; // 살살 놓은 건 눈사람을 안 부숨
    const hit = balls.find(function(other){
        return other !== ball && other !== held && other.zone === ball.zone && !other.ammo && !other.fly && !other.holder
            && Math.hypot(ball.x - other.x, ball.y - other.y) < (ball.radius + other.radius) * 0.9;
    });
    if(!hit) return false;
    sendBreak(ball, hit);
    breakAll(ball, hit);
    return true;
}

// 맞은 장면 보여주기
function showHit(data){
    const ball = findBall(data.ball);
    if(ball) breakOne(ball, -data.dir);

    const thrower = data.by === me.id ? me : others[data.by];
    if(thrower) thrower.happyTime = performance.now(); // 맞힌 사람은 신나게 웃기

    const who = data.who === me.id ? me : others[data.who];
    if(!who) return;
    who.hitTime = performance.now();
    if(who === me) letGo(); // 매달려 있었으면 떨어지기
    who.vy = -4;               // 살짝 튀어 오르기
    who.knock = data.dir * 6;  // 뒤로 밀리기
}

function onHit(message){
    showHit(message.payload);
}
