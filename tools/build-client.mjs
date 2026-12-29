import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
const root = new URL("../../", import.meta.url);
let html = readFileSync(new URL("free4talk/index.html", root), "utf8");
const sourceHash = createHash("sha256").update(html).digest("hex");
function replaceOnce(from, to, label) {
  const first = html.indexOf(from);
  if (first < 0 || html.indexOf(from, first + 1) >= 0)
    throw new Error(`patch ${label}: expected exactly one match`);
  html = html.slice(0, first) + to + html.slice(first + from.length);
}
const lobbyButton = `<button id="lobbyBtn" class="bar" style="font-family:inherit;font-size:12.5px;padding:5px 12px;border-radius:999px;cursor:pointer;background:#2c2318;color:#d8c9a8;border:1px solid #4a3a26">الاسم والروم</button>`;
replaceOnce(`  \n  <div class="difficulty"`, `  ${lobbyButton}\n  <div class="difficulty"`, "lobby button");
/* Rooms lobby fixes: lobbyBtn was display:none in the shared CSS
   (Free4Talk has no name entry), and the lobby card could clip on
   short stages. Show the button only in the lobby, give it its own
   phone grid row, and let the card scroll inside the stage. */
replaceOnce(`  #lobbyBtn{display:none}`, `  #lobbyBtn{display:none}
  body.f4t-lobby #lobbyBtn{display:inline-flex;align-items:center;justify-content:center;
    white-space:nowrap;flex:none}
  .lobby-overlay{overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box}
  .lobby-card{max-height:calc(100dvh - 32px);overflow-y:auto;
    overscroll-behavior:contain;box-sizing:border-box;margin:auto}
  .lobby-card input{box-sizing:border-box}
  /* Phone lobby grid lives in the late Rooms block before
     the closing style tag: this early spot is overridden by the shared
     phone-lobby CSS, which auto-placed #lobbyBtn into a fifth
     full-width row and ate half the phone screen (Farouk). */
  /* Rooms end-card names (Farouk): entered names are plain text,
     not the Free4Talk profile iframe, so the shared dark-brown
     plate turned score names into invisible black bars (dark
     text on dark plate, contrast 1.01) and title names into
     ugly black pills. In the end card the name is text again:
     gold Amiri/Georgia in the title like the draw button,
     dark brown on the cream score panel, no plate at all.
     Width caps keep the old plate maxima; height follows the
     line so Arabic glyphs are never clipped by a 19px box. */
  body .end-card .f4t-name{background:transparent;border-color:transparent;
    box-shadow:none;color:inherit;font:inherit;width:auto;height:auto;
    max-width:min(176px,52vw);min-width:0;padding:0 2px;line-height:1.35;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
  body .end-card h2 .f4t-name{color:#e6c98a;width:auto;height:auto;max-width:min(190px,62vw)}
  body .end-card .end-score-line .who{flex:1 1 auto}
  /* Rooms share/exit panel: same walnut/brass card as manage. */
  #roomBtn{display:none}
  body.room-connected #roomBtn{display:inline-block}
  .room-overlay{position:fixed;inset:0;z-index:97;display:none;align-items:center;
    justify-content:center;background:rgba(20,15,10,.45);backdrop-filter:blur(2px);
    padding:12px;box-sizing:border-box}
  .room-overlay.open{display:flex}
  .room-card{width:min(404px,100%);max-height:min(92dvh,560px);overflow:auto;
    background:linear-gradient(165deg,#3a2c1c,#241a10);border:1px solid #8a6d3f;
    border-radius:16px;padding:14px 16px;box-shadow:0 18px 50px rgba(0,0,0,.5);
    color:#f3e9d2;text-align:center}
  .room-title{font-size:19px;font-weight:700}
  .room-sub{font-size:12.5px;color:#cbbd97;margin:3px 0 10px;line-height:1.5}
  .room-code-big{direction:ltr;font-size:34px;font-weight:700;letter-spacing:8px;
    color:#e6c98a;line-height:1.3;font-variant-numeric:tabular-nums}
  .room-link{width:100%;box-sizing:border-box;direction:ltr;text-align:center;
    font-family:inherit;font-size:13px;padding:9px 10px;border-radius:10px;
    border:1.5px solid #8a6d3f;background:#fffdf6;color:#3a2a1d;outline:none;margin:8px 0}
  .room-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:6px}
  .room-card button{font-family:inherit;font-size:14px;font-weight:700;min-height:44px;
    padding:8px 10px;border-radius:999px;cursor:pointer;background:#2c2318;
    color:#e8d9ae;border:1px solid #8a6d3f}
  .room-card button:hover{background:#3d2f1e}
  .room-card button.room-primary{background:linear-gradient(180deg,#c9a86a,#a9854e);
    color:#2e2415;border-color:#f0dcae}
  .room-card button.room-danger{color:#f0b8a8;border-color:#9c6658}
  .room-msg{font-size:12.5px;color:#e6c98a;min-height:18px;margin-top:8px;line-height:1.5}
  @media (max-height:420px) and (max-width:900px){
    body.f4t-active.f4t-lobby .mode-bar{flex-wrap:wrap;overflow:visible}
    .lobby-card{padding:14px 20px}
    .lobby-card h2{font-size:22px}
    .lobby-card label{margin:10px 0 4px}
    .lobby-card input{padding:8px 12px}
    .lobby-card p{font-size:12px;line-height:1.5}
    .lobby-card .lobby-err{min-height:10px;margin-top:4px}
    .lobby-card button{padding:8px 28px;margin-top:4px}
    .lobby-card .lobby-by{margin-top:6px}
  }`, "lobby button visibility and card clip");

/* Late Rooms phone header/lobby + restart (Farouk 2026-12-29):
   inserted before </style> so it wins over shared phone CSS.
   Portrait lobby: modes own one 4-across row, difficulty one
   row, counts share a row with Name & room, host one row.
   No fifth auto-placed row. PC widths/heights match none. */
const roomsLateCss = `

  /* Rooms manage table redesign: entered names are text, so
     fixed-width plates clipped them in RTL. Names wrap fully;
     team cards are separate and any two players can be tapped
     to swap, giving every pairing. */
  .manage-card{width:min(460px,100%)}
  .manage-row{display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:center;gap:8px;padding:9px 10px}
  .manage-row .f4t-avatar{width:32px;height:32px;display:grid;place-items:center;border-radius:50%;background:#4a3421;color:#ffe9a8;font-weight:800}
  .manage-row>.f4t-name{width:auto!important;height:auto!important;min-width:0;padding:5px 10px;line-height:1.45;text-align:start;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;font-size:16px}
  .manage-row .manage-badge{grid-column:2;justify-self:start}
  .manage-row>button{grid-column:3;grid-row:1 / span 2;margin:0;min-height:40px}
  .manage-confirm{grid-column:1 / -1}
  .team-panel{display:block;padding:12px}
  .team-title{font-size:19px;font-weight:800;color:#e6c98a;text-align:center}
  .team-hint{text-align:center;color:#cbbd97;font-size:13px;line-height:1.6;margin:2px 0 10px}
  .team-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}
  .team-card{border:1px solid rgba(212,175,55,.38);border-radius:13px;padding:9px;background:rgba(255,233,168,.06);min-width:0}
  .team-card h4{margin:0 0 8px;text-align:center;color:#ffe9a8;font-size:16px}
  .team-player{display:block;width:100%;box-sizing:border-box;margin:6px 0!important;min-height:44px;padding:8px 10px!important;border-radius:11px!important;text-align:center;font-size:16px!important;font-weight:700;line-height:1.45;white-space:normal;overflow-wrap:anywhere}
  .team-player .f4t-name{width:auto!important;height:auto!important;padding:0;background:transparent;border:0;box-shadow:none;color:inherit;font:inherit;white-space:normal;overflow:visible;overflow-wrap:anywhere}
  .manage-badge.device{background:#5a4632;color:#f0dcae}
  .team-player.selected{background:#b08d57!important;color:#241b10!important;border-color:#ffe9a8!important;box-shadow:0 0 0 2px rgba(255,233,168,.35)}
  @media (max-width:380px){.team-grid{grid-template-columns:1fr}.manage-row{grid-template-columns:32px minmax(0,1fr)}.manage-row>button{grid-column:2;grid-row:auto;justify-self:start}}
  /* Late Rooms phone header/lobby + restart (Farouk) */
  #hostRestartBtn{background:#b08d57;color:#241b10;border-color:#f0dcae;font-weight:700}
  @media (max-width:620px){
    header{height:44px;min-height:44px;flex-wrap:nowrap;overflow:hidden}
    body.f4t-lobby header h1{font-size:16px;padding-inline:2px}
    body.f4t-lobby .game-controls{gap:3px;min-width:0}
    body.f4t-lobby .game-controls button{min-height:34px;padding:2px 6px;font-size:12px}
    #roomBtn{max-width:104px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    body.f4t-lobby .mode-bar{display:grid!important;
      grid-template-columns:minmax(0,1fr) minmax(0,1fr);
      grid-template-areas:"modes modes" "difficulty difficulty" "lobby nameRoom" "host host";
      row-gap:4px;column-gap:6px;padding:5px 6px;align-items:center}
    body.f4t-lobby #modes{grid-area:modes;display:grid;
      grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;width:100%}
    body.f4t-lobby #difficulty:not([style*="none"]){grid-area:difficulty;
      display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));
      gap:4px;width:100%}
    body.f4t-lobby #lobbyInfo{grid-area:lobby;text-align:center;
      font-size:12px;line-height:1.3;align-self:center}
    body.f4t-lobby #lobbyBtn{grid-area:nameRoom;width:100%;min-height:38px}
    body.f4t-lobby .host-controls.open{grid-area:host;display:grid;
      grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;width:100%}
    body.f4t-lobby .mode-bar button,body.f4t-lobby .host-controls button{
      min-height:38px;padding:4px 3px;font-size:12px;line-height:1.3;
      white-space:normal;overflow:visible}
    /* In play on phone (Farouk screenshot): a running table
       (vs computer keeps lobby state) must not carry the lobby
       mode/difficulty/name-room/start rows over the felt. They
       collapse behind the header Controls toggle as a sheet;
       header row stays one compact row. PC matches nothing. */
    body.rooms-playing header h1,body.rooms-playing header .by,
    body.rooms-playing header .sub{display:none!important}
    body.rooms-playing #headerToggle{display:inline-flex!important;
      min-width:44px;min-height:34px;padding:0 8px;flex:none}
    body.rooms-playing #headerToggle .ht-label{display:none}
    body.rooms-playing:not(.header-open) .mode-bar{display:none!important}
    body.rooms-playing.f4t-lobby.header-open .mode-bar{
      position:fixed;top:44px;inset-inline:6px;z-index:60;width:auto;
      max-width:none;max-height:calc(100dvh - 56px);overflow-y:auto;
      overscroll-behavior:contain;background:rgba(36,27,18,.97);
      border:1px solid #4a3a26;border-radius:12px;
      box-shadow:0 18px 34px rgba(0,0,0,.45)}
    body.f4t-lobby:not(.f4t-controller) .mode-bar{
      grid-template-areas:"lobby nameRoom";row-gap:0}
    body:not(.f4t-lobby) .host-controls{flex-wrap:wrap;row-gap:4px}
  }
  @media (max-height:420px) and (max-width:900px){
    body.f4t-lobby .mode-bar{display:grid!important;
      grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);
      grid-template-areas:"modes difficulty" "lobby nameRoom" "host host";
      row-gap:3px;column-gap:6px;padding:4px 6px;align-items:center}
    body.f4t-lobby #modes{grid-area:modes;display:grid;
      grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;width:100%}
    body.f4t-lobby #difficulty:not([style*="none"]){grid-area:difficulty;
      display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));
      gap:3px;width:100%}
    body.f4t-lobby #lobbyInfo{grid-area:lobby;text-align:center;font-size:11.5px}
    body.f4t-lobby #lobbyBtn{grid-area:nameRoom;width:100%;min-height:34px}
    body.f4t-lobby .host-controls.open{grid-area:host;display:grid;
      grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:3px;width:100%}
    body.f4t-lobby .mode-bar button,body.f4t-lobby .host-controls button{
      min-height:34px;padding:2px 3px;font-size:11.5px;line-height:1.25;
      white-space:normal;overflow:visible}
    body.rooms-playing header h1,body.rooms-playing header .by,
    body.rooms-playing header .sub{display:none!important}
    body.rooms-playing #headerToggle{display:inline-flex!important;
      min-width:44px;min-height:34px;padding:0 8px;flex:none}
    body.rooms-playing #headerToggle .ht-label{display:none}
    body.rooms-playing:not(.header-open) .mode-bar{display:none!important}
    body.rooms-playing.f4t-lobby.header-open .mode-bar{
      position:fixed;top:38px;inset-inline:6px;z-index:60;width:auto;
      max-width:none;max-height:calc(100dvh - 48px);overflow-y:auto;
      overscroll-behavior:contain;background:rgba(36,27,18,.97);
      border:1px solid #4a3a26;border-radius:12px;
      box-shadow:0 18px 34px rgba(0,0,0,.45)}
    body.f4t-lobby:not(.f4t-controller) .mode-bar{
      grid-template-areas:"lobby nameRoom";row-gap:0}
    #roomBtn{max-width:118px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  }`;
replaceOnce(`</style>\n</head>`, roomsLateCss + `\n</style>\n</head>`, "late rooms phone css");
const overlay = `<div class="lobby-overlay" id="lobbyOverlay" role="dialog" aria-modal="true">
  <div class="lobby-card"><h2 id="lobbyTitle">دومينو</h2>
    <p id="lobbySub">اكتب اسمك، وسيب كود الروم فاضي نعملك روم جديدة، أو اكتب كود صاحبك تدخل معاه.</p>
    <label id="lobbyNameLabel" for="lobbyName">اسمك</label>
    <input id="lobbyName" maxlength="20" autocomplete="nickname" placeholder="اسمك هنا">
    <label id="lobbyCodeLabel" for="lobbyCode">كود الروم (6 أرقام)</label>
    <input id="lobbyCode" class="lobby-code" maxlength="6" inputmode="numeric" autocomplete="off" placeholder="------">
    <div class="lobby-err" id="lobbyErr"></div>
    <button id="lobbyStart">ابدأ اللعب</button><div class="lobby-by">by Farouk</div>
  </div></div>\n`;
replaceOnce(`<div class="catalog-overlay"`, overlay + `<div class="catalog-overlay"`, "lobby overlay");
/* Share/exit (Farouk): a visible room button inside the game
   (header controls / phone control sheet, lobby and mid-game,
   controller or not) opening a panel with the current code and
   link, copy/share, leave, and new-room actions. No link
   editing, no reload. */
/* Restart button/block now live in the shared source; Rooms
   must not add a second copy (duplicate id and pendingRestart). */
if(html.split('id="hostRestartBtn"').length-1!==1)
  throw new Error("patch restart match button: expected one in source");
/* Vs-computer start keeps lobby state while G runs, so the
   shared restart gate (!lobby) hid restart in exactly the
   waiting-friend case. Allow it while a CPU table runs. */
replaceOnce(`const show=typeof F4T!=="undefined"&&F4T.active&&!F4T.lobby&&`,
  `const show=typeof F4T!=="undefined"&&F4T.active&&(!F4T.lobby||(typeof G!=="undefined"&&G))&&`,
  "restart gate in cpu lobby");
replaceOnce(`<button id="roleSwitchBtn" class="role-switch"></button>`,
  `<button id="roomBtn" type="button"></button><button id="roleSwitchBtn" class="role-switch"></button>`,
  "room button");
const roomPanel = `<div class="room-overlay" id="roomOverlay" role="dialog" aria-modal="true">
  <div class="room-card"><div class="room-title" id="roomTitle"></div>
    <div class="room-sub" id="roomSub"></div>
    <div class="room-code-big" id="roomCodeBig"></div>
    <input class="room-link" id="roomLink" readonly>
    <div class="room-actions">
      <button id="roomShareBtn" class="room-primary" type="button"></button>
      <button id="roomCopyLinkBtn" type="button"></button>
      <button id="roomSharePlainBtn" type="button"></button>
      <button id="roomCopyCodeBtn" type="button"></button>
      <button id="roomNewBtn" type="button"></button>
      <button id="roomLeaveBtn" class="room-danger" type="button"></button>
      <button id="roomCloseBtn" type="button"></button>
    </div>
    <div class="room-msg" id="roomMsg" aria-live="polite"></div>
  </div></div>\n`;
replaceOnce(`<div class="catalog-overlay"`, roomPanel + `<div class="catalog-overlay"`, "room panel");

const adapter = String.raw`
const ROOMS_PROTO=2;
let enteredName="", roomSocket=null, roomQueue=[], roomNames={}, roomReconnectTimer=null, roomRetryMs=1500, roomConnectSeq=0, roomFailStreak=0;
let roomDeviceGroups={}, roomEpoch=0, roomSnapSeq=0, roomSnapSig="", roomSnapAt=0, roomSnapTimer=null, roomPendingRestore=null;
let roomSnapAckSeq=0, roomSnapPending=null, roomSnapRetryTimer=null, roomSnapRetryMs=1200;
const roomDeviceId=(()=>{ try{ let d=localStorage.getItem("classicDominoDevice");
  if(!d){ const m=document.cookie.match(/(?:^|; )classicDominoDevice=([^;]+)/);
    d=m?decodeURIComponent(m[1]):""; }
  if(!d) d=(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36));
  try{ localStorage.setItem("classicDominoDevice",d); }catch(e){}
  try{ document.cookie="classicDominoDevice="+encodeURIComponent(d)+"; path=/; max-age=31536000; SameSite=Lax"; }catch(e){}
  return d; }catch(e){ return ""; } })();
try{ enteredName=cleanName(localStorage.getItem("classicDominoName")||""); }catch(e){}
const playerName=()=>cleanName(enteredName)||(lang==="ar"?"انت":"You");
const teamJoin=()=>lang==="ar"?" و ":" and ";
function roomsPost(msg){
  if(roomSocket&&roomSocket.readyState===1) roomSocket.send(JSON.stringify(msg));
  else if(msg.cmd==="READY"){
    /* Boot sends READY before the lobby socket exists; queue it
       exactly once so onopen flush delivers it, never drop it. */
    if(!roomQueue.some(m=>m.cmd==="READY")) roomQueue.unshift(msg);
  }
  else if(msg.cmd==="MESSAGE"&&roomQueue.length<64) roomQueue.push(msg);
}
function roomShareUrl(code){ return location.origin+location.pathname+"?room="+code; }
async function connectRoom(name,code,ownerToken){
  const seq=++roomConnectSeq; clearTimeout(roomReconnectTimer);
  const err=document.getElementById("lobbyErr"), ar=lang==="ar";
  err.textContent=ar?"بنوصّل…":"Connecting…";
  try{
    if(!code){
      const res=await fetch("/api/rooms",{method:"POST"});
      if(!res.ok) throw new Error("create");
      const made=await res.json(); code=made.code; ownerToken=made.ownerToken;
    }
    if(seq!==roomConnectSeq) return;
    standaloneRoomCode=code; syncRoomUi();
    if(ownerToken) sessionStorage.setItem("dominoRoomToken:"+code,ownerToken);
    const saved=ownerToken||sessionStorage.getItem("dominoRoomToken:"+code)||"";
    /* Health: a network failure is not a version mismatch. Only a
       reachable server reporting another proto blocks joining; an
       unreachable/timed-out health check retries with backoff so a
       reconnect never dies silently on one failed fetch. */
    let health=null;
    try{
      const ctl=new AbortController(), kill=setTimeout(()=>ctl.abort(),5000);
      const hr=await fetch("/api/health",{signal:ctl.signal,cache:"no-store"});
      clearTimeout(kill); if(hr.ok) health=await hr.json().catch(()=>null);
    }catch(e){ health=null; }
    if(seq!==roomConnectSeq) return;
    if(health&&health.proto!==ROOMS_PROTO){
      err.textContent=ar?"في نسخة أحدث، حدّث الصفحة.":"A newer version is available, refresh the page.";
      document.getElementById("lobbyOverlay").classList.add("open"); return; }
    if(!health){
      if(++roomFailStreak>=8){ roomFailStreak=0;
        err.textContent=ar?"الروم مش متاحة، اتأكد من الكود.":"Room unavailable, check the code.";
        document.getElementById("lobbyOverlay").classList.add("open"); return; }
      err.textContent=ar?"الاتصال وقع، بنرجع…":"Connection lost, reconnecting…";
      roomReconnectTimer=setTimeout(()=>connectRoom(name,code,ownerToken||""),roomRetryMs);
      roomRetryMs=Math.min(roomRetryMs*2,15000); return; }
    const proto=location.protocol==="https:"?"wss:":"ws:";
    const ws=new WebSocket(proto+"//"+location.host+"/ws?proto="+ROOMS_PROTO+"&code="+encodeURIComponent(code)+
      "&name="+encodeURIComponent(name)+(saved?"&token="+encodeURIComponent(saved):"")+(roomDeviceId?"&device="+encodeURIComponent(roomDeviceId):""));
    roomSocket=ws; let opened=false;
    ws.onopen=()=>{ opened=true; roomRetryMs=1500; roomFailStreak=0; document.getElementById("lobbyOverlay").classList.remove("open");
      history.replaceState(null,"",roomShareUrl(code)); syncRoomUi();
      const q=roomQueue; roomQueue=[];
      /* READY on every socket: boot queues it once, but a reconnect
         must announce again or the server never refreshes the list
         for this socket. Queue flush first, READY exactly once. */
      if(!q.some(m=>m.cmd==="READY")) q.unshift({cmd:"READY"});
      q.forEach(m=>ws.send(JSON.stringify(m)));
      if(roomSnapPending) roomsSnapshotSend();
      f4tRoleToast((ar?"كود الروم ":"Room code ")+code); };
    ws.onmessage=ev=>{
      let data; try{ data=JSON.parse(ev.data); }catch(e){ return; }
      if(data.cmd==="ME"&&data.reconnectToken)
        sessionStorage.setItem("dominoRoomToken:"+code,data.reconnectToken);
      if(data.cmd==="ME"){
        roomEpoch=data.ownerEpoch||roomEpoch;
        if(typeof F4T!=="undefined"){ F4T.roomsEpoch=roomEpoch;
          if(data.data&&data.data.role==="OWNER"&&F4T.ownerEpoch!==roomEpoch){
            F4T.ownerEpoch=roomEpoch; F4T.sessionId=null; } }
        if(data.snapshot||data.ownerReclaim) roomPendingRestore=data;
        f4tOnMessage({source:window.parent,origin:location.origin,data});
        if(roomPendingRestore){ const pend=roomPendingRestore; roomPendingRestore=null;
          roomsRestoreOwner(pend,code); }
        return; }
      if(data.cmd==="OWNER_ELECTED"){ roomsTakeover(data,code); return; }
      if(data.cmd==="OWNER_CHANGED"){ roomsOwnerChanged(data); return; }
      if(data.cmd==="SNAPSHOT_ACK"){ roomsSnapshotAck(data); return; }
      if(data.cmd==="SNAPSHOT_REJECTED"){ roomsSnapshotRejected(data); return; }
      if(data.cmd==="PARTICIPANT_LIST"&&Array.isArray(data.participants)){
        roomDeviceGroups={};
        data.participants.forEach(p=>{ if(p&&p.id&&p.name) roomNames[p.id]=cleanName(p.name);
          if(p&&p.id&&p.deviceGroup) roomDeviceGroups[p.id]=p.deviceGroup; });
        if(data.ownerEpoch){ roomEpoch=data.ownerEpoch;
          if(typeof F4T!=="undefined") F4T.roomsEpoch=roomEpoch; }
        if(typeof F4T!=="undefined"&&F4T.me&&data.ownerId&&!F4T.owner)
          F4T.ownerId=data.ownerId;
        const manageOpen=document.getElementById("manageOverlay")?.classList.contains("open");
        f4tOnMessage({source:window.parent,origin:location.origin,data});
        if(manageOpen&&typeof f4tRenderManage==="function") f4tRenderManage();
        return; }
      if(data.cmd==="ERROR"){
        /* Per-message rejections (stale epoch, owner-only,
           oversize snapshot) are not room loss. Never reopen
           the entry overlay for them or a live table looks
           unavailable and entry gets stuck. */
        if(["room_not_found","room_expired","bad_join","room_full"].includes(data.error)){
          err.textContent=data.error==="room_full"
            ?(ar?"الروم مليانة.":"This room is full.")
            :(ar?"الروم مش متاحة، اتأكد من الكود.":"Room unavailable, check the code.");
          document.getElementById("lobbyOverlay").classList.add("open"); }
        return; }
      f4tOnMessage({source:window.parent,origin:location.origin,data});
    };
    ws.onclose=ev=>{
      if(roomSocket!==ws) return;
      roomSocket=null;
      if(ev.code===4001){ /* replaced by a newer socket for this identity: stop, never ping-pong */
        err.textContent=ar?"الروم مفتوحة في مكان تاني.":"This room is open somewhere else.";
        document.getElementById("lobbyOverlay").classList.add("open"); return; }
      if(ev.code===4002||ev.code===4008){ /* expired / rate limited: stop, reopen lobby */
        err.textContent=ar?"الروم خلصت أو اتقفلت، اعمل روم جديدة.":"Room expired or closed, create a new room.";
        document.getElementById("lobbyOverlay").classList.add("open"); return; }
      /* A socket that never opened (wrong/expired code, handshake
         refused) must not reconnect forever: cap the streak and
         hand the lobby back. A mid-game drop resets on open. */
      if(!opened&&++roomFailStreak>=8){ roomFailStreak=0;
        err.textContent=ar?"الروم مش متاحة، اتأكد من الكود.":"Room unavailable, check the code.";
        document.getElementById("lobbyOverlay").classList.add("open"); return; }
      f4tRoleToast(ar?"الاتصال وقع، بنرجع…":"Connection lost, reconnecting…");
      clearTimeout(roomReconnectTimer);
      roomReconnectTimer=setTimeout(()=>connectRoom(name,code,""),roomRetryMs);
      roomRetryMs=Math.min(roomRetryMs*2,15000);
    };
    ws.onerror=()=>{ err.textContent=ar?"الروم مش متاحة، اتأكد من الكود.":"Room unavailable, check the code."; };
  }catch(e){ err.textContent=ar?"معرفناش نعمل الروم، جرّب تاني.":"Could not create the room, try again."; }
}
function syncRoomUi(){
  const b=document.getElementById("roomBtn"); if(!b) return;
  const ar=lang==="ar", code=standaloneRoomCode;
  document.body.classList.toggle("room-connected",!!code);
  b.textContent=code?(ar?"الروم ":"Room ")+code:(ar?"الروم":"Room");
  b.title=ar?"مشاركة الروم أو الخروج منها":"Share or leave this room";
  b.setAttribute("aria-label",b.title);
}
/* Language toggle: Rooms-only labels the shared applyLanguage
   does not know (lobby button, catalog glyph, difficulty
   aria-label) plus room button/panel, resynced every toggle so
   nothing stays in the previous language. */
function syncLanguageUi(){
  const ar=lang==="ar";
  const btn=document.getElementById("lobbyBtn");
  if(btn) btn.textContent=ar?"الاسم والروم":"Name & room";
  const cat=document.getElementById("catalogBtn");
  if(cat) cat.textContent=ar?"؟":"?";
  const diff=document.getElementById("difficulty");
  if(diff) diff.setAttribute("aria-label",ar?"مستوى الكمبيوتر":"Computer level");
  syncRoomUi(); if(typeof syncRestartUi==="function") syncRestartUi();
  if(document.getElementById("roomOverlay")?.classList.contains("open"))
    roomPanelText();
}
function roomPanelText(){
  const ar=lang==="ar", code=standaloneRoomCode;
  const set=(id,t)=>{const el=document.getElementById(id); if(el) el.textContent=t;};
  set("roomTitle",ar?"مشاركة الروم":"Share this room");
  set("roomSub",ar?"اللينك بالكود: صاحبك يكتب اسمه بس، والكود مليان وجاهز ويقدر يغيره. أو ابعت اللينك من غير كود والكود لوحده."
                  :"Link with code: your friend only writes their name, the code is prefilled and still editable. Or send the plain link and the code separately.");
  set("roomCodeBig",code||"------");
  const link=document.getElementById("roomLink");
  if(link) link.value=code?roomShareUrl(code):"";
  set("roomShareBtn",ar?"مشاركة لينك بالكود":"Share link with code");
  set("roomCopyLinkBtn",ar?"نسخ لينك بالكود":"Copy link with code");
  set("roomSharePlainBtn",ar?"مشاركة من غير كود":"Share without code");
  set("roomCopyCodeBtn",ar?"نسخ الكود لوحده":"Copy code only");
  set("roomNewBtn",ar?"روم جديدة":"New room");
  set("roomLeaveBtn",ar?"خروج من الروم":"Leave room");
  set("roomCloseBtn",ar?"إغلاق":"Close");
  set("roomMsg","");
  const leave=document.getElementById("roomLeaveBtn");
  if(leave) leave.dataset.armed="";
  const nw=document.getElementById("roomNewBtn");
  if(nw) nw.dataset.armed="";
}
function openRoomPanel(){
  if(!standaloneRoomCode) return;
  if(typeof closeHeaderSheet==="function") closeHeaderSheet();
  roomPanelText();
  document.getElementById("roomOverlay").classList.add("open");
}
function closeRoomPanel(){
  document.getElementById("roomOverlay")?.classList.remove("open");
}
async function copyRoomText(text,okMsg){
  const msg=document.getElementById("roomMsg");
  try{ await navigator.clipboard.writeText(text); }
  catch(e){
    const link=document.getElementById("roomLink");
    if(link&&text===link.value){ link.focus(); link.select();
      try{ document.execCommand("copy"); }catch(err){} }
  }
  if(msg) msg.textContent=okMsg;
}
/* Leave without reload or link editing: stop reconnect, close
   the socket (server leaver rules apply as a normal leave),
   reset the table to the boot waiting state, keep the entered
   name, and reopen the lobby with an empty code. A new room
   then connects straight from here. */
function exitRoom(){
  roomConnectSeq++; clearTimeout(roomReconnectTimer); clearTimeout(roomSnapTimer); clearTimeout(roomSnapRetryTimer); roomSnapPending=null; roomSnapAckSeq=0;
  const ws=roomSocket; roomSocket=null;
  /* Explicit leave: tell the broker at once so a successor is
     elected immediately instead of after the refresh grace. */
  if(ws&&ws.readyState===1){ try{ ws.send(JSON.stringify({cmd:"LEAVE"})); }catch(e){} }
  try{ if(standaloneRoomCode) localStorage.removeItem("dominoRoomSnapshot:"+standaloneRoomCode); }catch(e){}
  roomSnapSig=""; roomDeviceGroups={};
  if(ws){ ws.onclose=null; ws.onmessage=null; ws.onerror=null;
    try{ ws.close(1000,"leave"); }catch(e){} }
  roomQueue=[]; roomNames={}; roomFailStreak=0; roomRetryMs=1500;
  standaloneRoomCode="";
  try{ history.replaceState(null,"",location.pathname); }catch(e){}
  if(typeof mpToken!=="undefined") mpToken++;
  if(typeof gameToken!=="undefined") gameToken++;
  if(typeof endAutoTimer!=="undefined") clearTimeout(endAutoTimer);
  if(typeof endRevealTimer!=="undefined") clearTimeout(endRevealTimer);
  if(typeof F4T!=="undefined"){
    Object.values(F4T.graceTimers||{}).forEach(t=>clearTimeout(t));
    Object.assign(F4T,{active:false,readySent:false,booted:false,lastStartAt:0,
      partsSig:"",parentReady:false,me:null,participants:[],displayMode:"NORMAL",
      minimized:false,owner:false,ownerId:null,assignment:null,paused:false,
      started:false,modeKey:null,graceTimers:{},rejected:0,choices:{},
      myChoice:null,lobby:false,controllerId:null,controlReturnTo:null,
      lobbyInfo:null,lobbySig:"",roster:[],managePending:null,teamOrder:[],privateHand:null,
      helloRev:-1,gameSeq:0,gameId:null,bootDiag:"",participantsSeen:false,roomsEpoch:0,roomsRestored:false,graceDeadlines:{},redealDeadline:null,
      sessionId:null,ownerSession:null,ownerEpoch:0,seenOwnerEpoch:0,
      intentSeq:0,seenIntents:{},seenIntentQueue:[],ownerChanged:false});
  }
  MP=null; G=null; chainSeq=[]; hand=[]; boneyardCount=0; boneyardReserve=false;
  document.body.classList.remove("header-open","modes-open","f4t-active",
    "f4t-controller","f4t-lobby","f4t-viewer","f4t-guest");
  ["endBanner","manageOverlay","joinOverlay","roleSwitchOverlay",
   "catalogOverlay","redealOverlay","f4tPaused"].forEach(id=>
    document.getElementById(id)?.classList.remove("open"));
  closeRoomPanel();
  render(); f4tRenderStatus(); syncRoomUi();
}
function roomLeaveArmed(btn,action){
  /* Mid-game leave/new-room asks once inside the panel; in the
     lobby (no running match) it acts immediately. */
  const ar=lang==="ar";
  const midGame=!!(typeof MP!=="undefined"&&MP&&
    (MP.phase==="playing"||MP.phase==="redeal"||MP.phase==="vote"));
  if(midGame&&btn.dataset.armed!=="1"){
    btn.dataset.armed="1";
    btn.textContent=ar?"متأكد؟ دوس تاني":"Sure? Tap again";
    const msg=document.getElementById("roomMsg");
    if(msg) msg.textContent=ar
      ?"هتخرج من الروم دي، واللعبة هتكمل من غيرك."
      :"You will leave this room and the game will continue without you.";
    return;
  }
  action();
}

/* Owner takeover (Rooms only): the engine device snapshots the
   authoritative table to the broker escrow and to its own
   localStorage. Refresh reclaim restores the same seat and game.
   If the owner stays away past the grace or leaves explicitly,
   the broker elects the controller, else the earliest seated
   player, and only that device receives the snapshot. Epoch
   fencing stops a replaced owner broadcasting again. */
function roomsSerializeState(st){
  if(!st) return null;
  const copy=JSON.parse(JSON.stringify(st,(k,v)=>v instanceof Set?[...v]:v));
  return copy;
}
function roomsDeserializeState(copy){
  if(!copy) return null;
  const st=JSON.parse(JSON.stringify(copy));
  if(Array.isArray(st.voids)) st.voids=st.voids.map(v=>new Set(v||[]));
  if(st.promotion&&Array.isArray(st.promotion.approvals))
    st.promotion.approvals=new Set(st.promotion.approvals);
  if(st.cfg&&st.mode&&typeof MP_CFG!=="undefined"&&MP_CFG[st.mode]) st.cfg=MP_CFG[st.mode];
  return st;
}
function roomsSnapshotObject(){
  if(typeof F4T==="undefined"||!F4T.owner||!F4T.me) return null;
  const seatedIds=MP?MP.players.filter(p=>p.participantId&&!p.ai).map(p=>p.participantId):[];
  const playerIds=Object.keys(F4T.choices||{}).filter(id=>F4T.choices[id]==="player");
  return {v:1,savedAt:Date.now(),snapSeq:roomSnapSeq+1,mode:mode,modeKey:F4T.modeKey,
    lobby:!!F4T.lobby,started:!!F4T.started,controllerId:F4T.controllerId,
    controlReturnTo:F4T.controlReturnTo||null,choices:{...(F4T.choices||{})},
    myChoice:F4T.myChoice,teamOrder:[...(F4T.teamOrder||[])],gameSeq:F4T.gameSeq||0,
    seenIntents:{...(F4T.seenIntents||{})},seenIntentQueue:[...(F4T.seenIntentQueue||[])],
    graceDeadlines:{...(F4T.graceDeadlines||{})},
    redealDeadline:F4T.redealDeadline||null,
    seatedIds:seatedIds,playerIds:playerIds,
    mp:roomsSerializeState(MP),g:roomsSerializeState(G)};
}
/* Snapshot ACK discipline: a snapshot counts as escrowed only
   when the broker confirms its epoch and snapSeq. Until then the
   exact pending snapshot is resent with backoff, including after
   a socket reconnect. A newer table state supersedes it with a
   higher snapSeq. Stale rejection carries the stored sequence so
   the engine jumps above it and resends current state at once. */
function roomsSnapshotSend(){
  if(!roomSnapPending) return;
  if(typeof F4T==="undefined"||!F4T.owner||
     roomSnapPending.epoch!==(roomEpoch||F4T.ownerEpoch)){
    roomSnapPending=null; clearTimeout(roomSnapRetryTimer); return; }
  if(roomSocket&&roomSocket.readyState===1){
    try{ roomSocket.send(JSON.stringify({cmd:"SNAPSHOT",
      epoch:roomSnapPending.epoch,snapSeq:roomSnapPending.snapSeq,
      snapshot:roomSnapPending.snapshot})); }catch(e){}
  }
  clearTimeout(roomSnapRetryTimer);
  roomSnapRetryTimer=setTimeout(()=>{ roomsSnapshotSend();
    roomSnapRetryMs=Math.min(roomSnapRetryMs*2,8000); },roomSnapRetryMs);
}
function roomsSnapshotAck(data){
  if(!data||!Number.isInteger(data.snapSeq)) return;
  if(roomSnapPending&&data.epoch!==roomSnapPending.epoch) return;
  roomSnapAckSeq=Math.max(roomSnapAckSeq,data.snapSeq);
  if(roomSnapPending&&data.snapSeq>=roomSnapPending.snapSeq){
    roomSnapPending=null; roomSnapRetryMs=1200;
    clearTimeout(roomSnapRetryTimer); }
}
function roomsSnapshotRejected(data){
  if(!roomSnapPending||!data) return;
  if(data.error==="stale_snapshot"){
    roomSnapSeq=Math.max(roomSnapSeq,data.storedSnapSeq||0,
      roomSnapPending.snapSeq);
    roomSnapPending=null; roomSnapSig=""; roomSnapAt=0;
    clearTimeout(roomSnapRetryTimer); roomsSnapshotTick(); return; }
  /* snapshot_too_large: keep roomSnapSig so this exact state is
     not resent in a loop; a later changed state may snapshot.
     stale_epoch / owner_only: this device is no longer the
     engine. Either way stop pending retry; takeover messages
     drive the UI when ownership changed. */
  roomSnapPending=null; clearTimeout(roomSnapRetryTimer);
}
function roomsSnapshotTick(){
  if(typeof F4T==="undefined"||!F4T.owner||!F4T.me||!standaloneRoomCode) return;
  const snap=roomsSnapshotObject(); if(!snap) return;
  const sig=JSON.stringify([snap.mode,snap.lobby,snap.controllerId,snap.choices,
    snap.teamOrder,snap.mp&&snap.mp.revision,snap.mp&&snap.mp.phase,
    snap.g&&snap.g.chain&&snap.g.chain.length,snap.g&&snap.g.phase,
    snap.g&&snap.g.hands&&snap.g.hands.map(h=>h.length).join(","),snap.mp&&snap.mp.turn,snap.mp&&snap.mp.scores,snap.g&&snap.g.turn,snap.g&&snap.g.scores]);
  if(sig===roomSnapSig) return;
  const wait=Math.max(0,600-(Date.now()-roomSnapAt));
  if(wait){ clearTimeout(roomSnapTimer);
    roomSnapTimer=setTimeout(()=>{ roomSnapSig=""; roomsSnapshotTick(); },wait); return; }
  roomSnapSig=sig; roomSnapAt=Date.now(); roomSnapSeq=snap.snapSeq;
  try{ localStorage.setItem("dominoRoomSnapshot:"+standaloneRoomCode,JSON.stringify(snap)); }catch(e){}
  roomSnapPending={epoch:roomEpoch||F4T.ownerEpoch,
    snapSeq:snap.snapSeq,snapshot:snap};
  roomSnapRetryMs=1200; roomsSnapshotSend();
}
function roomsArmGrace(id,deadline){
  const seat=MP?MP.players.findIndex(p=>p.participantId===id):-1;
  if(seat<0||!MP.players[seat].vacant) return;
  clearTimeout(F4T.graceTimers[id]);
  F4T.graceDeadlines=F4T.graceDeadlines||{};
  F4T.graceDeadlines[id]=deadline;
  F4T.graceTimers[id]=setTimeout(()=>{
    delete F4T.graceTimers[id]; delete F4T.graceDeadlines[id];
    if(!MP||!MP.players[seat]||!MP.players[seat].vacant||
       MP.players[seat].participantId!==id) return;
    const boundary=MP.phase==="roundEnd"||MP.phase==="matchEnd";
    MP.players[seat]={...MP.players[seat],participantId:null,
      vacant:false,openSeat:boundary,pendingOpenSeat:!boundary,
      boundaryOpenSeat:boundary,ai:true,name:"AI"};
    MP.revision++; f4tEnsureController();
    if(MP.phase==="vote") f4tAiVote();
    f4tMaybeWaitingPlayer(); mpProceed();
  },Math.max(0,deadline-Date.now()));
}
function roomsRestore(snap,previousOwnerId){
  if(!snap||typeof F4T==="undefined"||!F4T.me) return false;
  Object.values(F4T.graceTimers||{}).forEach(t=>clearTimeout(t));
  F4T.graceTimers={}; F4T.graceDeadlines={...(snap.graceDeadlines||{})};
  mode=snap.mode||mode; F4T.modeKey=snap.modeKey||null;
  F4T.lobby=!!snap.lobby; F4T.started=!!snap.started;
  F4T.choices={...(snap.choices||{})};
  F4T.teamOrder=[...(snap.teamOrder||[])];
  F4T.gameSeq=snap.gameSeq||0; F4T.gameId=null;
  F4T.seenIntents={...(snap.seenIntents||{})};
  F4T.seenIntentQueue=[...(snap.seenIntentQueue||[])];
  F4T.controlReturnTo=snap.controlReturnTo||null;
  F4T.redealDeadline=snap.redealDeadline||null;
  roomSnapSeq=Math.max(roomSnapSeq,snap.snapSeq||0);
  roomSnapPending=null; clearTimeout(roomSnapRetryTimer);
  MP=roomsDeserializeState(snap.mp);
  G=MP?null:roomsDeserializeState(snap.g);
  if(MP){ MP.transport="rooms"; MP.roomCode=standaloneRoomCode; F4T.gameId=MP.gameId||null; }
  if(previousOwnerId&&previousOwnerId!==F4T.me.id){
    /* Replaced owner returns as viewer, never controller, unless
       control is handed over explicitly later. Their seat keeps
       leaver grace, then the computer finishes it. */
    F4T.choices[previousOwnerId]="viewer";
    if(MP){
      const seat=MP.players.findIndex(p=>p.participantId===previousOwnerId);
      if(seat>=0&&!MP.players[seat].vacant){
        MP.players[seat].vacant=true; MP.revision++;
        roomsArmGrace(previousOwnerId,Date.now()+60000);
      }
      if(!MP.viewers.some(v=>v.participantId===previousOwnerId))
        MP.viewers.push({id:previousOwnerId,participantId:previousOwnerId,name:"Viewer",role:"viewer"});
    }
  }
  const controller=snap.controllerId;
  const controllerOk=controller&&controller!==previousOwnerId&&
    F4T.choices[controller]==="player"&&
    (!MP||MP.players.some(p=>p.participantId===controller&&!p.vacant));
  F4T.controllerId=controllerOk?controller:F4T.me.id;
  if(F4T.choices[F4T.me.id]) F4T.myChoice=F4T.choices[F4T.me.id];
  else if(previousOwnerId) { F4T.myChoice="player"; F4T.choices[F4T.me.id]="player"; }
  else F4T.myChoice=snap.myChoice||F4T.myChoice;
  const mySeat=MP?MP.players.findIndex(p=>p.participantId===F4T.me.id):-1;
  if(mySeat>=0){ MP.players[mySeat].vacant=false; MP.players[mySeat].ai=false; }
  F4T.assignment=mySeat>=0?{role:"player",seat:mySeat}
    :G?{role:"player",seat:0}:{role:"viewer",seat:null};
  F4T.owner=true; F4T.ownerId=F4T.me.id; F4T.active=true;
  F4T.ownerEpoch=roomEpoch; F4T.roomsEpoch=roomEpoch;
  F4T.sessionId=null; F4T.ownerSession=null; F4T.seenOwnerEpoch=roomEpoch;
  F4T.paused=false; F4T.lobbySig=""; F4T.roomsRestored=true;
  document.getElementById("f4tPaused")?.classList.remove("open");
  document.body.classList.remove("f4t-guest");
  document.querySelectorAll("#modes [data-mode]").forEach(x=>
    x.classList.toggle("on",x.dataset.mode===mode));
  Object.entries(F4T.graceDeadlines).forEach(([id,deadline])=>{
    if(id!==previousOwnerId) roomsArmGrace(id,deadline); });
  mpToken++; gameToken++;
  if(MP){
    if(MP.redeal&&MP.redeal.announcing){
      const token=mpToken, wait=Math.max(0,(F4T.redealDeadline||Date.now()+5000)-Date.now());
      setTimeout(()=>{ if(!MP||token!==mpToken||MP.phase!=="redeal"||!MP.redeal) return;
        mpToken++; mpResolveRedeal(MP,true,null); playSound("draw"); mpProceed(); },wait);
      render(); f4tBroadcast();
    }else mpProceed();
  }else if(G){ syncGameGlobals(); render(); afterHumanAction(); }
  else render();
  f4tRenderStatus(); f4tBroadcastLobby(); if(MP) f4tBroadcast();
  roomSnapSig=""; roomsSnapshotTick();
  return true;
}
function roomsRestoreOwner(meMsg,code){
  let local=null;
  try{ local=JSON.parse(localStorage.getItem("dominoRoomSnapshot:"+code)||"null"); }catch(e){}
  const server=meMsg.snapshot||null;
  const snap=server&&local?((server.snapSeq||0)>=(local.snapSeq||0)?server:local):(server||local);
  if(snap) roomsRestore(snap,null);
}
function roomsTakeover(data,code){
  roomEpoch=data.ownerEpoch||roomEpoch;
  if(data.ownerToken) sessionStorage.setItem("dominoRoomToken:"+code,data.ownerToken);
  if(typeof F4T!=="undefined"&&F4T.me){
    F4T.me.role="OWNER"; F4T.owner=true; F4T.ownerId=F4T.me.id;
    F4T.participants=(F4T.participants||[]).map(p=>({
      id:p.id,role:p.id===F4T.me.id?"OWNER":"GUEST"}));
  }
  const ar=lang==="ar";
  if(data.snapshot&&roomsRestore(data.snapshot,data.previousOwnerId)){
    f4tRoleToast(ar?"صاحب الروم خرج، اللعبة كملت معاك":"The room owner left, the game continues with you");
  }else{
    /* No snapshot existed yet: fresh lobby under the successor. */
    F4T.lobby=true; F4T.started=false; F4T.controllerId=F4T.me.id;
    F4T.myChoice="player"; F4T.choices[F4T.me.id]="player";
    F4T.ownerEpoch=roomEpoch; F4T.roomsEpoch=roomEpoch; F4T.sessionId=null;
    F4T.paused=false; document.getElementById("f4tPaused")?.classList.remove("open");
    render(); f4tRenderStatus(); f4tBroadcastLobby();
    f4tRoleToast(ar?"صاحب الروم خرج، اللعبة كملت معاك":"The room owner left, the game continues with you");
  }
}
function roomsOwnerChanged(data){
  roomEpoch=data.ownerEpoch||roomEpoch;
  if(typeof F4T!=="undefined") F4T.roomsEpoch=roomEpoch;
  roomSnapPending=null; clearTimeout(roomSnapRetryTimer);
  if(typeof F4T==="undefined") return;
  F4T.ownerId=data.ownerId; F4T.ownerChanged=true; F4T.seenOwnerEpoch=0;
  F4T.ownerSession=null;
  F4T.participants=(F4T.participants||[]).map(p=>({
    id:p.id,role:p.id===data.ownerId?"OWNER":"GUEST"}));
  const ar=lang==="ar";
  f4tRoleToast(data.previousOwnerId===data.ownerId
    ?(ar?"صاحب الروم رجع، اللعبة بتكمل":"The room owner is back, the game continues")
    :(ar?"صاحب الروم خرج، اللعبة بتكمل":"The room owner left, the game continues"));
}

/* Phone in-play collapse (Farouk): mark a running table so
   late phone CSS hides lobby rows behind the Controls toggle,
   even when vs-computer play still carries lobby state. */
function syncRoomsPlaying(){
  document.body.classList.toggle("rooms-playing",
    !!((typeof G!=="undefined"&&G)||(typeof MP!=="undefined"&&MP)));
}
function initLobby(){
  const btn=document.getElementById("lobbyBtn"), ov=document.getElementById("lobbyOverlay");
  const nameEl=document.getElementById("lobbyName"), codeEl=document.getElementById("lobbyCode");
  const errEl=document.getElementById("lobbyErr");
  const fromUrl=(new URLSearchParams(location.search).get("room")||"").replace(/\D/g,"").slice(0,6);
  if(fromUrl) standaloneRoomCode=fromUrl;
  window.openLobby=()=>{ const ar=lang==="ar";
    document.getElementById("lobbyTitle").textContent=ar?"دومينو":"Domino";
    document.getElementById("lobbySub").textContent=ar
      ?"اكتب اسمك، وسيب كود الروم فاضي نعملك روم جديدة، أو اكتب كود صاحبك تدخل معاه."
      :"Enter your name. Leave the room code empty to create a room, or type a friend's code to join.";
    document.getElementById("lobbyNameLabel").textContent=ar?"اسمك":"Your name";
    document.getElementById("lobbyCodeLabel").textContent=ar?"كود الروم (6 أرقام)":"Room code (6 digits)";
    document.getElementById("lobbyStart").textContent=ar?"ابدأ اللعب":"Start playing";
    if(btn) btn.textContent=ar?"الاسم والروم":"Name & room";
    nameEl.value=enteredName; codeEl.value=standaloneRoomCode; errEl.textContent="";
    ov.classList.add("open"); setTimeout(()=>nameEl.focus(),60); };
  if(btn) btn.onclick=()=>openLobby();
  const roomBtn=document.getElementById("roomBtn");
  if(roomBtn) roomBtn.onclick=()=>openRoomPanel();
  document.getElementById("roomCloseBtn").onclick=()=>closeRoomPanel();
  document.getElementById("roomOverlay").addEventListener("click",e=>{
    if(e.target.id==="roomOverlay") closeRoomPanel(); });
  document.getElementById("roomCopyLinkBtn").onclick=()=>{
    const ar=lang==="ar";
    copyRoomText(roomShareUrl(standaloneRoomCode),
      ar?"اللينك اتنسخ، ابعته لصاحبك.":"Link copied, send it to your friend."); };
  document.getElementById("roomCopyCodeBtn").onclick=()=>{
    const ar=lang==="ar";
    copyRoomText(standaloneRoomCode,
      ar?"الكود اتنسخ.":"Code copied."); };
  document.getElementById("roomShareBtn").onclick=async()=>{
    const ar=lang==="ar", url=roomShareUrl(standaloneRoomCode);
    const text=ar?("تعالى العب دومينو معايا، كود الروم "+standaloneRoomCode)
                 :("Come play Domino with me, room code "+standaloneRoomCode);
    if(navigator.share){
      try{ await navigator.share({title:ar?"دومينو":"Domino",text,url}); return; }
      catch(e){ if(e&&e.name==="AbortError") return; }
    }
    copyRoomText(url,ar?"اللينك اتنسخ، ابعته لصاحبك."
                       :"Link copied, send it to your friend."); };
  document.getElementById("roomSharePlainBtn").onclick=async()=>{
    const ar=lang==="ar", url=location.origin+location.pathname;
    const text=ar?("تعالى العب دومينو معايا، واكتب كود الروم "+standaloneRoomCode)
                 :("Come play Domino with me, enter room code "+standaloneRoomCode);
    if(navigator.share){
      try{ await navigator.share({title:ar?"دومينو":"Domino",text,url}); return; }
      catch(e){ if(e&&e.name==="AbortError") return; }
    }
    copyRoomText(url,ar?"اللينك من غير كود اتنسخ، وابعت الكود لوحده."
                       :"Plain link copied, send the code separately."); };
  document.getElementById("roomLeaveBtn").onclick=e=>{
    roomLeaveArmed(e.currentTarget,()=>{
      exitRoom(); openLobby();
      const codeEl2=document.getElementById("lobbyCode");
      if(codeEl2){ codeEl2.value=""; setTimeout(()=>codeEl2.focus(),60); } }); };
  document.getElementById("roomNewBtn").onclick=e=>{
    roomLeaveArmed(e.currentTarget,()=>{
      const nm=enteredName||cleanName(nameEl.value);
      exitRoom(); connectRoom(nm,"",""); }); };
  document.getElementById("langBtn")?.addEventListener("click",()=>{
    setTimeout(()=>syncLanguageUi(),0); });
  syncLanguageUi();
  document.getElementById("lobbyStart").onclick=()=>{
    const ar=lang==="ar", nm=cleanName(nameEl.value), code=codeEl.value.replace(/\D/g,"");
    if(!nm){ errEl.textContent=ar?"اكتب اسمك الأول يا نجم.":"Enter your name first, champ."; return; }
    if(code&&code.length!==6){ errEl.textContent=ar?"كود الروم 6 أرقام بالظبط.":"The room code is exactly 6 digits."; return; }
    enteredName=nm; try{localStorage.setItem("classicDominoName",nm);}catch(e){}
    connectRoom(nm,code,""); };
  let roomPingTick=0;
  setInterval(()=>{ syncRestartUi(); syncRoomsPlaying(); roomsSnapshotTick();
    if(++roomPingTick>=8){ roomPingTick=0;
      if(roomSocket&&roomSocket.readyState===1){
        try{ roomSocket.send(JSON.stringify({cmd:"PING"})); }catch(e){} } } },600);
  syncRoomsPlaying();
  [nameEl,codeEl].forEach(el=>el.addEventListener("keydown",e=>{
    if(e.key==="Enter") document.getElementById("lobbyStart").click(); }));
  openLobby();
}`;
if(!html.includes('grid.className="team-grid"')) replaceOnce("    [0,1].forEach(team=>{\n      const line=document.createElement(\"div\"); line.className=\"team-line\";\n      const label=document.createElement(\"span\");\n      label.textContent=ar?(team?\"\u0627\u0644\u0641\u0631\u064a\u0642 \u0627\u0644\u062a\u0627\u0646\u064a:\":\"\u0627\u0644\u0641\u0631\u064a\u0642 \u0627\u0644\u0623\u0648\u0644:\"):(team?\"Team 2:\":\"Team 1:\");\n      line.appendChild(label);\n      [team,team+2].forEach((seat,i)=>{\n        if(ids[seat]==null) return;\n        if(i){ const plus=document.createElement(\"span\"); plus.textContent=\"+\"; line.appendChild(plus); }\n        line.appendChild(f4tProfileFrame(ids[seat],\"name\",\"f4t-name\"));\n      });\n      panel.appendChild(line);\n    });\n    if(ids.length===4){\n      const sw=document.createElement(\"button\"); sw.className=\"team-swap\";\n      sw.textContent=ar?\"\u0628\u062f\u0651\u0644 \u0627\u0644\u0641\u0631\u0642\":\"Swap teams\";\n      sw.addEventListener(\"click\",()=>{\n        if(F4T.owner) f4tTeamSwap(ids[1],ids[2]);\n        else f4tIntent(\"teamSwap\",{aId:ids[1],bId:ids[2]}); });\n      panel.appendChild(sw);\n    }", "    const hint=document.createElement(\"div\"); hint.className=\"team-hint\";\n    hint.textContent=ar?\"\u062f\u0648\u0633 \u0639\u0644\u0649 \u0644\u0627\u0639\u0628 \u0648\u0628\u0639\u062f\u064a\u0646 \u0644\u0627\u0639\u0628 \u062a\u0627\u0646\u064a \u0639\u0634\u0627\u0646 \u062a\u0628\u062f\u0644 \u0623\u0645\u0627\u0643\u0646\u0647\u0645 \u0648\u062a\u0639\u0645\u0644 \u0623\u064a \u0641\u0631\u064a\u0642\u064a\u0646.\"\n      :\"Tap one player, then another, to swap them and make any two teams.\";\n    panel.appendChild(hint);\n    const grid=document.createElement(\"div\"); grid.className=\"team-grid\";\n    if(!ids.includes(F4T.teamPickId)) F4T.teamPickId=null;\n    [0,1].forEach(team=>{\n      const card=document.createElement(\"div\"); card.className=\"team-card\";\n      const label=document.createElement(\"h4\");\n      label.textContent=ar?(team?\"\u0627\u0644\u0641\u0631\u064a\u0642 \u0627\u0644\u062a\u0627\u0646\u064a\":\"\u0627\u0644\u0641\u0631\u064a\u0642 \u0627\u0644\u0623\u0648\u0644\"):(team?\"Team 2\":\"Team 1\");\n      card.appendChild(label);\n      [team,team+2].forEach(seat=>{\n        if(ids[seat]==null) return;\n        const id=ids[seat], pick=document.createElement(\"button\");\n        pick.type=\"button\"; pick.className=\"team-player\"+(F4T.teamPickId===id?\" selected\":\"\");\n        pick.setAttribute(\"aria-pressed\",F4T.teamPickId===id?\"true\":\"false\");\n        pick.appendChild(f4tProfileFrame(id,\"name\",\"f4t-name\"));\n        pick.addEventListener(\"click\",()=>{\n          if(!F4T.teamPickId||F4T.teamPickId===id){\n            F4T.teamPickId=F4T.teamPickId===id?null:id; f4tRenderManage(); return;\n          }\n          const aId=F4T.teamPickId; F4T.teamPickId=null;\n          if(F4T.owner) f4tTeamSwap(aId,id);\n          else { f4tIntent(\"teamSwap\",{aId,bId:id}); f4tRenderManage(); }\n        });\n        card.appendChild(pick);\n      });\n      grid.appendChild(card);\n    });\n    panel.appendChild(grid);", "any-pair team arrangement");
replaceOnce(`let standaloneRoomCode="";
const playerName=()=>lang==="ar"?"لاعب 1":"Player 1";
const teamJoin=()=>lang==="ar"?" و ":" and ";
function initLobby(){ /* Free4Talk: names automatic, no name entry */ }`,
`let standaloneRoomCode="";` + adapter, "rooms adapter");
replaceOnce(`const F4T_ORIGIN="https://www.free4talk.com";`,
  `const F4T_ORIGIN=location.origin; /* Rooms transport, same engine */`, "origin");
replaceOnce(`embedded:window.parent!==window`, `embedded:true`, "embedded");
replaceOnce(`function f4tPost(msg){
  if(F4T.embedded) window.parent.postMessage(msg,F4T_ORIGIN);
}`, `function f4tPost(msg){ roomsPost(msg); }`, "transport");
/* Entered names replace profile iframes; textContent only, never HTML. */
const profileStart = html.indexOf("function f4tProfileFrame(");
const profileEnd = html.indexOf("\nfunction f4tIntent(", profileStart);
if (profileStart < 0 || profileEnd < 0) throw new Error("profile frame patch");
html = html.slice(0, profileStart) + `function f4tProfileFrame(id,type,cls){
  const plate=document.createElement("span"); plate.className=cls;
  /* Fallback is identity-aware: my own plate may use my entered
     name before PARTICIPANT_LIST lands, but an unknown opponent
     must never wear my name; neutral label until their name
     arrives. Avatar falls back to the name initial, not blank. */
  const known=roomNames[id]||(typeof F4T!=="undefined"&&F4T.me&&id===F4T.me.id?playerName():"");
  if(type==="name") plate.textContent=known||(lang==="ar"?"لاعب":"Player");
  else plate.textContent=known?Array.from(known)[0]:"؟";
  return plate;
}` + html.slice(profileEnd);
replaceOnce(`const cleanName=n=>String(n||"").replace(/[<>&"']/g,"").trim().slice(0,20);`,
  `const cleanName=n=>Array.from(String(n||"").replace(/[\\u0000-\\u001f\\u007f<>&"']/g," ").replace(/\\s+/g," ").trim()).slice(0,20).join("");`,
  "name cleaning");
replaceOnce(`p.name=part?"P"+(seat+1):"AI";`,
  `p.name=part?(roomNames[part.id]||"P"+(seat+1)):"AI";`, "seat names");
html = html.replaceAll(`MP.transport="free4talk"; MP.roomCode=""; // no standalone code here`,
  `MP.transport="rooms"; MP.roomCode=standaloneRoomCode;`);
html = html.replaceAll(`transport:"free4talk",roomCode:""`,
  `transport:"rooms",roomCode:standaloneRoomCode`);
replaceOnce(`typeof F4T!=="undefined"&&F4T.active?"Free4Talk":L10n().room+" "+MP.roomCode`,
  `L10n().room+" "+standaloneRoomCode`, "room label");
/* Lobby (MP null) hudmeta fell back to mode meta with no room
   code, so toggling language in the lobby made the footer code
   vanish. Append it whenever a room code exists. */
replaceOnce(`    : L10n().meta[mode]);`,
  `    : L10n().meta[mode]+(standaloneRoomCode?" \u00b7 "+L10n().room+" "+standaloneRoomCode:""));`,
  "lobby footer room code");
replaceOnce(`if(BUILD==="free4talk"&&window.parent!==window){`,
  `if(BUILD==="free4talk"){ /* Rooms: wait for the shared table */`, "no solo fallback");

/* Rooms takeover patches into shared engine paths. */
replaceOnce(`F4T.ownerEpoch=Date.now();`,
  `F4T.ownerEpoch=F4T.roomsEpoch||Date.now();`, "server epoch session");
replaceOnce(`mode=mode!=="cpu"?mode:count>=4?"4p":count===3?"3p":count===2?"2p":"cpu";`,
  `mode=F4T.roomsRestored?mode:(mode!=="cpu"?mode:count>=4?"4p":count===3?"3p":count===2?"2p":"cpu");`,
  "restored mode");
replaceOnce(`"الماتش واقف، صاحب الروم خرج"`,
  `"صاحب الروم اتقطع، مستنيينه يرجع أو اللعبة تكمل"`, "owner grace pause ar");
replaceOnce(`"Match paused, the room owner left"`,
  `"Owner disconnected, waiting for their return or takeover"`, "owner grace pause en");
replaceOnce(`        clearTimeout(F4T.graceTimers[part.id]);
        F4T.graceTimers[part.id]=setTimeout(()=>{`,
  `        clearTimeout(F4T.graceTimers[part.id]);
        F4T.graceDeadlines=F4T.graceDeadlines||{};
        F4T.graceDeadlines[part.id]=Date.now()+60000;
        F4T.graceTimers[part.id]=setTimeout(()=>{`,
  "grace deadline record");
replaceOnce(`    if(row.controller){ const c=document.createElement("span");`,
  `    if(typeof roomDeviceGroups!=="undefined"&&roomDeviceGroups[row.id]){
      const c=document.createElement("span");
      c.className="manage-badge device";
      c.textContent=ar?"نفس الجهاز":"Same device";
      c.title=ar?"أكتر من لاعب داخل من نفس البروזר، تنبيه بس ومحدش ممنوع"
                :"More than one player joined from the same browser. Warning only, nobody is blocked";
      el.appendChild(c); }
    if(row.controller){ const c=document.createElement("span");`,
  "same device badge");


replaceOnce(`function f4tAssignmentFor(id){
  if(!MP) return {role:"viewer",seat:null};`,
`function f4tAssignmentFor(id){
  if(F4T.choices&&F4T.choices[id]==="viewer") return {role:"viewer",seat:null};
  if(!MP) return {role:"viewer",seat:null};`, "viewer choice assignment");
replaceOnce(`      role:seat>=0?"player":choice==="player"?(!MP?"player":"waiting")`,
`      role:choice==="viewer"?"viewer":seat>=0?"player":choice==="player"?(!MP?"player":"waiting")`,
  "viewer choice roster");


if(html.split("MP.redeal.announcing=true").length-1!==4)
  throw new Error("patch redeal deadline: expected four announcing sites");
html=html.replaceAll("MP.redeal.announcing=true",
  "MP.redeal.announcing=true; if(typeof F4T!==\"undefined\") F4T.redealDeadline=Date.now()+REDEAL_ANNOUNCE_MS");

replaceOnce(`<!--VERSION_NOTE_AR-->`, `<p><b>في الرومات:</b> ابعت كود الروم من 6 أرقام أو اللينك لصحابك. ولو صاحب الروم خرج أو عمل تحديث ومرجعش، اللعبة تتسلم للي بعده وتكمل، ما تقفش عليه.</p>`, "rooms catalog note ar");
replaceOnce(`<!--VERSION_NOTE_EN-->`, `<p><b>In Rooms:</b> send friends the 6-digit room code or link. If the room owner leaves or refreshes and does not return, the game is handed to the next player and continues.</p>`, "rooms catalog note en");
html = html.replace("<title>", `<!-- Generated from approved Free4Talk index sha256:${sourceHash}; Rooms lobby/transport/name-entry patches; approved game logic/UI preserved. Rooms v3.4.2 -->\n<title>`);
writeFileSync(new URL("rooms-cloudflare/public/index.html", root), html);
copyFileSync(new URL("free4talk/icon.png", root), new URL("rooms-cloudflare/public/icon.png", root));
console.log(JSON.stringify({ sourceHash, bytes: Buffer.byteLength(html),
  lines: html.split("\n").length - 1 }));
