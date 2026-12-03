const els = {
    stars: document.getElementById('stars'),
    topicTitle: document.getElementById('topic-title'),
    progress: document.getElementById('progress'),
    error: document.getElementById('error'),
    errorText: document.getElementById('error-text'),
    loading: document.getElementById('loading'),
    exercise: document.getElementById('exercise'),
    wordEmoji: document.getElementById('word-emoji'),
    word: document.getElementById('word'),
    syllables: document.getElementById('syllables'),
    hint: document.getElementById('hint'),
    feedback: document.getElementById('feedback'),
    listen: document.getElementById('btn-listen'),
    check: document.getElementById('btn-check'),
    next: document.getElementById('btn-next'),
    retry: document.getElementById('retry')
};

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const params = new URLSearchParams(location.search);
const topicId = params.get('mavzu') || 'aralash';

let practice = null;
let index = 0;
let listening = false;

function renderStars() {
    els.stars.textContent = '⭐ ' + MehrNur.getTotalStars();
}

function setFeedback(text, type) {
    els.feedback.textContent = text;
    els.feedback.className = type ? 'feedback ' + type : 'feedback';
}

function render() {
    const item = practice.items[index];
    document.title = practice.title + ' — MehrNur';
    els.topicTitle.textContent = practice.emoji + ' ' + practice.title;
    els.wordEmoji.textContent = item.emoji || '📘';
    els.word.textContent = item.word;
    els.syllables.textContent = item.syllables;
    els.hint.textContent = '💡 Tavsiya: ' + item.hint;
    els.progress.textContent = 'So‘z: ' + (index + 1) + '/' + practice.items.length;
    setFeedback('');
}

async function loadData() {
    els.error.hidden = true;
    els.exercise.hidden = true;
    els.loading.hidden = false;
    try {
        const data = await MehrNur.fetchExercises();
        practice = MehrNur.buildPractice(data, topicId);
        if (!practice || !practice.items.length) {
            throw new Error('Mavzu topilmadi');
        }
        index = 0;
        render();
        renderStars();
        els.loading.hidden = true;
        els.exercise.hidden = false;
    } catch (err) {
        els.loading.hidden = true;
        els.errorText.textContent = err && err.message === 'Mavzu topilmadi'
            ? 'Bunday mavzu topilmadi. Iltimos, mavzular sahifasiga qaytib, mavzuni qaytadan tanlang.'
            : "Mashq ma'lumotlarini yuklab bo'lmadi. Internet aloqasini yoki backend ishlayotganini tekshiring.";
        els.error.hidden = false;
    }
}

function speakWord() {
    if (!practice) return;
    if (!('speechSynthesis' in window)) {
        setFeedback("Brauzeringiz ovozli o'qishni qo'llamaydi.", 'warn');
        return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(practice.items[index].word.toLocaleLowerCase('uz-UZ'));
    utterance.lang = 'uz-UZ';
    utterance.rate = 0.75;
    window.speechSynthesis.speak(utterance);
}

function toggleButtons(locked) {
    const disabled = locked || !practice;
    els.check.disabled = disabled;
    els.next.disabled = disabled;
    els.listen.disabled = disabled;
}

function listenChild() {
    if (!practice || listening) return;
    if (!SpeechRecognition) {
        setFeedback('Bu brauzer talaffuzni avtomatik tekshirmaydi. Chrome yoki Edge brauzeridan foydalaning.', 'warn');
        return;
    }
    const item = practice.items[index];
    const target = MehrNur.normalizeWord(item.word);
    const recognition = new SpeechRecognition();
    recognition.lang = 'uz-UZ';
    recognition.interimResults = false;
    recognition.maxAlternatives = 5;

    recognition.onstart = () => {
        listening = true;
        toggleButtons(true);
        setFeedback("🎧 Eshitmoqdaman, so'zni baland ovozda ayting...");
    };

    recognition.onresult = (event) => {
        const alternatives = Array.from(event.results[0]).map((result) => result.transcript);
        const best = alternatives.find((transcript) => MehrNur.matchesTarget(MehrNur.normalizeWord(transcript), target));
        if (best) {
            MehrNur.recordSuccess(item.topicId, item.word);
            renderStars();
            setFeedback('👏 Ajoyib! Siz "' + best.trim() + '" dedingiz! +1 yulduzcha!', 'success');
        } else {
            const heard = alternatives[0] ? alternatives[0].trim() : '';
            const detail = heard ? ' ("' + heard + '" eshitildi)' : '';
            setFeedback('🙂 Hali mos kelmadi' + detail + ". Bo'g'inlab qayta urinib ko'ring: " + item.syllables, 'warn');
        }
    };

    recognition.onerror = (event) => {
        const messages = {
            'no-speech': "Ovoz eshitilmadi. Mikrofon yaqinida balandroq ayting.",
            'audio-capture': "Mikrofon topilmadi. Mikrofon ulanganini tekshiring.",
            'not-allowed': "Mikrofondan foydalanishga ruxsat bering.",
            'network': "Tarmoq xatosi. Internet aloqasini tekshiring.",
            'aborted': ''
        };
        const message = messages[event.error] ?? "Talaffuzni tekshirib bo'lmadi. Qayta urinib ko'ring.";
        if (message) setFeedback(message, 'warn');
    };

    recognition.onend = () => {
        listening = false;
        toggleButtons(false);
    };

    try {
        recognition.start();
    } catch (err) {
        listening = false;
        toggleButtons(false);
        setFeedback("Mikrofonni ishga tushirib bo'lmadi. Qayta urinib ko'ring.", 'warn');
    }
}

function nextExercise() {
    if (!practice) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    index = (index + 1) % practice.items.length;
    render();
}

els.retry.addEventListener('click', loadData);

window.addEventListener('pageshow', renderStars);

renderStars();
loadData();
