/**
 * News Page - Лабораторная работа 6
 * Новостная страница с AJAX, пагинацией и модальным окном
 */

// ===== Константы и состояние =====
const ITEMS_PER_PAGE = 5;
let allNews = [];
let filteredNews = [];
let currentPage = 1;

// ===== DOM элементы =====
const newsContainer = document.getElementById('newsContainer');
const pagination = document.getElementById('pagination');
const loader = document.getElementById('loader');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const modalOverlay = document.getElementById('modalOverlay');
const modal = document.getElementById('modal');
const modalClose = document.getElementById('modalClose');
const modalContent = document.getElementById('modalContent');

/**
 * Загрузка новостей с сервера через AJAX
 */
async function fetchNews() {
    showLoader();

    try {
        const formData = new FormData();
        formData.append('type', 'news');

        const response = await fetch('http://localhost/lab1/ajax.php', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.status && data.status >= 400) {
            throw new Error(data.message || 'Server error');
        }

        return data;

    } catch (error) {
        console.error('Fetch error:', error);
        throw error;
    }
}

/**
 * Показать/скрыть индикатор загрузки
 */
function showLoader() {
    loader.classList.remove('hidden');
    newsContainer.innerHTML = '';
}

function hideLoader() {
    loader.classList.add('hidden');
}

/**
 * Отображение карточек новостей
 */
function displayNews(news, page = 1) {
    newsContainer.innerHTML = '';

    if (news.length === 0) {
        newsContainer.innerHTML = `
            <div class="empty-state">
                <div class="icon">🔍</div>
                <p>Новости не найдены</p>
            </div>
        `;
        pagination.innerHTML = '';
        return;
    }

    // Вычисляем индексы для текущей страницы
    const startIndex = (page - 1) * ITEMS_PER_PAGE;
    const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, news.length);
    const pageNews = news.slice(startIndex, endIndex);

    // Создаём карточки новостей
    pageNews.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'news-card';
        card.style.animationDelay = `${index * 0.1}s`;

        // Сохраняем индекс новости для модального окна
        const newsIndex = startIndex + index;

        card.innerHTML = `
            <h3 class="news-title">${item.title}</h3>
            <p class="news-preview">${item.body}</p>
            <button class="read-more-btn" data-index="${newsIndex}">
                Прочитать больше
            </button>
        `;

        newsContainer.appendChild(card);
    });

    // Добавляем обработчики для кнопок "Прочитать больше"
    document.querySelectorAll('.read-more-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const index = parseInt(btn.dataset.index);
            openModal(index);
        });
    });

    // Генерируем пагинацию
    renderPagination(news.length, page);
}

/**
 * Отображение пагинации
 */
function renderPagination(totalItems, currentPageNum) {
    pagination.innerHTML = '';

    const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);

    if (totalPages <= 1) return;

    // Кнопка "Назад"
    const prevBtn = document.createElement('button');
    prevBtn.className = 'page-btn';
    prevBtn.textContent = '←';
    prevBtn.disabled = currentPageNum === 1;
    prevBtn.addEventListener('click', () => goToPage(currentPageNum - 1));
    pagination.appendChild(prevBtn);

    // Номера страниц
    for (let i = 1; i <= totalPages; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = `page-btn ${i === currentPageNum ? 'active' : ''}`;
        pageBtn.textContent = i;
        pageBtn.addEventListener('click', () => goToPage(i));
        pagination.appendChild(pageBtn);
    }

    // Кнопка "Вперёд"
    const nextBtn = document.createElement('button');
    nextBtn.className = 'page-btn';
    nextBtn.textContent = '→';
    nextBtn.disabled = currentPageNum === totalPages;
    nextBtn.addEventListener('click', () => goToPage(currentPageNum + 1));
    pagination.appendChild(nextBtn);
}

/**
 * Переход на страницу (без перезагрузки)
 */
function goToPage(page) {
    currentPage = page;
    displayNews(filteredNews, page);

    // Плавный скролл наверх
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

/**
 * Открытие модального окна с загрузкой новости
 */
function openModal(newsIndex) {
    // Показываем модальное окно с лоадером
    modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';

    modalContent.innerHTML = `
        <div class="modal-loader">
            <div class="spinner"></div>
            <span>Загрузка новости...</span>
        </div>
    `;

    // Имитируем загрузку новости (в реальном приложении это был бы AJAX-запрос)
    setTimeout(() => {
        loadNewsIntoModal(newsIndex);
    }, 500);
}

/**
 * Загрузка контента новости в модальное окно
 */
function loadNewsIntoModal(newsIndex) {
    const news = filteredNews[newsIndex] || allNews[newsIndex];

    if (!news) {
        modalContent.innerHTML = `
            <div class="error-state">
                <div class="icon">❌</div>
                <p>Новость не найдена</p>
            </div>
        `;
        return;
    }

    // Генерируем расширенный текст новости
    const extendedBody = generateExtendedContent(news);

    modalContent.innerHTML = `
        <h2 class="modal-title">${news.title}</h2>
        <div class="modal-body">
            <p>${extendedBody}</p>
        </div>
    `;
}

/**
 * База расширенных текстов новостей (имитация реальных новостей)
 */
const extendedNewsContent = {
    "title 1": {
        category: "Технологии",
        date: "9 декабря 2024",
        fullText: `
            <strong>Революция в мире искусственного интеллекта</strong>
            
            Сегодня ведущие технологические компании объявили о прорыве в разработке систем искусственного интеллекта нового поколения. Новые алгоритмы способны анализировать данные в 10 раз быстрее своих предшественников.
            
            По словам экспертов, это открытие может кардинально изменить подход к обработке больших данных и машинному обучению. Компании уже начали интеграцию новых технологий в свои продукты.
            
            "Мы находимся на пороге новой эры в развитии ИИ", — заявил главный исследователь проекта. "Эти технологии откроют возможности, которые раньше казались фантастикой".
            
            Ожидается, что первые коммерческие продукты на базе новой технологии появятся уже в следующем квартале.
        `
    },
    "title 2": {
        category: "Экономика",
        date: "8 декабря 2024",
        fullText: `
            <strong>Мировые рынки показывают уверенный рост</strong>
            
            Фондовые рынки завершили неделю значительным ростом. Индексы ведущих бирж поднялись на 2-3%, что стало лучшим результатом за последние три месяца.
            
            Аналитики связывают позитивную динамику с улучшением макроэкономических показателей и снижением инфляционного давления. Центральные банки ряда стран объявили о возможном смягчении денежно-кредитной политики.
            
            Особенно сильный рост продемонстрировал технологический сектор, где акции крупнейших компаний выросли на 4-5%. Эксперты прогнозируют продолжение позитивной тенденции в ближайшие недели.
            
            "Инвесторы с оптимизмом смотрят в будущее", — отмечают финансовые консультанты.
        `
    },
    "title 3": {
        category: "Наука",
        date: "7 декабря 2024",
        fullText: `
            <strong>Учёные совершили важное открытие в области медицины</strong>
            
            Международная группа исследователей объявила о разработке нового метода диагностики заболеваний на ранних стадиях. Технология позволяет выявлять патологии за несколько лет до появления первых симптомов.
            
            Метод основан на анализе биомаркеров крови с помощью высокоточных сенсоров. Точность диагностики достигает 95%, что значительно превосходит существующие аналоги.
            
            Клинические испытания уже начались в нескольких странах. Учёные надеются, что новый метод позволит спасти миллионы жизней благодаря ранней диагностике.
            
            "Это настоящий прорыв в превентивной медицине", — заявили авторы исследования.
        `
    },
    "title 4": {
        category: "Спорт",
        date: "6 декабря 2024",
        fullText: `
            <strong>Сборная страны одержала историческую победу</strong>
            
            В захватывающем финальном матче национальная сборная одержала победу со счётом 3:1, завоевав золотые медали международного чемпионата. Это первая победа команды на соревнованиях такого уровня за последние 20 лет.
            
            Решающий гол был забит на последних минутах матча, вызвав бурю эмоций у болельщиков на стадионе и миллионов зрителей у экранов телевизоров.
            
            Главный тренер команды поблагодарил игроков за самоотверженность и волю к победе. "Эта команда доказала, что невозможное возможно", — сказал он после матча.
            
            В честь победы в городах страны прошли массовые празднования.
        `
    },
    "title 5": {
        category: "Культура",
        date: "5 декабря 2024",
        fullText: `
            <strong>Открылась крупнейшая выставка современного искусства</strong>
            
            В главном выставочном центре города состоялось торжественное открытие международной выставки современного искусства. Экспозиция объединила работы более 200 художников из 40 стран мира.
            
            Посетители могут увидеть произведения в различных жанрах: от классической живописи до инсталляций с использованием новейших технологий виртуальной реальности.
            
            Особое внимание привлекает секция молодых художников, где представлены экспериментальные работы начинающих мастеров. Кураторы выставки отметили высокий уровень представленных произведений.
            
            Выставка будет работать до конца февраля. Ожидается, что её посетят более 500 тысяч человек.
        `
    },
    "title 6": {
        category: "Экология",
        date: "4 декабря 2024",
        fullText: `
            <strong>Запущена масштабная программа по защите окружающей среды</strong>
            
            Правительство объявило о старте национальной программы экологической модернизации. На реализацию проекта выделено рекордное финансирование в размере 50 миллиардов.
            
            Программа включает переход на возобновляемые источники энергии, модернизацию системы переработки отходов и восстановление природных экосистем.
            
            К 2030 году планируется сократить выбросы углекислого газа на 40% и увеличить долю зелёной энергетики до 50%. Эксперты называют эти цели амбициозными, но достижимыми.
            
            "Мы должны оставить будущим поколениям чистую планету", — заявили представители экологических организаций.
        `
    },
    "title 7": {
        category: "Образование",
        date: "3 декабря 2024",
        fullText: `
            <strong>Реформа системы образования: новые стандарты и возможности</strong>
            
            Министерство образования представило концепцию масштабной реформы образовательной системы. Изменения затронут все уровни — от начальной школы до высших учебных заведений.
            
            Ключевыми элементами реформы станут: внедрение персонализированного обучения, расширение программ профессиональной ориентации и интеграция цифровых технологий в учебный процесс.
            
            Особое внимание уделяется развитию критического мышления и практических навыков у учащихся. Планируется также значительное увеличение финансирования научных исследований в университетах.
            
            Переход на новые стандарты начнётся с нового учебного года.
        `
    },
    "title 8": {
        category: "Транспорт",
        date: "2 декабря 2024",
        fullText: `
            <strong>Запущена новая линия высокоскоростного транспорта</strong>
            
            Состоялось торжественное открытие новой линии высокоскоростного железнодорожного сообщения. Поезда развивают скорость до 350 км/ч, сокращая время в пути между крупнейшими городами вдвое.
            
            Проект стоимостью несколько миллиардов реализовывался на протяжении пяти лет. В строительстве были задействованы передовые технологии и материалы.
            
            Новая магистраль соединяет 15 городов с общим населением более 50 миллионов человек. Ожидается, что ежегодный пассажиропоток составит около 30 миллионов человек.
            
            "Это важнейший инфраструктурный проект десятилетия", — отметили в транспортном ведомстве.
        `
    },
    "title 9": {
        category: "Космос",
        date: "1 декабря 2024",
        fullText: `
            <strong>Успешный запуск новой космической миссии</strong>
            
            Космическое агентство сообщило об успешном запуске межпланетной исследовательской станции. Аппарат отправился к дальним рубежам Солнечной системы для изучения малых планет и астероидов.
            
            Миссия продлится около 7 лет. За это время станция преодолеет расстояние более 4 миллиардов километров и передаст на Землю уникальные научные данные.
            
            На борту аппарата установлены новейшие приборы для спектрального анализа и фотографирования космических объектов с беспрецедентным разрешением.
            
            "Эта миссия поможет нам лучше понять происхождение Солнечной системы", — заявили учёные. Первые данные ожидаются через 18 месяцев после запуска.
        `
    }
};

/**
 * Генерация расширенного текста новости
 */
function generateExtendedContent(news) {
    // Получаем расширенный контент для конкретной новости
    const extended = extendedNewsContent[news.title];

    if (extended) {
        return `
            <div class="news-meta" style="color: #b08d57; font-size: 14px; margin-bottom: 15px;">
                <span class="category"><strong>${extended.category}</strong></span> • 
                <span class="date">${extended.date}</span>
            </div>
            ${extended.fullText.trim().replace(/\n\s*\n/g, '</p><p>').replace(/\n/g, '')}
        `;
    }

    // Fallback для неизвестных новостей
    return `
        <p><strong>Подробности новости "${news.title}"</strong></p>
        <p>${news.body}</p>
        <p>Дополнительная информация будет доступна позже. Следите за обновлениями на нашем портале.</p>
    `;
}

/**
 * Закрытие модального окна
 */
function closeModal() {
    modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

/**
 * Фильтрация новостей по поисковому запросу
 */
function filterNews(query) {
    if (!query.trim()) {
        filteredNews = [...allNews];
    } else {
        const lowerQuery = query.toLowerCase();
        filteredNews = allNews.filter(news =>
            news.title.toLowerCase().includes(lowerQuery) ||
            news.body.toLowerCase().includes(lowerQuery)
        );
    }

    currentPage = 1;
    displayNews(filteredNews, currentPage);
}

/**
 * Показать ошибку
 */
function showError(message) {
    hideLoader();
    newsContainer.innerHTML = `
        <div class="error-state">
            <div class="icon">⚠️</div>
            <p>Ошибка: ${message}</p>
        </div>
    `;
    pagination.innerHTML = '';
}

/**
 * Инициализация страницы
 */
async function init() {
    try {
        // Загружаем новости при входе на страницу
        allNews = await fetchNews();
        filteredNews = [...allNews];

        hideLoader();
        displayNews(filteredNews, currentPage);

    } catch (error) {
        showError(error.message);
    }
}

// ===== Event Listeners =====

// Поиск по кнопке
searchBtn.addEventListener('click', () => {
    filterNews(searchInput.value);
});

// Поиск по Enter
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        filterNews(searchInput.value);
    }
});

// Поиск при вводе (с debounce)
let debounceTimer;
searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        filterNews(searchInput.value);
    }, 300);
});

// Закрытие модального окна
modalClose.addEventListener('click', closeModal);

modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
        closeModal();
    }
});

// Закрытие по Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
        closeModal();
    }
});

// Запуск при загрузке страницы
document.addEventListener('DOMContentLoaded', init);
