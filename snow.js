const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
const groundY = 500; // 길의 높이 (모두 같아야 해요)
let skyTop = 0;      // 창이 길면 하늘을 이만큼 더 그리기

// 창 모양에 맞춰 하늘 높이 늘리기
function fitSky(){
    const height = canvas.width * window.innerHeight / window.innerWidth;
    canvas.height = Math.max(600, Math.round(height));
    skyTop = canvas.height - 600;
}
fitSky();
window.addEventListener("resize", fitSky);

const snowHeight = new Array(canvas.width).fill(0);

const balls = [];
let held = null;

let grabY = 0;

let lastX = 0;
let lastTime = 0;
const pieces = [];

let mouseX = 0;
let mouseY = 0;

let shockTime = -2000;

// 평소
const lines = [
    "벌써 겨울이네",
    "내 코, 반찬이었대",
    "눈 온다. 내 친척들이야",
    "팔짱이 안 껴져",
    "발이 없어서 지각했어",
    "커서야, 어디 가?",
    "계속 보고 있었어",
    "손이 참 따뜻하네",
    "천천히 해",
    "코 파면 당근 나와",
    "감기 걸리면 당근주스야",
    "오늘도 잘 굴러왔네",
    "물 한 잔 마시고 와",
    "쉬었다 가도 돼",
    "나 심심해~",
    "샌디야 뭐해",
    "샌디의 하루는 어땠어?",
    "샌디위치",
    "떡볶이 먹고싶다",
    "난 너가 좋아",
    "오늘도 고생많았어!",
    "일하는 척 다 보여",
    "머리가 무거워. 진짜로"
];

const treeLines = [
    "출세했다, 나",
    "전기세는 네가 내",
    "키 크니까 외롭네",
    "나 이제 트리야",
    "위쪽 공기 좋다",
    "내가 선물이야"
];

const shockLines = [
    "옆집 어디 갔어?",
    "보험 들어둘걸",
    "나 아무것도 못 봤어",
    "쟤 방금까지 말했는데",
    "다음은 나 아니지?",
    "다시 뭉치면 돼"
];
let talker = null; // 지금 말하는 눈사람
let talkText = ""; // 하는 말
let talkTime = 0;  // 말을 시작한 시각



// 화면에서의 마우스 위치를 거리 안의 위치로 바꾸기
function toWorld(event){
    const scale = canvas.width / canvas.clientWidth;
    return { x: event.offsetX * scale, y: event.offsetY * scale - skyTop };
}

canvas.addEventListener("mousemove", function(event){
    mouseX = toWorld(event).x;
    mouseY = toWorld(event).y;
    isMouseInside = true;
});

canvas.addEventListener("mouseleave", function(){
    isMouseInside = false; // 창 밖으로 나가면 옆 동네로 넘어가지 않게
});

// 눈송이 100개 생성
const flakes = [];
for(let i = 0; i < canvas.width / 4; i++){
    flakes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * (groundY + skyTop) - skyTop,
        size: 1+Math.random() * 2,
        speed: 0.5 + Math.random() * 1.5
    });
}

// 위치 계산
function update(){
    for(const flake of flakes){
        flake.y += flake.speed;

        const col = Math.floor(flake.x);

        if(flake.y >= groundY - snowHeight[col]){
            for(let i = col - 10; i <= col + 10; i++){
                if(snowHeight[i] < 40) snowHeight[i] += 0.5;
            }

            flake.y = -skyTop; // 하늘 맨 위에서 다시 시작
            flake.x = Math.random() * canvas.width;
        }
    }
}

function smoothSnow(){
    for(let i = 0; i < snowHeight.length - 1; i++){
        const diff = snowHeight[i] - snowHeight[i+1];

        if(Math.abs(diff) > 0.5){
            const move = diff * 0.25;
            snowHeight[i] -= move;
            snowHeight[i+1] += move;
        }
    }
}

// 원그리기
function drawCircle(x, y, radius){
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
}

function createBall(x){
    const bumps = [];
    for(let i = 0; i < 40; i++){
        bumps.push({angle: Math.random() * Math.PI * 2, size: 0.04 + Math.random() * 0.05});
    }
    const specks = [];
    for(let i = 0; i < 14; i++){
        specks.push({
            angle: Math.random() * Math.PI * 2,
            dist: Math.sqrt(Math.random()) * 0.8,
            size: 0.06 + Math.random() * 0.08
        });
    }
    return{id: Math.random().toString(36).slice(2), holder: null, zone: me.zone, x:x, y: groundY - 8, radius: 8, below: null, angle: 0, bumps: bumps, specks: specks};
}

function drawBumps(ball, extra){
    const r = ball.radius;
    for(const bump of ball.bumps){
        drawCircle(Math.cos(bump.angle) * r * 0.9, Math.sin(bump.angle) * r * 0.9, r * bump.size + extra);
    }
}

function drawBall(ball){
    const r = ball.radius;

    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.angle);

    ctx.fillStyle = "#d5e0ec";
    drawBumps(ball, 1);

    ctx.fillStyle = "#fff";
    drawCircle(0,0,r*0.95);
    drawBumps(ball, 0);

    ctx.restore();

    // 표면의 눈 뭉치: 위치는 돌고, 그림자는 항상 오른쪽 아래
    const dark = ball === held || ball.holder ? 0.32 : 0.12; // 굴릴 때 더 진하게
    for(const speck of ball.specks){
        const angle = speck.angle + ball.angle;
        const x = ball.x + Math.cos(angle) * r * speck.dist;
        const y = ball.y + Math.sin(angle) * r * speck.dist;
        const size = r * speck.size * 1.3;

        ctx.fillStyle = `rgba(130, 160, 200, ${dark})`;
        drawCircle(x + size * 0.25, y + size * 0.25, size); // 그림자
        ctx.fillStyle = "#fbfdff";
        drawCircle(x, y, size);                             // 눈 뭉치
    }

    // 눈덩이 전체의 그림자 (빛은 왼쪽 위에서)
    const shade = ctx.createRadialGradient(
        ball.x - r * 0.35, ball.y - r * 0.4, r * 0.3,
        ball.x - r * 0.1, ball.y - r * 0.1, r * 1.15
    );
    shade.addColorStop(0, "rgba(130, 160, 200, 0)");
    shade.addColorStop(0.6, "rgba(130, 160, 200, 0.06)");
    shade.addColorStop(1, "rgba(130, 160, 200, 0.38)");
    ctx.fillStyle = shade;
    drawCircle(ball.x, ball.y, r * 0.97);
}

// 눈사람 꾸미기
function drawSnowman(head){
    const x = head.x;
    const y = head.y;
    const r = head.radius;
    const body = head.below;
    const br = body.radius;

    ctx.save();
    ctx.lineCap = "round";

    const isShocked = performance.now() - shockTime < 1500;
    const eyeSize = isShocked ? r * 0.16 : r * 0.1; // 놀라면 눈이 커짐

    // 마우스 쪽으로 눈동자를 옮길 거리
    const lookX = Math.max(-1, Math.min(1, (mouseX - x) / 150)) * r * 0.1;
    const lookY = Math.max(-1, Math.min(1, (mouseY - y) / 150)) * r * 0.1;

    // 눈과 단추
    ctx.fillStyle = "#2b2b2b";
    drawCircle(x - r * 0.35 + lookX, y - r * 0.15 + lookY, eyeSize);
    drawCircle(x + r * 0.35 + lookX, y - r * 0.15 + lookY, eyeSize);
    drawCircle(body.x, body.y - br * 0.2, br * 0.08);
    drawCircle(body.x, body.y + br * 0.2, br * 0.08);

    // 당근 코
    ctx.fillStyle = "#f08c2e";
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.05);
    ctx.lineTo(x + r * 0.35, y + r * 0.08);
    ctx.lineTo(x, y + r * 0.18);
    ctx.fill();

    // 입
    ctx.strokeStyle = "#2b2b2b";
    ctx.lineWidth = r * 0.07;
    ctx.beginPath();
        if(isShocked){
        ctx.arc(x, y + r * 0.4, r * 0.12, 0, Math.PI * 2); // 동그란 입
    }else{
        ctx.arc(x, y + r * 0.2, r * 0.3, Math.PI * 0.2, Math.PI * 0.8); // 웃는 입
    }
    ctx.stroke();

    // 팔
    ctx.strokeStyle = "#7a4a2b";
    ctx.lineWidth = br * 0.1;
    ctx.beginPath();
    ctx.moveTo(body.x - br * 0.85, body.y - br * 0.3);
    ctx.lineTo(body.x - br * 1.5, body.y - br * 0.8);
    ctx.moveTo(body.x + br * 0.85, body.y - br * 0.3);
    ctx.lineTo(body.x + br * 1.5, body.y - br * 0.8);
    ctx.stroke();

    ctx.restore();
}

function countStack(head){
    let count = 0;
    let ball = head;
    while(ball){
        count++;
        ball = ball.below;
    }
    return count;
}

function drawDecorations(head){
    const count = countStack(head);
    const x = head.x;
    const y = head.y;
    const r = head.radius;

    ctx.save();
    
    // 7단: 트리로 변신
    if(count >= 7){
        const parts = getStack(head).reverse(); // 아래에서 위 순서로
        ctx.lineJoin = "round";                 // 모서리 둥글게

        for(let i = 0; i < parts.length - 1; i++){ // 머리는 빼고
            const part = parts[i];
            const pr = part.radius;
            const green = i % 2 === 0 ? "#2f7d4f" : "#3a9160";

            ctx.fillStyle = green;
            ctx.strokeStyle = green;
            ctx.lineWidth = pr * 0.3;
            ctx.beginPath();
            ctx.moveTo(part.x, part.y - pr * 1.8);
            ctx.lineTo(part.x - pr * 1.9, part.y + pr * 0.9);
            ctx.lineTo(part.x + pr * 1.9, part.y + pr * 0.9);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
        drawBall(head); // 트리에 가려진 머리 다시 그리기
    }

    // 아래쪽 눈덩이들의 단추
    ctx.fillStyle = "#2b2b2b";
    let ball = head.below.below;
    while(ball && count < 7){
        drawCircle(ball.x, ball.y - ball.radius * 0.2, ball.radius * 0.08);
        drawCircle(ball.x, ball.y + ball.radius * 0.2, ball.radius * 0.08);
        ball = ball.below;
    }

    // 3단: 목도리
    if(count >= 3){
        ctx.strokeStyle = "#d64545";
        ctx.lineWidth = r * 0.28;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x - r * 0.55, y + r * 0.85);
        ctx.quadraticCurveTo(x, y + r * 1.1, x + r * 0.55, y + r * 0.85);
        ctx.moveTo(x + r * 0.35, y + r * 0.95);
        ctx.lineTo(x + r * 0.45, y + r * 1.5);
        ctx.stroke();
    }

    // 4단: 모자
    if(count >= 4){
        ctx.fillStyle = "#3f5185";
        ctx.fillRect(x - r * 0.5, y - r * 1.6, r, r * 0.75);
        ctx.fillRect(x - r * 0.75, y - r * 0.9, r * 1.5, r * 0.16);
        ctx.fillStyle = "#d64545";
        ctx.fillRect(x - r * 0.5, y - r * 1.05, r, r * 0.15);
    }

    // 5단: 반짝이는 전구
    if(count >= 5){
        const colors = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff"];
        let body = head.below;
        while(body){
            for(let i = 0; i < 5; i++){
                const angle = Math.PI * (0.2 + i * 0.15);
                const isOn = Math.floor(performance.now() / 300 + i) % 2 === 0;
                ctx.fillStyle = isOn ? colors[i % 4] : "#8a94a6";
                drawCircle(
                    body.x + Math.cos(angle) * body.radius * 0.8,
                    body.y + Math.sin(angle) * body.radius * 0.8,
                    body.radius * 0.08
                );
            }
            body = body.below;
        }
    }

    // 10단: 반짝이는 별
    if(count >= 10){
        const starY = y - r * 2.05; // 모자 바로 위
        const twinkle = 1 + Math.sin(performance.now() / 300) * 0.1; // 0.9 ~ 1.1

        ctx.fillStyle = "#ffd93d";
        ctx.beginPath();
        for(let i = 0; i < 10; i++){
            const angle = -Math.PI / 2 + i * Math.PI / 5;          // 36도씩 돌기
            const size = (i % 2 === 0 ? 0.55 : 0.25) * r * twinkle; // 바깥, 안쪽 번갈아
            ctx.lineTo(x + Math.cos(angle) * size, starY + Math.sin(angle) * size);
        }
        ctx.fill();
    }

    ctx.restore();
}

// 회면 그리기
function draw(){
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(1, 0, 0, 1, getSlideX(), skyTop); // 늘어난 하늘만큼 아래로, 동네를 옮기는 중이면 옆으로

    if(isArena()) drawArenaSky();
    drawWishes();       // 별이 된 소원 (nature.js)
    drawShootingStar(); // 별똥별 (nature.js)

    // 길
    ctx.fillStyle = "#dfe9f5";
    ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);
    drawGroundMarks(); // 발자국과 눈 천사 (nature.js)

    // 눈송이
    ctx.fillStyle = "#fff";
    for(const flake of flakes){
        drawCircle(flake.x, flake.y, flake.size);
    }

    // 눈더미(쌓이는 눈)
    for(let i = 0; i < snowHeight.length; i++){
       ctx.fillRect(i, groundY - snowHeight[i], 1, snowHeight[i]);
    } 

    ctx.strokeStyle = "#b8cbe0";
    if(isArena()) drawIsland(); // 얼음섬
    drawSign(); // 팻말
    drawCamp(); // 모닥불과 의자

    // 첫 번째: 눈덩이 그리기
    for(const ball of balls){
        if(!isVisible(ball)) continue;
        ctx.save();
        ctx.translate(getShake(ball), 0); // 부딪히면 흔들리기 (share.js)
        drawBall(ball);
        ctx.restore();
    }

    // 두 번째: 표정과 꾸밈
    for(const ball of balls){
        if(isVisible(ball) && ball.below && !isCovered(ball)){
            ctx.save();
            ctx.translate(getShake(ball), 0);
            drawDecorations(ball);
            drawSnowman(ball);
            ctx.restore();
        }
    }

    drawMelting(); // 모닥불 옆에서 녹는 물방울 (melt.js)

    ctx.fillStyle = "#fff";
    for(const piece of pieces){
        drawCircle(piece.x, piece.y, piece.size);
        ctx.stroke();
    }
}

function isCovered(ball){
    for(const other of balls){
        if(other.below === ball) return true;
    }
    return false;
}

function findHit(x, y){
    for(const other of balls){
        if(other === held || other.ammo || !isVisible(other)) continue;

        const distance = Math.hypot(x - other.x, y - other.y);
        const isTouching = distance < held.radius + other.radius;
        const isCloser = Math.abs(x - other.x) < Math.abs(held.x - other.x)

        if(isTouching && isCloser) return other;
    }
    return null;
}

// 이 눈덩이가 속한 눈사람 전체 찾기
function getStack(ball){
    let top = ball;
    let foundAbove = true;

    while(foundAbove){ // 맨 위까지 올라가기
        foundAbove = false;
        for(const other of balls){
            if(other.below === top){
                top = other;
                foundAbove = true;
                break;
            }
        }
    }

    const stack = [];
    while(top){ // 내려오면서 모두 담기
        stack.push(top);
        top = top.below;
    }
    return stack;
}

// 눈덩이 하나 부수기 (side: 눈이 튀는 방향)
function breakOne(ball, side){
    balls.splice(balls.indexOf(ball), 1);
    brokenIds.add(ball.id); // 부서진 번호 기억하기

    const far = ball.x + side * ball.radius * 3;
    const start = Math.max(0, Math.floor(Math.min(ball.x, far)));
    const end = Math.min(canvas.width - 1, Math.floor(Math.max(ball.x, far)));
    const each = (ball.radius - 8) * 50 / (end - start + 1);

    for(let i = start; i <= end && !ball.ammo && isVisible(ball); i++){
        snowHeight[i] += each;
    }
    if(!isVisible(ball)) return; // 다른 동네의 눈 조각은 안 그리기

    for(let i = 0; i < 20; i++){
        pieces.push({
            x: ball.x + (Math.random() - 0.5) * ball.radius,
            y: ball.y,
            vx: side * Math.random() * 3 + (Math.random() - 0.5) * 2,
            vy: -1 - Math.random() * 4,
            size: 2 + Math.random() * 3
        });
    }
}

// 굴린 눈덩이와 부딪힌 눈사람을 모두 부수기
function breakAll(ball, hit){
    const side = ball.x < hit.x ? 1 : -1;
    const stack = getStack(hit);

    breakOne(ball, -side);     // 굴린 눈은 뒤로 튀기
    for(const part of stack){
        breakOne(part, side);  // 눈사람은 앞으로 튀기
    }
    if(!balls.includes(held)) held = null; // 내 눈덩이가 부서졌으면 놓기
    shockTime = performance.now();
    speak(shockLines); // 놀란 대사로 말하기
}

// 눈사람 하나를 뽑아 말하기
function speak(list){
    const heads = [];
    for(const ball of balls){
        if(isVisible(ball) && ball.below && !isCovered(ball)) heads.push(ball);
    }
    if(heads.length === 0) return;

    talker = heads[Math.floor(Math.random() * heads.length)];
    if(!list) list = countStack(talker) >= 7 ? treeLines : lines; // 목록이 없으면 평소 대사

    talkText = list[Math.floor(Math.random() * list.length)];
    talkTime = performance.now();
}

// 8~15초 사이에 한 번씩 말하기
function talkLater(){
    const wait = 8000 + Math.random() * 7000;
    setTimeout(function(){
        speak();
        talkLater(); // 다음 말도 예약
    }, wait);
}
talkLater();

// 긴 문장을 띄어쓰기 기준으로 나누기
function wrapText(text, maxWidth){
    const rows = [];
    let row = "";
    for(const word of text.split(" ")){
        const longer = row ? row + " " + word : word;
        if(row && ctx.measureText(longer).width > maxWidth){
            rows.push(row);
            row = word;
        }else{
            row = longer;
        }
    }
    rows.push(row);
    return rows;
}

function drawBubble(){
    if(!talker || !isVisible(talker) || performance.now() - talkTime > 5000) return; // 5초 동안 보이기
    if(!balls.includes(talker) || !(talker.below || talker.meltTime) || isCovered(talker)) return;

    ctx.save();
    ctx.font = "15px Jua, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const rows = wrapText(talkText, 110); // 110px 넘으면 줄바꿈
    let w = 0;
    for(const row of rows) w = Math.max(w, ctx.measureText(row).width);
    w += 24;
    const h = rows.length * 20 + 12;
    const hat = countStack(talker) >= 4 ? 2.7 : 1.2;
    const x = Math.max(w / 2 + 4, Math.min(canvas.width - w / 2 - 4, talker.x));
    const bottom = Math.max(h + 4, talker.y - talker.radius * hat - 8);

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(x - w / 2, bottom - h, w, h, 14);
    ctx.moveTo(talker.x - 5, bottom - 1);
    ctx.lineTo(talker.x + 5, bottom - 1);
    ctx.lineTo(talker.x, bottom + 6);
    ctx.fill();

    ctx.fillStyle = "#3b4a6b";
    for(let i = 0; i < rows.length; i++){
        ctx.fillText(rows[i], x, bottom - h + 16 + i * 20);
    }
    ctx.restore();
}

function updatePieces(){
    for(let i = pieces.length - 1; i >= 0; i--){
        const piece = pieces[i];
        piece.vy += 0.15;
        piece.x += piece.vx;
        piece.y += piece.vy;

        if(piece.y > groundY) pieces.splice(i, 1);
    }
}

canvas.addEventListener("mousedown", function(event){
    if(!myName) return; // 입장하기 전
    const mx = toWorld(event).x;
    const my = toWorld(event).y;

    if(clickPenguin(mx, my)) return; // 펭귄 쓰다듬기 (penguin.js)
    if(clickSign(mx, my)) return;    // 팻말 쪽으로 걸어가기 (zone.js)
    if(clickBench(mx, my)) return;   // 통나무에 가서 앉기 (camp.js)
    pressStreet(mx, my, event.timeStamp); // 가까우면 눈 집기, 멀면 걸어가기 (walk.js)
});

// 손이 닿는 곳의 눈이나 눈덩이 집기
function grabSnow(mx, my, time){
    let touched = false;

    if(isArena()){
        // 내 캐릭터 근처를 누르면 던질 눈덩이, 바닥의 눈이나 눈덩이를 누르면 굴리기
        const isHigh = me.floor < 0 || me.y < 0;
        const onSnow = my >= groundY - Math.max(6, snowHeight[Math.floor(mx)] || 0);
        const onBall = balls.some(function(ball){
            return isSteady(ball) && Math.hypot(mx - ball.x, my - ball.y) <= ball.radius;
        });
        if(isHigh || (!onSnow && !onBall)){
            grabOnIsland(mx, my, time);
            return;
        }
    }

    for(const ball of balls){
        if(!isVisible(ball)) continue;
        const distance = Math.hypot(mx - ball.x, my - ball.y);
        if(distance <= ball.radius){
            touched = true;
            if(!isCovered(ball) && !ball.holder && !ball.fly) held = ball; // 남이 잡은 건 못 잡기
        }
    }

    // 쌓인 눈을 누르면 작은 눈덩이 생성
    const col = Math.floor(mx);
    if(!touched && snowHeight[col] > 2 && my >= groundY - snowHeight[col]){
        held = createBall(mx);
        balls.push(held);
    }
    if(held){
        held.below = null;
        grabY = my - held.y;
        lastX = mx;
        lastTime = time;
    }
}

// 눈 잡고 굴리기
canvas.addEventListener("mousemove", function(event){
    if(!held) return;

    const mx = toWorld(event).x;
    const newY = toWorld(event).y - grabY;
    if(held.ammo){ // 결투장 눈덩이는 굴리지 않고 들기만
        held.x = mx;
        held.y = newY;
        keepNear();
        return;
    }
    let nextX = mx;
    const speed = Math.abs(mx - lastX) / Math.max(1, event.timeStamp - lastTime);
    lastX = mx;
    lastTime = event.timeStamp;

    if(newY > groundY - held.radius - 30){
        const dir = Math.sign(mx - held.x);
        nextX = held.x;
        while(Math.abs(mx - nextX) >= 1 && !findHit(nextX + dir, held.y)){
            nextX += dir;
        }
        // 잡고 굴리는 눈은 부딪혀도 부서지지 않고 옆에서 멈춰요
        // (부수려면 들어서 던지거나, 점프해서 부딪히기)
        const start = Math.max(0, Math.floor(Math.min(held.x, nextX)));
        const end = Math.min(canvas.width - 1, Math.floor(Math.max(held.x, nextX)));
    
        let collected = 0;
        for(let i = start; i <= end; i++){
            collected += snowHeight[i];
            snowHeight[i] = 0;
        }

        if(collected > 3){
            pieces.push({
                x:nextX, y: groundY - 2,
                vx: -dir * Math.random()*1.5, vy: -Math.random() * 2,
                size: 1 + Math.random()
            });
        }
    
        held.radius = Math.min(60, held.radius + collected * 0.08 / held.radius);
        held.y = groundY - held.radius;        
    }else {
        held.y = newY;
    }

    const beforeX = held.x;
    held.x = Math.max(held.radius, Math.min(canvas.width - held.radius, nextX));
    held.y = Math.max(held.radius, held.y);

    if(held.y >= groundY - held.radius){
        held.angle += (held.x - beforeX) / held.radius;
    }
});

window.addEventListener("mouseup", function(event){
    if(!held) return;

    // 휘두르며 놓으면 던지기
    const thrown = held;
    if(tryThrow(thrown, event.timeStamp)){
        held = null;
        return;
    }
    
    let target = null;
    if(held.y < groundY - held.radius){
        for(const other of balls){
            if(other === held || other.holder || other.fly || other.ammo || !isVisible(other) || isCovered(other)) continue;
            
            const isNear = Math.abs(held.x - other.x) < other.radius;
            const isAbove = held.y < other.y;
            const top = other.y - other.radius - held.radius * 2 + 6;
            const fits = top >= 0
                && other.x - held.radius >= 0
                && other.x + held.radius <= canvas.width;
            if(isNear && isAbove && fits && (!target || other.y < target.y)) target = other;
        }
    }
    if(target){
        held.x = target.x;
        held.y = target.y - target.radius - held.radius + 6;
        held.below = target;

        const amount = countStack(held) * 6;
        for(let i = 0; i < amount; i++){
            pieces.push({
                x: held.x + (Math.random() - 0.5) * held.radius * 2,
                y: held.y + held.radius,
                vx: (Math.random() - 0.5) * 4,
                vy: -Math.random() * 3,
                size: 1+ Math.random() * 2
            });
        }
    }else{
        held.y = groundY - held.radius;
    }
    const dropped = held;
    held = null;
    dropped.goal = null;
    sendMove(dropped); // 놓은 위치 알리기
    saveStack(dropped); // 저장하기
});


// 닉네임 입력하고 입장하기
const nameForm = document.getElementById("nameForm");
const nameInput = document.getElementById("nameInput");
let myName = "";

nameInput.value = localStorage.getItem("name") || ""; // 지난번 닉네임 불러오기

nameForm.addEventListener("submit", function(event){
    event.preventDefault();               // 새로고침 막기
    myName = nameInput.value.trim();      // 앞뒤 공백 없애기
    if(!myName) return;

    localStorage.setItem("name", myName); // 브라우저에 저장
    nameInput.blur();                     // 입력칸에서 빠져나와 키보드로 움직이기
    nameForm.style.display = "none";      // 입력창 숨기기
    chatForm.style.display = "flex";      // 채팅창 보이기
    document.getElementById("actionBar").style.display = "flex"; // 행동 버튼 보이기
    startAudio();                         // 소리 준비 (sound.js)
    joinRoom();                           // 거리에 입장 (online.js)
    zoneTime = performance.now();         // 동네 이름과 조작법 보여주기
});

// 계산하고 그리기 반복
function loop(){
    requestAnimationFrame(loop); // 다음 화면을 먼저 예약해서, 중간에 오류가 나도 멈추지 않게
    try{
        update();
        smoothSnow();
        updatePieces();
        draw();
        drawPlayers();
        drawBubble();
        drawSlide(); // 동네를 옮길 때 옆으로 밀리는 화면 (zone.js)
    }catch(error){
        showError(error);
    }
}

// 오류가 나면 화면에 알려주기 (같은 오류가 1초에 60번 쌓이지 않게 한 번만)
let hasError = false;

function showError(error){
    if(hasError) return;
    hasError = true;
    console.error(error); // 개발자용: 어느 파일 몇 번째 줄인지 Console에 나와요

    const box = document.createElement("div");
    box.id = "errorBox";
    box.textContent = "일부 파일을 불러오지 못했어요. Ctrl + F5로 새로고침해 주세요. (" + error.message + ")";
    document.body.append(box);
}

loop();
