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
    body.f4t-lobby:not(.f4t-controller) .mode-bar{
      grid-template-areas:"lobby nameRoom";row-gap:0}
    #roomBtn{max-width:118px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  }`;
replaceOnce(`max-width:min(58px,calc(26vw - 42px))}\n  }\n</style>\n</head>`, `max-width:min(58px,calc(26vw - 42px))}\n  }` + roomsLateCss + `\n</style>\n</head>`, "late rooms phone css");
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
replaceOnce(`<button id="modeToggleBtn"></button>`,
  `<button id="modeToggleBtn"></button><button id="hostRestartBtn" type="button" style="display:none"></button>`,
  "restart match button");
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
const ROOMS_PROTO=1;
let enteredName="", roomSocket=null, roomQueue=[], roomNames={}, roomReconnectTimer=null, roomRetryMs=1500, roomConnectSeq=0, roomFailStreak=0;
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
      "&name="+encodeURIComponent(name)+(saved?"&token="+encodeURIComponent(saved):""));
    roomSocket=ws; let opened=false;
    ws.onopen=()=>{ opened=true; roomRetryMs=1500; roomFailStreak=0; document.getElementById("lobbyOverlay").classList.remove("open");
      history.replaceState(null,"",roomShareUrl(code)); syncRoomUi();
      const q=roomQueue; roomQueue=[];
      /* READY on every socket: boot queues it once, but a reconnect
         must announce again or the server never refreshes the list
         for this socket. Queue flush first, READY exactly once. */
      if(!q.some(m=>m.cmd==="READY")) q.unshift({cmd:"READY"});
      q.forEach(m=>ws.send(JSON.stringify(m)));
      f4tRoleToast((ar?"كود الروم ":"Room code ")+code); };
    ws.onmessage=ev=>{
      let data; try{ data=JSON.parse(ev.data); }catch(e){ return; }
      if(data.cmd==="ME"&&data.reconnectToken)
        sessionStorage.setItem("dominoRoomToken:"+code,data.reconnectToken);
      if(data.cmd==="PARTICIPANT_LIST"&&Array.isArray(data.participants))
        data.participants.forEach(p=>{ if(p&&p.id&&p.name) roomNames[p.id]=cleanName(p.name); });
      if(data.cmd==="ERROR"){ err.textContent=ar?"الروم مش متاحة، اتأكد من الكود.":"Room unavailable, check the code.";
        document.getElementById("lobbyOverlay").classList.add("open"); return; }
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
  roomConnectSeq++; clearTimeout(roomReconnectTimer);
  const ws=roomSocket; roomSocket=null;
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
      lobbyInfo:null,lobbySig:"",roster:[],managePending:null,privateHand:null,
      helloRev:-1,gameSeq:0,gameId:null,bootDiag:"",participantsSeen:false,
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

/* Restart match to seat a waiting player (Farouk): playing vs
   computer, a friend joins waiting for a seat. One host confirm
   starts a FRESH match (scores reset, new deal) seating the
   waiting player instead of the computer; they never inherit
   the computer hand. Reuses the mode-change confirmation card
   and the owner start path, so seating/privacy/broadcast are
   the proven ones. Guest controller sends the same hostStart
   intent the Start button uses, with aiFill confirmed here. */
let pendingRestart=null;
function roomsWaitingPlayers(){
  const seated=new Set();
  if(typeof MP!=="undefined"&&MP) MP.players.forEach(p=>{
    if(p.participantId) seated.add(p.participantId); });
  if(typeof G!=="undefined"&&G&&typeof F4T!=="undefined"&&F4T.me)
    seated.add(F4T.me.id);
  const ids=[];
  const add=id=>{ if(id&&!seated.has(id)&&!ids.includes(id)) ids.push(id); };
  if(typeof F4T!=="undefined"){
    (F4T.roster||[]).filter(r=>r.role==="waiting").forEach(r=>add(r.id));
    if(F4T.owner) Object.keys(F4T.choices||{})
      .filter(id=>F4T.choices[id]==="player").forEach(add);
  }
  return ids;
}
function roomsRestartTarget(){
  const waiting=roomsWaitingPlayers();
  if(!waiting.length) return null;
  if(typeof G!=="undefined"&&G) return {mode:"2p",waiting};
  if(typeof MP!=="undefined"&&MP&&
     MP.players.some(p=>p.ai||p.openSeat))
    return {mode:MP.mode,waiting};
  return null;
}
function syncRestartUi(){
  const b=document.getElementById("hostRestartBtn"); if(!b) return;
  const ar=lang==="ar";
  const show=typeof F4T!=="undefined"&&F4T.active&&!F4T.lobby&&
    typeof f4tIsController==="function"&&f4tIsController()&&
    !!roomsRestartTarget();
  b.style.display=show?"":"none";
  b.textContent=ar?"إعادة الماتش وتنزيل المستني":"Restart & seat waiting player";
  b.title=ar?"ماتش جديد من الأول، والمستني يقعد مكان الكمبيوتر"
            :"Fresh match, the waiting player takes the computer seat";
}
function openRestartConfirm(){
  const target=roomsRestartTarget(); if(!target) return;
  pendingRestart=target;
  const ar=lang==="ar";
  const name=roomNames[target.waiting[0]]||(ar?"اللاعب المستني":"the waiting player");
  const title=document.getElementById("modeConfirmTitle");
  const text=document.getElementById("modeConfirmText");
  title.setAttribute("dir",ar?"rtl":"ltr"); title.setAttribute("lang",ar?"ar":"en");
  text.setAttribute("dir",ar?"rtl":"ltr"); text.setAttribute("lang",ar?"ar":"en");
  title.textContent=ar?"تعيد الماتش وتنزّل المستني؟":"Restart and seat the waiting player?";
  text.textContent=ar
    ?"الماتش اللي شغال هيقف على الكل، وهيبدأ ماتش جديد من الأول بالنقاط صفر، و"+name+" هيقعد مكان الكمبيوتر. مش هيكمل إيد الكمبيوتر. متأكد؟"
    :"The running match stops for everyone and a fresh match starts from zero, with "+name+" taking the computer seat. They will not continue the computer hand. Are you sure?";
  const yes=document.getElementById("modeConfirmYes");
  yes.style.display="";
  yes.textContent=ar?"أيوه، عيد الماتش":"Yes, restart the match";
  document.getElementById("modeConfirmNo").textContent=
    ar?"لأ، كمّل اللعب":"No, keep playing";
  document.getElementById("modeConfirmOverlay").classList.add("open");
}
function doRestartMatch(){
  const target=pendingRestart; pendingRestart=null;
  if(!target) return;
  document.body.classList.remove("modes-open","header-open");
  if(typeof syncHeaderToggle==="function") syncHeaderToggle();
  if(F4T.owner) f4tOwnerStart(target.mode,{aiFill:true});
  else f4tIntent("hostStart",
    {mode:target.mode,aiFill:true,choice:F4T.myChoice});
  syncRestartUi();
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
  document.getElementById("hostRestartBtn")?.addEventListener("click",()=>{
    if(typeof f4tIsController==="function"&&f4tIsController())
      openRestartConfirm(); });
  /* Capture phase: the shared mode-confirm Yes/No handlers must
     not also fire for a restart confirm. */
  document.getElementById("modeConfirmYes")?.addEventListener("click",e=>{
    if(!pendingRestart) return;
    e.stopImmediatePropagation(); e.preventDefault();
    document.getElementById("modeConfirmOverlay").classList.remove("open");
    doRestartMatch(); },true);
  document.getElementById("modeConfirmNo")?.addEventListener("click",()=>{
    pendingRestart=null; },true);
  setInterval(()=>syncRestartUi(),600);
  [nameEl,codeEl].forEach(el=>el.addEventListener("keydown",e=>{
    if(e.key==="Enter") document.getElementById("lobbyStart").click(); }));
  openLobby();
}`;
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
html = html.replace("<title>", `<!-- Generated from approved Free4Talk index sha256:${sourceHash}; Rooms lobby/transport/name-entry patches; approved game logic/UI preserved. Rooms v3.3.5 -->\n<title>`);
writeFileSync(new URL("rooms-cloudflare/public/index.html", root), html);
copyFileSync(new URL("free4talk/icon.png", root), new URL("rooms-cloudflare/public/icon.png", root));
console.log(JSON.stringify({ sourceHash, bytes: Buffer.byteLength(html),
  lines: html.split("\n").length - 1 }));
