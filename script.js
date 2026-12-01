'use strict';
// Строгий режим: запрещает неявные глобальные переменные, ловит часть ошибок.

document.addEventListener('DOMContentLoaded', () => {
// Ждём построения DOM и запускаем код.

    let dishes = []; 
    // Массив всех блюд из api.json. Пока пуст.

    let selectedDishes = JSON.parse(localStorage.getItem('selectedDishes')) || {}; 
    // Читаем выбранные блюда из localStorage и парсим JSON.
    // Если там ничего нет — пустой объект {}.
    // Формат: { main: {...}, salads: {...}, ... }.

    const activeFilters = {}; 
    // Активные фильтры по категориям: { main: 'meat', salads: 'fish', ... }.
    // Пусто = фильтр не выбран.

    // 1. Загрузка данных
    const loadDishes = async () => {
    // Асинхронная загрузка блюд из api.json.

        try {
            const response = await fetch('api.json');
            // Запрос к файлу api.json.

            const data = await response.json();
            // Парсим массив блюд.

            dishes = data.map(item => {
            // Преобразуем каждый элемент.

                let cat = item.category;
                // Исходная категория.

                if (cat === 'main_course') cat = 'main';
                if (cat === 'salad') cat = 'salads';
                if (cat === 'drink') cat = 'drinks';
                if (cat === 'dessert') cat = 'desserts';
                if (cat === 'snack') cat = 'snacks';
                // Нормализуем категории к тем, что используются в HTML (id="category-main" и т.д.).

                return { ...item, category: cat };
                // Копия объекта с исправленной категорией.
            });

        } catch (error) {
            dishes = fallbackDishes; 
            // Если api.json не загрузился — запасной массив.
            // ⚠️ fallbackDishes нигде не объявлен — при ошибке будет ReferenceError.
        } finally {
            renderCards();
            // Отрисовываем карточки (в любом случае).

            updateCheckoutPanel();
            // Обновляем нижнюю панель.

            initVariantScroll(); // Запускаем прокрутку
            // Вешаем обработчики на иконки комбо.
        }
    };

    // 2. Отрисовка карточек
    const renderCards = () => {
    // Рисует карточки блюд во всех категориях.

        const categories = ['main', 'salads', 'snacks', 'drinks', 'desserts'];
        // Список категорий (совпадает с id контейнеров).

        categories.forEach((cat) => {
        // Для каждой категории:

            const container = document.getElementById(`category-${cat}`);
            // Контейнер, куда вставлять карточки (например, #category-main).

            if (!container) return;
            // Если контейнера нет — пропускаем.

            let filtered = dishes.filter((d) => d.category === cat);
            // Берём все блюда этой категории.

            if (activeFilters[cat]) filtered = filtered.filter((d) => d.kind === activeFilters[cat]);
            // Если для категории выбран фильтр (например, 'meat') — оставляем только подходящие.

            filtered.sort((a, b) => a.name.localeCompare(b.name));
            // Сортируем по названию (localeCompare — корректно для русских букв).

            container.innerHTML = '';
            // Очищаем контейнер перед отрисовкой.

            filtered.forEach((dish) => {
            // Для каждого блюда:

                const card = document.createElement('div');
                // Создаём карточку.

                const isSelected = selectedDishes[cat] && selectedDishes[cat].keyword === dish.keyword;
                // Выбрано ли это блюдо в данной категории
                // (selectedDishes[cat] хранит одно блюдо на категорию).

                card.className = isSelected ? 'dish-card selected' : 'dish-card';
                // Класс selected — подсветка выбранной карточки (см. lunch.css).

                card.innerHTML = `
                    <img src="${dish.image}" alt="${dish.name}">
                    <p class="price">${dish.price}₽</p>
                    <p class="name">${dish.name}</p>
                    <p class="weight">${dish.count}</p>
                    <button class="add-btn" data-keyword="${dish.keyword}">${isSelected ? 'Убрать' : 'Добавить'}</button>
                `;
                // Разметка карточки: картинка, цена, название, вес, кнопка.
                // Текст кнопки зависит от isSelected: «Убрать» или «Добавить».
                // data-keyword — для обработчика клика.

                container.appendChild(card);
                // Вставляем карточку.
            });
        });
    };

    // 3. Обновление панели
    const updateCheckoutPanel = () => {
    // Показывает/скрывает нижнюю панель и обновляет сумму.

        const panel = document.getElementById('checkout-panel');
        // Сама панель.

        const totalEl = document.getElementById('total-price');
        // Элемент с суммой.

        const hasItems = Object.keys(selectedDishes).length > 0;
        // Есть ли хоть одно выбранное блюдо.

        if (!hasItems) { panel.classList.add('hidden'); return; }
        // Если пусто — скрываем панель и выходим.

        panel.classList.remove('hidden');
        // Есть товары — показываем панель.

        let total = 0;
        // Сумма.

        Object.values(selectedDishes).forEach(d => total += d.price);
        // Складываем цены всех выбранных блюд.

        totalEl.textContent = total;
        // Выводим сумму в панель.
    };

    // 4. Клики по кнопкам "Добавить/Убрать"
    document.body.addEventListener('click', (e) => {
    // Делегирование: один обработчик на весь body.
    // Карточки создаются динамически — так проще, чем вешать обработчик на каждую кнопку.

        if (e.target.classList.contains('add-btn')) {
        // Клик именно по кнопке добавления/удаления.

            const keyword = e.target.dataset.keyword;
            // Ключ блюда из data-keyword.

            const dish = dishes.find((d) => d.keyword === keyword);
            // Находим объект блюда по ключу.

            const cat = dish.category;
            // Категория блюда (main/salads/...).

            if (selectedDishes[cat] && selectedDishes[cat].keyword === keyword) {
            // Если это блюдо уже выбрано в категории:

                delete selectedDishes[cat];
                // Убираем его.

            } else {
            // Иначе:

                selectedDishes[cat] = dish;
                // Выбираем это блюдо (заменяя предыдущее в категории).
            }

            localStorage.setItem('selectedDishes', JSON.stringify(selectedDishes));
            // Сохраняем в localStorage.

            renderCards();
            // Перерисовываем карточки (обновить классы selected и текст кнопок).

            updateCheckoutPanel();
            // Обновляем сумму и видимость панели.
        }
    });

    // 5. Работа фильтров
    document.querySelectorAll('.filter-btn').forEach(btn => {
    // Для каждой кнопки-фильтра:

        btn.addEventListener('click', (e) => {
        // Клик по фильтру.

            const category = e.target.dataset.category;
            // Категория фильтра (main/salads/...).

            const kind = e.target.dataset.kind;
            // Тип фильтра (meat/fish/veg/...).

            if (activeFilters[category] === kind) {
            // Если этот же фильтр уже активен — снимаем его.

                delete activeFilters[category];
                e.target.classList.remove('active');
                // Убираем класс active (визуально).

            } else {
            // Иначе — ставим новый фильтр.

                document.querySelectorAll(`.filter-btn[data-category="${category}"]`).forEach(b => b.classList.remove('active'));
                // Снимаем active со всех фильтров этой категории.

                e.target.classList.add('active');
                // Подсвечиваем текущий.

                activeFilters[category] = kind;
                // Запоминаем фильтр.
            }

            renderCards();
            // Перерисовываем карточки с учётом фильтра.
        });
    });

    // 6. Прокрутка к секциям при клике на комбо
    const initVariantScroll = () => {
    // Вешает обработчики на иконки комбо (Главное / Салат / Напиток / Десерт).

        document.querySelectorAll('.variant-dish').forEach(item => {
        // Для каждой иконки в комбо:

            item.addEventListener('click', (e) => {
            // Клик по иконке.

                const text = e.currentTarget.querySelector('p').textContent.toLowerCase();
                // Текст подписи (например, «главное блюдо») в нижнем регистре.

                let sectionId = '';
                // id секции, к которой скроллить.

                if (text.includes('главное')) sectionId = 'section-main';
                if (text.includes('салат')) sectionId = 'section-salads';
                if (text.includes('напиток')) sectionId = 'section-drinks';
                if (text.includes('десерт')) sectionId = 'section-desserts';
                // Определяем секцию по тексту подписи.

                if (sectionId) {
                // Если секция определена:

                    const section = document.getElementById(sectionId);
                    if (section) {
                        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        // Плавно скроллим к секции (верх блока — к верху экрана).
                    }
                }
            });
        });
    };

    loadDishes();
    // Старт: загружаем блюда (дальше всё в finally).
});
