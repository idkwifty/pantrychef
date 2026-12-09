/**
 * Палитра «шалфейная кухня»: светлые шалфейные фасады, тёплая светлая стена,
 * фарфоровая мойка, светлое дерево столешницы, оливковый — для главного действия.
 * Контрасты проверены по WCAG: текст ≥ 4.5:1, иконки и крупные элементы ≥ 3:1.
 */
export const colors = {
  // поверхности
  bg: "#F4F1EA", // тёплая светлая стена — фон экрана
  bgAlt: "#E9E6DC", // вторичные подложки, disabled
  cream: "#FBFAF6", // фарфор — поля ввода, светлые карточки
  line: "#D8D6CA", // обводки и разделители
  // чернила
  ink: "#23281F", // основной текст (13.4:1)
  muted: "#666B5E", // вторичный текст (4.9:1 на bg)
  // зелень
  olive: "#4E5D44", // оливковый — главный тёмный цвет: акценты, ссылки, выбранные состояния (6.3:1)
  sage: "#B7C3AA", // шалфей — материал навигационного дока
  sageLight: "#E3E8DA", // светлый шалфей — подложки выбранных вариантов
  // дерево — тёплый акцент
  oak: "#EADBC4", // светлый дуб — продукты в холодильнике
  wood: "#6B4A26", // текст на дубе (5.9:1)
  countertop: "#C5A476", // столешница — второй слой иконки выбранной вкладки, бегущий обод
  // сигналы
  terracotta: "#A8532F", // удаление, «не хватает», ошибки (4.7:1)
  danger: "#B42318",
  white: "#FFFFFF",
};

export const space = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
};

/**
 * Материалы. Док — светлый шалфей (фасады), главное действие — оливковый.
 * На экране максимум два «материальных» элемента: док и одно главное действие.
 */
export const material = {
  dock: {
    top: "#C2CDB6",
    bottom: "#B0BCA2",
    rim: "rgba(251,250,246,0.6)",
    highlight: "rgba(251,250,246,0.7)",
    shadow: "rgba(40,50,34,0.14)",
    plate: "#FBFAF6",
    ink: "#4E5D44", // невыбранные иконки (3.8:1 на шалфее)
    inkActive: "#23281F",
    segment: "rgba(251,250,246,0.16)",
    segmentPressed: "rgba(251,250,246,0.4)",
  },
  action: {
    top: "#5E6F53",
    bottom: "#4E5D44",
    rimRest: "#435139",
    highlight: "rgba(255,255,245,0.18)",
    shadow: "rgba(40,50,34,0.2)",
    ink: "#FBFAF6", // 5.2:1 на верхнем тоне
    inkSoft: "rgba(251,250,246,0.82)",
    well: "#E3E8DA",
    glow: "#C5A476",
    glowLight: "#EFE2C8",
  },
  focus: "#4E5D44",
};

/** Типографические роли (системный шрифт). */
export const type = {
  display: { fontSize: 30, lineHeight: 34, fontWeight: "700", letterSpacing: -0.6 },
  title: { fontSize: 20, lineHeight: 26, fontWeight: "600", letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 23, fontWeight: "400" },
  label: { fontSize: 14, lineHeight: 18, fontWeight: "600" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500", letterSpacing: 0.2 },
} as const;

/** Длительности анимаций, мс. */
export const motion = {
  pressIn: 85,
  pressOut: 180,
  select: 220,
  rimLap: 2400,
  appear: 160,
};
