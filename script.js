// Questions, options and answers exactly as in the PDF (answer = index)
const Q = [
 [1,"Bharat ki capital kya hai?",["Mumbai","New Delhi"],1],
 [1,"Duniya ka sabse bada ocean kaunsa hai?",["Atlantic Ocean","Pacific Ocean"],1],
 [1,"Ek week mein kitne days hote hain?",["5","7"],1],
 [2,"Human body mein blood pump karne wala organ kaunsa hai?",["Lungs","Liver","Heart"],2],
 [2,"Solar system ka sabse bada planet kaunsa hai?",["Earth","Jupiter","Mars"],1],
 [2,"Computer ka brain kise kaha jata hai?",["Monitor","Keyboard","CPU"],2],
 [3,"Light ki speed vacuum mein approximately kitni hoti hai?",["30,000 km/s","1,50,000 km/s","3,00,000 km/s","5,00,000 km/s"],2]
].map(([level,text,o,answer])=>({level,text,options:[...o,"SNATCH"],answer}));

// PDF page 16 shows 0-0 after BOTH EXIT. Set to false to keep earlier points.
const ZERO_ON_EXIT = true;

// kinds: "R" right, "W" wrong, "S" snatch
function judge(kinds, scores){
  const s=[...scores], [a,b]=kinds, key=[a,b].sort().join("");
  const r={scores:s,out:false,key};
  if(key==="RR"){s[0]+=50;s[1]+=50}
  else if(key==="RW") s[kinds.indexOf("R")]+=100;
  else if(key==="RS") s[kinds.indexOf("S")]+=100;
  else if(key==="SW"){
    const from=kinds.indexOf("S"), pts=Math.floor(s[from]*20/100); // whole points
    s[from]-=pts; s[1-from]+=pts; r.points=pts;
  } else { r.out=true; if(ZERO_ON_EXIT) s.fill(0) }
  return r;
}

const $=id=>document.getElementById(id);
const esc=t=>t.replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
let G, timer, audio, soundOn=true, seat, pick;

const TUNES={lock:[220,440],suspense:[110,117,123,131,139,147],correct:[523,659,784],wrong:[200,150],snatch:[900,300,900,1200],out:[160,120,90,55],win:[523,659,784,1047,784,1047]};
function play(name,delay=0){
  if(!soundOn)return;
  audio=audio||new (window.AudioContext||window.webkitAudioContext)(); audio.resume();
  TUNES[name].forEach((f,i)=>{
    const t=audio.currentTime+delay+i*.16, o=audio.createOscillator(), g=audio.createGain();
    o.type=name==="correct"||name==="win"?"triangle":"sawtooth"; o.frequency.value=f;
    g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+.25);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t+.26);
  });
}

function start(){
  clearTimeout(timer);
  G={i:0,names:[0,1].map(i=>$("n"+i).value.trim()||"Player "+(i+1)),scores:[0,0],used:[false,false],picks:[null,null],phase:"lock",out:false};
  $("intro").hidden=$("end").hidden=true; $("stage").hidden=false;
  render();
}

function render(){
  const q=Q[G.i], shown=G.phase==="shown", inLevel=Q.filter(x=>x.level===q.level), n=inLevel.indexOf(q)+1;
  const where=`Level ${q.level}, Question ${n} of ${inLevel.length}`;
  $("status").textContent=$("where").textContent=where;
  $("meta").textContent=`${where} (100 points)`; $("question").textContent=q.text;
  $("boardOptions").innerHTML=q.options.map((o,i)=>`<li class="${shown&&i===q.answer?"right":""}">${"ABCDE"[i]}. ${o}</li>`).join("");
  [0,1].forEach(p=>{
    const locked=G.picks[p]!==null, name=esc(G.names[p]);
    $("p"+p).className="player"+(locked?" locked":"");
    $("p"+p).innerHTML=`<small>Player ${p+1}</small><h3>${name}</h3><ul>${q.options.map((o,i)=>`<li class="${shown&&i===q.answer?"right ":""}${shown&&i===G.picks[p]?"picked"+(i!==q.answer&&o!=="SNATCH"?" bad":""):""}">${"ABCDE"[i]}. ${o}</li>`).join("")}</ul>`+
      (shown?"":locked?"<b>🔒 Answer locked (hidden)</b>":`<button class="big" data-seat="${p}">Lock Answer in secret</button>`);
    $("m"+p).textContent=G.names[p]; $("s"+p).textContent=G.scores[p];
    $("sn"+p).textContent=`${G.used[p]?"❌":"🟢"} ${G.names[p]}: SNATCH ${G.used[p]?"used":"available"}`;
  });
  $("progress").innerHTML=Q.map((_,i)=>`<i class="${i<G.i||(i===G.i&&shown)?"done":""}"></i>`).join("");
  $("reveal").disabled=!(G.phase==="lock"&&G.picks.every(x=>x!==null));
  $("next").disabled=!shown;
  $("next").textContent=G.out||G.i===Q.length-1?"See Final Result":"Next Question";
  if(!shown){$("result").hidden=true;$("banner").textContent=""}
}

// Private booth: full screen, one contestant at a time
function openBooth(p){
  seat=p; pick=null;
  $("boothTitle").textContent=`Device ${G.names[p]} ko dein`;
  $("boothText").textContent="Doosra player screen na dekhe.";
  $("boothQuestion").textContent=""; $("choices").innerHTML="";
  $("confirm").textContent=`Main ${G.names[p]} hoon`; $("confirm").disabled=false;
  $("booth").showModal(); $("cancel").focus();
}
function showChoices(){
  const q=Q[G.i];
  $("boothTitle").textContent=`${G.names[seat]}'s private screen`;
  $("boothText").textContent="Choose, then lock. No change after locking.";
  $("boothQuestion").textContent=q.text;
  q.options.forEach((o,i)=>{
    const b=document.createElement("button"), spent=o==="SNATCH"&&G.used[seat];
    b.textContent=`${"ABCDE"[i]}. ${o}${spent?" (used this level)":""}`; b.disabled=spent;
    b.onclick=()=>{pick=i;[...$("choices").children].forEach(c=>c.classList.toggle("sel",c===b));$("confirm").disabled=false};
    $("choices").append(b);
  });
  $("confirm").textContent="LOCK ANSWER 🔒"; $("confirm").disabled=true;
}
function confirmBooth(){
  if(!$("choices").children.length)return showChoices();
  if(pick===null||G.picks[seat]!==null)return;
  G.picks[seat]=pick; $("choices").innerHTML=""; $("booth").close(); play("lock"); render();
  $("banner").textContent="Your Answer Has Been Locked.";
}

function reveal(){
  if(G.phase!=="lock"||G.picks.includes(null))return;
  G.phase="suspense"; $("reveal").disabled=true; $("banner").textContent="REVEAL…"; play("suspense");
  timer=setTimeout(showResult,1300);
}
function showResult(){
  const q=Q[G.i], kinds=G.picks.map(i=>q.options[i]==="SNATCH"?"S":i===q.answer?"R":"W");
  const before=G.scores, r=judge(kinds,before), N=G.names;
  kinds.forEach((k,p)=>{if(k==="S")G.used[p]=true});
  G.scores=r.scores; G.out=r.out; G.phase="shown"; render();
  const who=k=>N[kinds.indexOf(k)];
  const why={
    RR:"Right + Right: 100 points equally divide, 50 each.",
    RW:`Right + Wrong: ${who("R")} ko full 100 points.`,
    RS:`Right + SNATCH: ${who("S")} ne SNATCH kiya, full 100 points unko.`,
    SW:`Wrong + SNATCH: ${who("S")} ke 20% (${r.points} points) ${who("W")} ko transfer. Koi eliminate nahi.`,
    WW:"Wrong + Wrong: zero points, BOTH EXIT.",
    SS:"SNATCH + SNATCH: zero points, BOTH EXIT."
  }[r.key];
  const label={R:"✓ RIGHT",W:"✕ WRONG",S:"⚡ SNATCH"};
  $("banner").textContent=r.out?"ELIMINATED!":kinds.includes("S")?"SNATCH!":r.key==="RR"?"BOTH RIGHT!":"RIGHT + WRONG!";
  $("result").hidden=false;
  $("result").innerHTML=[0,1].map(p=>{const d=r.scores[p]-before[p];return `<p><b>${esc(N[p])}</b>: ${q.options[G.picks[p]]}, ${label[kinds[p]]} (${d>0?"+":""}${d} points, total ${r.scores[p]})</p>`}).join("")+`<p>Correct answer: <b>${q.options[q.answer]}</b></p><p>${esc(why)}</p>`;
  [0,1].forEach(p=>$("s"+p).classList.toggle("bump",r.scores[p]!==before[p]));
  if(r.out){play("out");document.body.classList.add("out")}
  else{
    if(kinds.includes("S"))play("snatch");
    if(kinds.includes("R"))play("correct",.7);
    if(kinds.includes("W"))play("wrong",1.2);
  }
}
function next(){
  if(G.phase!=="shown")return;
  document.body.classList.remove("out");
  if(G.out||G.i===Q.length-1)return finish();
  const level=Q[G.i].level; G.i++; G.picks=[null,null]; G.phase="lock";
  const newLevel=Q[G.i].level!==level;
  if(newLevel)G.used=[false,false];
  render();
  if(newLevel)$("banner").textContent=`LEVEL ${Q[G.i].level}: naya SNATCH!`;
}
function finish(){
  const [a,b]=G.scores;
  $("stage").hidden=true; $("end").hidden=false; $("status").textContent="Show over";
  $("trophy").textContent=G.out?"💥":"🏆";
  $("winner").textContent=G.out?"BOTH ELIMINATED. No winner!":a===b?"IT'S A TIE!":`${G.names[a>b?0:1]} WINS!`;
  $("final").textContent=`${G.names[0]}: ${a}   |   ${G.names[1]}: ${b}`;
  if(!G.out)play("win");
}
function reset(){
  clearTimeout(timer); document.body.classList.remove("out");
  $("stage").hidden=$("end").hidden=true; $("intro").hidden=false; $("status").textContent="Studio ready";
}
$("start").onclick=start;
$("reveal").onclick=reveal;
$("next").onclick=next;
$("reset").onclick=()=>{if(confirm("Poora game reset karein?"))reset()};
$("again").onclick=reset;
$("confirm").onclick=confirmBooth;
$("cancel").onclick=()=>{$("choices").innerHTML="";$("booth").close()};
$("booth").oncancel=()=>{$("choices").innerHTML=""};
$("stage").onclick=e=>{const p=e.target.dataset.seat;if(p!==undefined)openBooth(+p)};
$("sound").onclick=()=>{soundOn=!soundOn;$("sound").textContent="Sound: "+(soundOn?"On":"Off")};
