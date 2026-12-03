const MehrNur = (() => {
    const TOTAL_KEY = 'mehrnur_stars';
    const STATS_KEY = 'mehrnur_stats';
    const API_PORT = 8001;

    const CYRILLIC_TO_LATIN = {
        'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'YO',
        'Ж': 'J', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M',
        'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U',
        'Ф': 'F', 'Х': 'X', 'Ц': 'TS', 'Ч': 'CH', 'Ш': 'SH', 'Щ': 'SH', 'Ъ': '',
        'Ы': 'I', 'Ь': '', 'Э': 'E', 'Ю': 'YU', 'Я': 'YA', 'Ў': 'O', 'Қ': 'Q',
        'Ғ': 'G', 'Ҳ': 'H'
    };

    let memoryTotal = 0;
    let memoryStats = {};

    function getTotalStars() {
        try {
            const raw = localStorage.getItem(TOTAL_KEY);
            if (raw === null) return 0;
            const value = Number.parseInt(raw, 10);
            return Number.isNaN(value) ? 0 : Math.max(0, value);
        } catch (err) {
            return memoryTotal;
        }
    }

    function setTotalStars(value) {
        const safe = Math.max(0, value);
        memoryTotal = safe;
        try {
            localStorage.setItem(TOTAL_KEY, String(safe));
        } catch (err) {
            return;
        }
    }

    function getStats() {
        try {
            const raw = localStorage.getItem(STATS_KEY);
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
        } catch (err) {
            return memoryStats;
        }
    }

    function saveStats(stats) {
        memoryStats = stats;
        try {
            localStorage.setItem(STATS_KEY, JSON.stringify(stats));
        } catch (err) {
            return;
        }
    }

    function getTopicStats(topicId) {
        const stats = getStats();
        const entry = stats[topicId];
        const stars = entry && Number.isFinite(entry.stars) ? Math.max(0, entry.stars) : 0;
        const learned = entry && Array.isArray(entry.learned)
            ? entry.learned.filter((word) => typeof word === 'string')
            : [];
        return { stars: stars, learned: learned };
    }

    function recordSuccess(topicId, word) {
        const stats = getStats();
        const previous = stats[topicId] && typeof stats[topicId] === 'object' ? stats[topicId] : {};
        const learned = Array.isArray(previous.learned) ? previous.learned.slice() : [];
        if (word && !learned.includes(word)) learned.push(word);
        const stars = (Number.isFinite(previous.stars) ? previous.stars : 0) + 1;
        stats[topicId] = { stars: stars, learned: learned };
        saveStats(stats);
        setTotalStars(getTotalStars() + 1);
        return { stars: stars, learned: learned };
    }

    function resetProgress() {
        memoryTotal = 0;
        memoryStats = {};
        try {
            localStorage.removeItem(TOTAL_KEY);
            localStorage.removeItem(STATS_KEY);
        } catch (err) {
            return;
        }
    }

    function dataSources() {
        const sources = [];
        if (location.protocol === 'http:' || location.protocol === 'https:') {
            sources.push(location.origin + '/api/exercises');
        }
        try {
            sources.push(new URL('../data/exercises.json', document.baseURI).href);
        } catch (err) {
            return sources;
        }
        sources.push('http://localhost:' + API_PORT + '/api/exercises', 'http://127.0.0.1:' + API_PORT + '/api/exercises');
        return [...new Set(sources)];
    }

    async function fetchExercises() {
        let lastError = null;
        for (const source of dataSources()) {
            try {
                const response = await fetch(source, { cache: 'no-store' });
                if (!response.ok) throw new Error('HTTP ' + response.status);
                const data = await response.json();
                if (!data || !Array.isArray(data.topics) || data.topics.length === 0) {
                    throw new Error("Mavzular topilmadi");
                }
                return data;
            } catch (err) {
                lastError = err;
            }
        }
        throw lastError || new Error("Ma'lumotlarni yuklab bo'lmadi");
    }

    function shuffle(items) {
        const copy = items.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = copy[i];
            copy[i] = copy[j];
            copy[j] = temp;
        }
        return copy;
    }

    function allExercises(data) {
        const items = [];
        data.topics.forEach((topic) => {
            (topic.exercises || []).forEach((exercise) => {
                items.push({
                    word: exercise.word,
                    syllables: exercise.syllables,
                    hint: exercise.hint,
                    emoji: exercise.emoji || '📘',
                    topicId: topic.id,
                    topicName: topic.name
                });
            });
        });
        return items;
    }

    function buildPractice(data, topicId) {
        if (!topicId || topicId === 'aralash') {
            return {
                topicId: 'aralash',
                title: 'Aralash mashq',
                emoji: '🎲',
                color: '#8b5cf6',
                items: shuffle(allExercises(data))
            };
        }
        const topic = data.topics.find((item) => item.id === topicId);
        if (!topic) return null;
        return {
            topicId: topic.id,
            title: topic.name,
            emoji: topic.emoji || '📘',
            color: topic.color || '#facc15',
            items: allExercises({ topics: [topic] })
        };
    }

    function normalizeWord(text) {
        return String(text || '')
            .toUpperCase()
            .split('')
            .map((char) => CYRILLIC_TO_LATIN[char] ?? char)
            .join('')
            .replace(/[’'`ʻʼ‘]/g, '')
            .replace(/[^A-Z]/g, '');
    }

    function levenshteinDistance(a, b) {
        if (a === b) return 0;
        if (!a.length) return b.length;
        if (!b.length) return a.length;
        let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
        for (let i = 1; i <= a.length; i++) {
            const current = [i];
            for (let j = 1; j <= b.length; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
            }
            previous = current;
        }
        return previous[b.length];
    }

    function similarity(a, b) {
        const maxLength = Math.max(a.length, b.length);
        if (!maxLength) return 0;
        return 1 - levenshteinDistance(a, b) / maxLength;
    }

    function matchesTarget(spoken, target) {
        if (!spoken) return false;
        if (spoken === target || spoken.includes(target)) return true;
        return similarity(spoken, target) >= 0.65;
    }

    function createProgressBar(current, total, color) {
        const track = document.createElement('div');
        track.className = 'progress-track';
        const fill = document.createElement('div');
        fill.className = 'progress-fill';
        const percent = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
        fill.style.width = percent + '%';
        if (color) fill.style.background = color;
        track.appendChild(fill);
        return track;
    }

    return {
        getTotalStars,
        getTopicStats,
        recordSuccess,
        resetProgress,
        fetchExercises,
        buildPractice,
        normalizeWord,
        matchesTarget,
        createProgressBar
    };
})();
