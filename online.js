const SUPABASE_URL = "https://mamunluhjcrmharnrqdz.supabase.co";
const SUPABASE_KEY = "sb_publishable_eh0u-VyFBgXRSovoBPrgsQ_F2pYPjWU";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
let room = null;

// 거리에 입장하기
function joinRoom(){
    room = db.channel("snow-street");
    room.on("presence", { event: "sync" }, showPlayers); // 출석부가 바뀌면

    room.subscribe(function(status){
        console.log("연결 상태:", status);
        if(status === "SUBSCRIBED") room.track({ name: myName }); // 출석 체크
    });
}

// 접속자 목록 보여주기
function showPlayers(){
    const list = document.getElementById("playerList");
    const state = room.presenceState();
    list.innerHTML = "";

    for(const key in state){
        const item = document.createElement("li");
        item.textContent = state[key][0].name;
        list.append(item);
    }
}