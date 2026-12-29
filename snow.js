const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
const groundY = 300;

const snowHeight = new Array(canvas.width).fill(0);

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

    for(let i = 0; i < snowHeight.length; i++){
       ctx.fillRect(i, groundY - snowHeight[i], 1, snowHeight[i]);
    } 
}

// 계산하고 그리기 반복
function loop(){
    update();
    draw();
    requestAnimationFrame(loop);
}
loop();