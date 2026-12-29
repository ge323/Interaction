const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
const groundY = 300;

const snowHeight = new Array(canvas.width).fill(0);

const balls = [];
let held = null;

let grabY = 0;

let lastX = 0;
let lastTime = 0;
const pieces = [];

// 눈송이 100개 생성
const flakes = [];
for(let i = 0; i < 100; i++){
    flakes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * groundY,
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

            flake.y = 0;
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

// 눈사람 꾸미기
function drawSnowman(head){
    const x = head.x;
    const y = head.y;
    const r = head.radius;
    const body = head.below;
    const br = body.radius;

    ctx.save();
    ctx.lineCap = "round";

    // 눈과 단추
    ctx.fillStyle = "#2b2b2b";
    drawCircle(x - r * 0.35, y - r * 0.15, r * 0.1);
    drawCircle(x + r * 0.35, y - r * 0.15, r * 0.1);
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
    ctx.arc(x, y + r * 0.2, r * 0.3, Math.PI * 0.2, Math.PI * 0.8);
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

// 회면 그리기
function draw(){
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 길
    ctx.fillStyle = "#dfe9f5";
    ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);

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
    for(const ball of balls){
        drawCircle(ball.x, ball.y, ball.radius);
        ctx.stroke();
    }
    for(const ball of balls){
        if(ball.below && !isCovered(ball)) drawSnowman(ball);
    }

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
        if(other === held) continue;

        const distance = Math.hypot(x - other.x, y - other.y);
        const isTouching = distance < held.radius + other.radius;
        const isCloser = Math.abs(x - other.x) < Math.abs(held.x - other.x)

        if(isTouching && isCloser) return other;
    }
    return null;
}

function breakBall(ball, x, hit){
    balls.splice(balls.indexOf(ball), 1);
    held = null;

    const side = x < hit.x ? -1 : 1;
    const far = x + side * ball.radius * 3;
    const start = Math.max(0, Math.floor(Math.min(x, far)));
    const end = Math.min(canvas.width - 1, Math.floor(Math.max(x, far)));
    const each = (ball.radius - 8) * 50 / (end - start + 1);

    for(let i = start; i <= end; i++){
        snowHeight[i] += each;
    }

    for(let i = 0; i < 25; i++){
        pieces.push({
            x: x + (Math.random() - 0.5) * ball.radius,
            y: ball.y,
            vx: side * Math.random() * 3 + (Math.random() - 0.5) * 2,
            vy: -1 - Math.random() * 4,
            size: 2 + Math.random() * 3
        });
    }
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
    const mx = event.offsetX;
    const my = event.offsetY;
    let touched = false;

    for(const ball of balls){
        const distance = Math.hypot(mx - ball.x, my - ball.y);
        if(distance <= ball.radius){
            touched = true;
            if(!isCovered(ball)) held = ball;
        }
    }

    // 쌓인 눈을 누르면 작은 눈덩이 생성
    const col = Math.floor(mx);
    if(!touched && snowHeight[col] > 2 && my >= groundY - snowHeight[col]){
        held = {x: mx, y: groundY - 8, radius: 8, below: null};
        balls.push(held);
    }
    if(held){
        held.below = null;
        grabY = my - held.y;
        lastX = mx;
        lastTime = event.timeStamp;
    }
});

// 눈 잡고 굴리기
canvas.addEventListener("mousemove", function(event){
    if(!held) return;

    const mx = event.offsetX;
    const newY = event.offsetY - grabY;
    let nextX = mx;
    const speed = Math.abs(mx - lastX) / Math.max(1, event.timeStamp - lastTime);
    lastX = mx;
    lastTime = event.timeStamp;

    if(newY > groundY - held.radius - 10){
        const dir = Math.sign(mx - held.x);
        nextX = held.x;
        while(Math.abs(mx - nextX) >= 1 && !findHit(nextX + dir, held.y)){
            nextX += dir;
        }
        // 굴러가다가 세게 부딪히면 부서지기
        const hit = findHit(nextX + dir, held.y);
        if(hit && nextX !== held.x && speed > 1){
            breakBall(held, nextX, hit);
            return;
        }
        const start = Math.max(0, Math.floor(Math.min(held.x, nextX)));
        const end = Math.min(canvas.width - 1, Math.floor(Math.max(held.x, nextX)));
    
        let collected = 0;
        for(let i = start; i <= end; i++){
            collected += snowHeight[i];
            snowHeight[i] = 0;
        }
    
        held.radius = Math.min(60, held.radius + collected * 0.01);
        held.y = groundY - held.radius;        
    }else {
        held.y = newY;
    }
    held.x = Math.max(held.radius, Math.min(canvas.width - held.radius, nextX));
    held.y = Math.max(held.radius, held.y);
});

window.addEventListener("mouseup", function(){
    if(!held) return;
    
    let target = null;
    if(held.y < groundY - held.radius){
        for(const other of balls){
            if(other === held || isCovered(other)) continue;
            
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
    }else{
        held.y = groundY - held.radius;
    }
    held = null;
});


// 계산하고 그리기 반복
function loop(){
    update();
    smoothSnow();
    updatePieces();
    draw();
    requestAnimationFrame(loop);
}
loop();