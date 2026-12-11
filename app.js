const SUPABASE_URL="https://koaxqzesdfgolfwkmbgu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY="sb_publishable_X3LPeN8Pbw3PwnpMvxOqcQ_sXNOFFtz";
const sb=window.supabase?.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
const $=id=>document.getElementById(id);
const questions=[
{q:"Quelle institution vote les lois ?",a:["Le Parlement","La mairie","La police","La préfecture"],c:0,e:"Le Parlement exerce le pouvoir législatif."},
{q:"Combien font 15 % de 200 ?",a:["15","20","30","35"],c:2,e:"0,15 × 200 = 30."},
{q:"Quel raccourci copie un texte sur Windows ?",a:["Ctrl + V","Ctrl + C","Ctrl + X","Ctrl + Z"],c:1,e:"Ctrl + C copie."},
{q:"Que signifie RH ?",a:["Réseau hydraulique","Ressources humaines","Règlement horaire","Recherche historique"],c:1,e:"RH signifie Ressources humaines."},
{q:"Contraire de « augmenter » ?",a:["Accroître","Élever","Diminuer","Multiplier"],c:2,e:"Diminuer est le contraire d'augmenter."}];
let state=JSON.parse(localStorage.getItem("capState")||'{"answered":0,"correct":0,"goal":"Concours professionnel"}');
let user=null,role="candidate",pi=0,ps=0,ei=0,ea=[],seconds=300,timer=null;
function stats(){ $("goalName").textContent=state.goal;$("answeredCount").textContent=state.answered;$("successRate").textContent=state.answered?Math.round(state.correct/state.answered*100)+"%":"—";$("progressValue").textContent=state.answered?Math.round(state.correct/state.answered*100)+"%":"0%";$("progressAnswered").textContent=state.answered;$("progressCorrect").textContent=state.correct;$("progressRate").textContent=state.answered?Math.round(state.correct/state.answered*100)+"%":"0%";}
function save(){localStorage.setItem("capState",JSON.stringify(state));stats();}
function msg(t,err=false){$("authMessage").textContent=t;$("authMessage").style.color=err?"#b42318":"#16804a";}
function authUI(){if(user){$("authStatus").textContent="Connecté : "+user.email+" · "+(role==="admin"?"Administrateur":"Candidat");$("authForms").classList.add("hidden");$("accountActions").classList.remove("hidden");$("adminAccess").classList.toggle("hidden",role!=="admin");}else{$("authForms").classList.remove("hidden");$("accountActions").classList.add("hidden");}}
async function getRole(){if(!user||!sb)return;let {data,error}=await sb.from("profiles").select("role").eq("id",user.id).maybeSingle();role=!error&&data?.role==="admin"?"admin":"candidate";authUI();}
async function signUp(){let email=$("authEmail").value.trim(),password=$("authPassword").value,name=$("fullName").value.trim();if(!name||!email||password.length<8){msg("Renseigne ton nom, ton e-mail et un mot de passe de 8 caractères minimum.",true);return;}let {data,error}=await sb.auth.signUp({email,password,options:{data:{full_name:name}}});if(error)return msg(error.message,true);if(data.session){user=data.user;await sb.from("profiles").update({full_name:name}).eq("id",user.id);await getRole();msg("Compte créé et connecté.");}else msg("Inscription envoyée. Confirme ton adresse e-mail avant de te connecter.");}
async function signIn(){let {data,error}=await sb.auth.signInWithPassword({email:$("authEmail").value.trim(),password:$("authPassword").value});if(error)return msg(error.message,true);user=data.user;role="candidate";await getRole();msg("Connexion réussie.");}
async function signOut(){let {error}=await sb.auth.signOut();if(error)return msg(error.message,true);user=null;role="candidate";authUI();msg("Déconnexion réussie.");}
$("signUp").onclick=signUp;$("signIn").onclick=signIn;$("signOut").onclick=signOut;
async function initAuth(){if(!sb){msg("Service de compte indisponible.",true);return;}let {data}=await sb.auth.getSession();user=data.session?.user||null;authUI();if(user)await getRole();sb.auth.onAuthStateChange((_e,s)=>{user=s?.user||null;role="candidate";authUI();if(user)setTimeout(getRole,0);});}
async function saveResult(type,score,total,duration){if(!user||!sb)return;let {error}=await sb.from("results").insert({user_id:user.id,evaluation_type:type,score,total_questions:total,duration_seconds:duration});if(error)msg("Résultat conservé localement. Synchronisation impossible : "+error.message,true);}

async function loadCatalog(){
  const list = $("contestList");
  const subjects = $("subjectList");
  const chapters = $("chapterList");

  subjects.innerHTML = "";
  chapters.innerHTML = "";
  list.innerHTML = "Chargement des concours...";

  const {data, error} = await sb
    .from("contests")
    .select("id, title, description")
    .eq("is_active", true)
    .order("sort_order");

  if(error){
    list.textContent = "Erreur de chargement : " + error.message;
    return;
  }

  if(!data || !data.length){
    list.textContent = "Aucun concours disponible.";
    return;
  }

  list.innerHTML = data.map(c => `
    <article class="card">
      <h3>${safe(c.title)}</h3>
      <p>${safe(c.description)}</p>
      <button data-contest-id="${c.id}">
        Voir les matières
      </button>
    </article>
  `).join("");

  list.querySelectorAll("[data-contest-id]").forEach(btn => {
    btn.addEventListener("click", () => {
      loadSubjects(btn.dataset.contestId);
    });
  });
}

async function loadSubjects(contestId){
  const list = $("subjectList");
  const chapters = $("chapterList");

  chapters.innerHTML = "";
  list.innerHTML = "Chargement des matières...";

  const {data, error} = await sb
    .from("subjects")
    .select("id, title, description, coefficient, duration_minutes")
    .eq("contest_id", contestId)
    .order("sort_order");

  if(error){
    list.textContent = "Erreur : " + error.message;
    return;
  }

  if(!data || !data.length){
    list.textContent = "Aucune matière disponible.";
    return;
  }

  list.innerHTML = `
    <h2>Choisis une matière</h2>
    ${data.map(s => `
      <details class="card subject-menu">
        <summary>
          <strong>${safe(s.title)}</strong>
          <small>Coefficient ${s.coefficient} · ${s.duration_minutes} min</small>
        </summary>
        <p>${safe(s.description)}</p>
        <button data-subject-id="${s.id}">
          Voir les chapitres
        </button>
      </details>
    `).join("")}
  `;

  list.querySelectorAll("[data-subject-id]").forEach(btn => {
    btn.addEventListener("click", () => {
      loadChapters(btn.dataset.subjectId);
    });
  });
}


async function loadChapters(subjectId){
  const list = $("chapterList");
  list.innerHTML = "Chargement des chapitres...";

  const {data, error} = await sb
    .from("chapters")
    .select("id, title, description")
    .eq("subject_id", subjectId)
    .order("sort_order");

  if(error){
    list.textContent = "Erreur : " + error.message;
    return;
  }

  if(!data || !data.length){
    list.textContent = "Aucun chapitre disponible.";
    return;
  }

  list.innerHTML = `
    <h2>Les chapitres</h2>
    ${data.map(ch => `
      <details class="card chapter-menu">
        <summary>
          <strong>${safe(ch.title)}</strong>
        </summary>
        <p>${safe(ch.description)}</p>
        <button data-chapter-id="${ch.id}">
          Ouvrir le cours
        </button>
      </details>
    `).join("")}
  `;

  list.querySelectorAll("[data-chapter-id]").forEach(btn => {
    btn.addEventListener("click", () => {
      loadCourse(btn.dataset.chapterId, subjectId);
    });
  });
}


async function loadCourse(chapterId, subjectId){
  const list = $("chapterList");
  list.innerHTML = "Chargement du cours...";

  const {data, error} = await sb
    .from("courses")
    .select("introduction, content, key_points, examples")
    .eq("chapter_id", chapterId)
    .maybeSingle();

  if(error){
    list.textContent = "Erreur : " + error.message;
    return;
  }

  if(!data){
    list.textContent = "Aucun cours disponible pour ce chapitre.";
    return;
  }

  list.innerHTML = `
    <button id="backChapters">← Retour aux chapitres</button>

    <article class="card course-card">
      <h2>Introduction</h2>
      <p>${safe(data.introduction)}</p>

      <details class="course-section" open>
        <summary>📖 Cours détaillé</summary>
        <p class="course-text">${safe(data.content)}</p>
      </details>

      <details class="course-section">
        <summary>⭐ À retenir</summary>
        <p class="course-text">${safe(data.key_points)}</p>
      </details>

      <details class="course-section">
        <summary>📝 Exemples pratiques</summary>
        <p class="course-text">${safe(data.examples)}</p>
      </details>

      <button id="startChapterQuiz">
        Faire le QCM du chapitre
      </button>
    </article>
  `;

  $("backChapters").addEventListener("click", () => {
    loadChapters(subjectId);
  });

  $("startChapterQuiz").addEventListener("click", () => {
    loadChapterQuiz(chapterId);
  });
}

async function loadChapterQuiz(chapterId){
  const list = $("chapterList");
  list.innerHTML = "Chargement du QCM...";

  const {data, error} = await sb
    .from("chapter_questions")
    .select("*")
    .eq("chapter_id", chapterId);

  if(error){
    list.textContent = "Erreur : " + error.message;
    return;
  }

  if(!data || !data.length){
    list.textContent = "Aucune question disponible.";
    return;
  }

  let score = 0;
  let index = 0;

  function showQuestion(){
    const q = data[index];

    list.innerHTML = `
      <h2>QCM du chapitre</h2>
      <p>Question ${index + 1} sur ${data.length}</p>
      <article class="card">
        <h3>${safe(q.question)}</h3>
        ${["A","B","C","D"].map(letter => `
          <button data-answer="${letter}">
            ${letter}. ${safe(q["option_" + letter.toLowerCase()])}
          </button>
        `).join("")}
      </article>
    `;

    list.querySelectorAll("[data-answer]").forEach(btn => {
      btn.addEventListener("click", () => {
        const answer = btn.dataset.answer;
        const correct = answer === q.correct_answer;

        if(correct) score++;

        list.innerHTML += `
          <p>${correct ? "Bonne réponse !" : "Mauvaise réponse."}</p>
          <p>Bonne réponse : ${q.correct_answer}</p>
          <p>${safe(q.explanation)}</p>
          <button id="nextQuestion">
            ${index + 1 === data.length ? "Voir mon résultat" : "Question suivante"}
          </button>
        `;

        list.querySelectorAll("[data-answer]").forEach(b => b.disabled = true);

        $("nextQuestion").addEventListener("click", () => {
          index++;
          if(index < data.length){
            showQuestion();
          } else {
            list.innerHTML = `
              <h2>Résultat du QCM</h2>
              <p>Score : ${score} / ${data.length}</p>
              <button id="restartQuiz">Recommencer</button>
            `;
            $("restartQuiz").addEventListener("click", () => {
              score = 0;
              index = 0;
              showQuestion();
            });
          }
        });
      });
    });
  }

  showQuestion();
}

function show(id){if(id==="admin"&&role!=="admin"){show("home");msg("Accès réservé à l'administrateur.",true);return;}if(["history","admin"].includes(id)&&!user){show("home");msg("Connecte-toi d'abord.",true);return;}document.querySelectorAll(".screen").forEach(x=>x.classList.toggle("active",x.id===id));if(id==="history")history();if(id==="catalog")loadCatalog();if(id==="progress")loadProgress();if(id==="admin")admin();if(id==="settings")$("goalInput").value=state.goal;if(id==="practice")practice();}
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.go)));

let qcmAnswers = [];
let qcmIndex = 0;
let qcmFinished = false;

function practice(){
  qcmIndex = 0;
  qcmAnswers = [];
  qcmFinished = false;
  loadQcmQuestion();
}

function loadQcmQuestion(){
  if(qcmIndex >= questions.length){
    finishQcm();
    return;
  }

  let q = questions[qcmIndex];
  $("questionNumber").textContent = "Question " + (qcmIndex + 1) + " / " + questions.length;
  $("questionText").textContent = q.q;
  $("feedback").textContent = "";
  $("answers").innerHTML = "";
  $("nextQuestion").disabled = true;
  $("nextQuestion").textContent = qcmIndex === questions.length - 1 ? "Terminer le QCM" : "Question suivante";

  q.a.forEach((a,i)=>{
    let b = document.createElement("button");
    b.textContent = String.fromCharCode(65+i) + ". " + a;
    b.onclick = ()=>answer(i);
    $("answers").appendChild(b);
  });
}

function answer(i){
  if(qcmAnswers[qcmIndex] !== undefined || qcmFinished) return;

  qcmAnswers[qcmIndex] = i;

  [...$("answers").children].forEach((b,n)=>{
    b.disabled = true;
    if(n === i) b.classList.add("chosen");
  });

  $("nextQuestion").disabled = false;
}

function finishQcm(){
  if(qcmFinished) return;
  qcmFinished = true;

  let score = 0;
  let details = "";

  questions.forEach((q,i)=>{
    let correct = qcmAnswers[i] === q.c;
    if(correct) score++;

    details += "\n\nQuestion " + (i+1) + " : " + (correct ? "Bonne réponse" : "Incorrect") +
      "\nBonne réponse : " + q.a[q.c] +
      "\nExplication : " + q.e;
  });

  state.answered += questions.length;
  state.correct += score;
  save();

  $("questionNumber").textContent = "QCM terminé";
  $("questionText").textContent = "Ton résultat : " + score + " / " + questions.length;
  $("answers").innerHTML = "";
  $("feedback").textContent = details;
  $("feedback").style.whiteSpace = "pre-line";
  $("nextQuestion").textContent = "Retour à l'accueil";
  $("nextQuestion").disabled = false;

  saveResult("qcm", score, questions.length, 0);
}

$("nextQuestion").onclick = ()=>{
  if(qcmFinished){
    show("home");
    return;
  }

  if(qcmAnswers[qcmIndex] === undefined) return;

  if(qcmIndex === questions.length - 1){
    finishQcm();
  }else{
    qcmIndex++;
    loadQcmQuestion();
  }
};
function examLoad(){let q=questions[ei];$("examCounter").textContent=`Question ${ei+1} / 5`;$("examQuestion").textContent=q.q;$("examAnswers").innerHTML="";$("examNext").disabled=true;q.a.forEach((a,i)=>{let b=document.createElement("button");b.textContent=String.fromCharCode(65+i)+". "+a;b.onclick=()=>{ea[ei]=i;[...$("examAnswers").children].forEach(x=>x.classList.remove("chosen"));b.classList.add("chosen");$("examNext").disabled=false;};$("examAnswers").appendChild(b);});$("examNext").textContent=ei===4?"Terminer":"Suivant";}
function startExam(){ei=0;ea=[];seconds=300;$("examResult").textContent="";examLoad();clearInterval(timer);timer=setInterval(()=>{seconds--;$("examTimer").textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");if(seconds<=0)finishExam();},1000);}
function finishExam(){if(!timer&&$("examQuestion").textContent==="Épreuve terminée !")return;clearInterval(timer);timer=null;let score=questions.filter((q,i)=>ea[i]===q.c).length;state.answered+=5;state.correct+=score;save();$("examQuestion").textContent="Épreuve terminée !";$("examAnswers").innerHTML="";$("examResult").textContent=`Résultat : ${score} / 5`; $("examNext").disabled=true;saveResult("examen",score,5,300-seconds);}
$("examNext").onclick=()=>{if(ei<4){ei++;examLoad();}else finishExam();};document.querySelector('[data-go="exam"]').addEventListener("click",startExam);
function safe(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function loadProgress(){
  const fields = {
    tests: $("progressTests"),
    average: $("progressAverage"),
    best: $("progressBest"),
    answered: $("progressAnswered"),
    correct: $("progressCorrect"),
    rate: $("progressRate"),
    byType: $("progressByType"),
    recent: $("progressRecent"),
    timeline: $("progressTimeline")
  };

  if(!user || !sb){
    fields.byType.textContent = "Connecte-toi pour consulter tes performances.";
    return;
  }

  fields.byType.textContent = "Chargement...";
  fields.recent.textContent = "Chargement...";
  fields.timeline.textContent = "Chargement...";

  const {data,error} = await sb
    .from("results")
    .select("evaluation_type,score,total_questions,created_at")
    .eq("user_id",user.id)
    .order("created_at",{ascending:false})
    .limit(100);

  if(error){
    fields.byType.textContent = "Erreur : " + error.message;
    return;
  }

  if(!data.length){
    fields.tests.textContent = "0";
    fields.average.textContent = "—";
    fields.best.textContent = "—";
    fields.answered.textContent = "0";
    fields.correct.textContent = "0";
    fields.rate.textContent = "0%";
    fields.byType.textContent = "Aucun test effectué.";
    fields.recent.textContent = "Aucun résultat récent.";
    fields.timeline.textContent = "Ton évolution apparaîtra ici après tes tests.";
    return;
  }

  const totalTests = data.length;
  const totalQuestions = data.reduce((s,r)=>s+Number(r.total_questions||0),0);
  const totalCorrect = data.reduce((s,r)=>s+Number(r.score||0),0);
  const rate = totalQuestions ? Math.round(totalCorrect/totalQuestions*100) : 0;

  const percentages = data.map(r=>r.total_questions ? r.score/r.total_questions*100 : 0);
  const average = Math.round(percentages.reduce((a,b)=>a+b,0)/totalTests);
  const bestIndex = percentages.indexOf(Math.max(...percentages));

  fields.tests.textContent = totalTests;
  fields.average.textContent = average + "%";
  fields.best.textContent = data[bestIndex].score + "/" + data[bestIndex].total_questions;
  fields.answered.textContent = totalQuestions;
  fields.correct.textContent = totalCorrect;
  fields.rate.textContent = rate + "%";

  const groups = {};
  data.forEach(r=>{
    const type = r.evaluation_type || "autre";
    if(!groups[type]) groups[type] = {score:0,total:0,count:0};
    groups[type].score += Number(r.score||0);
    groups[type].total += Number(r.total_questions||0);
    groups[type].count++;
  });

  fields.byType.innerHTML = Object.entries(groups).map(([type,g])=>{
    const label = type==="examen" ? "Examens blancs" : type==="qcm" ? "QCM" : safe(type);
    const pct = g.total ? Math.round(g.score/g.total*100) : 0;
    return "<p><b>"+label+"</b><br>"+g.count+" test(s) · "+g.score+"/"+g.total+" · "+pct+"% de réussite</p>";
  }).join("");

  fields.recent.innerHTML = data.slice(0,5).map(r=>{
    const label = r.evaluation_type==="examen" ? "Examen blanc" : "QCM";
    return "<p>"+label+" : <b>"+r.score+"/"+r.total_questions+"</b><br><small>"+new Date(r.created_at).toLocaleString("fr-FR")+"</small></p>";
  }).join("");

  fields.timeline.innerHTML = data.slice(0,10).reverse().map(r=>{
    const pct = r.total_questions ? Math.round(r.score/r.total_questions*100) : 0;
    return "<p>"+new Date(r.created_at).toLocaleDateString("fr-FR")+" : <b>"+pct+"%</b></p>";
  }).join("");
    const chartData = data.slice(0,10).reverse();

  const points = chartData.map((r,i)=>{
    const pct = r.total_questions
      ? Math.round(r.score/r.total_questions*100)
      : 0;

    const x = chartData.length > 1
      ? 30 + i * (340 / (chartData.length - 1))
      : 200;

    const y = 150 - pct * 1.3;

    return {x,y,pct};
  });

  const circles = points.map(p=>{
    const color = p.pct >= 80 ? "#16a34a"
      : p.pct >= 50 ? "#f59e0b"
      : "#dc2626";

    return `
      <circle cx="${p.x}" cy="${p.y}" r="6" fill="${color}"/>
      <text x="${p.x}" y="${p.y-12}"
        text-anchor="middle"
        font-size="11"
        font-weight="bold"
        fill="currentColor">${p.pct}%</text>
    `;
  }).join("");

  const lines = points.slice(1).map((p,i)=>
    `<line x1="${points[i].x}" y1="${points[i].y}" x2="${p.x}" y2="${p.y}" stroke="#06b6d4" stroke-width="3"/>`
  ).join("");

  $("progressChart").innerHTML = `
    <svg viewBox="0 0 400 180" width="100%" role="img" aria-label="Évolution des scores">
      <line x1="30" y1="20" x2="30" y2="150" stroke="currentColor" opacity=".3"/>
      <line x1="30" y1="150" x2="370" y2="150" stroke="currentColor" opacity=".3"/>
      ${lines}
      ${circles}
    </svg>
    <p class="muted">Les 10 derniers tests · Scores en pourcentage</p>
  `;
}
async function history(){let box=$("historyContent");box.textContent="Chargement…";let {data,error}=await sb.from("results").select("evaluation_type,score,total_questions,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);if(error){box.textContent="Erreur : "+error.message;return;}if(!data.length){box.textContent="Aucun résultat en ligne pour le moment.";return;}box.innerHTML=data.map(r=>`<p class="entry"><b>${r.evaluation_type==="examen"?"Examen blanc":"QCM"} : ${r.score}/${r.total_questions}</b><br><small>${new Date(r.created_at).toLocaleString("fr-FR")}</small></p>`).join("");}
async function admin(){
  let box=$("adminContent");
  box.textContent="Chargement…";

  let [p,r]=await Promise.all([
    sb.from("profiles").select("id,full_name,email,created_at"),
    sb.from("results").select("user_id,evaluation_type,score,total_questions,created_at").order("created_at",{ascending:false}).limit(200)
  ]);

  if(p.error||r.error){
    box.textContent="Erreur : "+(p.error?.message||r.error?.message);
    return;
  }

  let names={};
  p.data.forEach(x=>names[x.id]=x.full_name||"Nom non renseigné");

  $("adminCandidateCount").textContent=p.data.length;
  $("adminResultCount").textContent=r.data.length;

  let candidates=p.data.map(x=>`
    <div class="entry">
      <b>${safe(x.full_name||"Nom non renseigné")}</b><br>
      <small>E-mail : ${safe(x.email||"Non renseigné")}</small><br>
      <small>Inscription : ${x.created_at?new Date(x.created_at).toLocaleDateString("fr-FR"):"Date inconnue"}</small>
    </div>
  `).join("");

  let results=r.data.length?r.data.map(x=>`
    <p class="entry">
      <b>${safe(names[x.user_id]||"Candidat")} : ${x.score}/${x.total_questions}</b><br>
      <small>${x.evaluation_type==="examen"?"Examen blanc":"QCM"} · ${new Date(x.created_at).toLocaleString("fr-FR")}</small>
    </p>
  `).join(""):"Aucun résultat enregistré.";

  box.innerHTML=`
    <h2>Liste des candidats (${p.data.length})</h2>
    ${candidates||"Aucun candidat inscrit."}
    <hr>
    <h2>Résultats (${r.data.length})</h2>
    ${results}
  `;
}

$("saveGoal").onclick=()=>{state.goal=$("goalInput").value.trim()||"Concours professionnel";save();show("home");};$("resetProgress").onclick=()=>{if(confirm("Effacer les statistiques locales ?")){state.answered=0;state.correct=0;save();}};
window.addEventListener("online",()=>$("connection").textContent="● En ligne");window.addEventListener("offline",()=>$("connection").textContent="● Hors ligne");
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
stats();initAuth();
