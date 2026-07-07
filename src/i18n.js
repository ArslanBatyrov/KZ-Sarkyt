// Single place for all UI strings. To add Kazakh: fill the `kk` dictionary
// with the same keys and switch LANG (or wire it to a user toggle).
export const LANG = 'ru'

const ru = {
  'app.name': 'sarqyt',
  'app.tagline': 'любимая еда в конце дня — по очень приятной цене',
  'demo.badge': 'Демо-режим: данные хранятся в этом браузере',
  'nav.feed': 'Витрина',
  'nav.orders': 'Заказы',
  'nav.partner': 'Заведениям',

  'home.title': 'Сегодня в Актау',
  'home.subtitle': 'Сюрприз-боксы с едой за треть цены — забирайте к закрытию',
  'home.empty.title': 'Пока ничего нет',
  'home.empty.text': 'Загляните ближе к вечеру — заведения выставляют боксы к закрытию.',
  'home.left': 'Осталось: {n}',
  'home.soldout': 'Разобрали',
  'home.map': 'Карта',
  'home.list': 'Список',
  'map.km': 'км',
  'bag.pickup': 'Забрать {start}–{end}',
  'bag.value': 'Продукты на ≈{sum} ₸',
  'bag.save': '-{pct}%',

  'theme.dark': 'Тёмная тема',
  'theme.light': 'Светлая тема',

  'filter.all': 'Все',
  'filter.fav': 'Избранное',
  'filter.coffee': 'Кофе',
  'filter.bakery': 'Выпечка',
  'filter.fastfood': 'Фастфуд',
  'filter.cafe': 'Кафе',
  'filter.restaurant': 'Рестораны',
  'sort.time': 'По времени',
  'sort.price': 'По цене',
  'sort.distance': 'По расстоянию',
  'home.filterEmpty': 'По этому фильтру сегодня ничего нет — попробуйте другой.',
  'fav.add': 'В избранное',
  'fav.remove': 'Убрать из избранного',

  'route.min': '{n} мин',
  'route.build': 'Маршрут',
  'route.clear': 'Убрать маршрут',
  'route.showTimes': 'Показать время в пути',
  'detail.getThere': 'Как добраться',
  'mode.walk': 'Пешком',
  'mode.bike': 'Вело',
  'mode.car': 'Авто',
  'mode.bus': 'Автобус',

  'detail.back': 'Назад',
  'detail.about': 'Что внутри',
  'detail.defaultDescription':
    'Сюрприз-бокс с едой из меню заведения. Точный состав зависит от того, что осталось к концу дня, — в этом и сюрприз!',
  'detail.surpriseNote':
    '🎁 Это сюрприз-бокс: точный состав зависит от остатков дня, но ценность продуктов всегда заметно выше цены.',
  'detail.address': 'Адрес',
  'detail.map': 'Открыть на карте',
  'detail.pickup': 'Окно самовывоза',
  'detail.today': 'сегодня',
  'detail.phone.label': 'Ваш телефон',
  'detail.phone.help': 'По нему заведение найдёт вашу бронь',
  'detail.reserve': 'Забронировать за {price} ₸',
  'detail.reserving': 'Бронируем…',
  'detail.payNote': 'Оплата при получении — наличными или переводом Kaspi. Онлайн-оплата появится позже.',
  'detail.soldout': 'Всё разобрали 😔',
  'detail.expired': 'Окно самовывоза уже закончилось',
  'detail.phoneInvalid': 'Введите номер в формате +7 7XX XXX XX XX',
  'detail.success.title': 'Бокс забронирован!',
  'detail.success.text': 'Назовите код или покажите этот экран на кассе в окно самовывоза.',
  'detail.success.code': 'Код получения',
  'detail.success.toOrders': 'К моим заказам',
  'detail.error.soldout': 'Увы, последний бокс только что забрали',
  'detail.notFound': 'Этот бокс больше не доступен',

  'orders.title': 'Мои заказы',
  'orders.phone.label': 'Телефон, на который бронировали',
  'orders.phone.button': 'Показать заказы',
  'orders.empty': 'Заказов пока нет. Забронируйте первый бокс на витрине!',
  'orders.status.reserved': 'Забронирован',
  'orders.status.picked_up': 'Получен',
  'orders.status.no_show': 'Не забрали',
  'orders.changePhone': 'Другой номер',

  'login.title': 'Вход для заведений',
  'login.subtitle': 'Кабинет партнёра sarqyt',
  'login.email': 'Email',
  'login.password': 'Пароль',
  'login.submit': 'Войти',
  'login.loading': 'Входим…',
  'login.error': 'Неверный email или пароль',
  'login.demoHint': 'Демо-доступ: {email} / {password}',
  'login.toCustomer': '← К витрине для покупателей',

  'dash.title': 'Кабинет заведения',
  'dash.logout': 'Выйти',
  'dash.addBag': 'Выставить бокс на сегодня',
  'dash.qty': 'Количество боксов',
  'dash.price': 'Цена, ₸',
  'dash.windowStart': 'Забор с',
  'dash.windowEnd': 'Забор до',
  'dash.description': 'Описание (необязательно)',
  'dash.descriptionPlaceholder': 'Например: выпечка и пара горячих блюд',
  'dash.photo': 'Ссылка на фото (необязательно)',
  'dash.submit': 'Опубликовать',
  'dash.submitting': 'Публикуем…',
  'dash.added': 'Бокс опубликован ✅',
  'dash.today': 'Сегодняшние боксы',
  'dash.noneToday': 'Сегодня боксов ещё нет — добавьте первый слева.',
  'dash.reservedOf': 'Забронировано {reserved} из {total}',
  'dash.redeem.title': 'Выдача заказа',
  'dash.redeem.hint': 'Клиент показывает код на экране — введите его и отметьте выдачу.',
  'dash.redeem.placeholder': 'Код, например A7K2MP',
  'dash.redeem.submit': 'Отметить выданным',
  'dash.redeem.ok': 'Код {code}: выдано 🙌',
  'dash.redeem.notFound': 'Код не найден среди активных броней',
  'dash.reservations': 'Брони за сегодня',
  'dash.noReservations': 'Пока нет броней — они появятся здесь сразу после оформления.',
  'dash.markPickedUp': 'Выдать',
  'dash.history': 'История и итоги',
  'dash.stat.sold': 'Боксов продано',
  'dash.stat.pickedUp': 'Выдано',
  'dash.stat.revenue': 'Выручка, ₸',
  'dash.past.date': 'Дата',
  'dash.past.sold': 'Продано',
  'dash.past.price': 'Цена, ₸',
  'dash.past.pickedUp': 'Выдано',
  'dash.past.empty': 'Прошлых листингов пока нет.',

  'common.loading': 'Загрузка…',
  'errors.generic': 'Что-то пошло не так. Попробуйте ещё раз.',
  'form.timeInvalid': 'Время окончания должно быть позже начала',
}

// Kazakh translation goes here with the same keys, e.g.:
// const kk = { 'app.name': 'ФудСейв Ақтау', ... }
const kk = {}

const dicts = { ru, kk }

export function t(key, vars) {
  let s = dicts[LANG]?.[key] ?? ru[key] ?? key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  }
  return s
}
