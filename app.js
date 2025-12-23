// CONFIGURATION
const LAMBDA_URL = "https://ujjzxszxllzhucgl2upk2ehvam0nxukp.lambda-url.us-east-1.on.aws/";

// TEXTES TRADUITS POUR L'INTERFACE
const i18n = {
    fr: { welcome: "Bienvenue au Lab AWS", start: "Commencer", next: "Suivant", finished: "Félicitations !", emailNotif: "Un email a été envoyé.", namePlh: "Votre nom" },
    en: { welcome: "Welcome to AWS Lab", start: "Start", next: "Next", finished: "Well Done!", emailNotif: "An email has been sent.", namePlh: "Your name" },
    he: { welcome: "ברוכים הבאים למעבדת AWS", start: "התחל", next: "הבא", finished: "כל הכבוד!", emailNotif: "אימייל נשלח לכתובת שלך.", namePlh: "השם שלך" }
};

let currentQuestions = [];
let currentIdx = 0;
let score = 0;
let lang = 'fr';
let userData = { name: "", email: "" };

// Met à jour la langue de l'interface sans recharger
function updateUILanguage() {
    lang = document.getElementById('lang-select').value;
    const t = i18n[lang];
    document.getElementById('txt-welcome').innerText = t.welcome;
    document.getElementById('btn-start').innerText = t.start;
    document.getElementById('username').placeholder = t.namePlh;
    
    // Appliquer le mode RTL pour l'hébreu
    document.body.classList.toggle('rtl', lang === 'he');
}

// 1. Démarrer et charger les questions depuis Lambda/DynamoDB
async function startQuiz() {
    userData.name = document.getElementById('username').value;
    userData.email = document.getElementById('email').value;

    if (!userData.name || !userData.email) return alert("Remplissez les champs");

    try {
        const response = await fetch(`${LAMBDA_URL}?labId=lab-a`);
        const data = await response.json(); // Reçoit directement { questions: [...] }

        if (data && data.questions) {
            currentQuestions = data.questions;
            document.getElementById('auth-screen').classList.add('hidden');
            document.getElementById('quiz-screen').classList.remove('hidden');
            renderQuestion();
        } else {
            throw new Error(data.error || "Format de données invalide");
        }
    } catch (error) {
        alert("Erreur : " + error.message);
    }
}

// 2. Afficher la question actuelle
function renderQuestion() {
    const q = currentQuestions[currentIdx];
    document.getElementById('current-idx').innerText = currentIdx + 1;
    document.getElementById('total-idx').innerText = currentQuestions.length;
    
    // Le texte de la question dépend de la langue choisie
    document.getElementById('question-text').innerText = q.text[lang];
    
    const container = document.getElementById('options-container');
    container.innerHTML = "";

    q.options.forEach((opt, i) => {
        container.innerHTML += `
            <label class="option-item">
                <input type="radio" name="quiz-opt" value="${i}"> ${opt}
            </label>`;
    });
}

// 3. Passer à la suite et calculer le score
function handleNext() {
    const selected = document.querySelector('input[name="quiz-opt"]:checked');
    if (!selected) return alert("Veuillez choisir une réponse.");

    // Vérification de la réponse
    if (parseInt(selected.value) === currentQuestions[currentIdx].correctIndex) {
        score++;
    }

    currentIdx++;
    if (currentIdx < currentQuestions.length) {
        renderQuestion();
    } else {
        finishQuiz();
    }
}

// 4. Terminer et envoyer les résultats à la Lambda (pour email SES)
async function finishQuiz() {
    document.getElementById('quiz-screen').classList.add('hidden');
    document.getElementById('result-screen').classList.remove('hidden');
    document.getElementById('score-display').innerText = `Score : ${score} / ${currentQuestions.length}`;

    // Appel à la Lambda pour envoyer l'email
    await fetch(LAMBDA_URL, {
        method: 'POST',
        body: JSON.stringify({
            action: "SEND_RESULTS",
            email: userData.email,
            name: userData.name,
            score: score,
            total: currentQuestions.length
        })
    });
}