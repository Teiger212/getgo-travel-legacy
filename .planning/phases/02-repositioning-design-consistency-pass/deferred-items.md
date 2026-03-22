# Deferred Items — Phase 02 Repositioning

## zh.json tours.day suffix fix

**Discovered in:** Plan 02-01, Task 2
**Issue:** `zh.json` `tours.day = "第"` is missing the "天" (day) suffix. Correct Chinese for "Day N" is "第N天" not "第 N".
**Why deferred:** The component `src/app/[locale]/(site)/tours/[slug]/page.tsx:227` uses `{t("day")} {day.dayNumber}` — string concatenation pattern. Adding `"第{number}天"` would display literal `{number}` text. The fix requires:
1. Changing the component to use `t("day", {number: day.dayNumber})`
2. Updating ALL 5 locale files to parameterized format: `"Day {number}"`, `"Ngày {number}"`, `"第{number}天"`, `"일{number}차"`, `"{number}日目"`
**Suggested plan:** Include in Plan 02-02 or 02-03 (i18n component fix scope)
