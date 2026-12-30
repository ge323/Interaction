// ===== 눈싸움 =====
const THROW_SPEED = 0.5; // 이보다 빠르게 휘두르며 놓으면 던지기
let handX = 0, handY = 0, handTime = 0; // 직전 마우스
let handVx = 0, handVy = 0;             // 마우스 속도 (1ms에 몇 px)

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
});

// 던지는 중이면 true, 그냥 놓는 거면 false
function tryThrow(ball, time){
    const isLifted = ball.y < groundY - ball.radius - 1;
    const isOver = balls.some(function(other){ // 쌓을 수 있는 눈덩이 위에 있나?
        return other !== ball && !other.fly && !other.holder && !isCovered(other)
            && Math.abs(ball.x - other.x) < other.radius && ball.y < other.y;
    });
    const limitSpeed = isOver ? THROW_SPEED * 3 : THROW_SPEED; // 쌓으려는 거면 웬만해선 안 던지기
    const isFast = Math.hypot(handVx, handVy) > limitSpeed && time - handTime < 80;
    if(!isLifted || !isFast) return false;

    const weight = Math.max(0.5, 1.1 - ball.radius / 100); // 클수록 덜 날아가기
    const limit = function(value){ return Math.max(-15, Math.min(15, value * 10 * weight)); };
    startFly(ball, limit(handVx), limit(handVy) - 2, me.id);

    if(room) room.send({ type: "broadcast", event: "throw", payload: {
        ball: packBall(ball), vx: ball.fly.vx, vy: ball.fly.vy, by: me.id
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
    startFly(ball, data.vx, data.vy, data.by);
}

// 날아가는 눈덩이 움직이기
function moveFlying(){
    for(const ball of [...balls]){
        const fly = ball.fly;
        if(!fly) continue;

        fly.age++;
        fly.vy += 0.35; // 중력
        ball.x += fly.vx;
        ball.y += fly.vy;
        ball.angle += fly.vx / ball.radius;

        if(ball.x < ball.radius || ball.x > canvas.width - ball.radius){ // 벽에 튕기기
            ball.x = Math.max(ball.radius, Math.min(canvas.width - ball.radius, ball.x));
            fly.vx *= -0.4;
        }

        // 내가 맞았나? (맞은 사람이 직접 판단해요)
        if(fly.by !== me.id && Math.hypot(ball.x - me.x, ball.y - (groundY - 32 + me.y)) < ball.radius + 20){
            const data = { ball: ball.id, who: me.id, dir: fly.vx < 0 ? -1 : 1, by: fly.by };
            room.send({ type: "broadcast", event: "hit", payload: data });
            removeSaved([ball.id]);
            showHit(data, me);
            continue;
        }

        // 눈사람에 맞았나? (던진 사람이 판단해요)
        if(fly.by === me.id && fly.age > 6){
            const hit = balls.find(function(other){
                return other !== ball && !other.fly && !other.holder && other !== held
                    && Math.hypot(ball.x - other.x, ball.y - other.y) < (ball.radius + other.radius) * 0.9;
            });
            if(hit){
                sendBreak(ball, hit);
                breakAll(ball, hit);
                continue;
            }
        }

        // 땅에 떨어지면 다시 굴릴 수 있는 눈덩이로
        if(ball.y >= groundY - ball.radius){
            ball.y = groundY - ball.radius;
            ball.fly = null;
            if(fly.by === me.id){
                sendMove(ball);
                saveStack(ball);
            }
        }
    }
}

// 맞은 장면 보여주기
function showHit(data, who){
    const ball = findBall(data.ball);
    if(ball) breakOne(ball, -data.dir);
    if(!who) return;
    who.hitTime = performance.now();
    who.vy = -4;               // 살짝 튀어 오르기
    who.knock = data.dir * 6;  // 뒤로 밀리기
}

function onHit(message){
    const data = message.payload;
    showHit(data, others[data.who]);
    if(data.by === me.id) removeSaved([data.ball]);
}
