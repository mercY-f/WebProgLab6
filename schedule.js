/**
 * Schedule Page - Лабораторная работа 6
 * Расписание занятий с фильтрами, cookies и аккордеоном
 */

// ===== Константы =====
const DAYS_RU = {
    monday: 'Понедельник',
    tuesday: 'Вторник',
    wednesday: 'Среда',
    thursday: 'Четверг',
    friday: 'Пятница',
    saturday: 'Суббота',
    sunday: 'Воскресенье'
};

const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const COOKIE_NAME = 'scheduleFilters';
const COOKIE_DAYS = 30;

// ===== Состояние =====
let scheduleData = null;
let bellsData = null;
let currentFilters = {
    search: '',
    course: '',
    group: '',
    day: ''
};

// ===== DOM элементы =====
const scheduleContainer = document.getElementById('scheduleContainer');
const loader = document.getElementById('loader');
const dateDisplay = document.getElementById('dateDisplay');
const weekType = document.getElementById('weekType');
const weekDisplay = document.getElementById('weekDisplay');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const courseFilter = document.getElementById('courseFilter');
const groupFilter = document.getElementById('groupFilter');
const dayFilter = document.getElementById('dayFilter');
const filtersNotice = document.getElementById('filtersNotice');

// ===== Cookie функции =====
function setCookie(name, value, days) {
    const expires = new Date();
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `${name}=${encodeURIComponent(JSON.stringify(value))};expires=${expires.toUTCString()};path=/`;
}

function getCookie(name) {
    const nameEQ = name + '=';
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
        let c = ca[i].trim();
        if (c.indexOf(nameEQ) === 0) {
            try {
                return JSON.parse(decodeURIComponent(c.substring(nameEQ.length)));
            } catch (e) {
                return null;
            }
        }
    }
    return null;
}

function saveFiltersToCookies() {
    setCookie(COOKIE_NAME, currentFilters, COOKIE_DAYS);
}

function loadFiltersFromCookies() {
    const saved = getCookie(COOKIE_NAME);
    if (saved) {
        currentFilters = { ...currentFilters, ...saved };
        return true;
    }
    return false;
}

// ===== Функции даты и недели =====
function getCurrentDate() {
    return new Date();
}

function formatDate(date) {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
}

function getWeekNumber(date) {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
}

function getWeekType(date, semesterStart) {
    const start = new Date(semesterStart);
    const diffTime = Math.abs(date - start);
    const diffWeeks = Math.floor(diffTime / (7 * 24 * 60 * 60 * 1000));
    return diffWeeks % 2 === 0 ? 'upper' : 'lower';
}

function getCurrentDayKey() {
    const dayIndex = getCurrentDate().getDay();
    return DAY_KEYS[dayIndex];
}

// ===== Загрузка данных =====
async function loadData() {
    try {
        const [scheduleResponse, bellsResponse] = await Promise.all([
            fetch('schedule.json'),
            fetch('bells.json')
        ]);

        scheduleData = await scheduleResponse.json();
        bellsData = await bellsResponse.json();

        return true;
    } catch (error) {
        console.error('Error loading data:', error);
        return false;
    }
}

// ===== Получение времени пары =====
function getBellTime(pairNumber) {
    const bell = bellsData.bells.find(b => b.number === pairNumber);
    return bell ? `${bell.start} - ${bell.end}` : '';
}

// ===== Фильтрация расписания =====
function filterSchedule() {
    const today = getCurrentDate();
    const weekTypeKey = getWeekType(today, scheduleData.semesterStart);

    // Определяем день для фильтрации
    let dayKey = currentFilters.day || getCurrentDayKey();

    // Если выходной, показываем понедельник
    if (dayKey === 'sunday' || dayKey === 'saturday') {
        dayKey = 'monday';
    }

    const daySchedule = scheduleData.schedule[dayKey];
    if (!daySchedule) return [];

    // Получаем расписание для текущей недели (верхней или нижней)
    let lessons = daySchedule[weekTypeKey] || [];

    // Также добавляем расписание для другой недели, если это та же пара
    const otherWeekLessons = daySchedule[weekTypeKey === 'upper' ? 'lower' : 'upper'] || [];

    // Используем только расписание текущей недели
    let filteredLessons = [...lessons];

    // Фильтр по поиску
    if (currentFilters.search) {
        const searchLower = currentFilters.search.toLowerCase();
        filteredLessons = filteredLessons.filter(lesson =>
            lesson.subject.toLowerCase().includes(searchLower) ||
            lesson.teacher.toLowerCase().includes(searchLower)
        );
    }

    // Фильтр по группе
    if (currentFilters.group) {
        filteredLessons = filteredLessons.filter(lesson =>
            lesson.group === currentFilters.group || lesson.group === 'все'
        );
    }

    // Сортировка по номеру пары
    filteredLessons.sort((a, b) => a.number - b.number);

    return { lessons: filteredLessons, dayKey, weekTypeKey };
}

// ===== Отображение расписания =====
function displaySchedule() {
    const { lessons, dayKey, weekTypeKey } = filterSchedule();

    scheduleContainer.innerHTML = '';

    if (lessons.length === 0) {
        scheduleContainer.innerHTML = `
            <div class="empty-state">
                <div class="icon">📚</div>
                <p>Занятия не найдены</p>
                <p style="font-size: 14px; margin-top: 10px;">Попробуйте изменить параметры фильтрации</p>
            </div>
        `;
        return;
    }

    const today = getCurrentDate();
    const dayName = DAYS_RU[dayKey];

    lessons.forEach((lesson, index) => {
        const item = document.createElement('div');
        item.className = 'schedule-item';
        item.dataset.index = index;

        // Определяем тип занятия для бейджа
        let typeBadge = '';
        let typeClass = '';
        if (lesson.type === 'лекция') {
            typeBadge = 'лекция';
            typeClass = 'lecture';
        } else if (lesson.type === 'лаб') {
            typeBadge = 'лаб';
            typeClass = 'lab';
        } else if (lesson.type === 'практ') {
            typeBadge = 'практ';
            typeClass = 'practice';
        }

        item.innerHTML = `
            <div class="schedule-item-header" onclick="toggleAccordion(${index})">
                <div class="schedule-cell cell-day">
                    <span class="day-name">${dayName}</span>
                    <span class="day-date">${formatDate(today)}</span>
                </div>
                <div class="schedule-cell cell-time">
                    <span class="pair-number">${lesson.number} пара</span>
                    <span class="pair-time">(${getBellTime(lesson.number)})</span>
                </div>
                <div class="schedule-cell cell-subject">
                    <span class="subject-name">
                        ${lesson.subject}
                        <span class="type-badge ${typeClass}">${typeBadge}</span>
                    </span>
                    <span class="subject-teacher">${lesson.teacher}</span>
                </div>
                <div class="schedule-cell cell-room">
                    ауд. ${lesson.room}
                </div>
            </div>
            <div class="accordion-content" id="accordion-${index}">
                <div class="accordion-inner">
                    <h4>📖 ${lesson.subject}</h4>
                    <p>${lesson.description}</p>
                    <div class="accordion-info">
                        <div class="info-item">
                            <div class="label">Тип занятия</div>
                            <div class="value">${lesson.type}</div>
                        </div>
                        <div class="info-item">
                            <div class="label">Преподаватель</div>
                            <div class="value">${lesson.teacher || 'Не указан'}</div>
                        </div>
                        <div class="info-item">
                            <div class="label">Аудитория</div>
                            <div class="value">${lesson.room}</div>
                        </div>
                        <div class="info-item">
                            <div class="label">Группа</div>
                            <div class="value">${lesson.group}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        scheduleContainer.appendChild(item);
    });
}

// ===== Аккордеон =====
function toggleAccordion(index) {
    const accordion = document.getElementById(`accordion-${index}`);
    const allAccordions = document.querySelectorAll('.accordion-content');

    // Закрываем все остальные
    allAccordions.forEach((acc, i) => {
        if (i !== index) {
            acc.classList.remove('open');
        }
    });

    // Переключаем текущий
    accordion.classList.toggle('open');
}

// ===== Обновление UI =====
function updateDateDisplay() {
    const today = getCurrentDate();
    dateDisplay.textContent = formatDate(today);

    const weekTypeKey = getWeekType(today, scheduleData?.semesterStart || '2025-09-01');
    weekType.textContent = weekTypeKey === 'upper' ? 'верхняя' : 'нижняя';

    const weekNum = getWeekNumber(today);
    weekDisplay.title = `Неделя ${weekNum}`;
}

function applyFiltersToUI() {
    searchInput.value = currentFilters.search;
    courseFilter.value = currentFilters.course;
    groupFilter.value = currentFilters.group;
    dayFilter.value = currentFilters.day;
}

function highlightRestoredFilters() {
    const elements = [searchInput, courseFilter, groupFilter, dayFilter];

    elements.forEach(el => {
        if (el.value) {
            el.classList.add('highlighted');
            setTimeout(() => {
                el.classList.remove('highlighted');
            }, 3000);
        }
    });

    filtersNotice.classList.remove('hidden');
    setTimeout(() => {
        filtersNotice.classList.add('hidden');
    }, 5000);
}

// ===== Обработчики событий =====
function setupEventListeners() {
    // Поиск
    searchBtn.addEventListener('click', () => {
        currentFilters.search = searchInput.value;
        saveFiltersToCookies();
        displaySchedule();
    });

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            currentFilters.search = searchInput.value;
            saveFiltersToCookies();
            displaySchedule();
        }
    });

    // Поиск при вводе (debounce)
    let debounceTimer;
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            currentFilters.search = searchInput.value;
            saveFiltersToCookies();
            displaySchedule();
        }, 300);
    });

    // Фильтр по курсу
    courseFilter.addEventListener('change', () => {
        currentFilters.course = courseFilter.value;
        saveFiltersToCookies();
        displaySchedule();
    });

    // Фильтр по группе
    groupFilter.addEventListener('change', () => {
        currentFilters.group = groupFilter.value;
        saveFiltersToCookies();
        displaySchedule();
    });

    // Фильтр по дню
    dayFilter.addEventListener('change', () => {
        currentFilters.day = dayFilter.value;
        saveFiltersToCookies();
        displaySchedule();
    });
}

// ===== Инициализация =====
async function init() {
    // Загружаем данные
    const success = await loadData();

    if (!success) {
        loader.innerHTML = `
            <div class="empty-state">
                <div class="icon">⚠️</div>
                <p>Ошибка загрузки данных</p>
            </div>
        `;
        return;
    }

    loader.classList.add('hidden');

    // Обновляем дату и неделю
    updateDateDisplay();

    // Загружаем фильтры из cookies
    const hadSavedFilters = loadFiltersFromCookies();

    // Применяем фильтры к UI
    applyFiltersToUI();

    // Настраиваем обработчики
    setupEventListeners();

    // Отображаем расписание
    displaySchedule();

    // Подсветка восстановленных фильтров
    if (hadSavedFilters && (currentFilters.search || currentFilters.course || currentFilters.group || currentFilters.day)) {
        highlightRestoredFilters();
    }
}

// Запуск
document.addEventListener('DOMContentLoaded', init);

// Делаем toggleAccordion глобальной
window.toggleAccordion = toggleAccordion;
