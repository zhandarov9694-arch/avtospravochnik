# Кабинет на своём сервере (Postgres)

Один сервер в Казахстане на любое число автосервисов: база, кабинеты, HTTPS и ежедневная копия. У каждого сервиса свои клиенты, наряды, сотрудники и нумерация; чужих данных он не видит. Без этого сервера кабинет на GitHub Pages работает как раньше и хранит данные в браузере.

## Что нужно

- Виртуальный сервер (VPS) в Казахстане с Linux, Docker и Docker Compose 2.23.1 или новее (`docker compose version`). Готовый «управляемый Postgres» отдельно не нужен.
- Домен или поддомен, который указывает на адрес сервера. Открытые порты 80 и 443.

## Установка

```bash
git clone https://github.com/zhandarov9694-arch/avtospravochnik.git
cd avtospravochnik/server
cp .env.example .env    # заполнить DOMAIN и DB_PASSWORD
docker compose up -d --build
docker compose exec app node user.js ivan "Автосервис на Абая"    # логин руководителя и название; пароль вводится с клавиатуры
```

Открыть `https://<домен>/cabinet.html` и войти.

## Автосервисы и роли

Новый автосервис заводит владелец сервера той же командой `node user.js <логин> "Название"`. Без названия она меняет пароль руководителю. Логины общие на весь сервер: занятый в другом сервисе не подойдёт. Самостоятельной регистрации нет.

| Роль | Что доступно |
|---|---|
| Руководитель | весь кабинет своего сервиса, сотрудники, журнал, автосправочник |
| Мастер | свои заказ-наряды: статус, работы, запчасти; автосправочник |
| Наблюдатель | только автосправочник |

Мастеров и наблюдателей руководитель добавляет сам: «Данные» → «Сотрудники и роли». Без входа справочник на этом сервере не открывается (копия на GitHub Pages остаётся открытой).

## Перенос данных из браузера

1. В старом кабинете: «Данные» → «Скачать JSON».
2. В новом: «Данные» → «Загрузить из файла». Работает, только пока кабинет этого сервиса пустой.
3. Сверить число клиентов и нарядов, дальше работать только в новом. В старом браузере копия остаётся.

## Обновление

```bash
git pull && docker compose up -d --build
```

## Копии

В одной копии данные **всех** автосервисов: вернуть к ней один сервис отдельно нельзя. Лежат в `server/backups`, создаются при запуске и раз в сутки. Старые не удаляются: следите за местом. Копия на том же сервере не спасёт от его потери, поэтому регулярно забирайте файлы на другой носитель **в Казахстане**: внутри данные клиентов.

На новом сервере сначала запустите `docker compose up -d`: программа создаст роль базы `sto_cabinet`, без неё копия не восстановится.

Проверить копию, не трогая рабочую базу:

```bash
docker compose exec backup createdb -h db -U sto sto_restore
docker compose exec backup pg_restore -h db -U sto -d sto_restore --exit-on-error /backups/<файл>.dump
docker compose exec db psql -U sto -d sto_restore -c "select count(*) from orders"
```

Вернуть рабочую базу к копии. Всё, что внесли после неё, пропадёт:

```bash
docker compose stop app
docker compose exec backup pg_restore -h db -U sto -d sto --clean --if-exists --single-transaction /backups/<файл>.dump
docker compose start app
```

## Разработка

```bash
docker run -d --name sto-cabinet-dev -e POSTGRES_HOST_AUTH_METHOD=trust -p 127.0.0.1:5439:5432 postgres:17-alpine
npm install && npm test
docker exec sto-cabinet-dev createdb -U postgres sto_dev
DATABASE_URL=postgres://postgres@127.0.0.1:5439/sto_dev npm start    # http://localhost:8790/cabinet.html
```

Тесты каждый раз пересоздают базу `sto_test`.
