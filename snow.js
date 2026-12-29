const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");

const groundY = 300;
let x = 100;
let radius = 40;
function draw(){
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#dfe9f5";
    ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);
    
    // 눈덩이
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, groundY - radius, radius, 0, Math.PI * 2); //길 위에 눈덩이 위치
    ctx.fill();
}

let isDragging = false;

// 마우스 움직일 때 마다 실행
canvas.addEventListener("mousedown", function(event){
    const dx = event.offsetX - x;
    const dy = event.offsetY - (groundY - radius);
    const distance = Math.hypot(dx, dy);

    if(distance <= radius){
        isDragging = true;
    }
});

console.log("잡고 있냐?", isDragging);
canvas.addEventListener("mousemove", function(event){
    if(!isDragging) return;

    x = event.offsetX;
    draw();
});

window.addEventListener("mouseup", function(){
    isDragging = false;
});

draw();