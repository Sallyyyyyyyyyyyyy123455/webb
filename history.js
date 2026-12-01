'use strict';
// Строгий режим: запрещает неявные глобальные переменные, ловит часть ошибок на раннем этапе.

document.addEventListener('DOMContentLoaded', () => {
// Ждём, пока DOM полностью построится, и только потом запускаем код.
// Внутри — стрелочная функция (весь скрипт живёт в этой области видимости).

    const API_KEY = '123e4567-e89b-12d3-a456-426655440000'; 
    // Ключ для доступа к API. Передаётся в query-параметре ?api_key=...
    // (В реальном проекте так хранить секреты нельзя — ключ виден в исходниках.)

    const BASE_URL = 'https://edu.std-900.ist.mospolytech.ru/labs/api';
    // Базовый адрес API. Дальше к нему добавляются пути: /orders, /orders/{id} и т.д.

    const ordersList = document.getElementById('orders-list');
    // Контейнер, куда вставляются карточки заказов (из history.html).

    const modalOverlay = document.getElementById('modal-overlay');
    // Оверлей модального окна (затемнение + центрирование).

    const modalBody = document.getElementById('modal-body');
    // Внутренний контейнер модалки — сюда JS вставляет разное содержимое.

    const modalClose = document.getElementById('modal-close');
    // Кнопка-крестик закрытия модалки.

    let allOrders = [];
    // Массив заказов с сервера. Заполняется в loadOrders.

    let allDishes = [];
    // Массив блюд из api.json. Нужен, чтобы по id блюда в заказе найти его название.

    const loadDishes = async () => {
    // Асинхронная функция загрузки блюд из локального файла api.json.

        try {
            const response = await fetch('api.json');
            // Запрос к файлу api.json (относительный путь — рядом с history.html).

            allDishes = await response.json();
            // Парсим ответ как JSON и сохраняем в allDishes.

        } catch (e) {
            console.warn('Не удалось загрузить блюда из api.json');
            // Если файл не найден/битый — предупреждение в консоль.
            // Скрипт продолжит работу, но названия блюд могут не отобразиться.
        }
    };

    const loadOrders = async () => {
    // Асинхронная загрузка заказов с сервера.

        ordersList.innerHTML = '<p class="loading">Загрузка заказов...</p>';
        // Показываем заглушку «Загрузка...», пока идёт запрос.

        try {
            const response = await fetch(`${BASE_URL}/orders?api_key=${API_KEY}`);
            // GET-запрос к /orders с ключом в query-параметре.

            if (!response.ok) {
            // Если HTTP-статус не 2xx (например, 401/500) — это ошибка.

                const err = await response.json().catch(() => ({}));
                // Пытаемся прочитать тело ошибки как JSON.
                // .catch(() => ({})) — если тело не JSON, вернём пустой объект (не упадём).

                throw new Error(err.error || `Ошибка: ${response.status}`);
                // Бросаем ошибку с текстом из сервера или со статусом.
            }

            allOrders = await response.json();
            // Парсим успешный ответ — массив заказов.

            allOrders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            // Сортируем по дате создания: новые сверху.
            // new Date(...) превращает строку в дату; разница дат — число (мс).

            renderOrders();
            // Рисуем карточки.

        } catch (error) {
            ordersList.innerHTML = `<p class="error" style="color: tomato; text-align: center; font-family: 'Dela Gothic One';">Ошибка загрузки: ${error.message}</p>`;
            // При любой ошибке (сеть, парсинг, HTTP) показываем красное сообщение.
        }
    };

    const renderOrders = () => {
    // Функция отрисовки списка заказов.

        ordersList.innerHTML = '';
        // Очищаем контейнер перед новой отрисовкой.

        if (allOrders.length === 0) {
        // Если заказов нет — показываем заглушку и выходим.

            ordersList.innerHTML = '<p class="empty-orders" style="color: #888; text-align: center; font-family: \'Dela Gothic One\';">У вас пока нет заказов.</p>';
            // Внутри одинарных кавычек экранируем \' для Dela Gothic One.

            return;
            // Дальше не идём.
        }

        allOrders.forEach((order, index) => {
        // Перебираем заказы. index — порядковый номер (для «Заказ №1», «№2»...).

            const dishesNames = [];
            // Сюда соберём названия блюд этого заказа.

            if (order.main_course_id) {
            // Если в заказе есть основное блюдо.

                const dish = allDishes.find(d => d.keyword === order.main_course_id || d.id == order.main_course_id);
                // Ищем блюдо в allDishes:
                // либо по keyword (строка), либо по id (число; == приводит типы).

                if (dish) dishesNames.push(dish.name);
                // Если нашли — добавляем название в список.
            }

            if (order.salad_id) {
            // Аналогично для салата.

                const dish = allDishes.find(d => d.keyword === order.salad_id || d.id == order.salad_id);
                if (dish) dishesNames.push(dish.name);
            }

            if (order.drink_id) {
            // Аналогично для напитка.

                const dish = allDishes.find(d => d.keyword === order.drink_id || d.id == order.drink_id);
                if (dish) dishesNames.push(dish.name);
            }

            const date = new Date(order.created_at).toLocaleString('ru-RU');
            // Дата заказа в локальном формате (ru-RU): «01.12.2026, 14:30:00».

            const deliveryTime = order.delivery_type === 'by_time' ? `Ко времени: ${order.delivery_time}` : 'Как можно скорее (с 7:00 до 23:00)';
            // Текст о доставке: если by_time — конкретное время, иначе — «как можно скорее».

            const item = document.createElement('div');
            // Создаём контейнер карточки.

            item.className = 'order-item';
            // Класс для стилей (history.css).

            item.innerHTML = `
                <div class="order-info">
                    <div class="order-header">
                        <span>Заказ №${index + 1}</span>
                    </div>
                    <div class="order-dishes">${dishesNames.join(', ') || 'Блюда не указаны'}</div>
                    <div class="order-details">${date} • ${deliveryTime}</div>
                </div>
                <div class="order-actions">
                    <button class="btn-view" data-id="${order.id}">Подробнее</button>
                    <button class="btn-edit" data-id="${order.id}">Редактировать</button>
                    <button class="btn-delete" data-id="${order.id}">Удалить</button>
                </div>
            `;
            // Внутренняя разметка карточки:
            // — шапка с номером;
            // — названия блюд (join через запятую; если пусто — заглушка);
            // — дата и доставка;
            // — три кнопки с data-id (id заказа) для обработки кликов.

            ordersList.appendChild(item);
            // Вставляем карточку в контейнер.
        });
    };

    ordersList.addEventListener('click', (e) => {
    // Делегирование событий: один обработчик на весь список,
    // а не на каждую кнопку (карточки создаются динамически).

        const btn = e.target.closest('button');
        // Ищем ближайшую кнопку-предка от места клика.
        // Если кликнули не по кнопке — btn будет null.

        if (!btn) return;
        // Клик не по кнопке — игнорируем.

        const orderId = btn.dataset.id;
        // Берём data-id из нажатой кнопки.

        const order = allOrders.find(o => o.id == orderId);
        // Находим объект заказа по id (== приводит типы: строка из data-id vs число из API).

        if (!order) return;
        // Заказ не найден — выходим.

        if (btn.classList.contains('btn-view')) showDetails(order);
        // Если кнопка «Подробнее» — показываем детали.

        if (btn.classList.contains('btn-edit')) showEditForm(order);
        // Если «Редактировать» — форма редактирования.

        if (btn.classList.contains('btn-delete')) showDeleteConfirm(order);
        // Если «Удалить» — подтверждение удаления.
    });

    const closeModal = () => {
    // Закрытие модалки.

        modalOverlay.classList.add('hidden');
        // Добавляем класс hidden → display: none (см. history.css).

        modalBody.innerHTML = '';
        // Очищаем содержимое, чтобы следующее открытие не показывало старое.
    };

    modalClose.addEventListener('click', closeModal);
    // Клик по крестику — закрыть.

    modalOverlay.addEventListener('click', (e) => {
    // Клик по оверлею.

        if (e.target === modalOverlay) closeModal();
        // Закрываем, только если кликнули именно по фону (не по окну внутри).
    });

    const showDetails = (order) => {
    // Показ деталей заказа в модалке.

        const date = new Date(order.created_at).toLocaleString('ru-RU');
        // Дата в читаемом виде.

        modalBody.innerHTML = `
            <h3>Детали заказа</h3>
            <p><strong>Дата:</strong> ${date}</p>
            <p><strong>Имя:</strong> ${order.full_name}</p>
            <p><strong>Телефон:</strong> ${order.phone}</p>
            <p><strong>Email:</strong> ${order.email}</p>
            <p><strong>Адрес:</strong> ${order.delivery_address}</p>
            <p><strong>Время:</strong> ${order.delivery_type === 'by_time' ? order.delivery_time : 'Как можно скорее'}</p>
            <p><strong>Комментарий:</strong> ${order.comment || 'Нет'}</p>
            <div class="modal-buttons">
                <button class="btn-save" onclick="document.getElementById('modal-close').click()">Ок</button>
            </div>
        `;
        // Разметка деталей. Кнопка «Ок» программно кликает по крестику — закрывает модалку.

        modalOverlay.classList.remove('hidden');
        // Показываем модалку.
    };

    const showEditForm = (order) => {
    // Форма редактирования заказа.

        modalBody.innerHTML = `
            <h3>Редактировать заказ</h3>
            <form id="edit-form" class="modal-form">
                <div class="form-group">
                    <label>Имя *</label>
                    <input type="text" name="full_name" value="${order.full_name}" required>
                </div>
                <div class="form-group">
                    <label>Email *</label>
                    <input type="email" name="email" value="${order.email}" required>
                </div>
                <div class="form-group">
                    <label>Телефон *</label>
                    <input type="tel" name="phone" value="${order.phone}" required>
                </div>
                <div class="form-group">
                    <label>Адрес *</label>
                    <input type="text" name="delivery_address" value="${order.delivery_address}" required>
                </div>
                <div class="form-group">
                    <label>Тип доставки</label>
                    <select name="delivery_type">
                        <option value="now" ${order.delivery_type === 'now' ? 'selected' : ''}>Как можно скорее</option>
                        <option value="by_time" ${order.delivery_type === 'by_time' ? 'selected' : ''}>Ко времени</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Время</label>
                    <input type="time" name="delivery_time" value="${order.delivery_time || ''}">
                </div>
                <div class="form-group">
                    <label>Комментарий</label>
                    <textarea name="comment" rows="3">${order.comment || ''}</textarea>
                </div>
                <div class="modal-buttons">
                    <button type="submit" class="btn-save">Сохранить</button>
                    <button type="button" class="btn-cancel" onclick="document.getElementById('modal-close').click()">Отмена</button>
                </div>
            </form>
        `;
        // Поля с текущими значениями заказа. required — обязательные.
        // В select тернарник ставит selected на нужный вариант.
        // У «Отмена» type="button", чтобы форма не отправлялась.

        modalOverlay.classList.remove('hidden');
        // Показываем модалку.

        document.getElementById('edit-form').addEventListener('submit', async (e) => {
        // Обработчик отправки формы. Форма создана динамически — вешаем обработчик после вставки.

            e.preventDefault();
            // Отменяем стандартную отправку формы (перезагрузку страницы).

            const formData = new FormData(e.target);
            // Собираем данные формы.

            const data = Object.fromEntries(formData.entries());
            // Превращаем в обычный объект { full_name: ..., email: ... }.

            try {
                const response = await fetch(`${BASE_URL}/orders/${order.id}?api_key=${API_KEY}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                // PUT-запрос: обновляем заказ. Тело — JSON с новыми данными.

                if (!response.ok) {
                // Если статус не 2xx — ошибка.

                    const err = await response.json().catch(() => ({}));
                    throw new Error(err.error || 'Ошибка сервера');
                }

                alert('Заказ изменён!');
                // Успех — сообщение.

                closeModal();
                // Закрываем модалку.

                loadOrders();
                // Перезагружаем список, чтобы отобразить изменения.

            } catch (error) {
                alert('Ошибка при изменении: ' + error.message);
                // Ошибка — сообщение пользователю.
            }
        });
    };

    const showDeleteConfirm = (order) => {
    // Подтверждение удаления.

        modalBody.innerHTML = `
            <h3>Удалить заказ?</h3>
            <p>Вы уверены, что хотите удалить этот заказ?</p>
            <div class="modal-buttons">
                <button class="btn-yes" id="confirm-delete">Да</button>
                <button class="btn-cancel" onclick="document.getElementById('modal-close').click()">Отмена</button>
            </div>
        `;
        // Простая разметка: вопрос + «Да» + «Отмена».

        modalOverlay.classList.remove('hidden');
        // Показываем модалку.

        document.getElementById('confirm-delete').addEventListener('click', async () => {
        // Обработчик кнопки «Да».

            try {
                const response = await fetch(`${BASE_URL}/orders/${order.id}?api_key=${API_KEY}`, {
                    method: 'DELETE'
                });
                // DELETE-запрос: удаляем заказ по id.

                if (!response.ok) {
                    const err = await response.json().catch(() => ({}));
                    throw new Error(err.error || 'Ошибка сервера');
                }

                alert('Заказ удалён!');
                // Успех.

                closeModal();
                loadOrders();
                // Закрываем и перезагружаем список.

            } catch (error) {
                alert('Ошибка при удалении: ' + error.message);
                // Ошибка — сообщение.
            }
        });
    };

    loadDishes().then(loadOrders);
    // Старт: сначала загружаем блюда, затем (после завершения) — заказы.
    // .then гарантирует порядок: к моменту отрисовки allDishes уже заполнен.
});
