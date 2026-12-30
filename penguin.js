/* =====================================================
   penguin.js : 마을에 사는 아기 펭귄
   -----------------------------------------------------
   - 심심하면 마을을 돌아다녀요
   - 가만히 있는 사람을 찾으면 옆에 와서 앉아요
   - 모닥불 앞에서 사람이 잠들면 같이 졸아요
   - 누르면 좋아하면서 폴짝 뛰어요

   [모두에게 같은 펭귄이 보이는 방법]
   접속자 중 한 명(대표)만 펭귄이 갈 곳을 정해서 알려주고,
   나머지는 그 자리까지 걷는 모습만 각자 그려요.
   ===================================================== */

const penguin = {
    x: 860,        // 지금 위치
    goal: 860,     // 가려는 위치
    mode: "walk",  // walk(걷기), sit(앉기), sleep(졸기)
    dir: -1,       // 보는 방향 (1 오른쪽, -1 왼쪽)
    step: 0,       // 뒤뚱거림
    hopTime: -9999 // 폴짝 뛴 시각
};

// ----- 어디로 갈지 정하기 (대표만) -----

// 번호(id)가 가장 앞서는 사람이 대표예요. 대표가 나가면 다음 사람이 자동으로 이어받아요
function isPenguinHost(){
    return Object.keys(others).every(function(id){ return me.id < id; });
}

setInterval(function(){
    if(!room || !myName || !isPenguinHost()) return;

    const friend = findStillPerson();
    let next;
    if(friend){
        const side = friend.x > canvas.width - 80 ? -1 : 1;     // 벽 쪽이면 반대편에 앉기
        next = { goal: friend.x + side * 32, mode: isAsleep(friend) ? "sleep" : "sit" };
    }else if(Math.random() < 0.5){
        next = { goal: 320 + Math.random() * 720, mode: "walk" }; // 산책
    }else{
        return; // 가끔은 그냥 서 있기
    }
    next.goal = Math.round(next.goal);

    // 달라진 게 없으면 보내지 않아서 전송량을 아껴요
    if(next.goal === penguin.goal && next.mode === penguin.mode) return;
    next.type = "penguin";
    setPenguinGoal(next);
    room.send({ type: "broadcast", event: "act", payload: next });
}, 4000);

// 마을에서 지난번 확인 때와 같은 자리에 있는 사람 중, 펭귄과 가장 가까운 사람
function findStillPerson(){
    let found = null;
    for(const who of [me, ...Object.values(others)]){
        const isStill = Math.abs(who.x - who.penguinSaw) < 3; // 4초 전 위치와 비교
        who.penguinSaw = who.x;                               // 다음 비교를 위해 기억하기
        if(who.zone !== "village" || !isStill || who.pose === "angel") continue;
        if(!found || Math.abs(who.x - penguin.x) < Math.abs(found.x - penguin.x)) found = who;
    }
    return found;
}

function setPenguinGoal(data){
    penguin.goal = Math.max(20, Math.min(canvas.width - 20, Number(data.goal) || 0));
    penguin.mode = data.mode;
}

// ----- 쓰다듬기 -----

// 펭귄을 눌렀으면 true
function clickPenguin(mx, my){
    if(isArena() || held) return false;
    if(Math.abs(mx - penguin.x) > 20 || my < groundY - 40 || my > groundY + 10) return false;
    if(my > groundY - 18 && penguin.x < 290) return false; // 의자와 겹치는 아래쪽은 의자에 양보

    // 눈덩이와 겹쳐 있으면 눈덩이를 먼저 집게 하기
    const onBall = balls.some(function(ball){
        return isVisible(ball) && Math.hypot(mx - ball.x, my - ball.y) <= ball.radius;
    });
    if(onBall) return false;
    sendAct({ type: "pet" }); // action.js
    return true;
}

function petPenguin(){
    penguin.hopTime = performance.now();
    addHearts(penguin.x, groundY - 38, "village");
}

// ----- 움직이고 그리기 -----

function drawPenguin(){
    const gap = penguin.goal - penguin.x;
    const isMoving = Math.abs(gap) > 2;
    const isSliding = Math.abs(gap) > 220; // 멀면 배로 미끄러져 가기!
    if(isMoving){
        penguin.dir = Math.sign(gap);
        penguin.x += penguin.dir * Math.min(Math.abs(gap), isSliding ? 4 : 1.3);
        penguin.step += 0.25;
    }
    if(isArena()) return; // 결투장에서는 보이지 않아요 (움직임은 계속)

    const now = performance.now();
    const hopAge = now - penguin.hopTime;
    const hop = hopAge < 900 ? Math.abs(Math.sin(hopAge / 900 * Math.PI * 2)) * 16 : 0; // 두 번 폴짝
    const isResting = !isMoving && penguin.mode !== "walk";
    const isSleeping = isResting && penguin.mode === "sleep";
    const waddle = isMoving ? Math.sin(penguin.step) * 0.13 : 0; // 뒤뚱뒤뚱

    ctx.save();
    ctx.translate(penguin.x, groundY + 6 - hop);
    ctx.scale(penguin.dir, 1);
    if(isSliding){           // 배를 깔고 눕기
        ctx.translate(-14, -10);
        ctx.rotate(1.35);
    }else{
        ctx.rotate(waddle);
        if(isResting) ctx.translate(0, 4); // 앉으면 조금 낮아지기
    }
    drawPenguinBody(isSleeping, hop > 0 || isSliding);
    ctx.restore();

    if(isSleeping){ // 졸 때 작은 z
        const rise = (now / 2000) % 1;
        ctx.save();
        ctx.globalAlpha = 1 - rise;
        ctx.fillStyle = "#cfe3ff";
        ctx.font = "12px Jua, sans-serif";
        ctx.fillText("z", penguin.x + 14 + rise * 8, groundY - 34 - rise * 18);
        ctx.restore();
    }
}

// 펭귄 몸 (복붙용). (0, 0)은 발밑, 오른쪽이 앞
function drawPenguinBody(isSleeping, isHappy){
    // 발
    ctx.fillStyle = "#f5a742";
    ctx.beginPath();
    ctx.ellipse(-5, -1, 6, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -1, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // 몸
    ctx.fillStyle = "#4a5d80";
    ctx.beginPath();
    ctx.ellipse(0, -18, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // 하얀 배와 얼굴
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(4, -13, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(5, -25, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // 날개 (기분 좋으면 위로 번쩍)
    ctx.fillStyle = "#3d4e6e";
    ctx.save();
    ctx.translate(-9, -21);
    ctx.rotate(isHappy ? 2.2 : 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 6, 4, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 목도리
    ctx.fillStyle = "#6fd3b8";
    ctx.beginPath();
    ctx.roundRect(-11, -20, 24, 5, 2.5);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-10, -18, 5, 11, 2);
    ctx.fill();
    // 눈
    ctx.strokeStyle = "#2b2b2b";
    ctx.fillStyle = "#2b2b2b";
    ctx.lineWidth = 1.5;
    if(isSleeping || isHappy){
        for(const x of [3, 10]){
            ctx.beginPath();
            if(isHappy) ctx.arc(x, -26, 1.8, Math.PI, 0);
            else ctx.arc(x, -28, 1.8, 0.2, Math.PI - 0.2);
            ctx.stroke();
        }
    }else{
        drawCircle(3, -27, 1.6);
        drawCircle(10, -27, 1.6);
    }
    // 부리와 볼
    ctx.fillStyle = "#f5a742";
    ctx.beginPath();
    ctx.moveTo(4.5, -25); ctx.lineTo(9.5, -25); ctx.lineTo(7.5, -21.5);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 130, 130, 0.55)";
    drawCircle(0.5, -23.5, 1.9);
    drawCircle(12, -23.5, 1.5);
}
