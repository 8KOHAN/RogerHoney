<div align="center">
  <h1>ROGER HONEY</h1>
  <p><strong>Онлайн-вітрина продуктів бджільництва</strong></p>
  <p>Каталог продукції, особисті кабінети та інструменти керування контентом в одному вебзастосунку.</p>
  <p>
    <a href="https://rogerhoney.onrender.com/"><strong>Відкрити сайт</strong></a>
    &nbsp;·&nbsp;
    <a href="https://rogerhoney.onrender.com/api/docs/#/"><strong>Документація API</strong></a>
  </p>
  <br />
  <img alt="React" src="https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="Django" src="https://img.shields.io/badge/Django-5.2-092E20?logo=django&logoColor=white" />
  <img alt="Django REST Framework" src="https://img.shields.io/badge/Django_REST_Framework-3.18-A30000?logo=django&logoColor=white" />
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql&logoColor=white" />
</div>

---

## Про проєкт

**ROGER HONEY** — вебзастосунок для представлення та керування асортиментом продуктів бджільництва. Він поєднує адаптивний React-інтерфейс із REST API на Django REST Framework та надає окремі інструменти для користувачів і адміністраторів.

Проєкт підтримує українську й англійську мови: локалізується інтерфейс, відповіді API та вміст каталогу. Товари й категорії мають окремі переклади, які можна редагувати та перевіряти через адміністративну панель.

## Можливості

### Користувацька частина

- Реєстрація, вхід і керування профілем.
- Каталог товарів із категоріями та посторінковою навігацією.
- Сторінка товару з галереєю зображень і вибором фасування.
- Автоматичне оновлення вартості залежно від обраного варіанта.
- Коментарі до товарів: створення, редагування та видалення власних коментарів.
- Форма звернення до адміністрації та перегляд контактної інформації.
- Українська й англійська локалізації.
- Адаптивне компонування для мобільних пристроїв.

### Адміністративна панель

- Створення, редагування та видалення товарів і категорій.
- Керування варіантами фасування, цінами та порядком зображень у галереї.
- Редагування перекладів товарів і категорій для активних мов каталогу.
- Керування мовами каталогу та звіт про неповні переклади.
- Модерація коментарів і керування правом користувачів коментувати.
- Перегляд звернень, зміна їхніх статусів і відповіді користувачам.
- Налаштування кількості товарів на сторінці каталогу.

## Технології

| Частина | Технології |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, React Router |
| Локалізація інтерфейсу | i18next, react-i18next |
| Backend | Python, Django 5.2, Django REST Framework |
| API-документація | drf-spectacular, OpenAPI, Swagger UI |
| База даних | PostgreSQL у розгортанні; SQLite за замовчуванням для локального запуску |
| Авторизація | Django Sessions, CSRF-захист, роль адміністратора |
| Розгортання | Render, Gunicorn, WhiteNoise |
| Тестування backend | pytest, pytest-django, pytest-cov |

## Структура проєкту

```text
ROGER-HONEY/
├── backend/
│   ├── accounts/       # Користувачі, профілі та авторизація
│   ├── api/            # API-маршрути та спільна логіка
│   ├── apiaries/       # Дані про пасіки
│   ├── catalog/        # Товари, категорії, переклади та коментарі
│   ├── complaints/     # Звернення та відповіді
│   ├── journal/        # Публікації
│   ├── localization/   # Локалізація API та повідомлень
│   ├── company_site/   # Налаштування й маршрути Django
│   └── manage.py
├── frontend/
│   ├── public/
│   └── src/
│       ├── app/        # Ініціалізація застосунку та маршрути
│       ├── entities/   # Моделі й API окремих сутностей
│       ├── features/   # Функціональні модулі
│       ├── pages/      # Сторінки застосунку
│       ├── shared/     # Спільні компоненти та утиліти
│       └── widgets/    # Великі частини інтерфейсу
└── render.yaml         # Конфігурація розгортання
```

## Локальний запуск

### 1. Backend

Потрібен Python 3.12 або сумісна версія в межах залежностей проєкту.

```bash
cd backend
python -m venv .venv
```

Активуйте віртуальне середовище:

```powershell
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
```

```bash
# Linux / macOS
source .venv/bin/activate
```

Встановіть залежності:

```bash
python -m pip install -r requirements.txt
```

Створіть секретний ключ Django:

```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Створіть файл `.env` у каталозі `backend` і додайте до нього ключ, який згенерували:

```dotenv
SECRET_KEY=вставте_згенерований_ключ
DJANGO_DEBUG=True
```

Без `DATABASE_URL` проєкт використовує локальну SQLite-базу. Для PostgreSQL можна додати `DATABASE_URL` у цей самий `.env`.

Застосуйте міграції та за потреби створіть адміністративний обліковий запис:

```bash
python manage.py migrate
python manage.py createsuperuser
```

Після цього запустіть сервер:

```bash
python manage.py runserver 127.0.0.1:8000
```

### 2. Frontend

Відкрийте другий термінал:

```bash
cd frontend
npm install
npm run dev
```

Відкрийте адресу, яку покаже Vite, за замовчуванням: **http://127.0.0.1:5173**. Налаштований Vite proxy автоматично передає запити `/api`, `/health` і `/media` на Django-сервер `http://127.0.0.1:8000`.

### 3. Перевірки

Backend-тести:

```bash
cd backend
pytest
```

Перевірка типів і production-збірка frontend:

```bash
cd frontend
npm run typecheck
npm run build
```

## API

REST API задокументований через OpenAPI та Swagger UI. У документації доступні схеми запитів і відповідей, параметри та операції для основних ресурсів:

- **Авторизація та профіль:** `/api/auth/`
- **Товари й коментарі:** `/api/products/`, `/api/comments/`
- **Категорії:** `/api/categories/`
- **Мови й налаштування каталогу:** `/api/catalog-languages/`, `/api/catalog-settings/`
- **Перевірка повноти перекладів:** `/api/catalog-translation-audit/`
- **Звернення:** `/api/complaints/`
- **Пасіки й публікації:** `/api/apiaries/`, `/api/news/`

Для запитів, що змінюють дані, використовується сесійна авторизація Django та CSRF-токен. Мову відповіді API можна передати через заголовок `X-Language` (`uk` або `en`).

<div align="center">
  <a href="https://rogerhoney.onrender.com/api/docs/#/"><strong>Перейти до інтерактивної документації API →</strong></a>
</div>

## Скріншоти

### Головна сторінка

<img width="100%" alt="Головна" src="https://github.com/user-attachments/assets/31cec0a6-7d31-4917-89d9-3fcba9f20b49" />

### Про нас

<img width="100%" alt="Про нас" src="https://github.com/user-attachments/assets/fcb9b00d-7bb7-44c3-a60a-a9bc64a6bd13" />

### Каталог продукції

<img width="100%" alt="Каталог" src="https://github.com/user-attachments/assets/9b5467de-c50e-4d8d-80b0-91bec1c71db2" />

### Сторінка товару

<img width="100%" alt="Сторінка товару" src="https://github.com/user-attachments/assets/85b8d26a-51f0-4478-b357-69e4a9549ccc" />

### Детальний опис товару

<img width="100%" alt="Опис товару" src="https://github.com/user-attachments/assets/910f225f-e648-459d-ba46-757355f71672" />

### Коментарі до товару

<img width="100%" alt="Коментарі" src="https://github.com/user-attachments/assets/8db54e38-9cfc-441a-882b-9daea004face" />

### Контакти

<img width="100%" alt="Контакти" src="https://github.com/user-attachments/assets/ae97bff5-3a5c-4a6d-8e76-aaa571473afa" />

### Форма звернення

<img width="100%" alt="Форма звернення" src="https://github.com/user-attachments/assets/2d102926-9219-4eb2-8bfe-3b7b261ccca6" />

### Мобільна версія каталогу

<p align="center">
  <img width="360" alt="Продукція на телефоні" src="https://github.com/user-attachments/assets/ba3e1a41-eb2a-44fe-972e-af50d183e5b6" />
</p>

---

<div align="center">
  <strong>ROGER HONEY</strong><br />
  Продукти бджільництва з турботою про якість.
</div>
