// ===== 내 캐릭터와 다른 사람들 =====
const me = {
    id: Math.random().toString(36).slice(2), // 나를 구별하는 번호
    colors: { hat: "#e85d5d", face: "#ffe0c7", scarf: "#ffd166", coat: "#4d8fd6", boots: "#5b4636" },
    x: 600, dir: 1, pose: "walk", step: 0,
    chat: "", chatTime: -9999, seed: Math.random(),
    ballX: 600,
    zone: "village", // 지금 있는 동네
    floor: 0, side: -1, // 밟고 있는 바닥의 높이, 매달린 쪽
    y: 0, vy: 0, jumps: 0, // 점프 높이, 속도, 점프한 횟수
    hitTime: -9999, knock: 0 // 눈에 맞은 시각, 밀리는 속도
};
const others = {}; // 다른 사람들 (번호: 캐릭터)

// ----- 캐릭터 그리기 (복붙용) -----
// c: 붓, x·y: 발 위치, scale: 크기
function drawCharacter(c, who, x, y, scale){
    const col = who.colors;
    const swing = Math.sin(who.step) * 5; // 걸을 때 다리 흔들기
    const pose = who.y < who.floor - 1 ? "lift" : who.pose; // 공중에서는 팔 들기

    // 들고 있는 눈덩이가 클수록 0 → 1로 힘들어짐
    const load = who.load || 0;
    const strain = pose === "lift" ? Math.max(0, Math.min(1, (load - 18) / 22)) : 0;
    const isHeavy = strain > 0.4;
    const shake = Math.sin(performance.now() / 25) * strain; // 부들부들

    c.save();
    c.translate(x + shake, y);
    c.scale(scale * who.dir, scale); // dir이 -1이면 왼쪽 보기
    c.lineCap = "round";

    const isSitting = pose === "sit" || pose === "bench";
    if(isSitting){ // 앉은 다리와 신발
        const hip = pose === "bench" ? -19 : -5;
        c.strokeStyle = "#3b4a6b";
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(-2, hip);
        c.lineTo(11, hip);
        if(pose === "bench") c.lineTo(12, -8);
        c.stroke();
        c.fillStyle = col.boots;
        c.beginPath();
        c.roundRect(pose === "bench" ? 7 : 10, -11, 12, 11, 4);
        c.fill();
        c.translate(0, pose === "bench" ? -7 : 7);
    }else{
        // 신발
        c.fillStyle = col.boots;
        c.beginPath();
        c.roundRect(-10 + swing - strain * 5, -10, 11, 10, 4); // 무거우면 다리 벌리기
        c.roundRect(0 - swing + strain * 5, -10, 11, 10, 4);
        c.fill();

        c.translate(0, strain * 6); // 무거우면 무릎 굽히기
    }

    // 옷
    c.fillStyle = col.coat;
    c.beginPath();
    c.roundRect(-13, -38, 26, 31, 10);
    c.fill();

    // 팔 (밀기, 들기, 걷기)
    c.strokeStyle = "rgba(0, 0, 0, 0.25)";
    for(const width of [9, 7]){ // 어두운 테두리 다음에 옷 색
        c.lineWidth = width;
        c.beginPath();
        if(load >= 18 && pose === "lift"){ // 두 팔로 들기
            c.moveTo(-8, -30); c.lineTo(-20, -44); c.lineTo(-16, -68);
            c.moveTo(8, -30); c.lineTo(20, -44); c.lineTo(16, -68);
            c.stroke();
            c.strokeStyle = col.coat;
            continue;
        }
        c.moveTo(1, -29);
        if(isWaving(who)){ // 손 흔들기: 팔꿈치는 그대로, 손만 좌우로
            c.lineTo(20, -36);
            c.lineTo(23 + Math.sin(performance.now() / 90) * 7, -57);
        }
        else if(who.roastStart || (hasCocoa(who) && !load)) c.lineTo(14, -31);        // 물건 들기
        else if(pose === "push") c.lineTo(17, -31);
        else if(pose === "cling") c.lineTo(18, -45); // 매달리기
        else if(pose === "lift"){ c.lineTo(19, -43); c.lineTo(16, -67); } // 한 팔로 들기
        else c.lineTo(4 - swing * 0.8, -17);
        c.stroke();
        c.strokeStyle = col.coat;
    }

    // 얼굴
    c.fillStyle = col.face;
    c.beginPath();
    c.arc(0, -50, 14, 0, Math.PI * 2);
    c.fill();
    const isHit = performance.now() - who.hitTime < 2000;
    drawFace(c, isHit || isHeavy ? "squeeze" : who.mood || "smile", who.seed); // 표정 (face.js)

    // 목도리
    c.fillStyle = col.scarf;
    c.beginPath();
    c.roundRect(-12, -40, 24, 7, 3.5);
    c.roundRect(-11, -37, 7, 15, 3);
    c.fill();

    // 모자
    c.fillStyle = col.hat;
    c.beginPath();
    c.arc(0, -55, 14, Math.PI, 0);
    c.roundRect(-15, -58, 30, 6, 3);
    c.arc(0, -71, 4.5, 0, Math.PI * 2);
    c.fill();

    if(isHeavy){ // 땀방울
        const drop = (performance.now() / 500) % 1; // 0 → 1 반복
        c.fillStyle = `rgba(120, 190, 240, ${1 - drop})`;
        c.beginPath();
        c.arc(-17 - drop * 8, -58 - drop * 8, 2.5, 0, Math.PI * 2);
        c.arc(18 + drop * 8, -56 - drop * 8, 2, 0, Math.PI * 2);
        c.fill();
    }

    drawItem(c, who); // 마시멜로나 코코아 (action.js)

    if(isHit){ // 머리와 어깨에 쌓인 눈
        c.fillStyle = "#fff";
        for(const [sx, sy, size] of [[-8, -66, 6], [0, -70, 7], [8, -66, 6], [-11, -35, 5], [10, -34, 4]]){
            c.beginPath();
            c.arc(sx, sy, size, 0, Math.PI * 2);
            c.fill();
        }
    }

    c.restore();
}

// ----- 색칠하기 -----
const paint = document.getElementById("paint");
const paintColor = document.getElementById("paintColor");

try{
    me.colors = { ...me.colors, ...JSON.parse(localStorage.getItem("colors")) }; // 지난번 색
}catch(error){}

function drawPaint(){
    const c = paint.getContext("2d");
    c.clearRect(0, 0, paint.width, paint.height);
    drawCharacter(c, { colors: me.colors, dir: 1, pose: "walk", step: 0 }, 90, 215, 2.7);
}
drawPaint();

// 누른 높이로 어느 부분인지 알아내기
paint.addEventListener("click", function(event){
    const height = (215 - event.offsetY) / 2.7; // 발에서부터의 높이
    let part = "boots";
    if(height > 8) part = "coat";
    if(height > 33) part = "scarf";
    if(height > 40) part = "face";
    if(height > 52) part = "hat";

    me.colors[part] = paintColor.value;
    localStorage.setItem("colors", JSON.stringify(me.colors));
    drawPaint();
});

// ----- 키보드 -----
const keys = {};      // 지금 누르고 있는 키
let useKeys = false;  // 키보드로 움직이는 중인가?

window.addEventListener("keydown", function(event){
    if(!myName) return;

    // 글자를 치는 중이면 무시. 채팅칸이 비어 있으면 방향키와 스페이스는 사용 가능
    if(event.target.tagName === "INPUT"){
        const isGameKey = ["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code);
        if(chatInput.value !== "" || !isGameKey) return;
    }

    if(event.code === "Enter"){ // 엔터를 누르면 바로 채팅
        event.preventDefault();
        chatInput.focus();
    }
    if(["ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(event.code)) useKeys = true;
    if(["Space", "ArrowUp", "KeyW"].includes(event.code)){
        event.preventDefault(); // 버튼이 눌리거나 화면이 움직이는 것 막기
        jump();
    }
    if(["ArrowDown", "KeyS"].includes(event.code) && me.floor < 0 && Math.abs(me.y - me.floor) < 3){
        if(clingBall) letGo(); // 매달린 손 놓기
        else me.y += 3;        // 발판 아래로 내려가기
    }
    if(event.code === "KeyC" && !event.repeat){ // 앉기, 다시 누르면 일어나기
        if(me.sitting) standUp();
        else sitDown();
    }
    keys[event.code] = true;
});

window.addEventListener("keyup", function(event){
    keys[event.code] = false;
});

window.addEventListener("blur", function(){ // 다른 창으로 가면 멈추기
    for(const code in keys) keys[code] = false;
});

// 거리를 클릭하면 다시 마우스를 따라가기
window.addEventListener("mousedown", function(event){
    if(event.target.id === "snow" && !isArena()) useKeys = false;
});

// ----- 점프 -----
function jump(){
    standUp();
    if(clingBall){ // 매달려 있으면 위로 오르기
        climbUp();
        return;
    }
    if(me.y < me.floor || (held && !held.ammo)) return; // 공중이거나 눈덩이를 잡고 있으면 못 뛰기
    me.vy = -7;
    me.jumps++;
    sendMove(null); // 바로 알리기
}

function applyGravity(who){
    const feet = who.y;
    who.y += who.vy;
    who.vy += 0.35; // 중력
    if(who === me) me.floor = findFloor(me.x, feet); // 다른 사람의 바닥은 서버로 받아요

    if(who.vy >= 0 && who.y >= who.floor){ // 바닥에 닿으면 멈추기
        const isFar = who.y - who.floor > 12;
        who.y = isFar ? who.y + (who.floor - who.y) * 0.3 : who.floor;
        who.vy = 0;
    }
}

// ----- 움직이기 -----
// 점프해서 눈사람에 부딪히면 부수기 (걸을 때는 그냥 지나가요)
function checkJumpHit(beforeX){
    if(isArena() || me.y >= me.floor || held) return; // 바닥에 있으면 끝

    for(const ball of [...balls]){
        if(ball.below || ball.fly || !isCovered(ball)) continue; // 2단 이상만

        const range = ball.radius + 10;
        const wasOut = Math.abs(beforeX - ball.x) >= range; // 방금 전에는 밖에 있었고
        const isIn = Math.abs(me.x - ball.x) < range;       // 지금은 닿았으면
        const top = getStack(ball)[0]; // 눈사람 머리보다 높이 있으면 안 닿음
        const isLow = groundY + me.y > top.y - top.radius;
        if(wasOut && isIn && isLow){
            // 한 번에 부서지지 않고 흔들려요. 여러 번 부딪혀야 부서져요 (share.js)
            sendAct({ type: "bump", ball: ball.id, side: me.x > beforeX ? 1 : -1 });
            return;
        }
    }
}

function moveMe(){
    if(staySitting()) return; // 앉아 있는 동안

    const beforeX = me.x;
    let { x: goal, speed: speed } = chooseGoal(); // 어디로, 얼마나 빨리 (walk.js)

    if(held){
        const onGround = held.y >= groundY - held.radius - 1;
        me.pose = onGround ? "push" : "lift";
        if(held.ammo){
            me.pose = "lift"; // 결투장에서는 눈덩이를 들고도 자유롭게 움직이기
        }else if(onGround){
            // 마우스가 가는 쪽의 반대편에서 밀기
            if(Math.abs(mouseX - held.x) > 1 || Math.abs(held.x - me.ballX) > 1){
                me.dir = held.x >= me.ballX ? 1 : -1;
            }
            goal = held.x - me.dir * (held.radius + 14);
        }else{
            goal = held.radius >= 18 ? held.x : held.x - me.dir * 10; // 크면 바로 밑에서 받치기
        }
        me.ballX = held.x;
        if(!held.ammo) speed = Math.max(6, Math.abs(goal - me.x) * 0.3); // 멀수록 빠르게, 하지만 순간이동은 안 하게
    }else{
        me.pose = "walk";
        me.ballX = mouseX;
    }

    if(performance.now() - me.hitTime < 700) goal = me.x; // 맞으면 잠깐 못 움직이기
    me.x += me.knock;
    me.knock *= 0.9;

    if(moveCling()){ // 눈사람에 매달려 있는 동안
        keepNear();
        return;
    }

    const gap = goal - me.x;
    if(Math.abs(gap) > (held ? 1 : 12)){
        const move = Math.sign(gap) * Math.min(speed, Math.abs(gap));
        me.x += move;
        me.step += Math.min(0.35, Math.abs(move) * 0.07);
        if(!held) me.dir = Math.sign(gap);
    }else{
        me.step = 0;
    }
    // 화면 끝에서 멈추기. 옆 동네에서 막 걸어 들어올 때는 바깥에서 시작할 수 있어요
    me.x = Math.max(Math.min(15, beforeX), Math.min(Math.max(canvas.width - 15, beforeX), me.x));
    checkArrival(); // 누른 곳에 도착했나? (walk.js)
    applyGravity(me);
    checkJumpHit(beforeX);
    tryCling();
    checkWeakFloor();
    keepNear();
    checkEdge();
}

function moveOthers(){
    for(const id in others){
        const who = others[id];
        applyGravity(who);
        if(who.goal === null) continue; // 아직 위치를 모름
        const gap = who.goal - who.x;
        who.x += gap * 0.12; // 목표까지 부드럽게 따라가기
        if(Math.abs(gap) > 2) who.step += 0.25;
        else who.step = 0;
    }
}

// ----- 화면에 그리기 -----
// 이 사람이 들고 있는 눈덩이의 크기 (없으면 0)
function getLoad(id){
    const ball = id === me.id ? held : balls.find(function(item){ return item.holder === id; });
    return ball ? ball.radius : 0;
}

function drawPlayers(){
    if(!myName) return; // 입장 전에는 안 그리기
    drawnBubbles.length = 0; // 매 화면마다 비우고 새로 기록하기
    moveMe();
    moveOthers();
    moveBalls();
    moveFlying();

    drawPenguin(); // 아기 펭귄 (penguin.js)

    me.load = getLoad(me.id);
    for(const id in others){
        others[id].load = getLoad(id);
        if(others[id].goal !== null && others[id].zone === me.zone) drawPlayer(others[id], others[id].name);
    }
    drawPlayer(me, myName);
    drawHearts();    // 떠오르는 하트 (action.js)
    drawHint();      // 안내 글 (action.js)
    drawZoneIntro();
}

function drawPlayer(who, name){
    who.mood = getMood(who);
    if(!isCozy(who)) who.roastStart = 0; // 모닥불을 떠나면 마시멜로 치우기
    leaveFootprint(who); // 발자국 (nature.js)
    leaveAngel(who);     // 눈 천사 자국 (nature.js)

    const isLying = who.pose === "angel";
    if(isLying) drawLying(who); // 눈밭에 누운 모습 (nature.js)
    else drawCharacter(ctx, who, who.x, groundY + 6 + who.y, 1);
    const baseY = who.y + (isLying ? 80 : 0); // 누우면 이름표도 아래로

    ctx.save();
    ctx.font = "15px Jua, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1b2a49"; // 하얀 눈사람 앞에서도 보이게 테두리
    ctx.fillStyle = "#fff";
    ctx.strokeText(name, who.x, groundY - 83 + baseY); // 이름표는 머리 위에
    ctx.fillText(name, who.x, groundY - 83 + baseY);

    if(performance.now() - who.hitTime < 1000){ // 맞은 순간 표시
        ctx.fillStyle = "#ffd93d";
        ctx.font = "20px Jua, sans-serif";
        ctx.strokeText("명중!", who.x, groundY - 105 + baseY);
        ctx.fillText("명중!", who.x, groundY - 105 + baseY);
        ctx.font = "15px Jua, sans-serif";
    }
    if(who.mood === "sleep"){ // 자는 동안 Zzz
        const rise = (performance.now() / 1800) % 1;
        ctx.globalAlpha = 1 - rise;
        ctx.fillStyle = "#cfe3ff";
        ctx.fillText("Z", who.x + 20 + rise * 12, groundY - 62 + baseY - rise * 26);
        ctx.globalAlpha = 1;
    }
    if(performance.now() - who.chatTime < 6000) drawChat(who, name);
    ctx.restore();
}

// ----- 채팅 말풍선 (복붙용) -----
const drawnBubbles = []; // 이번 화면에 그린 말풍선들의 자리

// 글자에 맞는 말풍선의 줄, 크기, 가로 위치 계산하기
function measureBubble(text, whoX){
    const rows = wrapText(text, 150);
    let w = 0;
    for(const row of rows) w = Math.max(w, ctx.measureText(row).width);
    w += 24;
    const h = rows.length * 20 + 12;
    const x = Math.max(w / 2 + 4, Math.min(canvas.width - w / 2 - 4, whoX));
    return { rows: rows, w: w, h: h, x: x };
}

// 이 높이에 그리면 겹치는 말풍선 찾기
function findOverlap(box, bottom){
    return drawnBubbles.find(function(other){
        const isOverX = Math.abs(box.x - other.x) < (box.w + other.w) / 2 + 4;
        const isOverY = bottom > other.top - 4 && bottom - box.h < other.bottom + 4;
        return isOverX && isOverY;
    });
}

function drawChat(who, name){
    let bottom = groundY - 102 + who.y + (who.pose === "angel" ? 80 : 0);
    let box = measureBubble(who.chat, who.x);

    // 옆 사람 말풍선과 겹치면 위로 올리고, 누가 한 말인지 이름을 붙이기
    if(findOverlap(box, bottom)){
        box = measureBubble(name + ": " + who.chat, who.x);
        let other = findOverlap(box, bottom);
        while(other){ // 빈 자리가 나올 때까지 한 칸씩 위로
            bottom = other.top - 7;
            other = findOverlap(box, bottom);
        }
    }
    drawnBubbles.push({ x: box.x, w: box.w, top: bottom - box.h, bottom: bottom });

    ctx.fillStyle = who.isMutter ? "#ffffff" : "#fff3c4"; // 혼잣말은 하얀 말풍선
    ctx.beginPath();
    ctx.roundRect(box.x - box.w / 2, bottom - box.h, box.w, box.h, 14);
    ctx.moveTo(who.x - 5, bottom - 1);
    ctx.lineTo(who.x + 5, bottom - 1);
    ctx.lineTo(who.x, bottom + 6);
    ctx.fill();
    ctx.fillStyle = "#3b4a6b";
    for(let i = 0; i < box.rows.length; i++){
        ctx.fillText(box.rows[i], box.x, bottom - box.h + 16 + i * 20);
    }
}

// ----- 서버와 주고받기 -----
let lastSent = "";

// 1초에 5번, 달라졌을 때만 내 위치 보내기
setInterval(function(){
    sendMove(held);
}, 200);

// ball: 같이 보낼 눈덩이 (없으면 null)
function sendMove(ball){
    if(!room || !myName) return;
    const data = { id: me.id, x: Math.round(me.x), dir: me.dir, pose: me.pose, jumps: me.jumps, floor: me.floor, zone: me.zone };
    if(ball) data.ball = packBall(ball);
    const text = JSON.stringify(data);
    if(text === lastSent) return;
    lastSent = text;
    room.send({ type: "broadcast", event: "move", payload: data });
}

// 다른 사람이 움직였을 때
function onMove(message){
    const data = message.payload;
    if(data.ball) applyBall(data.ball); // 굴리는 눈덩이
    const who = others[data.id];
    if(!who) return;
    if(who.goal === null) who.x = data.x; // 처음 위치는 바로 이동
    else if(data.jumps !== who.jumps) who.vy = -7; // 점프 횟수가 늘었으면 뛰기
    if(who.goal === null) who.y = data.floor || 0;
    who.jumps = data.jumps;
    who.floor = data.floor || 0;
    if(data.zone && data.zone !== who.zone){ // 동네를 옮겼으면 바로 이동시키기
        who.zone = data.zone;
        who.x = data.x;
        who.y = who.floor;
        showPlayers();
    }
    who.goal = data.x;
    who.dir = data.dir < 0 ? -1 : 1;
    who.pose = data.pose;
}

// 출석부가 바뀌었을 때: 새 사람 추가, 나간 사람 제거
function syncPlayers(state){
    for(const id in others){
        if(state[id]) continue;
        delete others[id];
        dropBalls(id);
    }
    for(const id in state){
        if(id === me.id || others[id]) continue;
        const info = state[id][0];
        others[id] = {
            name: String(info.name).slice(0, 10),
            colors: { ...me.colors, ...info.colors },
            x: 600, goal: null, dir: 1, pose: "walk", step: 0, chat: "", chatTime: -9999, seed: Math.random(),
            zone: "village", floor: 0, y: 0, vy: 0, jumps: 0, hitTime: -9999, knock: 0
        };
    }
    lastSent = ""; // 새로 온 사람에게 내 위치 다시 알려주기
}

// 채팅 보내기
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");

chatForm.addEventListener("submit", function(event){
    event.preventDefault();
    chatInput.blur(); // 한글 마지막 글자까지 확정하기
    const text = chatInput.value.trim();
    chatInput.value = "";
    if(!text || !room) return; // 빈칸에서 엔터를 누르면 채팅 끝내기
    setTimeout(function(){ chatInput.focus(); }, 0); // 바로 이어서 칠 수 있게

    if(isActionText(text)){ // 숫자 하나만 치고 엔터를 누르면 채팅 대신 행동 (action.js)
        clearTimeout(digitTimer);
        doAction(Number(text));
        return;
    }

    if(canWish()) sendAct({ type: "wish", text: text }); // 별똥별이 보일 땐 소원으로 (nature.js)

    me.chat = text;
    me.chatTime = performance.now();
    me.talkTime = me.chatTime;
    me.isMutter = false;
    room.send({ type: "broadcast", event: "chat", payload: { id: me.id, text: text } });
});

// 채팅 받기
function onChat(message){
    const who = others[message.payload.id];
    if(!who) return;
    who.chat = String(message.payload.text).slice(0, 30); // 30자까지만
    who.chatTime = performance.now();
    who.isMutter = Boolean(message.payload.mutter);
    if(!who.isMutter) who.talkTime = who.chatTime;
}
