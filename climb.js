// ===== 눈사람에 매달리고 올라서기 (마을과 결투장 모두) =====
const STRONG = 20; // 반지름이 이 이상이면 사람 무게를 버텨요
let clingBall = null; // 지금 매달린 눈덩이
let clingLock = 0;    // 놓은 뒤 잠깐은 다시 안 매달리기

// 매달리거나 밟을 수 있는 상태의 눈덩이인가?
function isSteady(ball){
    return balls.includes(ball) && isVisible(ball) && !ball.ammo && !ball.fly && !ball.holder && ball !== held;
}

// 눈덩이 윗면의 높이 (땅이 0, 위로 갈수록 작아짐)
function getTop(ball){
    return Math.round(ball.y - ball.radius * 0.92 - groundY);
}

// 발밑에 있는 눈덩이 찾기
function findBallFloor(x, feet){
    let found = null;
    for(const ball of balls){
        if(!isSteady(ball) || isCovered(ball)) continue; // 맨 위 눈덩이만
        if(!isArena() && ball.radius < STRONG) continue; // 마을에서는 작은 눈덩이를 밟아 부수지 않게 통과
        if(Math.abs(x - ball.x) > ball.radius * 0.8 || feet > getTop(ball) + 1) continue;
        if(!found || getTop(ball) < getTop(found)) found = ball;
    }
    return found;
}

// 점프해서 눈사람 옆면에 닿으면 매달리기
function tryCling(){
    if(clingBall || held || me.y >= me.floor || performance.now() < clingLock) return;

    const bodyY = groundY - 40 + me.y;
    for(const ball of [...balls]){
        if(!isSteady(ball) || !(ball.below || isCovered(ball))) continue; // 2단 이상만
        const isNear = Math.hypot(me.x - ball.x, bodyY - ball.y) < ball.radius + 16;
        if(!isNear || me.y < getTop(ball) + 12) continue; // 이미 위쪽이면 올라서게 두기

        if(ball.radius < STRONG){
            if(!isArena()){ // 마을에서는 무너지는 대신 알려주기만
                showHint("눈덩이가 작아서 매달릴 수 없어요. 더 크게 굴려보세요");
                continue;
            }
            // 결투장에서는 무게를 못 버티고 무너짐
            const stack = getStack(ball);
            smashSnowman(stack[stack.length - 1], me.x < ball.x ? 1 : -1);
            return;
        }
        clingBall = ball;
        me.side = me.x < ball.x ? -1 : 1; // 어느 쪽에 매달렸나
        me.vy = 0;
        return;
    }
}

function letGo(){
    if(!clingBall) return;
    clingBall = null;
    clingLock = performance.now() + 400;
}

// 매달린 채 위로: 다음 눈덩이가 있으면 옮겨 잡고, 없으면 꼭대기에 올라서기
function climbUp(){
    const above = balls.find(function(other){ return other.below === clingBall; });
    if(!above){
        me.x = clingBall.x + me.side * clingBall.radius * 0.4;
        me.y = getTop(clingBall) - 14;
        me.vy = 0;
        letGo();
        return;
    }
    if(above.radius >= STRONG) clingBall = above;
    else if(!isArena()) showHint("위쪽 눈덩이가 작아서 더 올라갈 수 없어요");
    else{ // 위가 너무 작으면 무너짐
        const stack = getStack(clingBall);
        smashSnowman(stack[stack.length - 1], -me.side);
    }
}

// 매달려 있는 동안의 움직임. 매달려 있으면 true
function moveCling(){
    if(clingBall && !isSteady(clingBall)) letGo(); // 눈사람이 부서지면 떨어지기
    if(!clingBall) return false;

    me.x += (clingBall.x + me.side * (clingBall.radius + 5) - me.x) * 0.3;
    me.floor = Math.min(-8, Math.round(clingBall.y - groundY + 40)); // 몸을 눈덩이 높이에 맞추기
    me.y += (me.floor - me.y) * 0.3;
    me.vy = 0;
    me.dir = -me.side;
    me.step = 0;
    me.pose = held ? "lift" : "cling";
    return true;
}

// 작은 눈덩이 위에 올라서면 그 눈덩이만 부서짐
function checkWeakFloor(){
    if(!isArena() || me.y !== me.floor || me.floor === 0) return;
    const ball = findBallFloor(me.x, me.y);
    if(ball && getTop(ball) === me.floor && ball.radius < STRONG) smashSnowman(ball, me.dir, true);
}
