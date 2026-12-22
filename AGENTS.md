# АвтоСправочник — памятка для ИИ-агентов

Цель памятки: не тратить токены на чтение больших файлов. Всё ниже проверено 22.12.2026.

## Что где

| Путь | Что внутри | Читать целиком? |
|---|---|---|
| `data/data.js` | вся база: `window.AUTO_DATA = { version, updatedAt, vehicles[], dtc[] }`, ~40 тыс. строк | **нет**, только через `tools/summary.js` |
| `data/manuals-index.csv` | индекс 499 руководств (`;`-разделитель): марка, модель, страниц, текст/скан, путь к PDF, номера страниц по темам (жидкости, ТО, шины, моменты…) | нет, `grep` по марке |
| `sources/<id>.md` | выписка страниц с таблицами объёмов для записи `<id>` (текст `pdftotext -layout`) | да, они короткие |
| `tools/sources.tsv` | какие страницы какого PDF легли в `sources/` | да |
| `tools/apply-patch.js` | единственный способ менять `data.js` | — |
| `tools/summary.js` | обзор базы и вывод одной записи | — |
| `tools/extract-sources.sh` | пересобрать `sources/` из PDF | — |
| `index.html`, `assets/app.js`, `assets/style.css` | сайт (без сборки, без зависимостей) | только при правке сайта |

PDF-руководства (8,9 ГБ) лежат **вне репозитория**: `~/Cloude Code/Книги по авто/<Марка>/…`. В git их не класть: репозиторий публичный (GitHub Pages). Папка `Ремонт (За рулём)` и Autodata — платные источники, данные оттуда не копировать.

## Запись автомобиля

```text
id, make, model, years, engine, engineCode, fuel, power, transmission,
sections: {
  service: { intervals: [{item, km, months, note}], fluids: [{name, spec, volume, note}] },
  timing: {type, interval, interference, steps[], note, images[]},
  torque: [{part, value, note}], adjust: [{param, value, note}],
  electric[], parts[], faults[], labor[], notes: "строка", sources: [{title, page, note}]
}
```

Новая запись — клон `primer-shablon` (см. `newV` в примерах патчей ниже). Объёмы пишем строкой с запятой: `"4,4"`, варианты через ` / `.

## Быстрые команды

```bash
node tools/summary.js                  # все записи: id | марка модель | fl:<число объёмов> | сверено/сверить
node tools/summary.js mitsubishi       # фильтр (регулярное выражение)
node tools/summary.js --id lada-vesta  # одна запись JSON
grep '^Kia;' data/manuals-index.csv | cut -d';' -f2,4,5,7,8   # руководства марки и страницы с жидкостями
```

## Как менять data.js

1. Написать патч `patch.js`: `module.exports = (data, { get }) => { get("id").sections.service.fluids.push(...); return <сколько записей добавлено>; }`.
2. `node tools/apply-patch.js patch.js --dry`, затем без `--dry`.
   Скрипт проверяет: формат файла не меняется (та же сериализация, что у кнопки «Скачать data.js»), id уникальны, число записей = было + return, у каждой записи есть make/model/sections. Сам ставит `updatedAt`.
3. Руками `data.js` не править.

## Как искать данные в PDF (дёшево)

1. Страницы с таблицей: колонка «жидкости и объёмы» в `manuals-index.csv` (у Lada колонка модели пустая — смотрите путь к файлу). Иначе: `for p in $(seq N-60 N); do pdftotext -f $p -l $p f.pdf - | grep -q "аправочн" && echo $p; done` — таблица почти всегда в последних 5–10 % страниц.
2. Текстовый PDF: `pdftotext -layout -f P -l P f.pdf -`. Многоколоночные таблицы в простом `pdftotext` перемешиваются — всегда `-layout`.
3. Если ячейка объединена на несколько строк (например «6,0 л» на два мотора) — отрисовать только эту страницу: `pdftoppm -r 80 -png -f P -l P f.pdf out` и посмотреть картинку. Для мелкого шрифта — кроп `-x -y -W -H` при `-r 160`.
4. Скан без текста: сначала `pdftoppm -r 150 -gray` + `tesseract -l rus+eng` только по последним ~15 страницам, чтобы найти страницу; значения читать по картинке, OCR цифр ненадёжен.
5. Одинаковые редакции (Pajero 2013–2016, Pajero Sport 2016–2018 и т. п.) сравнивать по набору чисел `grep -oE "[0-9]+,[0-9]+ л"` и читать одну.
6. Картинки и OCR класть во временную папку, не в репозиторий.

## Пометки в записях

- В `sources[].title` пишем `(сверено по PDF ДД.ММ.ГГГГ)`, если значения проверены по `-layout` или картинке. `tools/summary.js` показывает такие записи как «сверено».
- Если значение не удалось однозначно привязать к мотору/КПП, пишем это в `note`, а не угадываем.

## Известные проблемы источников

- `Subaru/Subaru Полное руководство Forester 2021.pdf` — на деле руководство XV (код A1410GE). Запись `subaru-forester-2021` содержит данные XV.
- Renault (Logan/Sandero, Duster, Koleos, Fluence, Stepway): таблиц объёмов в руководствах нет.
- JAC T9: таблицы объёмов нет (есть только углы установки колёс). JAC T8 Pro: в разделе «Технические параметры» (стр. 235–253) объёмов нет.
- Сканы без текстового слоя: см. колонку «распознавание» в `manuals-index.csv`.

## Git

Пуш только `git push origin main` (форк `zhandarov9694-arch/avtospravochnik`), без force. Сайт форка: https://zhandarov9694-arch.github.io/avtospravochnik/ (обновляется через 1–2 мин после пуша). `zhankeys.github.io` — оригинал, там только шаблон.
