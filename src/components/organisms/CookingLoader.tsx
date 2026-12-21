import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { colors, type } from "../../theme";

/**
 * Анимация ожидания AI: нож режет морковку на доске (цикл), а когда ответ готов —
 * нож смахивает нарезку в кастрюлю, из кастрюли идёт пар (финал), затем onFinished.
 *
 * Цикл крутится, пока done=false. Каждый круг полный: морковь дорезается целиком,
 * нарезка уходит в кастрюлю, и, если ответа ещё нет, на доску кладётся новая морковка.
 * Когда done=true, текущая морковь дорезается в быстром темпе (≤1.6 с), затем финал.
 * При включённом «уменьшении движения» — статичная картинка без анимации.
 */

type Props = {
  /** true — ответ получен, играем финал */
  done: boolean;
  /** вызывается после финала (≈0.9 с) — можно показывать результат */
  onFinished?: () => void;
  label?: string;
  doneLabel?: string;
};

const W = 320;
const H = 150;
// Геометрия сцены
const BOARD = { x: 6, y: 52, w: 226, h: 70 };
// морковь по центру доски по вертикали: 52 + 70/2 − 30/2 = 72
const CARROT = { x: 26, y: 72, h: 30, len: 150 };
const SLICE_W = 13;
const MAX_SLICES = 8;
const PILE = { x: 168, y: 66 };
const POT = { x: 236, y: 52, w: 80, h: 84 };
// пока кастрюли нет, сцена сдвинута вправо, чтобы доска стояла по центру
const STAGE_SHIFT = 42;
const CHOP_MS = 560;

export function CookingLoader({ done, onFinished, label: labelProp, doneLabel: doneLabelProp }: Props) {
  const { t } = useTranslation();
  const label = labelProp ?? t("loader.chopping");
  const doneLabel = doneLabelProp ?? t("loader.ready");
  const reduce = useReducedMotion();
  const [slices, setSlices] = useState(0);
  const [phase, setPhase] = useState<"chop" | "sweep" | "finished">("chop");
  const [round, setRound] = useState(0); // новая морковка — новый раунд

  const knifeY = useSharedValue(-34);
  const knifeX = useSharedValue(0);
  const knifeTilt = useSharedValue(0);
  const carrotLen = useSharedValue(CARROT.len);
  const pileX = useSharedValue(0);
  const pileY = useSharedValue(0);
  const pileOpacity = useSharedValue(1);
  const pileScale = useSharedValue(1);
  const steam = useSharedValue(0);
  const potHop = useSharedValue(0);
  const potIn = useSharedValue(0); // кастрюля появляется только на смахивании
  const knifeOut = useSharedValue(0); // нож уходит после финала
  const carrotIn = useSharedValue(0);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slicesRef = useRef(0);
  const doneRef = useRef(done);
  doneRef.current = done;

  // Точка реза = правый конец морковки
  const cutX = (n: number) => CARROT.x + CARROT.len - n * SLICE_W;

  function clear() {
    if (timer.current) clearTimeout(timer.current);
  }

  function sweep(final: boolean) {
    setPhase("sweep");
    // нож ложится плашмя слева от горки и толкает её вправо, в кастрюлю
    const startX = PILE.x - 40 - (cutX(0) - 18);
    potIn.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) });
    knifeTilt.value = withTiming(1, { duration: 160 });
    knifeY.value = withTiming(-6, { duration: 160 });
    knifeX.value = withSequence(
      withTiming(startX, { duration: 160 }),
      withTiming(startX + 92, { duration: 380, easing: Easing.in(Easing.quad) }),
    );
    pileX.value = withDelay(160, withTiming(84, { duration: 380, easing: Easing.in(Easing.quad) }));
    pileY.value = withDelay(460, withTiming(14, { duration: 160, easing: Easing.in(Easing.quad) }));
    pileScale.value = withDelay(460, withTiming(0.55, { duration: 160 }));
    pileOpacity.value = withDelay(520, withTiming(0, { duration: 120 }));
    potHop.value = withDelay(600, withSequence(withTiming(-5, { duration: 90 }), withTiming(0, { duration: 140 })));
    steam.value = withDelay(600, withTiming(1, { duration: 1000, easing: Easing.out(Easing.quad) }));
    if (final) knifeOut.value = withDelay(560, withTiming(1, { duration: 320, easing: Easing.in(Easing.quad) }));

    timer.current = setTimeout(() => {
      if (final || doneRef.current) {
        setPhase("finished");
        onFinished?.();
        return;
      }
      // новая морковка, следующий раунд
      slicesRef.current = 0;
      setSlices(0);
      setRound((r) => r + 1);
      setPhase("chop");
    }, final ? 1250 : 900);
  }

  function chop() {
    const finishing = doneRef.current;
    // Круг всегда полный: морковь дорезается до конца и только потом смахивается.
    // Если ответ уже пришёл — дорезаем быстрее, чтобы не задерживать результат.
    if (slicesRef.current >= MAX_SLICES) {
      sweep(finishing);
      return;
    }
    const up = finishing ? 90 : 200;
    const down = finishing ? 70 : 110;
    const cycle = finishing ? 200 : CHOP_MS;
    const n = slicesRef.current;
    knifeX.value = withTiming(cutX(n + 1) - cutX(0), { duration: 120 });
    knifeY.value = withSequence(
      withTiming(-34, { duration: up, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: down, easing: Easing.in(Easing.cubic) }),
    );
    timer.current = setTimeout(() => {
      slicesRef.current = n + 1;
      setSlices(n + 1);
      carrotLen.value = withTiming(CARROT.len - (n + 1) * SLICE_W, { duration: 60 });
      timer.current = setTimeout(chop, cycle - up - down);
    }, up + down);
  }

  // Запуск раунда: морковка въезжает, сбрасываем горку и нож
  useEffect(() => {
    if (reduce) return;
    clear();
    carrotLen.value = CARROT.len;
    pileX.value = 0;
    pileY.value = 0;
    pileOpacity.value = 1;
    pileScale.value = 1;
    steam.value = 0;
    knifeOut.value = 0;
    potIn.value = round === 0 ? 0 : withTiming(0, { duration: 240 });
    knifeTilt.value = 0;
    knifeX.value = 0;
    knifeY.value = -34;
    carrotIn.value = round === 0 ? 1 : 0;
    carrotIn.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) });
    timer.current = setTimeout(chop, round === 0 ? 200 : 360);
    return clear;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, reduce]);

  const knifeStyle = useAnimatedStyle(() => ({
    opacity: 1 - knifeOut.value,
    transform: [
      { translateY: -60 * knifeOut.value },
      { translateX: knifeX.value },
      { translateY: knifeY.value },
      { rotate: `${-8 + knifeTilt.value * 8}deg` },
    ],
  }));
  const carrotStyle = useAnimatedStyle(() => ({
    width: carrotLen.value,
    transform: [{ translateX: (1 - carrotIn.value) * -70 }],
    opacity: carrotIn.value,
  }));
  const pileStyle = useAnimatedStyle(() => ({
    opacity: pileOpacity.value,
    transform: [{ translateX: pileX.value }, { translateY: pileY.value }, { scale: pileScale.value }],
  }));
  const potStyle = useAnimatedStyle(() => ({
    opacity: potIn.value,
    transform: [{ translateX: 36 * (1 - potIn.value) }, { translateY: potHop.value }],
  }));
  const stageStyle = useAnimatedStyle(() => ({ transform: [{ translateX: STAGE_SHIFT * (1 - potIn.value) }] }));

  if (reduce) {
    return (
      <View style={styles.wrap} accessibilityRole="progressbar" accessibilityLabel={done ? doneLabel : label}>
        <View style={[styles.scene, { transform: [{ translateX: STAGE_SHIFT }] }]}>
          <Board />
          <View style={[styles.abs, { left: CARROT.x, top: CARROT.y }]}>
            <Carrot />
          </View>
        </View>
        <Text style={styles.label}>{done ? doneLabel : label}</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityLabel={phase === "finished" ? doneLabel : label}>
      <View style={styles.scene} pointerEvents="none">
        <Animated.View style={[StyleSheet.absoluteFill, stageStyle]}>
        <Board />

        <Animated.View style={[styles.abs, { left: CARROT.x, top: CARROT.y, height: CARROT.h, overflow: "hidden" }, carrotStyle]}>
          <Carrot />
        </Animated.View>

        {/* горка нарезки */}
        <Animated.View style={[styles.abs, { left: PILE.x, top: PILE.y, width: 70, height: 50 }, pileStyle]}>
          {Array.from({ length: slices }).map((_, i) => (
            <Slice key={`${round}-${i}`} index={i} />
          ))}
        </Animated.View>

        {/* нож: лезвие над точкой реза */}
        <Animated.View style={[styles.abs, { left: cutX(0) - 50, top: CARROT.y - 20 }, knifeStyle]}>
          <Knife />
        </Animated.View>
        </Animated.View>
        <Animated.View style={[styles.abs, { left: POT.x, top: POT.y }, potStyle]}>
          <Pot />
        </Animated.View>
        <Steam progress={steam} />

      </View>
      <Text style={styles.label}>{phase === "finished" ? doneLabel : label}</Text>
    </View>
  );
}

function Slice({ index }: { index: number }) {
  const appear = useSharedValue(0);
  useEffect(() => {
    appear.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.back(2)) });
  }, [appear]);
  // кружочки ложатся веером в 2 ряда
  const col = index % 4;
  const row = Math.floor(index / 4);
  const tx = col * 13 + row * 6;
  const ty = row * -9 + (col % 2) * 3;
  const style = useAnimatedStyle(() => ({
    opacity: appear.value,
    transform: [
      { translateX: -40 + (tx + 40) * appear.value },
      { translateY: ty - 10 * (1 - appear.value) },
      { rotate: `${(index % 3) * 12 - 10}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.abs, { left: 0, top: 10 }, style]}>
      <Svg width={22} height={22} viewBox="0 0 22 22">
        <Ellipse cx={11} cy={11} rx={8} ry={10} fill="#E07A35" />
        <Ellipse cx={11} cy={11} rx={5.2} ry={6.8} fill="#EE9A55" />
        <Ellipse cx={11} cy={11} rx={2} ry={2.8} fill="#F6B678" />
      </Svg>
    </Animated.View>
  );
}

function Board() {
  return (
    <View style={[styles.abs, { left: BOARD.x, top: BOARD.y }]}>
      <Svg width={BOARD.w} height={BOARD.h + 8} viewBox={`0 0 ${BOARD.w} ${BOARD.h + 8}`}>
        <Rect x={0} y={8} width={BOARD.w} height={BOARD.h} rx={14} fill="#C68E58" />
        <Rect x={0} y={0} width={BOARD.w} height={BOARD.h} rx={14} fill="#E7B985" />
        <G stroke="#D9A46D" strokeWidth={1.4} strokeLinecap="round" fill="none">
          <Path d="M18 16c40-4 90 4 150-2" />
          <Path d="M24 40c50 4 96-4 160 2" />
          <Path d="M14 58c30-3 70 2 110-1" />
        </G>
        <Circle cx={BOARD.w - 20} cy={BOARD.h / 2} r={7} fill="#C68E58" />
      </Svg>
    </View>
  );
}

function Carrot() {
  return (
    <Svg width={CARROT.len} height={CARROT.h} viewBox={`0 0 ${CARROT.len} ${CARROT.h}`}>
      <G fill="#6E8B4E">
        <Path d="M16 15c-8-10-14-12-16-10 4 2 8 6 12 11z" />
        <Path d="M16 15c-6-2-12 0-16 4 6 0 10-1 15-2z" />
        <Path d="M16 15c-6 4-9 9-10 13 5-3 8-7 11-11z" />
      </G>
      <Path d="M14 6c40-3 90 2 134 8 2 .4 2 1.6 0 2C104 22 54 27 14 25c-3-1-4-17 0-19z" fill="#E07A35" />
      <G stroke="#C9692A" strokeWidth={1.2} strokeLinecap="round">
        <Path d="M40 10l4 2M70 19l5-2M100 12l4 2M126 18l4-1" />
      </G>
    </Svg>
  );
}

function Knife() {
  return (
    <Svg width={130} height={46} viewBox="0 0 130 46">
      {/* лезвие: острие слева, рукоять справа */}
      <Path d="M8 30C18 14 40 8 78 8h6v26H20c-6 0-10-1-12-4z" fill="#ECE7DD" />
      <Path d="M8 30c2 3 6 4 12 4h64v3H18c-6 0-9-3-10-7z" fill="#C9C2B4" />
      <Rect x={84} y={12} width={42} height={18} rx={8} fill="#6E4A24" />
      <Circle cx={96} cy={21} r={2} fill="#E7B985" />
      <Circle cx={112} cy={21} r={2} fill="#E7B985" />
    </Svg>
  );
}

function Pot() {
  return (
    <Svg width={POT.w} height={POT.h} viewBox={`0 0 ${POT.w} ${POT.h}`}>
      <Rect x={2} y={30} width={10} height={8} rx={3} fill="#5E5628" />
      <Rect x={POT.w - 12} y={30} width={10} height={8} rx={3} fill="#5E5628" />
      <Path d={`M8 24h${POT.w - 16}v40c0 10-8 18-18 18H26c-10 0-18-8-18-18z`} fill="#6E6330" />
      <Rect x={6} y={20} width={POT.w - 12} height={8} rx={4} fill="#857C40" />
      <Ellipse cx={POT.w / 2} cy={22} rx={POT.w / 2 - 10} ry={3} fill="#3A3320" />
      <Path d={`M18 44h${POT.w - 36}`} stroke="#857C40" strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

function Steam({ progress }: { progress: SharedValue<number> }) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <SteamPuff key={i} i={i} progress={progress} />
      ))}
    </>
  );
}

function SteamPuff({ i, progress }: { i: number; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(1, progress.value * 1.3 - i * 0.15));
    return {
      opacity: p > 0 ? (1 - p) * 0.9 : 0,
      transform: [{ translateY: -50 * p }, { scale: 0.5 + p * 0.9 }],
    };
  });
  return (
    <Animated.View
      style={[
        styles.abs,
        { left: POT.x + 12 + i * 18, top: POT.y - 2, width: 22, height: 22, borderRadius: 11, backgroundColor: "#E3CFAE" },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: 10, paddingVertical: 8 },
  scene: { width: W, height: H },
  abs: { position: "absolute" },
  label: { ...type.label, color: colors.muted },
});
