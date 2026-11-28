import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";

const $ = (s, root=document) => root.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const STORE="maxmate.v2";
const fresh=()=>({name:"Player",xp:0,lessons:[],puzzles:0,games:0,wins:0,streak:0,lang:"ar",theme:"gold"});
let data={...fresh(),...(JSON.parse(localStorage.getItem(STORE)||"{}"))};
const save=()=>localStorage.setItem(STORE,JSON.stringify(data));
let game=new Chess(), history=[], selected=null, legalTargets=[], lastMove=null, mode="local", aiBusy=false, clock={w:600,b:600,run:false,last:0}, timer=null, currentTab="home", puzzleIndex=0;
const glyph={wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};
const nav=[["home","⌂","الرئيسية"],["learn","♘","التعلّم"],["play","♟","العب"],["puzzles","✦","الألغاز"],["openings","♜","الافتتاحيات"],["progress","◈","تقدّمي"]];
const lessons=[
 {title:"رقعة الشطرنج",desc:"تعرف على الرقعة واتجاهها قبل أن تبدأ.",fen:"start",line:[["e2e4","حرّك بيدق الملك خطوتين للسيطرة على المركز."],["e7e5","الأسود ينافسك على المربعات المركزية."],["g1f3","طوّر الحصان وهاجم بيدق e5."],["b8c6","طوّر الحصان واحمِ بيدق الوسط."],["f1c4","الفيل يضغط على نقطة f7 الحساسة."]]},
 {title:"حركة القطع",desc:"تعلّم كيف تتحرك القطع الست.",fen:"start",line:[["d2d4","البيدق يتحرك للأمام، ويمكنه التقدم خطوتين من مربعه الأول."],["d7d5","البيدق الأسود يتقدم بالطريقة نفسها."],["c1f4","الفيل يتحرك قطريًا عبر مربعات خالية."],["g8f6","الحصان يتحرك على شكل L ويقفز فوق القطع."]]},
 {title:"السيطرة على المركز",desc:"المربعات الأربعة الوسطى تمنح قطعك مساحة أكبر.",fen:"start",line:[["e2e4","احتل المركز ببيدق."],["e7e5","ردّ متوازن من الأسود."],["d2d4","وسّع سيطرتك على المركز."],["e5d4","الأسود يلتقط البيدق."]]},
 {title:"التطوير والتبييت",desc:"أخرج قطعك واحمِ ملكك مبكرًا.",fen:"start",line:[["g1f3","طوّر الحصان قبل تحريك القطعة نفسها مرات كثيرة."],["g8f6","الأسود يطوّر حصانه."],["g2g3","افتح طريق الفيل."],["f8g7","الفيل إلى القطر الطويل."],["f1g2","أكمل تطوير الفيل."],["e8g8","الأسود يبيّت قصيرًا ويحمي الملك."]]}
];
const openings=[
 ["الافتتاح الإيطالي","1.e4 e5 2.Nf3 Nc6 3.Bc4","تطوير سريع وضغط على مربع f7.","e2e4 e7e5 g1f3 b8c6 f1c4"],
 ["الدفاع الصقلي","1.e4 c5","رد غير متماثل ينازع الأبيض على المركز.","e2e4 c7c5"],
 ["دفاع الفرنسي","1.e4 e6 2.d4 d5","بناء متين ثم تحدي مركز الأبيض.","e2e4 e7e6 d2d4 d7d5"],
 ["كارو كان","1.e4 c6 2.d4 d5","دفاع صلب يجهّز لتطوير الفيل.","e2e4 c7c6 d2d4 d7d5"],
 ["غامبيت الملكة","1.d4 d5 2.c4","ضغط على بيدق d5 مقابل نشاط مركزي.","d2d4 d7d5 c2c4"],
 ["نظام لندن","1.d4 d5 2.Bf4","خطة تطوير سهلة الفهم وقابلة للتكرار.","d2d4 d7d5 c1f4"],
 ["روي لوبيز","1.e4 e5 2.Nf3 Nc6 3.Bb5","ضغط طويل على الحصان المدافع عن المركز.","e2e4 e7e5 g1f3 b8c6 f1b5"]
];
const puzzles=[
 {title:"ابحث عن كش مات",fen:"7k/5Qpp/8/8/8/8/6PP/6K1 w - - 0 1",moves:["f7f8"],hint:"الملكة قريبة من ملك الخصم. ابحث عن نقلة تعطي كش مات."},
 {title:"تطوير الحصان",fen:"r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",moves:["f3e5"],hint:"الحصان يستطيع التقاط بيدق الوسط."}
];
const START="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
function pieceAt(sq){const p=game.get(sq);return p?glyph[p.color+p.type]:"";}
function uci(m){return m.from+m.to+(m.promotion||"");}
function squareColor(file,rank){return (file+rank)%2===0?"light":"dark";}
function boardHTML(boardGame=game,interactive=true){
 const b=boardGame.board(),files="abcdefgh";
 let html='<div class="board-wrap"><div class="chessboard" role="grid" aria-label="رقعة الشطرنج">';
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){
  const sq=files[f]+(8-r),p=b[r][f],isSel=selected===sq,isTarget=legalTargets.includes(sq),isLast=lastMove&&(lastMove.from===sq||lastMove.to===sq);
  const rank=8-r,file=files[f],col=squareColor(f,rank);
  html+=`<button class="square ${col} ${isSel?"selected":""} ${isLast?"last":""} ${isTarget?"target":""}" data-square="${sq}" aria-label="${sq} ${p?(p.color==="w"?"أبيض ":"أسود ")+p.type:"فارغ"}" ${interactive?"":"disabled"}>${p?`<span class="piece ${p.color==="w"?"white-piece":"black-piece"}">${glyph[p.color+p.type]}</span>`:""}${f===0?`<i class="coord rank">${rank}</i>`:""}${r===7?`<i class="coord file">${file}</i>`:""}</button>`;
 }
 html+="</div></div>";return html;
}
function statusText(g=game){
 if(g.isCheckmate())return "كش مات! "+(g.turn()==="w"?"الأسود":"الأبيض")+" فاز.";
 if(g.isStalemate())return "تعادل: وضعية اختناق.";
 if(g.isThreefoldRepetition())return "تعادل: تكرار الوضعية ثلاث مرات.";
 if(g.isInsufficientMaterial())return "تعادل: قطع غير كافية.";
 if(g.isDraw())return "انتهت المباراة بالتعادل.";
 return (g.turn()==="w"?"دور الأبيض":"دور الأسود")+(g.isCheck()?" · كش!":"");
}
function moveList(){return game.history({verbose:true}).map((m,i)=>({n:Math.floor(i/2)+1,t:i%2===0?"w":"b",san:m.san}));}
function gamePanel(){
 const hist=moveList(),status=statusText();
 return `<section class="game-layout"><div class="board-panel"><div class="player-strip"><span class="player-avatar">♚</span><div><b>الخصم</b><small>${mode==="ai"?"منافس محلي":"الأسود"}</small></div><span class="clock" id="blackClock">${fmt(clock.b)}</span></div>
 ${boardHTML()}<div class="player-strip"><span class="player-avatar gold-avatar">♔</span><div><b>${esc(data.name||"الأبيض")}</b><small>الأبيض · أنت</small></div><span class="clock" id="whiteClock">${fmt(clock.w)}</span></div>
 <div class="board-actions"><button class="btn ghost" id="undoBtn">↶ تراجع</button><button class="btn ghost" id="flipBtn">⇅ تدوير</button><button class="btn ghost" id="newBtn">＋ مباراة جديدة</button></div></div>
 <aside class="game-side"><div class="card status-card"><span class="eyebrow">حالة المباراة</span><h3 id="gameStatus">${status}</h3><p class="muted">${mode==="ai"?"منافس محلي تجريبي، لا يحتاج API.":"لعب محلي بين لاعبين على نفس الجهاز."}</p></div>
 <div class="card"><div class="row-between"><h3>سجل النقلات</h3><span class="tag">${hist.length} نقلة</span></div><div class="move-list" id="moveList">${hist.length?hist.map((m,i)=>i%2===0?`<div class="move-row"><b>${m.n}.</b><span>${m.san}</span><span>${hist[i+1]?.san||""}</span></div>`:"").join(""):'<p class="muted empty-moves">ابدأ بتحريك قطعة على الرقعة.</p>'}</div></div>
 <div class="card"><h3>كيف تلعب؟</h3><p class="muted">اختر قطعة من قطعك، ثم اختر مربعًا مميزًا بالأخضر. القواعد القانونية مطبّقة بالكامل، بما فيها التبييت والأخذ بالتجاوز وترقية البيدق.</p></div></aside></section>`;
}
function fmt(sec){return Math.floor(sec/60).toString().padStart(2,"0")+":"+Math.floor(sec%60).toString().padStart(2,"0");}
function updateClock(){if(!clock.run)return;const now=Date.now(),dt=(now-clock.last)/1000;clock.last=now;const side=game.turn()==="w"?"w":"b";clock[side]=Math.max(0,clock[side]-dt);const w=$("#whiteClock"),b=$("#blackClock");if(w)w.textContent=fmt(clock.w);if(b)b.textContent=fmt(clock.b);if(clock.w===0||clock.b===0){clock.run=false;$("#gameStatus").textContent="انتهى الوقت!";}}
function startClock(){clock.run=true;clock.last=Date.now();if(!timer)timer=setInterval(updateClock,250);}
function setTab(tab){location.hash="/"+tab;}
function shellNav(){
 const html=nav.map(([id,ic,label])=>`<a href="#/${id}" data-r="${id}" class="${currentTab===id?"active":""}"><span>${ic}</span><b>${label}</b></a>`).join("");
 $("#sidenav").innerHTML=html;$("#bottomnav").innerHTML=html;
}
function header(title,sub){return `<div class="page-head"><div><span class="eyebrow">MAX MATE CHESS ACADEMY</span><h1>${title}</h1><p class="lead">${sub}</p></div></div>`;}
function home(){
 return `<section class="hero"><div class="hero-copy"><span class="eyebrow">YOUR NEXT MOVE STARTS HERE</span><h1>فكّر بذكاء.<br><em>العب بإتقان.</em></h1><p>من أول نقلة إلى كش مات. تعلّم الشطرنج خطوة بخطوة واصنع أسلوبك الخاص.</p><div class="row"><a class="btn gold" href="#/play">ابدأ مباراة <span>↗</span></a><a class="btn ghost" href="#/learn">ابدأ التعلّم</a></div></div><div class="hero-art"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="hero-king">♔</div><div class="hero-caption">THE ART OF CHESS</div></div></section>
 <section class="section"><div class="section-title"><div><span class="eyebrow">YOUR TRAINING ROOM</span><h2>اختر خطوتك التالية</h2></div><span class="muted">كل رحلة تبدأ بنقلة</span></div><div class="feature-grid">
 <a class="feature-card" href="#/learn"><span class="feature-icon">♘</span><h3>تعلّم الأساسيات</h3><p>دروس قصيرة تشرح القواعد والاستراتيجيات.</p><b>ابدأ التعلّم ↗</b></a>
 <a class="feature-card" href="#/play"><span class="feature-icon">♟</span><h3>العب الشطرنج</h3><p>مباراة كاملة بقواعد قانونية وسجل للنقلات.</p><b>إلى الرقعة ↗</b></a>
 <a class="feature-card" href="#/puzzles"><span class="feature-icon">✦</span><h3>اختبر تكتيكك</h3><p>ألغاز قصيرة لتقوية عينك الشطرنجية.</p><b>حلّ لغزًا ↗</b></a></div></section>
 <section class="section"><div class="section-title"><div><span class="eyebrow">PLAYER PROFILE</span><h2>تقدّمك حتى الآن</h2></div><a href="#/progress" class="text-link">كل الإحصائيات ↗</a></div><div class="stats-grid"><div class="stat-card"><b>${data.xp}</b><span>نقاط XP</span></div><div class="stat-card"><b>${data.lessons.length}</b><span>دروس مكتملة</span></div><div class="stat-card"><b>${data.puzzles}</b><span>ألغاز محلولة</span></div><div class="stat-card"><b>${data.games}</b><span>مباريات</span></div></div></section>`;
}
function learn(){
 return header("رحلة التعلّم","ابدأ من الصفر. كل درس يحتوي على شرح ونقلات يمكنك تنفيذها بنفسك.")+`<div class="lesson-grid">${lessons.map((l,i)=>`<article class="lesson-card"><div class="lesson-number">0${i+1}</div><div><span class="tag">${data.lessons.includes(i)?"مكتمل":"درس تطبيقي"}</span><h3>${l.title}</h3><p>${l.desc}</p><button class="btn small gold" data-lesson="${i}">${data.lessons.includes(i)?"إعادة الدرس":"ابدأ الدرس"} ↗</button></div></article>`).join("")}</div><div id="lessonStage"></div>`;
}
function showLesson(i){
 const l=lessons[i];game=new Chess();history=[];selected=null;legalTargets=[];lastMove=null;
 if(l.fen!=="start")game.load(l.fen);
 currentTab="learn";
 const stage=$("#lessonStage");
 stage.innerHTML=`<section class="lesson-stage"><div><span class="eyebrow">LESSON 0${i+1}</span><h2>${l.title}</h2><p class="muted" id="lessonExplain">${l.desc}</p><div class="lesson-controls"><button class="btn ghost" id="lessonBack">إعادة من البداية</button><button class="btn gold" id="lessonNext">النقلة التالية ↗</button></div><p class="muted" id="lessonProgress">النقلة 0 من ${l.line.length}</p></div><div id="lessonBoard">${boardHTML()}</div></section>`;
 let step=0;
 $("#lessonNext").onclick=()=>{if(step>=l.line.length)return;const [uciMove,explain]=l.line[step],moves=game.moves({verbose:true}),m=moves.find(x=>uci(x)===uciMove);if(!m){$("#lessonExplain").textContent="تعذر تطبيق النقلة، أعد الدرس.";return;}game.move({from:m.from,to:m.to,promotion:m.promotion||"q"});step++;lastMove={from:m.from,to:m.to};$("#lessonBoard").innerHTML=boardHTML(game,false);$("#lessonExplain").textContent=explain;$("#lessonProgress").textContent="النقلة "+step+" من "+l.line.length;if(step===l.line.length){$("#lessonExplain").textContent+=" انتهى الدرس! أحسنت.";if(!data.lessons.includes(i)){data.lessons.push(i);data.xp+=40;save();}}};
 $("#lessonBack").onclick=()=>showLesson(i);
}
function playPage(){return header("ساحة اللعب","اختر وضع اللعب، ثم ادخل إلى المباراة.")+`<div class="mode-grid"><button class="mode-card selected" data-mode="local"><span>♟</span><h3>لاعبان محليًا</h3><p>العب مع صديق على نفس الجهاز.</p></button><button class="mode-card" data-mode="ai"><span>♞</span><h3>منافس تكتيكي</h3><p>منافس محلي تجريبي، دون API أو حساب.</p></button></div><div id="gameMount">${gamePanel()}</div>`;}
function puzzlePage(){const p=puzzles[puzzleIndex%puzzles.length];return header("مختبر التكتيك","درّب عينك على اكتشاف النقلة القوية.")+`<div class="puzzle-layout"><div class="puzzle-board" id="puzzleBoard"></div><div class="card puzzle-info"><span class="eyebrow">PUZZLE 0${puzzleIndex+1}</span><h2>${p.title}</h2><p class="muted">الأبيض يلعب. ابحث عن أفضل نقلة.</p><button class="btn ghost" id="hintBtn">إظهار تلميح</button><p id="hintText" class="hint-text"></p><p id="puzzleFeedback" class="feedback">اختر قطعة ثم مربع الوجهة.</p><button class="btn gold" id="nextPuzzle">اللغز التالي ↗</button></div></div>`;}
function openingsPage(){return header("مكتبة الافتتاحيات","تعرّف على أفكار الافتتاحيات الشهيرة بدل حفظ النقلات فقط.")+`<div class="opening-grid">${openings.map((o,i)=>`<article class="opening-card"><span class="eyebrow">OPENING 0${i+1}</span><h3>${o[0]}</h3><b class="notation">${o[1]}</b><p>${o[2]}</p><button class="btn ghost small" data-opening="${i}">استعرض النقلات ↗</button></article>`).join("")}</div><div id="openingStage"></div>`;}
function progressPage(){const total=lessons.length;return header("ملف اللاعب","كل نقلة تتعلمها تضيف شيئًا إلى مستواك.")+`<div class="profile-hero"><div class="profile-avatar">♔</div><div><span class="eyebrow">PLAYER</span><h2>${esc(data.name)}</h2><p class="muted">المستوى ${Math.floor(data.xp/200)+1} · ${data.xp} XP</p></div></div><div class="stats-grid"><div class="stat-card"><b>${data.lessons.length}/${total}</b><span>الدروس</span></div><div class="stat-card"><b>${data.puzzles}</b><span>الألغاز</span></div><div class="stat-card"><b>${data.games}</b><span>المباريات</span></div><div class="stat-card"><b>${data.wins}</b><span>انتصارات</span></div></div><div class="card progress-card"><div class="row-between"><h3>تقدم الأكاديمية</h3><b>${Math.round(data.lessons.length/total*100)}%</b></div><div class="progress-track"><i style="width:${data.lessons.length/total*100}%"></i></div><p class="muted">أكمل الدروس لفتح مستوى جديد.</p></div><div class="card profile-edit"><label for="playerName">اسم اللاعب</label><input id="playerName" maxlength="20" value="${esc(data.name)}"><button class="btn gold" id="saveName">حفظ الاسم</button></div>`;}
function settingsPage(){return header("الإعدادات","تحكم بتجربتك داخل MAX MATE.")+`<div class="card settings-card"><label for="lang">لغة الواجهة</label><select id="lang"><option value="ar">العربية</option><option value="en">English (قريبًا)</option></select><p class="muted">البيانات محفوظة محليًا على هذا الجهاز.</p><button class="btn danger" id="resetProgress">إعادة ضبط التقدم</button></div>`;}
function render(){
 currentTab=(location.hash.replace(/^#\/?/,"")||"home");if(currentTab==="settings"){}else if(!["home","learn","play","puzzles","openings","progress"].includes(currentTab))currentTab="home";
 shellNav();$("#levelChip").textContent="LEVEL "+String(Math.floor(data.xp/200)+1).padStart(2,"0");
 const views={home,learn,play:playPage,puzzles:puzzlePage,openings:openingsPage,progress:progressPage,settings:settingsPage};
 $("#view").innerHTML=views[currentTab]();window.scrollTo(0,0);
 if(currentTab==="play")bindGame();if(currentTab==="learn")bindLearn();if(currentTab==="puzzles")bindPuzzle();if(currentTab==="openings")bindOpenings();if(currentTab==="progress")bindProgress();if(currentTab==="settings")bindSettings();
}
function bindLearn(){$$("[data-lesson]").forEach(b=>b.onclick=()=>showLesson(+b.dataset.lesson));}
function $$(s){return [...document.querySelectorAll(s)];}
function bindGame(){
 $$("[data-mode]").forEach(b=>b.onclick=()=>{mode=b.dataset.mode;$$("[data-mode]").forEach(x=>x.classList.toggle("selected",x===b));});
 $("#gameMount").addEventListener("click",e=>{const sq=e.target.closest("[data-square]")?.dataset.square;if(sq)handleSquare(sq);});
 $("#undoBtn").onclick=()=>{if(game.history().length){game.undo();if(mode==="ai"&&game.history().length)game.undo();lastMove=null;selected=null;legalTargets=[];$("#gameMount").innerHTML=gamePanel();bindGame();}};
 $("#flipBtn").onclick=()=>{$("#gameMount .chessboard").classList.toggle("flipped");};
 $("#newBtn").onclick=()=>{game.reset();history=[];selected=null;legalTargets=[];lastMove=null;clock={w:600,b:600,run:false,last:0};$("#gameMount").innerHTML=gamePanel();bindGame();};
}
function handleSquare(sq){
 if(game.isGameOver()||aiBusy)return;
 const p=game.get(sq);
 if(selected){const possible=game.moves({square:selected,verbose:true}).filter(m=>m.to===sq);if(possible.length){let promotion="q";if(possible.some(m=>m.flags.includes("p"))){const choice=prompt("ترقية البيدق إلى: q ملكة، r رخ، b فيل، n حصان","q");promotion=["q","r","b","n"].includes((choice||"q").toLowerCase())?(choice||"q").toLowerCase():"q";}makeMove(selected,sq,promotion);return;}}
 if(p&&p.color===game.turn()){selected=sq;legalTargets=game.moves({square:sq,verbose:true}).map(m=>m.to);}else{selected=null;legalTargets=[];}
 refreshBoard();
}
function makeMove(from,to,promotion="q"){
 try{const m=game.move({from,to,promotion});if(!m)return;lastMove={from,to};selected=null;legalTargets=[];if(!clock.run)startClock();if(game.isGameOver()){clock.run=false;data.games++;if(game.isCheckmate()&&game.turn()==="b"){data.wins++;data.xp+=30;}save();}refreshBoard();if(mode==="ai"&&!game.isGameOver()&&game.turn()==="b")setTimeout(aiMove,450);}catch(e){selected=null;legalTargets=[];refreshBoard();}
}
function refreshBoard(){const board=$("#gameMount .chessboard");if(!board)return;const wrap=$("#gameMount .board-panel");const old=wrap.querySelector(".board-wrap");old.outerHTML=boardHTML();$("#gameStatus").textContent=statusText();const hist=moveList();$("#moveList").innerHTML=hist.length?hist.map((m,i)=>i%2===0?`<div class="move-row"><b>${m.n}.</b><span>${m.san}</span><span>${hist[i+1]?.san||""}</span></div>`:"").join(""):'<p class="muted empty-moves">ابدأ بتحريك قطعة على الرقعة.</p>';$("#gameMount .chessboard").addEventListener("click",e=>{const sq=e.target.closest("[data-square]")?.dataset.square;if(sq)handleSquare(sq);});}
function aiMove(){if(game.isGameOver()||game.turn()!=="b")return;aiBusy=true;const moves=game.moves({verbose:true});moves.sort((a,b)=>moveScore(b)-moveScore(a));const top=moves.slice(0,Math.min(4,moves.length));const move=top[Math.floor(Math.random()*top.length)];if(move)makeMove(move.from,move.to,move.promotion||"q");aiBusy=false;}
function moveScore(m){let score=0;if(m.captured)score+=({p:1,n:3,b:3,r:5,q:9}[m.captured]||0)*10;if(m.san.includes("+"))score+=4;if(m.san.includes("#"))score+=1000;if(m.flags.includes("k")||m.flags.includes("q"))score+=2;return score+Math.random()*2;}
function bindPuzzle(){
 const p=puzzles[puzzleIndex%puzzles.length];let pg=new Chess(p.fen),sel=null,targets=[];
 const mount=$("#puzzleBoard");
 function draw(){mount.innerHTML=boardHTML(pg);mount.querySelectorAll("[data-square]").forEach(b=>{const sq=b.dataset.square;if(sq===sel)b.classList.add("selected");if(targets.includes(sq))b.classList.add("target");b.onclick=()=>{const piece=pg.get(sq);if(sel){const m=pg.moves({square:sel,verbose:true}).find(x=>x.to===sq);if(m){pg.move({from:sel,to:sq,promotion:"q"});const ok=uci(m)===p.moves[0];$("#puzzleFeedback").textContent=ok?"إجابة صحيحة! أحسنت.":"نقلة قانونية، لكن ابحث عن نقلة أقوى.";if(ok){data.puzzles++;data.xp+=25;save();}sel=null;targets=[];draw();return;}}if(piece&&piece.color===pg.turn()){sel=sq;targets=pg.moves({square:sq,verbose:true}).map(x=>x.to);}else{sel=null;targets=[];}draw();};});}
 draw();$("#hintBtn").onclick=()=>$("#hintText").textContent=p.hint;$("#nextPuzzle").onclick=()=>{puzzleIndex++;render();};
}
function bindOpenings(){$$("[data-opening]").forEach(b=>b.onclick=()=>{const o=openings[+b.dataset.opening],g=new Chess();o[3].split(" ").forEach(m=>{try{g.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]||"q"});}catch(e){}});$("#openingStage").innerHTML=`<section class="lesson-stage"><div><span class="eyebrow">OPENING STUDY</span><h2>${o[0]}</h2><p class="muted">${o[2]}</p><p class="notation">${o[1]}</p></div><div>${boardHTML(g,false)}</div></section>`;});}
function bindProgress(){$("#saveName").onclick=()=>{data.name=$("#playerName").value.trim().slice(0,20)||"Player";save();$("#levelChip").textContent="LEVEL "+String(Math.floor(data.xp/200)+1).padStart(2,"0");};}
function bindSettings(){$("#resetProgress").onclick=()=>{if(confirm("هل تريد حذف تقدمك بالكامل؟")){data=fresh();save();render();}};}
function bindPuzzle(){}
window.addEventListener("hashchange",render);
render();