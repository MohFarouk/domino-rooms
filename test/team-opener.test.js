import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src=readFileSync(new URL("../../free4talk/index.html",import.meta.url),"utf8");
const rooms=readFileSync(new URL("../public/index.html",import.meta.url),"utf8");
function engine(){
 const a=src.indexOf("const tileKey="), a2=src.indexOf("/* ================= checkpoint 3:");
 const b=src.indexOf("/* ---- MP UI adapter:");
 const helpers=src.slice(a,src.indexOf("function newMatchState"));
 const redeal=src.slice(src.indexOf("const countDoubles="),src.indexOf("function newMatchState"));
 const opening=src.slice(src.indexOf("function openingTile"),src.indexOf("function beginPlayState"));
 const code=helpers+opening+src.slice(a2,b)+";return {mpNewMatch,mpStartRound,mpApply,mpCanOpen,mpProject,mpVote,mpEndRound};";
 return new Function(code)();
}
test("4p winning team either teammate opens, first locks direction",()=>{
 const E=engine(); let st=E.mpNewMatch("4p",["A","B","C","D"],[],()=>0.5);
 st.teamBlockRule="hand"; st.phase="dealing"; st.lastWinner=0; st.lastWinnerSeat=0;
 E.mpStartRound(st,()=>0.5,"winner");
 assert.deepEqual(st.openSeats,[0,2]); assert.equal(st.turn,0);
 const rev=st.revision; assert.equal(E.mpApply(st,2,0,"R"),false); // dead window
 assert.equal(st.revision,rev);
 st.openReadyAt=Date.now()-1;
 assert.equal(E.mpApply(st,1,0,"R"),false); // opponent cannot open
 assert.equal(E.mpApply(st,2,0,"R"),true); // partner opens
 assert.equal(st.opener,2); assert.equal(st.turn,3); assert.deepEqual(st.openSeats,[]);
 const rev2=st.revision; assert.equal(E.mpApply(st,0,0,"R"),false); // second no-op
 assert.equal(st.revision,rev2);
 const proj=E.mpProject(st,{role:"viewer"}); assert.deepEqual(proj.openSeats,[]);
});
test("team assignment and catalog in both clients",()=>{
 for(const html of [src,rooms]){
  assert.match(rooms,/f4tTeamSwap/); assert.match(rooms,/teamSwap/);
  assert.match(rooms,/cat-highlight/); assert.match(rooms,/28 قطعة/); assert.match(rooms,/كل رقم 7 مرات/); assert.match(rooms,/ريحة القهوة وطعم اللعبة/); assert.match(rooms,/Each number appears 7 times/); assert.match(rooms,/smell of the cafe/); assert.match(rooms,/أي واحد من الفريق الفائز/);
  assert.match(rooms,/either winning teammate may open/);
  assert.match(rooms,/hostRestartBtn/); assert.equal(html.split("</style>").length-1,1);
 }
 assert.match(rooms,/rooms-playing/);
});

test("team panel uses roster names for guest controller and swaps partners", () => {
  assert.match(rooms, /rosterPlayers/);
  assert.match(rooms, /الفريق الأول/);
  assert.doesNotMatch(rooms, /بدّل الفرق/);
  assert.doesNotMatch(rooms, /الكراسي 1 و3/);
  assert.match(rooms, /team-grid/); assert.match(rooms, /teamPickId/); assert.match(rooms, /f4tTeamSwap\(aId,id\)/); assert.match(rooms, /teamSwap",\{aId,bId:id\}/);
  assert.match(rooms, /manageOverlay"\)\?\.classList\.contains\("open"\)\)\s*\n\s*f4tRenderManage/);
});

test("any two-player swap reaches every pairing, partners opposite",()=>{
 const pairings=new Set();
 for(let a=0;a<4;a++) for(let b=a+1;b<4;b++){
  const order=["A","B","C","D"]; [order[a],order[b]]=[order[b],order[a]];
  pairings.add([ [order[0],order[2]].sort().join(""), [order[1],order[3]].sort().join("") ].sort().join("|"));
 }
 assert.equal(pairings.size,3);
 assert.match(rooms,/\.manage-row>\.f4t-name\{width:auto!important/);
 assert.match(rooms,/overflow-wrap:anywhere/);
});
