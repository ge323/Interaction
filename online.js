const SUPABASE_URL = "https://mamunluhjcrmharnrqdz.supabase.co";
const SUPABASE_KEY = "sb_publishable_eh0u-VyFBgXRSovoBPrgsQ_F2pYPjWU";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
let room = null;

// 거리에 입장하기
function joinRoom(){
    room = db.channel("snow-street", { config: { presence: { key: me.id } } });
    room.on("presence", { event: "sync" }, showPlayers); // 출석부
    room.on("broadcast", { event: "move" }, onMove);     // 움직임
    room.on("broadcast", { event: "chat" }, onChat);     // 채팅
    room.on("broadcast", { event: "break" }, onBreak);   // 부서짐
    room.on("broadcast", { event: "hello" }, onHello);   // 새로 온 사람
    room.on("broadcast", { event: "world" }, onWorld);   // 지금까지의 거리
    room.on("broadcast", { event: "throw" }, onThrow);   // 던지기
    room.on("broadcast", { event: "hit" }, onHit);       // 맞음
    room.on("broadcast", { event: "smash" }, onSmash);   // 밀어서 부수기
    room.on("broadcast", { event: "act" }, onAct);       // 인사, 하트 같은 행동

    room.subscribe(function(status){
        console.log("연결 상태:", status);
        if(status !== "SUBSCRIBED") return;
        room.track({ name: myName, colors: me.colors });
        loadStreet(); // 저장된 눈사람 불러오기
        askWorld(0);
    });
}

// 접속자 목록 보여주기
function showPlayers(){
    const list = document.getElementById("playerList");
    const state = room.presenceState();
    list.innerHTML = "";

    for(const key in state){
        const item = document.createElement("li");
        const who = key === me.id ? me : others[key];
        const isFighting = who && who.zone === "arena";
        item.textContent = state[key][0].name + (key === me.id ? " (나)" : "") + (isFighting ? " ⚔️" : "");
        list.append(item);
    }
    syncPlayers(state); // 캐릭터도 맞추기
}
