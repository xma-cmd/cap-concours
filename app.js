const questions=[
 {q:"Quelle institution est chargée de voter les lois dans un régime démocratique ?",a:["Le Parlement","La mairie","La police","La Cour des comptes"],c:0,e:"Le Parlement exerce le pouvoir législatif et vote les lois."},
 {q:"Combien font 15 % de 200 ?",a:["15","20","30","35"],c:2,e:"15 % de 200 = 0,15 × 200 = 30."},
 {q:"Quel raccourci clavier permet généralement de copier un texte sur Windows ?",a:["Ctrl + V","Ctrl + C","Ctrl + X","Ctrl + Z"],c:1,e:"Ctrl + C copie la sélection. Ctrl + V sert à coller."},
 {q:"Dans une administration, que signifie généralement le sigle RH ?",a:["Réseau hydraulique","Ressources humaines","Règlement horaire","Recherche historique"],c:1,e:"RH signifie Ressources humaines."},
 {q:"Quel est le contraire du mot « augmenter » ?",a:["Accroître","Élever","Diminuer","Multiplier"],c:2,e:"Diminuer signifie rendre moins important ou moins élevé."}
];
let state=JSON.parse(localStorage.getItem("capState")||'{"answered":0,"correct":0,"goal":"Concours professionnel"}');
let practiceIndex=0,practiceScore=0,examIndex=0,examAnswers=[],examSeconds=300,examInterval=null;
const $=id=>document.getElementById(id);
function save(){localStorage.setItem("capState",JSON.stringify(state));renderStats()}
function renderStats(){
 $("goalName").textContent=state.goal;
 $("answeredCount").textContent=state.answered;
 $("successRate").textContent=state.answered?Math.round(state.correct/state.answered*100)+"%":"—";
 $("progressValue").textContent=state.answered?Math.round(state.correct/state.answered*100)+"%":"0%";
 $("progressAnswered").textContent=state.answered;
 $("progressCorrect").textContent=state.correct;
 $("progressRate").textContent=state.answered?Math.round(state.correct/state.answered*100)+"%":"0%";
}
function show(id){
 document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id));
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("selected",b.dataset.go===id));
 if(id==="practice")loadPractice();
 if(id==="progress")renderStats();
 if(id==="settings")$("goalInput").value=state.goal;
}
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.go)));
function loadPractice(){
 const q=questions[practiceIndex%questions.length];
 $("questionNumber").textContent="Question "+(practiceIndex+1);
 $("quizScore").textContent="Score : "+practiceScore;
 $("questionText").textContent=q.q;$("feedback").textContent="";$("nextQuestion").disabled=true;
 $("answers").innerHTML="";
 q.a.forEach((answer,i)=>{const b=document.createElement("button");b.className="answer";b.textContent=String.fromCharCode(65+i)+". "+answer;b.onclick=()=>answerPractice(i);$("answers").appendChild(b)});
}
function answerPractice(i){
 const q=questions[practiceIndex%questions.length],buttons=[...$("answers").children];
 buttons.forEach((b,n)=>{b.disabled=true;if(n===q.c)b.classList.add("correct");if(n===i&&i!==q.c)b.classList.add("wrong")});
 const good=i===q.c;state.answered++;if(good){state.correct++;practiceScore++}
 save();$("feedback").textContent=(good?"Bonne réponse ! ":"Pas tout à fait. ")+q.e;$("nextQuestion").disabled=false;
}
$("nextQuestion").onclick=()=>{practiceIndex++;loadPractice()};
function startExam(){
 examIndex=0;examAnswers=[];examSeconds=300;$("examResult").textContent="";loadExam();
 clearInterval(examInterval);examInterval=setInterval(()=>{examSeconds--;updateTimer();if(examSeconds<=0)finishExam()},1000);
}
function updateTimer(){$("examTimer").textContent=String(Math.floor(examSeconds/60)).padStart(2,"0")+":"+String(examSeconds%60).padStart(2,"0")}
function loadExam(){
 const q=questions[examIndex];$("examCounter").textContent="Question "+(examIndex+1)+" / "+questions.length;$("examQuestion").textContent=q.q;$("examAnswers").innerHTML="";$("examNext").disabled=true;
 q.a.forEach((a,i)=>{const b=document.createElement("button");b.className="answer";b.textContent=String.fromCharCode(65+i)+". "+a;b.onclick=()=>{examAnswers[examIndex]=i;[...$("examAnswers").children].forEach(x=>x.classList.remove("chosen"));b.classList.add("chosen");$("examNext").disabled=false};$("examAnswers").appendChild(b)});
 $("examNext").textContent=examIndex===questions.length-1?"Terminer l'épreuve":"Suivant →";
}
$("examNext").onclick=()=>{if(examIndex<questions.length-1){examIndex++;loadExam()}else finishExam()};
function finishExam(){
 clearInterval(examInterval);let score=0;
 questions.forEach((q,i)=>{if(examAnswers[i]===q.c)score++});
 state.answered+=questions.length;state.correct+=score;save();
 $("examQuestion").textContent="Épreuve terminée !";
 $("examAnswers").innerHTML="";
 $("examResult").textContent="Résultat : "+score+" / "+questions.length+" ("+Math.round(score/questions.length*100)+" %). Tes résultats ont été enregistrés.";
 $("examNext").disabled=true;
}
$("exam").addEventListener("click",e=>{if(e.target.closest('[data-go="exam"]'))startExam()});
document.querySelector('[data-go="exam"]').addEventListener("click",startExam);
$("saveGoal").onclick=()=>{state.goal=$("goalInput").value.trim()||"Concours professionnel";save();show("home")};
$("resetProgress").onclick=()=>{if(confirm("Effacer tous tes résultats sur ce téléphone ?")){state.answered=0;state.correct=0;save()}};
window.addEventListener("online",()=>setConnection(true));window.addEventListener("offline",()=>setConnection(false));
function setConnection(v){$("connection").textContent=v?"● En ligne":"● Hors ligne";$("connection").style.color=v?"#8de2a9":"#ffd27d"}
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}
renderStats();setConnection(navigator.onLine);
