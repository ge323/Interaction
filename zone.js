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
    if(zone === "arena") useKeys = true; // 결투장은 키보드로 움직이기
    sendMove(null);
    if(room) showPlayers();
}

// 키보드로 화면 끝까지 걸어가면 옆 동네로
function checkEdge(){
    if(!useKeys) return;
    const goRight = keys.ArrowRight || keys.KeyD;
    const goLeft = keys.ArrowLeft || keys.KeyA;
    if(!isArena() && goRight && me.x >= canvas.width - 16) changeZone("arena", 40);
    else if(isArena() && goLeft && me.x <= 16) changeZone("village", canvas.width - 40);
}

// 팻말을 눌러도 이동
function clickSign(mx, my){
    const x = isArena() ? 75 : canvas.width - 75;
    if(Math.abs(mx - x) > 62 || my < groundY - 92 || my > groundY - 48) return false;
    if(isArena()) changeZone("village", canvas.width - 140);
    else changeZone("arena", 140);
    return true;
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
}

// 동네를 옮길 때 화면을 부드럽게 바꾸고, 결투장 조작법 알려주기
function drawZoneIntro(){
    const passed = performance.now() - zoneTime;
    ctx.save();
    if(passed < 500){
        ctx.fillStyle = `rgba(255, 255, 255, ${1 - passed / 500})`;
        ctx.fillRect(0, -skyTop, canvas.width, canvas.height);
    }
    if(passed < 6000){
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
            ? "바닥 눈을 굴려 눈사람 만들기   스페이스 점프   C 앉기   숫자 1~5 행동   M 소리"
            : "← → 이동   스페이스 점프·오르기   ↓ 내려가기   내 캐릭터를 누르고 휘둘러 던지기   바닥 눈은 굴리기   C 앉기";
        ctx.font = "17px Jua, sans-serif";
        ctx.strokeText(help, canvas.width / 2, 92 - skyTop);
        ctx.fillText(help, canvas.width / 2, 92 - skyTop);
    }
    ctx.restore();
}
