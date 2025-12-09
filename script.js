/**
 * AJAX Search - Лабораторная работа 6
 * Реализация поиска с ленивой загрузкой
 */

// Глобальные переменные состояния
let allData = [];           // Все загруженные данные
let displayedCount = 0;     // Количество отображённых элементов
const ITEMS_PER_PAGE = 10;  // Количество элементов на страницу

// DOM элементы
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const resultsContainer = document.getElementById('resultsContainer');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const loader = document.getElementById('loader');

/**
 * Получение выбранного типа данных (nickname или news)
 */
function getSelectedType() {
    const selected = document.querySelector('input[name="dataType"]:checked');
    return selected ? selected.value : 'nickname';
}

/**
 * Показать индикатор загрузки
 */
function showLoader() {
    loader.style.display = 'flex';
    loadMoreBtn.style.display = 'none';
}

/**
 * Скрыть индикатор загрузки
 */
function hideLoader() {
    loader.style.display = 'none';
}

/**
 * Выполнение AJAX POST-запроса к серверу
 */
async function fetchData(type) {
    showLoader();
    
    try {
        // Формируем данные для POST-запроса
        const formData = new FormData();
        formData.append('type', type);
        
        // Выполняем POST-запрос
        const response = await fetch('http://localhost/lab1/ajax.php', {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Проверяем на ошибку от сервера
        if (data.status && data.status >= 400) {
            throw new Error(data.message || 'Server error');
        }
        
        return data;
        
    } catch (error) {
        console.error('Fetch error:', error);
        throw error;
    } finally {
        hideLoader();
    }
}

/**
 * Отображение результатов в виде списка
 */
function displayResults(data, append = false) {
    if (!append) {
        resultsContainer.innerHTML = '';
        displayedCount = 0;
    }
    
    const type = getSelectedType();
    const startIndex = displayedCount;
    const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, data.length);
    
    // Отображаем элементы от startIndex до endIndex
    for (let i = startIndex; i < endIndex; i++) {
        const item = data[i];
        const div = document.createElement('div');
        div.className = 'result-item';
        
        if (type === 'news') {
            // Для новостей выводим заголовок и тело
            div.classList.add('news-item');
            div.innerHTML = `
                <div class="news-title">${item.title}</div>
                <div class="news-body">${item.body}</div>
            `;
        } else {
            // Для никнеймов просто текст
            div.textContent = item;
        }
        
        // Добавляем анимацию появления с задержкой
        div.style.animationDelay = `${(i - startIndex) * 0.05}s`;
        resultsContainer.appendChild(div);
    }
    
    displayedCount = endIndex;
    
    // Добавляем информацию о количестве
    updateInfoBadge(data.length);
    
    // Показываем/скрываем кнопку "Загрузить ещё"
    if (displayedCount < data.length) {
        loadMoreBtn.style.display = 'block';
        loadMoreBtn.textContent = `Загрузить ещё (${data.length - displayedCount} осталось)`;
    } else {
        loadMoreBtn.style.display = 'none';
    }
}

/**
 * Обновление информационного бейджа
 */
function updateInfoBadge(total) {
    // Удаляем старый бейдж если есть
    const oldBadge = document.querySelector('.info-badge');
    if (oldBadge) oldBadge.remove();
    
    // Создаём новый бейдж
    const badge = document.createElement('div');
    badge.className = 'info-badge';
    badge.textContent = `Показано ${displayedCount} из ${total}`;
    
    // Вставляем перед результатами
    resultsContainer.parentNode.insertBefore(badge, resultsContainer);
}

/**
 * Показать сообщение об ошибке
 */
function showError(message) {
    resultsContainer.innerHTML = `
        <div class="error-message">
            <strong>Ошибка:</strong> ${message}
        </div>
    `;
    loadMoreBtn.style.display = 'none';
    
    // Удаляем бейдж при ошибке
    const badge = document.querySelector('.info-badge');
    if (badge) badge.remove();
}

/**
 * Показать пустое состояние
 */
function showEmpty() {
    resultsContainer.innerHTML = `
        <div class="empty-message">
            Данные не найдены
        </div>
    `;
    loadMoreBtn.style.display = 'none';
}

/**
 * Фильтрация данных по поисковому запросу
 */
function filterData(data, query) {
    if (!query.trim()) {
        return data;
    }
    
    const lowerQuery = query.toLowerCase();
    const type = getSelectedType();
    
    if (type === 'news') {
        return data.filter(item => 
            item.title.toLowerCase().includes(lowerQuery) ||
            item.body.toLowerCase().includes(lowerQuery)
        );
    } else {
        return data.filter(item => 
            item.toLowerCase().includes(lowerQuery)
        );
    }
}

/**
 * Основная функция поиска
 */
async function performSearch() {
    const type = getSelectedType();
    const query = searchInput.value;
    
    try {
        // Загружаем данные с сервера
        const data = await fetchData(type);
        
        // Фильтруем данные по запросу
        allData = filterData(data, query);
        
        if (allData.length === 0) {
            showEmpty();
            return;
        }
        
        // Отображаем первые 10 элементов
        displayResults(allData, false);
        
    } catch (error) {
        showError(error.message);
    }
}

/**
 * Загрузить ещё элементы (ленивая загрузка)
 */
function loadMore() {
    displayResults(allData, true);
}

// ===== Event Listeners =====

// Клик по кнопке поиска
searchBtn.addEventListener('click', performSearch);

// Enter в поле ввода
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        performSearch();
    }
});

// Поиск при вводе (с задержкой debounce)
let debounceTimer;
searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        if (allData.length > 0) {
            // Если данные уже загружены, фильтруем локально
            const query = searchInput.value;
            const filteredData = filterData(allData, query);
            
            if (filteredData.length === 0) {
                showEmpty();
            } else {
                allData = filteredData;
                displayResults(allData, false);
            }
        }
    }, 300);
});

// Клик по кнопке "Загрузить ещё"
loadMoreBtn.addEventListener('click', loadMore);

// Смена типа данных - автоматически загружаем новые данные
document.querySelectorAll('input[name="dataType"]').forEach(radio => {
    radio.addEventListener('change', performSearch);
});
