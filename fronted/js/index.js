const starsEl = document.getElementById('stars');
const topicsEl = document.getElementById('topics');
const loadingEl = document.getElementById('loading');
const errorEl = document.getElementById('error');
const retryEl = document.getElementById('retry');

let dataCache = null;

function renderStars() {
    starsEl.textContent = '⭐ ' + MehrNur.getTotalStars();
}

function renderTopics(data) {
    topicsEl.innerHTML = '';
    data.topics.forEach((topic) => {
        const stats = MehrNur.getTopicStats(topic.id);
        const words = topic.exercises.map((exercise) => exercise.word);
        const learned = stats.learned.filter((word) => words.includes(word)).length;
        const total = words.length;

        const card = document.createElement('article');
        card.className = 'topic-card';
        card.style.setProperty('--topic-color', topic.color || '#facc15');

        const emoji = document.createElement('div');
        emoji.className = 'topic-emoji';
        emoji.setAttribute('aria-hidden', 'true');
        emoji.textContent = topic.emoji || '📘';

        const name = document.createElement('h2');
        name.className = 'topic-name';
        name.textContent = topic.name;

        const meta = document.createElement('p');
        meta.className = 'topic-meta';
        meta.textContent = total + ' ta so‘z · ' + learned + ' ta o‘rganildi';

        const link = document.createElement('a');
        link.className = 'btn btn-small';
        link.href = 'mashq.html?mavzu=' + encodeURIComponent(topic.id);
        link.style.background = topic.color || '#3b82f6';
        link.textContent = '▶ Boshlash';
        link.setAttribute('aria-label', topic.name + ' mavzusini boshlash');

        card.append(emoji, name, meta, MehrNur.createProgressBar(learned, total, topic.color));
        card.appendChild(link);
        topicsEl.appendChild(card);
    });
}

async function loadData() {
    errorEl.hidden = true;
    loadingEl.hidden = false;
    topicsEl.innerHTML = '';
    try {
        dataCache = await MehrNur.fetchExercises();
        renderTopics(dataCache);
        loadingEl.hidden = true;
    } catch (err) {
        loadingEl.hidden = true;
        errorEl.hidden = false;
    }
}

retryEl.addEventListener('click', loadData);

window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    renderStars();
    if (dataCache) renderTopics(dataCache);
});

renderStars();
loadData();
