import Svg, { Circle, G, Path, Rect } from "react-native-svg";

type Props = {
  size?: number;
  /** Подпись для скринридера. Пустая строка — логотип декоративный (рядом есть название). */
  label?: string;
};

/**
 * Знак PantryChef: повар в поварском колпаке на оранжевом круге.
 * Цвета взяты из палитры сайта; тот же рисунок — в assets/icon.png и на сайте.
 */
export function Logo({ size = 64, label = "PantryChef" }: Props) {
  const decorative = label === "";
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      accessible={!decorative}
      accessibilityLabel={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
    >
      <Circle cx={24} cy={24} r={24} fill="#E08949" />
      <G fill="#FFF8E9">
        <Circle cx={16.5} cy={17.5} r={6.5} />
        <Circle cx={24} cy={13} r={8} />
        <Circle cx={31.5} cy={17.5} r={6.5} />
        <Rect x={14} y={18} width={20} height={9.5} rx={1.5} />
      </G>
      <Rect x={14} y={25.5} width={20} height={3.6} rx={1.2} fill="#6E6330" />
      <Circle cx={19.6} cy={32.2} r={1.5} fill="#3A3320" />
      <Circle cx={28.4} cy={32.2} r={1.5} fill="#3A3320" />
      <Path
        d="M24 37c-2.2-3.6-7.8-4.4-11.2-.8 2.4 2.9 7.4 2.9 11.2.8zm0 0c2.2-3.6 7.8-4.4 11.2-.8-2.4 2.9-7.4 2.9-11.2.8z"
        fill="#6E6330"
      />
    </Svg>
  );
}
