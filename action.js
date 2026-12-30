/* =====================================================
   action.js : 숫자 키(1~7)로 하는 행동 모음
   -----------------------------------------------------
   1 손 흔들기   2 하트   3 눈 천사   4 마시멜로   5 코코아   6 눈사람 흔들기   7 포즈

   [행동 하나가 처리되는 순서]
   ① 키나 버튼을 누름        → doAction(번호)
   ② 할 수 있는 상황인지 확인 → 안 되면 showHint로 안내
   ③ 내 화면에 적용하고 전송  → sendAct(내용)
   ④ 친구 화면이 받아서 적용  → onAct → applyAct
   ===================================================== */

// 행동이 지속되는 시간 (1000 = 1초)
const WAVE_TIME = 1800;
const COCOA_TIME = 15000;

// 마시멜로가 익는 시간
const ROAST_GOOD = 5000;  // 5초부터 노릇노릇
const ROAST_BURN = 10000; // 10초부터 까맣게 탐

// ----- ① 키보드와 버튼 -----

window.addEventListener("keydown", function(event){
    if(!myName || event.repeat || event.target.tagName === "INPUT") return; // 채팅 중에는 무시
    if(event.ctrlKey || event.metaKey || event.altKey) return;              // 브라우저 단축키(Ctrl+1 등)는 그대로 두기
    const number = event.code.replace("Digit", "").replace("Numpad", "");   // "Digit1" → "1"
    if(["1", "2", "3", "4", "5", "6", "7"].includes(number)) doAction(Number(number));
});

// 채팅칸에 커서가 있을 때도 숫자 키로 행동하기
// "4"만 치고 0.5초 멈추면 행동, "4시에 보자"처럼 이어서 치면 채팅이에요
const chatBox = document.getElementById("chatInput");
let digitTimer = null;

function isActionText(text){
    return ["1", "2", "3", "4", "5", "6", "7"].includes(text);
}

chatBox.addEventListener("input", function(){
    clearTimeout(digitTimer); // 글자를 칠 때마다 다시 기다리기
    if(!isActionText(chatBox.value)) return;
    digitTimer = setTimeout(function(){
        const number = Number(chatBox.value);
        chatBox.value = "";
        doAction(number);
    }, 500);
});

// 화면 오른쪽 위의 버튼들. data-action에 적힌 번호를 읽어요
for(const button of document.querySelectorAll("#actionBar [data-action]")){
    button.addEventListener("click", function(){
        button.blur(); // 버튼에 초점이 남으면 스페이스를 누를 때 또 눌려서
        doAction(Number(button.dataset.action));
    });
}

// ----- ② 번호에 맞는 행동 하기 -----

function doAction(number){
    if(!myName) return;
    if(number === 1) sendAct({ type: "wave" });
    if(number === 2) sendAct({ type: "heart" });
    if(number === 3) lieDown();
    if(number === 4) roast();
    if(number === 5) giveCocoa();
    if(number === 6) shakeSnowman(); // share.js
    if(number === 7) nextPose();     // pose.js
}

// ----- ③ 보내기 -----

// 내 화면에 먼저 적용하고, 친구들에게도 알리기
function sendAct(data){
    data.id = me.id;
    applyAct(me, data);
    if(room) room.send({ type: "broadcast", event: "act", payload: data });
}

// ----- ④ 받기 -----

function onAct(message){
    const data = message.payload;
    if(data.type === "penguin"){ // 펭귄 소식은 penguin.js에서 처리
        setPenguinGoal(data);
        return;
    }
    if(data.type === "melt"){ // 모닥불 옆에서 녹는 눈 (melt.js)
        applyMelt(data);
        return;
    }
    const who = others[data.id];
    if(who) applyAct(who, data);
}

// 행동한 사람(who)의 화면 모습을 바꾸기. 내 행동과 친구 행동이 모두 여기로 와요
function applyAct(who, data){
    const now = performance.now();

    if(data.type === "wave"){
        who.waveTime = now;
        if(who !== me && !data.isReply) waveBack(who); // 인사를 받았으면 나도 인사
    }
    if(data.type === "heart"){
        who.happyTime = now;
        addHearts(who.x, groundY - 70 + who.y, who.zone);
    }
    if(data.type === "roast") who.roastStart = now;
    if(data.type === "eat") showEaten(who, data.result);
    if(data.type === "cocoa"){
        who.cocoaTime = now;
        const friend = data.to === me.id ? me : others[data.to]; // 받은 사람
        if(friend){
            friend.cocoaTime = now;
            say(friend, "고마워!");
        }
    }
    if(data.type === "pose") startPose(who, data.name); // pose.js
    if(data.type === "bump") bumpSnowman(who, data); // 눈사람 흔들기 (share.js)
    if(data.type === "wish") addWish(who, data.text); // nature.js
    if(data.type === "pet") petPenguin();              // penguin.js
}

// ----- 1. 손 흔들기 -----

// 가까이 있는 친구가 인사하면 0.5초 뒤에 나도 저절로 손 흔들기
function waveBack(friend){
    const isNear = friend.zone === me.zone && Math.abs(friend.x - me.x) < 140;
    const justWaved = performance.now() - (me.waveTime || -9999) < 5000;
    if(!isNear || justWaved || held) return;

    setTimeout(function(){
        // isReply를 붙여서, 답인사에 또 답인사하는 무한 반복을 막아요
        sendAct({ type: "wave", isReply: true });
    }, 500);
}

function isWaving(who){
    return performance.now() - who.waveTime < WAVE_TIME;
}

// ----- 3. 눈 천사 -----

// 눈밭에 눕기. 움직이면 일어나고, 누웠던 자리에 천사 자국이 남아요 (nature.js)
function lieDown(){
    if(me.pose === "angel" && me.sitting){ // 이미 누워 있으면 일어나기
        standUp();
        return;
    }
    if(held || clingBall || me.floor !== 0 || me.y !== 0){
        showHint("땅에 서 있을 때 누울 수 있어요");
        return;
    }
    me.seatX = me.x;
    stopWalk();
    me.sitting = true; // 앉기와 같은 방식이라 staySitting()이 알아서 일으켜줘요
    me.pose = "angel";
    me.step = 0;
}

// ----- 4. 마시멜로 -----

// 처음 누르면 굽기 시작, 다시 누르면 먹기
function roast(){
    if(!isCozy(me)){
        showHint("모닥불 앞에 앉아서 구워보세요 (C 앉기)");
        return;
    }
    if(!me.roastStart){
        sendAct({ type: "roast" });
        showHint("노릇노릇해지면 4를 한 번 더! 오래 두면 타요");
        return;
    }
    const time = performance.now() - me.roastStart;
    let result = "good";
    if(time < ROAST_GOOD) result = "raw";
    if(time > ROAST_BURN) result = "burnt";
    sendAct({ type: "eat", result: result });
}

function showEaten(who, result){
    who.roastStart = 0;
    if(result === "good"){
        who.happyTime = performance.now(); // 활짝 웃기
        addHearts(who.x, groundY - 70 + who.y, who.zone);
        say(who, "겉바속촉! 완벽해");
    }
    if(result === "raw") say(who, "아직 덜 구워졌어");
    if(result === "burnt") say(who, "까맣게 탔다...");
}

// ----- 5. 코코아 -----

// 가장 가까운 친구에게 건네기. 근처에 아무도 없으면 혼자 마시기
function giveCocoa(){
    let friendId = null;
    let best = 110; // 이 거리 안에 있어야 건넬 수 있어요
    for(const id in others){
        const distance = Math.abs(others[id].x - me.x);
        if(others[id].zone === me.zone && distance < best){
            best = distance;
            friendId = id;
        }
    }
    if(!friendId) showHint("친구 옆에서 누르면 코코아를 건네줄 수 있어요");
    sendAct({ type: "cocoa", to: friendId });
}

function hasCocoa(who){
    return performance.now() - who.cocoaTime < COCOA_TIME;
}

// ----- 도우미 함수 -----

// 하얀 말풍선으로 짧게 말하기 (모든 화면이 각자 띄워서 따로 보내지 않아요)
function say(who, text){
    who.chat = text;
    who.chatTime = performance.now();
    who.isMutter = true;
}

// 나에게만 보이는 안내 글
let hintText = "";
let hintTime = -9999;

function showHint(text){
    hintText = text;
    hintTime = performance.now();
}

function drawHint(){
    // 노릇노릇하게 익은 동안 먹으라고 알려주기
    const roastTime = performance.now() - me.roastStart;
    if(me.roastStart && roastTime > ROAST_GOOD && roastTime < ROAST_BURN){
        showHint("지금이야! 4를 눌러서 먹기");
    }

    if(performance.now() - hintTime > 3500) return;
    ctx.save();
    ctx.font = "18px Jua, sans-serif";
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1b2a49";
    ctx.fillStyle = "#ffe9a8";
    ctx.strokeText(hintText, canvas.width / 2, 150 - skyTop);
    ctx.fillText(hintText, canvas.width / 2, 150 - skyTop);
    ctx.restore();
}

// ----- 하트 효과 -----

const hearts = []; // 떠오르는 하트들

function addHearts(x, y, zone){
    for(let i = 0; i < 5; i++){
        hearts.push({
            x: x + (Math.random() - 0.5) * 40,
            y: y - Math.random() * 10,
            size: 5 + Math.random() * 5,
            delay: i * 150,               // 하나씩 차례로 나오게
            start: performance.now(),
            zone: zone                    // 다른 동네의 하트는 안 보이게
        });
    }
    playPop(zone); // sound.js
}

function drawHearts(){
    for(let i = hearts.length - 1; i >= 0; i--){ // 지우면서 돌기 때문에 뒤에서부터
        const heart = hearts[i];
        const age = performance.now() - heart.start - heart.delay;
        if(age > 1800){
            hearts.splice(i, 1);
            continue;
        }
        if(age < 0 || heart.zone !== me.zone) continue;

        const rise = age / 1800; // 0 → 1
        ctx.save();
        ctx.globalAlpha = 1 - rise;
        ctx.translate(heart.x + Math.sin(rise * 8) * 5, heart.y - rise * 60);
        ctx.fillStyle = "#ff7a9c";
        drawHeartShape(heart.size);
        ctx.restore();
    }
}

// 곡선 두 개를 이어 붙이면 하트가 돼요
function drawHeartShape(size){
    ctx.beginPath();
    ctx.moveTo(0, size);
    ctx.bezierCurveTo(-size * 1.8, -size * 0.2, -size * 0.8, -size * 1.4, 0, -size * 0.4);
    ctx.bezierCurveTo(size * 0.8, -size * 1.4, size * 1.8, -size * 0.2, 0, size);
    ctx.fill();
}

// ----- 손에 든 물건 그리기 (drawCharacter 안에서 불러요) -----
// 캐릭터 기준 좌표라서 (0, 0)은 발밑, 오른쪽이 앞이에요

function drawItem(c, who){
    const now = performance.now();

    // 마시멜로 꼬치
    if(who.roastStart){
        const time = now - who.roastStart;
        c.strokeStyle = "#8a6a4a";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(12, -30);
        c.lineTo(38, -36);
        c.stroke();

        c.fillStyle = "#ffffff";                          // 말랑말랑
        if(time > ROAST_GOOD) c.fillStyle = "#e8b064";    // 노릇노릇
        if(time > ROAST_BURN) c.fillStyle = "#3a2a22";    // 까맣게 탐
        c.beginPath();
        c.roundRect(34, -42, 11, 10, 4);
        c.fill();
        if(time > ROAST_BURN){                            // 연기
            c.fillStyle = "rgba(200, 200, 200, 0.5)";
            const smoke = (now / 900) % 1;
            c.beginPath();
            c.arc(40 + Math.sin(now / 200) * 2, -46 - smoke * 18, 3 + smoke * 3, 0, Math.PI * 2);
            c.fill();
        }
        return; // 꼬치를 들고 있으면 컵은 안 그리기
    }

    // 코코아 컵
    if(hasCocoa(who) && !who.load){
        c.fillStyle = "#e85d5d";
        c.beginPath();
        c.roundRect(11, -37, 11, 11, 3);
        c.fill();
        c.fillStyle = "#6b3f2a"; // 코코아
        c.fillRect(12.5, -37, 8, 2.5);
        c.strokeStyle = "rgba(255, 255, 255, 0.7)"; // 모락모락 김
        c.lineWidth = 1.5;
        c.beginPath();
        for(let i = 0; i < 2; i++){
            const x = 14.5 + i * 4;
            c.moveTo(x, -40);
            c.quadraticCurveTo(x + Math.sin(now / 250 + i) * 4, -46, x, -51);
        }
        c.stroke();
    }
}
