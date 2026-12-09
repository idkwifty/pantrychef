# Правила для AI-агентов (Claude Code, Codex и др.)

## UI-работа в этом репозитории

Перед любой правкой интерфейса (экраны в `app/`, компоненты в `src/components/`, `src/theme.ts`):

1. Прочитай `DESIGN.md`. Это спека и источник истины по визуальным решениям.
2. Применяй скилл **`.claude/skills/no-ai-design-slop`** как пассивный фильтр качества
   на каждый новый компонент, состояние или эффект (раздел «Compact Quality Gates» и «Removal Test»).
3. Если задача — новый экран или серьёзная переделка, сначала опиши его по шаблону
   **`.claude/skills/design-first-ui-prompting`** (GOAL / LAYOUT / TYPE / COLOR / COPY) и сверь с `DESIGN.md`.
4. Визуальные техники берутся из скиллов и адаптируются под React Native, как описано в `DESIGN.md`:
   - `.claude/skills/segmented-field-menu` → таббар `FieldDock`
   - `.claude/skills/moss-glass-controls` → `ActionButton`, `FeatureCard`
   Демо в этих папках сделаны под веб (CSS, three.js). Из них переносятся **приём и значения**, а не код.
5. Только запрос формального ревью без правок → `.claude/skills/audit-ai-design-slop`.

## Жёсткие правила

- В `src/theme.ts` токены только **добавляются**. Существующие значения не меняются без согласования.
- Все пользовательские строки берутся через `i18n` (`i18n/locales/*.json`, 5 языков).
- Новые зависимости ставятся через `npx expo install`, чтобы версии совпадали с SDK.
- Каждый экран проверяется в вебе на 360 и 390 px и с reduced motion до того, как работа считается готовой.

Скиллы: © Meng To, MIT License (см. `.claude/skills/LICENSE`).
