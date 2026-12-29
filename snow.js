const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");

const groundY = 300;

// 길
ctx.fillStyle = "#dfe9f5";
ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);