// ===== 동네 이동하기 =====
// me.zone: "village"(눈사람 마을) 또는 "arena"(얼음섬 결투장)
let zoneTime = -9999; // 동네를 옮긴 시각

function isArena(){
    return me.zone === "arena";
}

// 지금 내가 있는 동네의 눈덩이인가?
function isVisible(ball){
    return ball.zone === me.zone;
}

// 동네마다 쌓인 눈을 따로 기억하기
const savedSnow = { village: null, arena: null };

function swapSnow(zone){
    savedSnow[me.zone] = [...snowHeight];
    const next = savedSnow[zone];
    for(let i = 0; i < snowHeight.length; i++) snowHeight[i] = next ? next[i] : 12;
}

function changeZone(zone, x){
    if(held) return; // 눈덩이를 든 채로는 이동 불가
    startSlide(zone === "arena" ? 1 : -1); // 지금 화면을 찍어두고 옆으로 밀기 시작
    letGo();
    standUp();
    swapSnow(zone);
    me.zone = zone;
    me.x = x;
    me.y = 0;
    me.vy = 0;
    me.floor = 0;
    me.knock = 0;
    pieces.length = 0;
    zoneTime = performance.now();
    restMouseX = mouseX; // 마우스를 움직이기 전까지는 마우스를 따라가지 않기 (walk.js)
    sendMove(null);
    if(room) showPlayers();
    draw(); // 새 동네를 바로 옆에 이어 그려서, 바뀌는 순간 깜빡이지 않게
}

// ----- 화면 끝까지 걸어가면 옆 동네로 -----
let edgeTime = 0; // 화면 끝에 도착한 시각

function checkEdge(){
    const width = canvas.width;
    const isAtEdge = isArena() ? me.x <= 32 : me.x >= width - 32;
    if(!isAtEdge || isSliding()){
        edgeTime = 0;
        return;
    }

    // 정말 넘어가려는 건가?
    const byKey = useKeys && (isArena() ? keys.ArrowLeft || keys.KeyA : keys.ArrowRight || keys.KeyD);
    const byWalk = walkGoal !== null && (isArena() ? walkGoal < 0 : walkGoal > width);
    const byMouse = !useKeys && isMouseInside && walkGoal === null && restMouseX === null
        && (isArena() ? mouseX < 30 : mouseX > width - 30);
    if(!byKey && !byWalk && !byMouse){
        edgeTime = 0;
        return;
    }
    if(held){
        if(byKey) showHint("눈덩이를 내려놓으면 옆 동네로 갈 수 있어요");
        return;
    }

    // 마우스로는 실수로 넘어가지 않게 0.4초 머물러야 이동
    if(!edgeTime) edgeTime = performance.now();
    if(byMouse && performance.now() - edgeTime < 400) return;
    edgeTime = 0;

    // 두 동네가 나란히 붙어 있는 것처럼, 바로 옆 화면 바깥에서 걸어 들어오기
    if(isArena()){
        changeZone("village", width + 16);
        walkTo(width - 70, 5);
    }else{
        changeZone("arena", -16);
        walkTo(70, 5);
    }
}

// 팻말을 누르면 화면 끝까지 걸어가기 (순간이동하지 않아요)
function clickSign(mx, my){
    const x = isArena() ? 75 : canvas.width - 75;
    if(Math.abs(mx - x) > 62 || my < groundY - 92 || my > groundY - 48) return false;
    standUp();
    walkTo(isArena() ? -40 : canvas.width + 40, 8);
    return true;
}

// ----- 옆으로 이어지는 화면 -----
// 떠나는 동네를 사진으로 찍어두고, 새 동네와 나란히 붙여서 함께 밀어요
const SLIDE_TIME = 1100;
const oldScene = document.createElement("canvas"); // 떠나는 동네의 사진
let slideStart = -9999;
let slideDir = 1; // 1: 오른쪽 동네로, -1: 왼쪽 동네로
let slideX = 0;   // 이번 화면에서 밀린 거리 (두 그림이 같은 값을 써야 틈이 안 생겨요)

function isSliding(){
    return performance.now() - slideStart < SLIDE_TIME;
}

function startSlide(dir){
    // 나를 뺀 화면을 그려서 찍기 (나는 새 화면에서 계속 걸어요)
    draw();
    for(const id in others){
        if(others[id].goal !== null && others[id].zone === me.zone) drawPlayer(others[id], others[id].name);
    }
    oldScene.width = canvas.width;
    oldScene.height = canvas.height;
    oldScene.getContext("2d").drawImage(canvas, 0, 0);
    slideDir = dir;
    slideStart = performance.now();
}

// 새 동네를 얼마나 옆에 그릴지. 한 화면만큼 떨어진 곳에서 0까지 다가와요
function getSlideX(){
    slideX = 0;
    if(!isSliding()) return slideX;
    const move = (performance.now() - slideStart) / SLIDE_TIME;             // 0 → 1
    const ease = move < 0.5 ? 2 * move * move : 1 - 2 * (1 - move) ** 2;    // 천천히 시작해서 천천히 멈추기
    slideX = Math.round(slideDir * canvas.width * (1 - ease));
    return slideX;
}

// 떠나는 동네의 사진을 새 동네 바로 옆에 붙여 그리기
function drawSlide(){
    if(slideX === 0) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(oldScene, slideX - slideDir * canvas.width, 0);
}

// ----- 그리기 (복붙용) -----
function drawSign(){
    const x = isArena() ? 75 : canvas.width - 75;
    const dir = isArena() ? -1 : 1;
    const top = groundY - 92;

    ctx.save();
    ctx.fillStyle = "#7a5a3c";
    ctx.fillRect(x - 5, top + 20, 10, 78);

    ctx.translate(x, top);
    ctx.fillStyle = "#a87b51";
    ctx.beginPath();
    ctx.moveTo(-56 * dir, 0);
    ctx.lineTo(46 * dir, 0);
    ctx.lineTo(64 * dir, 21);
    ctx.lineTo(46 * dir, 42);
    ctx.lineTo(-56 * dir, 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff"; // 팻말 위의 눈
    ctx.beginPath();
    ctx.roundRect(isArena() ? -48 : -58, -5, 106, 9, 5);
    ctx.fill();

    ctx.fillStyle = "#fff6e5";
    ctx.font = "15px Jua, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isArena() ? "← 눈사람 마을" : "눈싸움 하러 →", -3 * dir, 24);
    ctx.restore();
}

// 결투장의 밤하늘과 오로라
function drawArenaSky(){
    const sky = ctx.createLinearGradient(0, -skyTop, 0, groundY);
    sky.addColorStop(0, "#1b2a49");
    sky.addColorStop(1, "#2d4f7c");
    ctx.fillStyle = sky;
    ctx.fillRect(0, -skyTop, canvas.width, canvas.height);

    const time = performance.now() / 2500;
    const colors = ["rgba(110, 231, 190, 0.13)", "rgba(150, 160, 255, 0.13)"];
    for(let k = 0; k < 2; k++){
        ctx.fillStyle = colors[k];
        for(let layer = 0; layer < 3; layer++){ // 겹쳐서 부드럽게
            ctx.beginPath();
            for(let x = 0; x <= canvas.width; x += 30){
                ctx.lineTo(x, 70 + k * 45 + layer * 12 + Math.sin(x / 170 + time + k * 2) * 28);
            }
            for(let x = canvas.width; x >= 0; x -= 30){
                ctx.lineTo(x, 175 + k * 40 - layer * 18 + Math.sin(x / 210 + time * 1.3 + k) * 30);
            }
            ctx.fill();
        }
    }

    // 마을과 이어지는 왼쪽 끝은 마을 하늘색으로 자연스럽게 섞기
    const blend = ctx.createLinearGradient(0, 0, 350, 0);
    blend.addColorStop(0, "rgba(27, 42, 73, 1)");
    blend.addColorStop(1, "rgba(27, 42, 73, 0)");
    ctx.fillStyle = blend;
    ctx.fillRect(0, -skyTop, 350, canvas.height);
}

// 동네 이름과 조작법 알려주기
function drawZoneIntro(){
    const passed = performance.now() - zoneTime;
    ctx.save();
    if(passed > 900 && passed < 7000){ // 화면이 다 이어진 다음 서서히 나타나기
        ctx.globalAlpha = Math.min(1, (passed - 900) / 500, (7000 - passed) / 700);
        ctx.textAlign = "center";
        ctx.lineJoin = "round";
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#1b2a49";
        ctx.fillStyle = "#fff";
        ctx.font = "34px Jua, sans-serif";
        const title = isArena() ? "얼음섬 결투장" : "눈사람 마을";
        ctx.strokeText(title, canvas.width / 2, 60 - skyTop);
        ctx.fillText(title, canvas.width / 2, 60 - skyTop);
        const help = !isArena()
            ? "바닥 눈을 굴려 눈사람 만들기   스페이스 점프 (눈사람 옆에서 매달리기)   C 앉기   숫자 1~7 행동   M 소리"
            : "마우스나 ← → 이동   스페이스 점프 (눈사람 옆에서 매달리기)   ↓ 내려가기   내 캐릭터를 누르고 휘둘러 던지기   바닥 눈은 굴리기   C 앉기";
        ctx.font = "17px Jua, sans-serif";
        ctx.strokeText(help, canvas.width / 2, 92 - skyTop);
        ctx.fillText(help, canvas.width / 2, 92 - skyTop);
    }
    ctx.restore();
}
