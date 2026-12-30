/* =====================================================
   pose.js : 포즈 취하기 (숫자 7)
   -----------------------------------------------------
   - 7을 누를 때마다 만세 → 브이 → 하트 → 히어로 순서로 바뀌어요
   - 눈사람 꼭대기에 올라서면 저절로 만세!
   - 움직이거나 뛰면 포즈가 풀려요
   ===================================================== */

const poseNames = ["cheer", "victory", "heart", "hero"];

// 다음 포즈로 바꾸기
function nextPose(){
    if(held || clingBall || me.sitting || me.y !== me.floor){
        showHint("서 있을 때 포즈를 취할 수 있어요");
        return;
    }
    const now = poseNames.indexOf(me.stance);              // 지금 포즈의 번호 (없으면 -1)
    const next = poseNames[(now + 1) % poseNames.length];  // 끝까지 가면 처음으로
    sendAct({ type: "pose", name: next });
}

// 포즈 시작하기 (친구의 포즈도 여기로 와요)
function startPose(who, name){
    if(!poseNames.includes(name)) return;
    who.stance = name;
    who.stanceX = who.goal === undefined || who.goal === null ? who.x : who.goal; // 이 자리에서 벗어나면 풀기
    who.stanceTime = performance.now();
    if(name === "heart") addHearts(who.x, groundY - 85 + who.y, who.zone);
}

// 포즈를 유지할 수 있는지 확인하기 (캐릭터를 그릴 때마다 불러요)
function checkPose(who){
    if(!who.stance) return;
    const isMoved = Math.abs(who.x - who.stanceX) > 8 && performance.now() - who.stanceTime > 600;
    const isBusy = who.pose !== "walk" || who.load > 0 || who.y < who.floor - 1;
    if(isMoved || isBusy) who.stance = null;
}

// 눈사람 꼭대기에 막 올라섰는지 확인하기 (moveMe에서 불러요)
let wasOnTop = false;

function checkTop(){
    const ball = me.floor < 0 && me.y === me.floor ? findBallFloor(me.x, me.y) : null;
    const isOnTop = Boolean(ball) && getTop(ball) === me.floor;
    if(isOnTop && !wasOnTop && !held) sendAct({ type: "pose", name: "cheer" });
    wasOnTop = isOnTop;
}

// ----- 팔 그리기 (복붙용) -----
// 팔 하나는 점 세 개(어깨, 팔꿈치, 손)를 이은 선이에요
function drawPoseArms(c, who){
    const sway = Math.sin(performance.now() / 160) * 3; // 신나게 흔들기
    const arms = {
        cheer:   [[-8, -30, -21, -46, -20 - sway, -70], [8, -30, 21, -46, 20 + sway, -70]],
        victory: [[-8, -30, -20, -23, -11, -15],        [8, -30, 20, -34, 21, -50]],
        heart:   [[-8, -30, -24, -58, -2, -86],         [8, -30, 24, -58, 2, -86]],
        hero:    [[-8, -30, -20, -23, -11, -15],        [8, -30, 18, -46, 27, -68]]
    }[who.stance];

    for(const [color, width] of [["rgba(0, 0, 0, 0.25)", 9], [who.colors.coat, 7]]){
        c.strokeStyle = color;
        c.lineWidth = width;
        c.lineJoin = "round";
        for(const arm of arms){
            c.beginPath();
            c.moveTo(arm[0], arm[1]);
            c.lineTo(arm[2], arm[3]);
            c.lineTo(arm[4], arm[5]);
            c.stroke();
        }
    }
    if(who.stance === "victory"){ // 손가락 브이
        c.strokeStyle = who.colors.face;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(21, -54); c.lineTo(17, -64);
        c.moveTo(21, -54); c.lineTo(26, -64);
        c.stroke();
        c.fillStyle = who.colors.face;
        c.beginPath();
        c.arc(21, -53, 4, 0, Math.PI * 2);
        c.fill();
    }
}
