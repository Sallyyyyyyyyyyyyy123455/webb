'use strict';
// Строгий режим: запрещает неявные глобальные переменные, ловит часть ошибок.

document.addEventListener('DOMContentLoaded', () => {
// Ждём построения DOM и запускаем код.

    let dishes = [];
    // Массив всех блюд (из api.json). Пока пуст — заполнится в loadDishes.

    let selectedDishes = JSON.parse(localStorage.getItem('selectedDishes')) || {};
    // Читаем выбранные блюда из localStorage и парсим JSON.
    // Если там ничего нет (null) — пустой объект {}.
    // Формат: { main: {...}, salads: {...}, drinks: {...} }.

    // ВАШ API-КЛЮЧ (Тот самый ключ-заглушка, который принимает сервер)
    const API_KEY = '123e4567-e89b-12d3-a456-426655440000'; 
    // Ключ доступа к API. (В реальном проекте так хранить нельзя — виден в исходниках.)

    const API_URL = `https://edu.std-900.ist.mospolytech.ru/labs/api/orders?api_key=${API_KEY}`;
    // Полный адрес эндпоинта заказов с ключом в query-параметре.

    const loadDishes = async () => {
    // Асинхронная загрузка блюд из локального api.json.

        try {
            const response = await fetch('api.json');
            // Запрос к файлу api.json (рядом со страницей).

            const data = await response.json();
            // Парсим JSON — массив блюд.

            dishes = data.map(item => {
            // Преобразуем каждый элемент массива.

                let cat = item.category;
                // Берём исходную категорию.

                if (cat === 'main_course') cat = 'main';
                if (cat === 'salad') cat = 'salads';
                if (cat === 'drink') cat = 'drinks';
                if (cat === 'dessert') cat = 'desserts';
                if (cat === 'snack') cat = 'snacks';
                // Нормализуем названия категорий к тем, что используются в selectedDishes
                // (main, salads, snacks, drinks, desserts).

                return { ...item, category: cat };
                // Возвращаем копию объекта с исправленной категорией.
                // ...item — spread: копируем все поля, category перезаписываем.
            });

        } catch (error) {
            dishes = fallbackDishes; 
            // Если api.json не загрузился — используем запасной массив.
            // ⚠️ fallbackDishes нигде не объявлен — при ошибке будет ReferenceError.
        } finally {
            renderOrder();
            // В любом случае (успех или ошибка) отрисовываем заказ.
        }
    };

    const renderOrder = () => {
    // Отрисовка состава заказа и блока итога.

        const list = document.getElementById('order-items-list');
        // Контейнер карточек состава.

        const emptyMsg = document.getElementById('empty-order-msg');
        // Сообщение «ничего не выбрано».

        const form = document.getElementById('checkout-form');
        // Форма оформления.

        const formSummary = document.getElementById('form-summary');
        // Блок итога внутри формы.

        list.innerHTML = '';
        formSummary.innerHTML = '';
        // Очищаем перед отрисовкой.

        const keys = Object.keys(selectedDishes);
        // Ключи объекта (категории выбранных блюд).

        if (keys.length === 0) {
        // Если ничего не выбрано:

            emptyMsg.classList.remove('hidden');
            // Показываем сообщение.

            form.classList.add('hidden');
            // Скрываем форму.

            return;
            // Выходим.
        }

        emptyMsg.classList.add('hidden');
        form.classList.remove('hidden');
        // Есть товары: скрываем сообщение, показываем форму.

        let total = 0;
        // Итоговая сумма.

        let summaryHTML = '';
        // Накопитель HTML для блока итога.

        const catNames = { main: 'Главное', salads: 'Салат', snacks: 'Снеки', drinks: 'Напиток', desserts: 'Десерт' };
        // Человекочитаемые названия категорий.

        ['main', 'salads', 'snacks', 'drinks', 'desserts'].forEach(cat => {
        // Проходим по всем категориям в фиксированном порядке.

            const dish = selectedDishes[cat];
            // Блюдо в этой категории (или undefined).

            if (dish) {
            // Если блюдо выбрано:

                const card = document.createElement('div');
                // Создаём карточку.

                card.className = 'order-card';
                // Класс для стилей (order.css).

                card.innerHTML = `
                    <img src="${dish.image}" alt="${dish.name}">
                    <p class="name">${dish.name}</p>
                    <p class="price">${dish.price}₽</p>
                    <button class="remove-btn" data-cat="${cat}">Удалить</button>
                `;
                // Разметка карточки: картинка, название, цена, кнопка удаления
                // с data-cat (категория) для обработчика.

                list.appendChild(card);
                // Вставляем карточку в список.

                summaryHTML += `<p>${catNames[cat]}: <b>${dish.name}</b> <span>${dish.price}₽</span></p>`;
                // Добавляем строку в блок итога.

                total += dish.price;
                // Прибавляем цену к сумме.

            } else {
            // Если блюдо не выбрано:

                summaryHTML += `<p>${catNames[cat]}: <i>Не выбран</i> <span>0₽</span></p>`;
                // Строка «Не выбран» с 0₽.
            }
        });

        summaryHTML += `<div class="summary-total"><h4>Итого:</h4><p>${total}₽</p></div>`;
        // Добавляем итоговую строку с суммой.

        formSummary.innerHTML = summaryHTML;
        // Вставляем весь блок итога в форму.

        document.querySelectorAll('.remove-btn').forEach(btn => {
        // Вешаем обработчик на каждую кнопку удаления.

            btn.addEventListener('click', (e) => {
            // Клик по кнопке.

                const cat = e.target.dataset.cat;
                // Берём категорию из data-cat.

                delete selectedDishes[cat];
                // Удаляем блюдо из объекта.

                localStorage.setItem('selectedDishes', JSON.stringify(selectedDishes));
                // Сохраняем обновлённый объект в localStorage.

                renderOrder();
                // Перерисовываем состав и итог.
            });
        });
    };

    document.getElementById('checkout-form').addEventListener('submit', async (e) => {
    // Обработчик отправки формы.

        e.preventDefault();
        // Отменяем стандартную отправку (перезагрузку).

        const hasMain = !!selectedDishes['main'];
        // Есть ли главное блюдо (!! превращает объект в true/false).

        const hasSalad = !!selectedDishes['salads'];
        // Есть ли салат.

        const hasDrink = !!selectedDishes['drinks'];
        // Есть ли напиток.

        if (!hasMain && !hasSalad) { alert('Выберите главное блюдо или салат'); return; }
        // Валидация: нужно хотя бы главное ИЛИ салат.

        if (!hasDrink) { alert('Выберите напиток'); return; }
        // Валидация: напиток обязателен.

        const formData = new FormData(e.target);
        // Собираем данные формы (все поля с name).

        const data = Object.fromEntries(formData.entries());
        // Превращаем в обычный объект { full_name: ..., email: ... }.

        if (selectedDishes['main']) data.main_course_id = selectedDishes['main'].keyword;
        // Добавляем id главного блюда (keyword из api.json).

        if (selectedDishes['salads']) data.salad_id = selectedDishes['salads'].keyword;
        // id салата.

        if (selectedDishes['drinks']) data.drink_id = selectedDishes['drinks'].keyword;
        // id напитка.

        if (selectedDishes['snacks']) data.soup_id = selectedDishes['snacks'].keyword; 
        // id снека. ⚠️ Отправляется в поле soup_id — вероятно, опечатка:
        // логичнее snack_id. Сервер может ожидать другое поле.

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            // POST-запрос: отправляем заказ на сервер. Тело — JSON.

            if (!response.ok) {
            // Если статус не 2xx:

                const errorData = await response.json().catch(() => ({}));
                // Пытаемся прочитать тело ошибки как JSON; если не JSON — пустой объект.

                throw new Error(errorData.error || `Ошибка сервера: ${response.status}`);
                // Бросаем ошибку с текстом сервера или статусом.
            }
            
            alert('Заказ успешно оформлен!');
            // Успех.

            localStorage.removeItem('selectedDishes');
            // Очищаем выбранные блюда.

            window.location.href = 'history.html'; // Перекидываем на историю
            // Переходим на страницу истории заказов.
            
        } catch (error) {
            console.error('Ошибка отправки:', error);
            // Логируем ошибку в консоль.

            alert('Не удалось оформить заказ: ' + error.message);
            // Показываем пользователю.
        }
    });

    loadDishes();
    // Старт: загружаем блюда (после чего renderOrder отрисует заказ).
});
