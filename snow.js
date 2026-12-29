const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
const groundY = 300;

const snowHeight = new Array(canvas.width).fill(0);

const balls = [];
let held = null;

let grabY = 0;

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

// 원그리기
function drawCircle(x, y, radius){
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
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
}

function isCovered(ball){
    for(const other of balls){
        if(other.below === ball) return true;
    }
    return false;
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
    }
});

// 눈 잡고 굴리기
canvas.addEventListener("mousemove", function(event){
    if(!held) return;

    const mx = event.offsetX;
    const newY = event.offsetY - grabY;

    if(newY > groundY - held.radius - 10){
        const start = Math.max(0, Math.floor(Math.min(held.x, mx)));
        const end = Math.min(canvas.width - 1, Math.floor(Math.max(held.x, mx)));
    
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
    held.x = mx;
});

window.addEventListener("mouseup", function(){
    if(!held) return;
    
    let target = null;
    if(held.y < groundY - held.radius){
        for(const other of balls){
            if(other === held || isCovered(other)) continue;
            
            const isNear = Math.abs(held.x - other.x) < other.radius;
            const isAbove = held.y < other.y;
            if(isNear && isAbove && (!target || other.y < target.y)) target = other;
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
    draw();
    requestAnimationFrame(loop);
}
loop();