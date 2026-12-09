import { AddCircleIcon } from "@solar-icons/react-native/line-duotone/add-circle";
import { ArrowRightUpIcon } from "@solar-icons/react-native/line-duotone/arrow-right-up";
import { CalendarIcon } from "@solar-icons/react-native/line-duotone/calendar";
import { CameraIcon } from "@solar-icons/react-native/line-duotone/camera";
import { ChefHatIcon } from "@solar-icons/react-native/line-duotone/chef-hat";
import { ClockCircleIcon } from "@solar-icons/react-native/line-duotone/clock-circle";
import { CloseCircleIcon } from "@solar-icons/react-native/line-duotone/close-circle";
import { DangerCircleIcon } from "@solar-icons/react-native/line-duotone/danger-circle";
import { FireIcon } from "@solar-icons/react-native/line-duotone/fire";
import { FridgeIcon } from "@solar-icons/react-native/line-duotone/fridge";
import { SettingsIcon } from "@solar-icons/react-native/line-duotone/settings";
import { colors } from "../../theme";

// Один набор иконок на всё приложение: Solar, Line Duotone (DESIGN.md → ИКОНКИ).
// Сменить стиль = заменить "line-duotone" в путях импорта (bold-duotone, linear, broken...).
// Импорт поштучно, чтобы в бандл попадали только нужные иконки.
const ICONS = {
  fridge: FridgeIcon,
  "chef-hat": ChefHatIcon,
  calendar: CalendarIcon,
  camera: CameraIcon,
  settings: SettingsIcon,
  "add-circle": AddCircleIcon,
  "close-circle": CloseCircleIcon,
  "arrow-right-up": ArrowRightUpIcon,
  "clock-circle": ClockCircleIcon,
  fire: FireIcon,
  "danger-circle": DangerCircleIcon,
} as const;

export type IconName = keyof typeof ICONS;

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  /** Цвет второго слоя duotone. По умолчанию — тот же цвет с прозрачностью. */
  secondaryColor?: string;
  secondaryOpacity?: number;
};

/** Декоративная иконка: от скринридера скрыта, подпись даёт родительский контрол. */
export function Icon({ name, size = 22, color = colors.ink, secondaryColor, secondaryOpacity }: Props) {
  const Component = ICONS[name];
  return (
    <Component
      size={size}
      color={color}
      secondaryColor={secondaryColor}
      secondaryOpacity={secondaryOpacity}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    />
  );
}
