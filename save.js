// ===== 눈사람 저장하기 =====
const KEEP_HOURS = 24; // 마지막으로 만진 뒤 이 시간이 지나면 녹아요

// 놓은 눈덩이가 속한 눈사람 전체를 저장 (시간도 새로 고침)
async function saveStack(ball){
    if(!room || ball.zone !== "village") return; // 결투장 눈사람은 저장하지 않기
    const rows = getStack(ball).map(function(part){
        const data = packBall(part);
        delete data.holder; // 누가 잡았는지는 저장하지 않기
        delete data.ammo;
        delete data.zone;
        data.updated_at = new Date().toISOString();
        return data;
    });
    const { error } = await db.from("balls").upsert(rows); // 있으면 고치고, 없으면 추가
    if(error) console.log("저장 실패:", error.message);
}

// 부서진 눈덩이들을 지우기
async function removeSaved(ids){
    const { error } = await db.from("balls").delete().in("id", ids);
    if(error) console.log("삭제 실패:", error.message);
}

// 입장할 때 저장된 거리 불러오기
async function loadStreet(){
    const limit = new Date(Date.now() - KEEP_HOURS * 60 * 60 * 1000).toISOString();

    await db.from("balls").delete().lt("updated_at", limit); // 오래된 눈사람은 녹이기
    const { data, error } = await db.from("balls").select("id, x, y, radius, below");
    if(error){
        console.log("불러오기 실패:", error.message);
        return;
    }

    const added = data.filter(function(row){ return !findBall(row.id); });
    for(const row of added) applyBall({ ...row, holder: null });
    for(const row of added){ // 모두 만든 다음 위아래를 연결
        const ball = findBall(row.id);
        if(ball) ball.below = findBall(row.below);
    }
}
