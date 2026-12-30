/* =====================================================
   walk.js : 누른 곳까지 걸어가기
   -----------------------------------------------------
   순간이동하지 않고 항상 걸어서(멀면 뛰어서) 가요.

   - 먼 곳을 누르면          : 거기까지 뛰어가요
   - 먼 곳을 누른 채 기다리면 : 도착해서 눈을 집어요
   - 가까운 곳을 누르면      : 바로 눈을 집어요
   ===================================================== */

const REACH = 110;        // 손이 닿는 거리
let walkGoal = null;      // 걸어갈 곳 (없으면 null)
let walkSpeed = 5;        // 5는 걷기, 10은 뛰기
let walkThen = null;      // 도착하면 할 일 (함수)
let isMouseDown = false;  // 마우스를 누르고 있나?
let isMouseInside = true; // 마우스가 거리 안에 있나?
let restMouseX = null;    // 동네를 옮긴 직후의 마우스 위치 (움직이기 전까지는 안 따라가요)

window.addEventListener("mousedown", function(){ isMouseDown = true; });
window.addEventListener("mouseup", function(){ isMouseDown = false; });

function walkTo(x, speed, then){
    walkGoal = x;
    walkSpeed = speed;
    walkThen = then || null;
}

function stopWalk(){
    walkGoal = null;
    walkThen = null;
}

// 지금 어디로 가야 하나? 우선순위: 방향키 → 누른 곳 → 마우스
function chooseGoal(){
    const left = keys.ArrowLeft || keys.KeyA;
    const right = keys.ArrowRight || keys.KeyD;
    if(useKeys && (left || right)){
        stopWalk(); // 방향키를 누르면 가던 길은 취소
        return { x: me.x + (right ? 50 : 0) - (left ? 50 : 0), speed: 5 };
    }
    if(walkGoal !== null) return { x: keepOnFloor(walkGoal), speed: walkSpeed };
    if(useKeys || (held && held.ammo)) return { x: me.x, speed: 5 }; // 던지려고 조준할 때는 제자리

    if(restMouseX !== null){ // 동네를 옮긴 직후
        if(Math.abs(mouseX - restMouseX) < 15) return { x: me.x, speed: 5 };
        restMouseX = null;
    }
    return { x: keepOnFloor(mouseX), speed: 5 };
}

// 얼음섬 위에서는 가장자리에서 멈추기 (마우스를 따라가다 떨어지지 않게)
function keepOnFloor(x){
    if(me.floor === 0) return x;
    if(!isArena() || clingBall) return walkGoal !== null ? x : me.x; // 눈사람 위에서는 누른 곳으로만 내려가기
    const under = platforms.find(function(p){
        return p.height === -me.floor && me.x > p.left - 6 && me.x < p.right + 6;
    });
    if(!under) return walkGoal !== null ? x : me.x; // 눈사람 머리 위에서는 제자리
    return Math.max(under.left + 8, Math.min(under.right - 8, x));
}

// 누른 곳에 도착했는지 확인하고, 도착했으면 다음 할 일 하기
function checkArrival(){
    if(walkGoal === null || Math.abs(keepOnFloor(walkGoal) - me.x) > 12) return;
    const then = walkThen;
    stopWalk();
    if(then) then();
}

// 거리를 눌렀을 때 (snow.js의 mousedown에서 불러요)
function pressStreet(mx, my, time){
    if(clingBall && Math.abs(mx - me.x) > REACH) letGo(); // 매달려 있다가 먼 곳을 누르면 손 놓고 가기
    if(Math.abs(mx - me.x) <= REACH){
        if(!isArena() && (clingBall || me.floor < 0)) return; // 마을에서 눈사람 위에 있을 땐 바닥 눈을 못 집기
        grabSnow(mx, my, time); // 손이 닿으면 바로 집기 (snow.js)
        return;
    }
    useKeys = false;
    walkTo(mx, 10, function(){
        // 도착했을 때 아직 누르고 있으면, 지금 마우스가 있는 곳의 눈을 집기
        if(isMouseDown) pressStreet(mouseX, mouseY, performance.now());
    });
}
