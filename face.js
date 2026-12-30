// ===== 표정과 혼잣말 =====

// 모닥불 앞에서 혼잣말
const fireLines = [
    "따뜻하다~", "노곤노곤해...", "고구마 있는 사람?", "불멍 최고", "코코아 마시고 싶다",
    "발가락이 돌아왔어", "5분만 더 있자", "마시멜로 구울까?", "눈사람은 못 오겠네", "집에 가기 싫다"
];
// 모닥불 앞에 친구도 있을 때
const togetherLines = [
    "같이 있으니 좋다", "무서운 얘기 해줄까?", "다음 판은 내가 이겨", "너 귀 빨개", "우리 매일 여기서 보자"
];
const sleepLines = ["음냐...", "쿨...", "눈사람아 안녕..."];

// 모닥불 가까이에 앉아 있나?
function isCozy(who){
    if(who.pose !== "sit" && who.pose !== "bench") return false;
    if(who.zone === "arena") return who.floor < -200 && Math.abs(who.x - 168) < 80;
    return Math.abs(who.x - FIRE_X) < 180;
}

// 모닥불 앞에서 40초 동안 말이 없으면 잠들기
function isAsleep(who){
    if(!isCozy(who)){
        who.cozySince = 0;
        return false;
    }
    const now = performance.now();
    if(!who.cozySince) who.cozySince = now;
    return now - Math.max(who.cozySince, who.talkTime || 0) > 40000;
}

function hasFriendNear(who){
    return [me, ...Object.values(others)].some(function(other){
        return other !== who && other.zone === who.zone
            && Math.abs(other.x - who.x) < 70 && Math.abs(other.y - who.y) < 40;
    });
}

// 지금 상황에 맞는 표정 고르기 (위에 있을수록 먼저)
function getMood(who){
    const now = performance.now();
    if(now - shockTime < 1200) return "shock";                 // 눈사람이 부서짐
    if(now - (who.happyTime || -9999) < 1800) return "laugh";  // 눈을 맞힘
    if(who.stance) return who.stance === "hero" ? "focus" : who.stance === "cheer" ? "laugh" : "happy"; // 포즈
    if(isAsleep(who)) return "sleep";
    if(now - who.chatTime < 1500) return "talk";
    if(isCozy(who) || hasCocoa(who)) return "cozy";            // 모닥불 앞이거나 코코아를 마시는 중
    if(isWaving(who)) return "happy";
    if(who.pose === "push" || who.pose === "cling") return "focus";
    if(who.y < who.floor - 1) return "laugh";                  // 점프
    if(hasFriendNear(who)) return "happy";
    return "smile";
}

// 8~16초마다 혼잣말하기
function mutterLater(){
    setTimeout(function(){
        mutter();
        mutterLater();
    }, 8000 + Math.random() * 8000);
}

function mutter(){
    if(!room || !isCozy(me) || performance.now() - me.chatTime < 7000) return;

    // 옆 사람이 방금 말했으면 이번엔 쉬기 (말풍선이 너무 많아지지 않게)
    const isBusy = Object.values(others).some(function(who){
        return isCozy(who) && performance.now() - who.chatTime < 6000;
    });
    if(isBusy) return;

    let list = fireLines;
    const hasFriend = Object.values(others).some(function(who){
        return who.zone === me.zone && isCozy(who);
    });
    if(hasFriend && Math.random() < 0.5) list = togetherLines;
    if(isAsleep(me)) list = sleepLines;

    me.chat = list[Math.floor(Math.random() * list.length)];
    me.chatTime = performance.now();
    me.isMutter = true;
    room.send({ type: "broadcast", event: "chat", payload: { id: me.id, text: me.chat, mutter: true } });
}
mutterLater();

// ----- 얼굴 그리기 (복붙용) -----
function drawFace(c, mood, seed){
    const now = performance.now();
    const isBlink = (now + (seed || 0) * 4000) % 3800 < 130; // 가끔 눈 깜빡이기

    c.save();
    c.lineCap = "round";
    c.lineWidth = 1.5;
    c.strokeStyle = "#2b2b2b";
    c.fillStyle = "#2b2b2b";

    // 눈
    c.beginPath();
    if(mood === "squeeze"){                          // > <
        c.moveTo(2, -51); c.lineTo(5, -49); c.lineTo(2, -47);
        c.moveTo(12, -51); c.lineTo(9, -49); c.lineTo(12, -47);
        c.stroke();
    }else if(mood === "cozy" || mood === "laugh"){   // ^ ^
        c.arc(4, -48, 2.2, Math.PI, 0);
        c.moveTo(12.2, -48);
        c.arc(10, -48, 2.2, 0, Math.PI, true);
        c.stroke();
    }else if(mood === "sleep" || isBlink){           // 감은 눈
        c.arc(4, -50, 2.2, 0.2, Math.PI - 0.2);
        c.moveTo(12.1, -49.6);
        c.arc(10, -50, 2.2, 0.2, Math.PI - 0.2);
        c.stroke();
    }else{                                           // 점 눈 (놀라면 크게)
        const size = mood === "shock" ? 2.3 : 1.7;
        c.arc(4, -49, size, 0, Math.PI * 2);
        c.arc(10, -49, size, 0, Math.PI * 2);
        c.fill();
    }
    if(mood === "focus"){ // 힘준 눈썹
        c.beginPath();
        c.moveTo(2, -53.5); c.lineTo(5.5, -52);
        c.moveTo(12, -53.5); c.lineTo(8.8, -52);
        c.stroke();
    }

    // 볼 (따뜻하거나 기쁘면 더 발그레)
    const isRosy = ["cozy", "laugh", "happy", "sleep"].includes(mood);
    c.fillStyle = `rgba(255, 110, 110, ${isRosy ? 0.7 : 0.4})`;
    c.beginPath();
    c.arc(1, -44.5, 2.6, 0, Math.PI * 2);
    c.arc(12.5, -44.5, 2, 0, Math.PI * 2);
    c.fill();

    // 입
    const isOpen = mood === "laugh" || (mood === "talk" && Math.floor(now / 140) % 2 === 0);
    c.beginPath();
    if(mood === "shock"){
        c.fillStyle = "#7a2e2e";
        c.ellipse(7, -42.5, 1.8, 2.4, 0, 0, Math.PI * 2);
        c.fill();
    }else if(isOpen){
        c.fillStyle = "#a33b3b";
        c.arc(7, -45, 3, 0, Math.PI);
        c.fill();
    }else if(mood === "focus" || mood === "squeeze"){
        c.moveTo(5.3, -43); c.lineTo(8.7, -43);
        c.stroke();
    }else{
        const wide = mood === "happy" || mood === "cozy" ? 2.8 : 2;
        c.arc(7, -45, wide, 0.25, Math.PI - 0.25);
        c.stroke();
    }
    c.restore();
}
