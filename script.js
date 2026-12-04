
"use strict";
const $=s=>document.querySelector(s);
const boardEl=$("#board"), numberEl=$("#numbers");
const techniques=[
 {name:"Scan rows, columns & boxes",level:"Beginner",desc:"Start by looking for a row, column or 3×3 box that already contains many numbers. The missing digits are easier to narrow down.",steps:["Choose one row, column or box.","List the digits from 1 to 9 that are missing.","Check which empty cells can legally contain each missing digit."],tip:"Work with the most-filled row, column or box first. It usually gives you the clearest starting point."},
 {name:"Naked Single",level:"Beginner",desc:"A Naked Single is an empty cell with only one legal candidate. If every other digit is blocked by its row, column or box, the remaining digit must go there.",steps:["Select an empty cell.","Check digits already used in its row, column and 3×3 box.","If only one digit remains possible, place it."],tip:"When a cell has just one candidate, you do not need to guess. The logic proves the answer."},
 {name:"Hidden Single",level:"Beginner",desc:"Sometimes a digit can fit in only one cell of a row, column or box, even if that cell has several candidates. That digit is a Hidden Single.",steps:["Pick a missing digit in a row, column or box.","Check every empty cell where it could go.","If only one position is possible, place the digit there."],tip:"Naked Singles look at one cell. Hidden Singles look for one possible location for a digit."},
 {name:"Naked Pair",level:"Intermediate",desc:"If two cells in the same unit contain exactly the same two candidates, those two digits must occupy those cells in some order.",steps:["Find two cells in one row, column or box with the same two candidates.","Those two digits are reserved for the pair.","Remove both digits from all other candidate lists in that unit."],tip:"Example: if two cells in a row are {2, 7}, no other cell in that row can be 2 or 7."},
 {name:"Pointing Pair",level:"Intermediate",desc:"If all possible positions for a digit inside a 3×3 box lie on one row or one column, that digit can be removed from the rest of that row or column outside the box.",steps:["Choose a 3×3 box and a missing digit.","Notice whether all its possible positions share one row or column.","Eliminate that digit from the rest of that row or column."],tip:"This technique links a box with a row or column and can unlock a new single."},
 {name:"X-Wing",level:"Advanced",desc:"X-Wing is a pattern involving two rows and two columns. If a candidate appears in exactly the same two columns in each of two rows, it forms a rectangle.",steps:["Choose a candidate digit.","Find two rows where that candidate appears in exactly the same two columns.","Remove that candidate from those columns in all other rows."],tip:"Look for matching two-position patterns. X-Wing is powerful, but it is easier after you are comfortable with notes."}
];
let solution=[], puzzle=[], values=[], notes=[], selected=-1, noteMode=false,
    mistakes=0, nextMistakePopup=3, seconds=0, timerId=null, started=false,
    finished=false, history=[], level="Easy", activeTab="learn",
    techniqueIndex=0, sessionStart=Date.now(), hintCount=0;
const storeKey="sudokuMasterDataV1";
let saved=loadData();
saved.totalScore = saved.totalScore || 0;function loadData(){try{return JSON.parse(localStorage.getItem(storeKey))||{games:0,wins:0,totalSeconds:0,best:{},byLevel:{},practiceDate:"",practiceSeconds:0,streak:0,lastPlayed:"",recent:[]}}catch(e){return {games:0,wins:0,totalSeconds:0,best:{},byLevel:{},practiceDate:"",practiceSeconds:0,streak:0,lastPlayed:"",recent:[]}}}
function saveData(){localStorage.setItem(storeKey,JSON.stringify(saved))}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function pattern(r,c){return (r*3+Math.floor(r/3)+c)%9}
function makeSolved(){let rows=shuffle([0,1,2]).flatMap(g=>shuffle([0,1,2]).map(r=>g*3+r));let cols=shuffle([0,1,2]).flatMap(g=>shuffle([0,1,2]).map(c=>g*3+c));let nums=shuffle([1,2,3,4,5,6,7,8,9]);return rows.map(r=>cols.map(c=>nums[pattern(r,c)]))}
function countSolutions(grid,limit=2){let count=0;function solve(){let best=-1,cands=null;for(let i=0;i<81;i++)if(!grid[Math.floor(i/9)][i%9]){let r=Math.floor(i/9),c=i%9,opts=[];for(let n=1;n<=9;n++)if(valid(grid,r,c,n))opts.push(n);if(!opts.length)return;if(!cands||opts.length<cands.length){best=i;cands=opts;if(opts.length===1)break}}if(best<0){count++;return}let r=Math.floor(best/9),c=best%9;for(let n of cands){grid[r][c]=n;solve();grid[r][c]=0;if(count>=limit)return}}solve();return count}
function valid(g,r,c,n){for(let i=0;i<9;i++)if(g[r][i]===n||g[i][c]===n)return false;let br=Math.floor(r/3)*3,bc=Math.floor(c/3)*3;for(let y=br;y<br+3;y++)for(let x=bc;x<bc+3;x++)if(g[y][x]===n)return false;return true}
function generate(levelName){let sol=makeSolved(),g=sol.map(row=>row.slice());let targets={Easy:38,Medium:46,Hard:52,Expert:56};let remove=targets[levelName]||38;let positions=shuffle(Array.from({length:81},(_,i)=>i));for(let i of positions){if(remove<=0)break;let r=Math.floor(i/9),c=i%9,old=g[r][c];g[r][c]=0;let test=g.map(row=>row.slice());if(countSolutions(test)===1)remove--;else g[r][c]=old}return {sol,puz:g}}
function newGame(){level=$(".difficulty button.active")?.dataset.level||level;let data=generate(level);solution=data.sol.flat();
puzzle=data.puz.flat();
values=puzzle.slice();
values=puzzle.slice();notes=Array.from({length:81},()=>new Set());selected=-1;
mistakes=0;nextMistakePopup=3;seconds=0;hintCount=0;history=[];finished=false;started=false;clearInterval(timerId);
$("#modal").classList.remove("show");$("#timer").textContent="00:00";$("#mistakes").textContent="0 / 3";$("#gameLabel").textContent=level+" puzzle · one solution";$("#status").textContent="Select an empty cell, then choose a number.";render();renderNumbers();updateMetrics();$("#tabContent").innerHTML="";renderTab();$("#restartBtn").disabled=false}
function startClock(){if(started||finished)return;started=true;sessionStart=Date.now();timerId=setInterval(()=>{seconds++;$("#timer").textContent=formatTime(seconds);updateGoal()},1000)}
function formatTime(s){return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function render(){boardEl.innerHTML="";for(let i=0;i<81;i++){let r=Math.floor(i/9),c=i%9,el=document.createElement("button");el.type="button";el.className="cell";el.setAttribute("role","gridcell");el.setAttribute("aria-label",`Row ${r+1}, column ${c+1}, ${values[i]||"empty"}`);if(puzzle[i])el.classList.add("given");if(selected>=0){let sr=Math.floor(selected/9),sc=selected%9;if(r===sr||c===sc||(Math.floor(r/3)===Math.floor(sr/3)&&Math.floor(c/3)===Math.floor(sc/3)))el.classList.add("related");if(i===selected)el.classList.add("selected");if(values[i]&&values[i]===values[selected])el.classList.add("same")}if(values[i]&&!puzzle[i]&&hasConflict(i,values[i]))el.classList.add("conflict");if(values[i])el.textContent=values[i];else if(notes[i].size){let box=document.createElement("span");box.className="notes";for(let n=1;n<=9;n++){let sp=document.createElement("span");sp.textContent=notes[i].has(n)?n:"";box.append(sp)}el.append(box)}el.addEventListener("click",()=>selectCell(i));el.addEventListener("keydown",e=>{if(e.key>="1"&&e.key<="9"){e.preventDefault();enterNumber(+e.key)}else if(e.key==="Backspace"||e.key==="Delete"){e.preventDefault();erase()}});boardEl.append(el)}}
function hasConflict(i,n){let r=Math.floor(i/9),c=i%9;for(let j=0;j<81;j++)if(j!==i&&values[j]===n){let rr=Math.floor(j/9),cc=j%9;if(rr===r||cc===c||(Math.floor(rr/3)===Math.floor(r/3)&&Math.floor(cc/3)===Math.floor(c/3)))return true}return false}
function isValidMove(index,n){

    let row = Math.floor(index/9);
    let col = index%9;

    for(let i=0;i<81;i++){

        if(i===index) continue;

        let r=Math.floor(i/9);
        let c=i%9;

        // Same row check
        if(r===row && values[i]===n){
            return false;
        }

        // Same column check
        if(c===col && values[i]===n){
            return false;
        }

        // Same 3x3 box check
        if(
            Math.floor(r/3)===Math.floor(row/3) &&
            Math.floor(c/3)===Math.floor(col/3) &&
            values[i]===n
        ){
            return false;
        }
    }

    return true;
}

function selectCell(i){selected=i;render();$("#status").textContent=puzzle[i]?"This is a fixed starting number.":"Selected row "+(Math.floor(i/9)+1)+", column "+(i%9+1)+"."; }
function enterNumber(n){
    if($("#modal").classList.contains("show")) return;

    if(selected < 0){
        toast("Choose an empty cell first.");
        return;
    }

    if(puzzle[selected] || finished) return;

    startClock();

    history.push({
        values: values.slice(),
        notes: notes.map(s=>new Set(s)),
        mistakes
    });

    if(noteMode && !values[selected]){
        if(notes[selected].has(n)){
            notes[selected].delete(n);
        }else{
            if(!isValidMove(selected,n)){
                history.pop();
                toast("Number already exists in this row, column or box.");
                return;
            }
            notes[selected].add(n);
        }

        render();
        return;
    }

    // Check duplicate number
    if(!isValidMove(selected,n)){
        history.pop();
        mistakes++;

        $("#status").textContent =
            "Duplicate number! Check its row, column and box.";

        render();
        updateMetrics();

        if(mistakes >= nextMistakePopup){
            showMistakePopup();
        }
        return;
    }

    notes[selected].clear();

    // Check correct answer
    if(solution[selected] !== n){
        mistakes++;

        $("#status").textContent =
            "Wrong answer! Try another number.";

        render();
        updateMetrics();

        if(mistakes >= nextMistakePopup){
            showMistakePopup();
        }
        return;
    }

    // Correct answer
    values[selected] = n;

    removeNoteFromPeers(selected,n);

    $("#status").textContent = "Correct answer!";

    render();
    updateMetrics();
    checkWin();
}

function showMistakePopup(){
    clearInterval(timerId);
    started=false;
    $("#modalTitle").textContent="⚠️ Mistake Limit Reached";
    $("#modalText").textContent="You have made "+mistakes+" mistakes. Would you like a second chance or start a new game?";
    $("#modalSecond").style.display="inline-block";
    $("#modalSecond").textContent="Give Second Chance";
    $("#modalNew").textContent="New Game";
    $("#modal").classList.add("show");
}
function removeNoteFromPeers(i,n){let r=Math.floor(i/9),c=i%9;for(let j=0;j<81;j++){let rr=Math.floor(j/9),cc=j%9;if(rr===r||cc===c||(Math.floor(rr/3)===Math.floor(r/3)&&Math.floor(cc/3)===Math.floor(c/3)))notes[j].delete(n)}}
function erase(){if(selected<0||puzzle[selected]||finished)return;if(!values[selected]&&!notes[selected].size)return;history.push({values:values.slice(),notes:notes.map(s=>new Set(s)),mistakes});values[selected]=0;notes[selected].clear();render();updateMetrics();$("#status").textContent="Cell cleared."}
function undo(){let h=history.pop();if(!h){toast("Nothing to undo yet.");return}values=h.values;notes=h.notes;mistakes=h.mistakes;$("#mistakes").textContent=mistakes+" / 3";render();updateMetrics();$("#status").textContent="Last move undone."}
function updateMetrics(){let filled=values.filter(Boolean).length;$("#filled").textContent=Math.round(filled/81*100)+"%";$("#mistakes").textContent=mistakes+" / 3";for(let n=1;n<=9;n++){let count=values.filter(v=>v===n).length;numberEl.querySelector(`[data-n="${n}"]`).disabled=count>=9}}
function renderNumbers(){numberEl.innerHTML="";for(let n=1;n<=9;n++){let b=document.createElement("button");b.textContent=n;b.dataset.n=n;b.addEventListener("click",()=>enterNumber(n));numberEl.append(b)}updateMetrics()}
function checkBoard(){let wrong=[];for(let i=0;i<81;i++)if(values[i]&&values[i]!==solution[i])wrong.push(i);if(wrong.length){$("#status").textContent=wrong.length+" incorrect cell(s) found. Review the highlighted cells.";render();wrong.forEach(i=>boardEl.children[i].classList.add("conflict"));return}if(values.every(Boolean)){checkWin()}else{$("#status").textContent="So far, all filled numbers are correct. Keep going!"}}
function hint(){if(selected<0){let empty=values.findIndex((v,i)=>!v&&!puzzle[i]);if(empty<0)return;selected=empty}if(puzzle[selected]){toast("Choose an empty cell for a hint.");return}startClock();history.push({values:values.slice(),notes:notes.map(s=>new Set(s)),mistakes});let n=solution[selected];values[selected]=n;notes[selected].clear();hintCount++;removeNoteFromPeers(selected,n);render();updateMetrics();$("#status").textContent="Hint used: the correct number is "+n+". Look at its row, column and box to understand why.";checkWin()}
function checkWin(){

    if(!values.every((v,i)=>v===solution[i])) return;
    if(finished) return;

    finished=true;
    clearInterval(timerId);

    let points={
        Easy:20,
        Medium:30,
        Hard:40,
        Expert:50
    };

    let emptyBoxes=puzzle.filter(v=>v===0).length;

    let earnedScore=Math.max(0,emptyBoxes-hintCount)*points[level];

    saved.totalScore=(saved.totalScore||0)+earnedScore;

    saved.games++;
    saved.wins++;
    saved.totalSeconds+=seconds;
    saved.byLevel[level]=(saved.byLevel[level]||0)+1;
    saved.best[level]=Math.min(saved.best[level]||Infinity,seconds);

    saved.recent.unshift({
        level,
        time:seconds,
        date:new Date().toLocaleDateString()
    });

    saved.recent=saved.recent.slice(0,5);
    saveData();

    $("#status").textContent="Excellent! Puzzle completed.";

    $("#modalTitle").textContent="+"+earnedScore;
    $("#modalTitle").style.color="#16a34a";
    $("#modalTitle").style.fontSize="46px";
    $("#modalTitle").style.textAlign="center";

    $("#modalText").textContent="";

    $("#modalSecond").style.display="none";
    $("#modalNew").textContent="New Game";

    $("#modal").classList.add("show");

    renderTab();
}

function restart(){if(!confirm("Restart this puzzle and clear your entries?"))return;values=puzzle.slice();notes=Array.from({length:81},()=>new Set());mistakes=0;nextMistakePopup=3;seconds=0;selected=-1;history=[];finished=false;started=false;clearInterval(timerId);$("#modal").classList.remove("show");$("#timer").textContent="00:00";render();updateMetrics();$("#status").textContent="Puzzle restarted."}
function renderTab(){let root=$("#tabContent");if(activeTab==="learn"){let t=techniques[techniqueIndex];root.innerHTML=`<div class="lesson"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span class="pill">${t.level}</span><small style="color:var(--muted)">${techniqueIndex+1} of ${techniques.length}</small></div><h4>${t.name}</h4><p>${t.desc}</p><strong style="font-size:12px">How to use it</strong><ul>${t.steps.map(s=>`<li>${s}</li>`).join("")}</ul><div class="tip">💡 ${t.tip}</div><div style="display:flex;justify-content:space-between;margin-top:13px"><button class="secondary" id="prevLesson" ${techniqueIndex===0?"disabled":""}>← Previous</button><button class="secondary" id="nextLesson">${techniqueIndex===techniques.length-1?"Start again":"Next lesson →"}</button></div></div>`;$("#prevLesson").onclick=()=>{techniqueIndex=Math.max(0,techniqueIndex-1);renderTab()};$("#nextLesson").onclick=()=>{techniqueIndex=(techniqueIndex+1)%techniques.length;renderTab()}}
else if(activeTab==="stats"){let rate=saved.games?Math.round(saved.wins/saved.games*100):0;root.innerHTML=`<div class="stats-grid"><div class="stat">
    <span>Total Score</span>
    <strong style="color:#16a34a">${saved.totalScore||0}</strong>
</div><div class="stat"><span>Games completed</span><strong>${saved.wins}</strong></div><div class="stat"><span>Win rate</span><strong>${rate}%</strong></div><div class="stat"><span>Total play time</span><strong>${formatTime(saved.totalSeconds)}</strong></div><div class="stat"><span>Average solve time</span><strong>${saved.wins?formatTime(Math.round(saved.totalSeconds/saved.wins)):"—"}</strong></div></div><h4 style="font-size:13px;margin:16px 0 8px">Best times</h4><div class="history">${["Easy","Medium","Hard","Expert"].map(l=>`${l}: <strong>${saved.best[l]?formatTime(saved.best[l]):"Not set"}</strong>`).join("<br>")}</div><h4 style="font-size:13px;margin:16px 0 8px">Recent completions</h4><div class="history">${saved.recent.length?saved.recent.map(x=>`${x.date} · ${x.level} · <strong>${formatTime(x.time)}</strong>`).join("<br>"):"Complete a puzzle to see your history here."}</div><button class="secondary" id="resetStats" style="margin-top:14px">Reset statistics</button>`;$("#resetStats").onclick=()=>{if(confirm("Delete all saved statistics on this device?")){saved={games:0,wins:0,totalSeconds:0,totalScore:0,best:{},byLevel:{},practiceDate:"",practiceSeconds:0,streak:0,lastPlayed:"",recent:[]};saveData();renderTab()}}}
else{root.innerHTML=`<div class="lesson"><h4>Three rules. One solution.</h4><p><b>1. Row:</b> Every row must contain 1–9 exactly once.</p><p><b>2. Column:</b> Every column must contain 1–9 exactly once.</p><p><b>3. Box:</b> Every 3×3 box must contain 1–9 exactly once.</p><div class="tip">You never need to guess in a well-formed Sudoku. Use elimination and candidate notes to prove each placement.</div><h4 style="margin-top:16px">Helpful habits</h4><ul><li>Scan the most-filled units first.</li><li>Add notes when several candidates remain.</li><li>Recheck a row, column and box after every placement.</li><li>Use hints to learn the reasoning, not just to finish faster.</li></ul></div>`}}
function updateGoal(){let today=new Date().toDateString();if(saved.practiceDate!==today){saved.practiceDate=today;saved.practiceSeconds=0}saved.practiceSeconds=Math.max(saved.practiceSeconds||0,Math.floor((Date.now()-sessionStart)/1000));let mins=Math.min(15,Math.floor(saved.practiceSeconds/60));$("#goalText").textContent=mins+" / 15 min";$("#goalBar").style.width=(mins/15*100)+"%";saveData()}
function toast(msg){let t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),1900)}
$("#difficulty").addEventListener("click",e=>{let b=e.target.closest("button[data-level]");if(!b)return;$(".difficulty .active").classList.remove("active");b.classList.add("active");newGame()});
$("#newGameBtn").onclick=newGame;$("#restartBtn").onclick=restart;$("#undoBtn").onclick=undo;$("#eraseBtn").onclick=erase;$("#hintBtn").onclick=hint;$("#checkBtn").onclick=checkBoard;
$("#notesBtn").onclick=()=>{noteMode=!noteMode;$("#notesBtn").classList.toggle("active",noteMode);$("#status").textContent=noteMode?"Notes mode is on. Select a cell and add candidate numbers.":"Notes mode is off."};
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{document.querySelector(".tabs .active").classList.remove("active");b.classList.add("active");activeTab=b.dataset.tab;renderTab()});
$("#themeBtn").onclick=()=>{let dark=document.body.classList.toggle("dark");document.documentElement.style.setProperty("--bg",dark?"#111827":"#f3f6fb");document.documentElement.style.setProperty("--panel",dark?"#1c2738":"#fff");document.documentElement.style.setProperty("--text",dark?"#eef2ff":"#172033");document.documentElement.style.setProperty("--muted",dark?"#9aa8bd":"#718096");document.documentElement.style.setProperty("--line",dark?"#354258":"#dce3ee");document.documentElement.style.setProperty("--strong",dark?"#64748b":"#8998ad");document.documentElement.style.setProperty("--given",dark?"#29364a":"#edf1f7");document.documentElement.style.setProperty("--selected",dark?"#443c80":"#dedaff");document.documentElement.style.setProperty("--related",dark?"#29304c":"#f0efff");document.documentElement.style.setProperty("--same",dark?"#393365":"#e5e2ff");$("#themeBtn").textContent=dark?"☀":"☾";};
$("#modalSecond").onclick=()=>{
    $("#modal").classList.remove("show");
    nextMistakePopup=mistakes+1;
    $("#status").textContent="Second chance activated! Keep playing.";
    startClock();
};
$("#modalNew").onclick=()=>newGame();
document.addEventListener("keydown",e=>{if(e.key>="1"&&e.key<="9"&&!e.target.matches("input,textarea"))enterNumber(+e.key);if(e.key==="Backspace"||e.key==="Delete")erase();if(e.key==="ArrowUp"||e.key==="ArrowDown"||e.key==="ArrowLeft"||e.key==="ArrowRight"){if(selected<0)return;e.preventDefault();let r=Math.floor(selected/9),c=selected%9;if(e.key==="ArrowUp")r=(r+8)%9;if(e.key==="ArrowDown")r=(r+1)%9;if(e.key==="ArrowLeft")c=(c+8)%9;if(e.key==="ArrowRight")c=(c+1)%9;selectCell(r*9+c)}});
newGame();updateGoal();