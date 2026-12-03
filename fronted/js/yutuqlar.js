const els = {
    stars: document.getElementById('stars'),
    totalStars: document.getElementById('total-stars'),
    totalLearned: document.getElementById('total-learned'),
    totalProgress: document.getElementById('total-progress'),
    list: document.getElementById('list'),
    loading: document.getElementById('loading'),
    error: document.getElementById('error'),
    retry: document.getElementById('retry'),
    reset: document.getElementById('reset')
};

let dataCache = null;

function renderStars() {
    els.stars.textContent = '⭐ ' + MehrNur.getTotalStars();
}

function medalFor(learned, total) {
    if (!total) return '🌱';
    const percent = learned / total;
    if (percent >= 1) return '🥇';
    if (percent >= 0.6) return '🥈';
    if (percent >= 0.3) return '🥉';
    return learned > 0 ? '⭐' : '🌱';
}

function renderSummary(topics) {
    let totalWords = 0;
    let totalLearned = 0;
    topics.forEach((topic) => {
        const stats = MehrNur.getTopicStats(topic.id);
        const words = topic.exercises.map((exercise) => exercise.word);
        const learned = stats.learned.filter((word) => words.includes(word)).length;
        totalWords += words.length;
        totalLearned += learned;
    });
    els.totalStars.textContent = '⭐ ' + MehrNur.getTotalStars();
    els.totalLearned.textContent = totalLearned + ' / ' + totalWords + " ta so‘z o‘rganildi";
    els.totalProgress.innerHTML = '';
    els.totalProgress.appendChild(MehrNur.createProgressBar(totalLearned, totalWords));
}

function renderList(topics) {
    els.list.innerHTML = '';
    topics.forEach((topic) => {
        const stats = MehrNur.getTopicStats(topic.id);
        const words = topic.exercises.map((exercise) => exercise.word);
        const learned = stats.learned.filter((word) => words.includes(word)).length;
        const total = words.length;

        const row = document.createElement('article');
        row.className = 'achievement';
        row.style.setProperty('--topic-color', topic.color || '#facc15');

        const medal = document.createElement('div');
        medal.className = 'medal';
        medal.setAttribute('aria-hidden', 'true');
        medal.textContent = medalFor(learned, total);

        const info = document.createElement('div');
        info.className = 'achievement-info';
        const title = document.createElement('h3');
        title.textContent = (topic.emoji || '📘') + ' ' + topic.name;
        const meta = document.createElement('p');
        meta.textContent = learned + ' / ' + total + ' ta so‘z o‘rganildi';
        info.append(title, meta, MehrNur.createProgressBar(learned, total, topic.color));

        const stars = document.createElement('div');
        stars.className = 'stars-count';
        stars.textContent = '⭐ ' + stats.stars;

        row.append(medal, info, stars);
        els.list.appendChild(row);
    });
}

function render(data) {
    renderStars();
    renderSummary(data.topics);
    renderList(data.topics);
}

async function loadData() {
    els.error.hidden = true;
    els.loading.hidden = false;
    try {
        dataCache = await MehrNur.fetchExercises();
        render(dataCache);
        els.loading.hidden = true;
    } catch (err) {
        els.loading.hidden = true;
        els.error.hidden = false;
    }
}

function refresh() {
    renderStars();
    if (dataCache) render(dataCache);
    else loadData();
}

els.retry.addEventListener('click', loadData);

els.reset.addEventListener('click', () => {
    const confirmed = window.confirm('Barcha yulduzchalar va natijalar o‘chiriladi. Davom etasizmi?');
    if (!confirmed) return;
    MehrNur.resetProgress();
    refresh();
});

window.addEventListener('pageshow', (event) => {
    if (event.persisted) refresh();
});

refresh();
