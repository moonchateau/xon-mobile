import { Image } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { ProofPhoto } from '@xon/shared/types';
import { colors, depth, scene } from '@/theme/tokens';
import { tanggalAngkaJam } from '@xon/shared/format';
import { Grid } from './Box';
import { Txt } from './Txt';

export type MapPin = { id: string; x: number; y: number; label: string; dim?: boolean };

/**
 * Zero-size box at a percentage position. Its child is centred on the point
 * (`translate(-50%, -50%)`) or sits on top of it (`translate(-50%, -100%)`).
 */
function At({ x, y, above, z, children }: { x: number; y: number; above?: boolean; z?: number; children: ReactNode }) {
  return (
    <View pointerEvents="box-none" style={[styles.at, { left: `${x}%`, top: `${y}%`, justifyContent: above ? 'flex-end' : 'center', zIndex: z }]}>
      {children}
    </View>
  );
}

/**
 * `.map` — the simulated map: streets, parks, quest pins (reward bubbles),
 * the player's pulsing dot and an optional dashed radius.
 * x / y are percentages of the map box, as in the mockup.
 */
export function MapView({
  pins = [],
  me = { x: 50, y: 55 },
  selected,
  onSelect,
  radius,
  tall,
  height,
  legend,
  style,
}: {
  pins?: MapPin[];
  me?: { x: number; y: number } | null;
  selected?: string | null;
  onSelect?: (id: string) => void;
  radius?: { x: number; y: number; size: number };
  tall?: boolean;
  height?: number;
  legend?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.map, scene.map, { height: height ?? (tall ? 420 : 230) }, style]}>
      {radius ? (
        <At x={radius.x} y={radius.y}>
          <View style={[styles.radius, { width: radius.size, height: radius.size, borderRadius: radius.size / 2 }]} />
        </At>
      ) : null}
      {pins.map((p) => (
        <At key={p.id} x={p.x} y={p.y} above z={2}>
          <Pin pin={p} sel={selected === p.id} onPress={onSelect ? () => onSelect(p.id) : undefined} />
        </At>
      ))}
      {me ? (
        <At x={me.x} y={me.y} z={3}>
          <Me />
        </At>
      ) : null}
      {legend ? (
        <View style={styles.legend}>
          <Txt size={10.5} w={600} color="ink2">
            {legend}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

function Pin({ pin, sel, onPress }: { pin: MapPin; sel: boolean; onPress?: () => void }) {
  const look = sel
    ? { bg: colors.teal, fg: colors.tealInk, base: depth.teal }
    : pin.dim
      ? { bg: colors.surface3, fg: colors.ink2, base: depth.pinDim }
      : { bg: colors.primary, fg: colors.primaryInk, base: depth.primary };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={pin.label} onPress={onPress} style={styles.pin}>
      <View style={[styles.bubble, { backgroundColor: look.bg, boxShadow: `0px 3px 0px ${look.base}` }]}>
        <Txt size={11} w={800} color={look.fg} numberOfLines={1}>
          {pin.label}
        </Txt>
      </View>
      <View style={[styles.arrow, { borderTopColor: look.bg }]} />
    </Pressable>
  );
}

/** The player's dot with the `pulse` ring (box-shadow 0 → 16px, fading out every 1.6s). */
function Me() {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1600, easing: Easing.ease, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t]);
  return (
    <View style={styles.meBox}>
      <Animated.View
        style={[
          styles.pulse,
          { opacity: t.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 3] }) }] },
        ]}
      />
      <View style={styles.me} />
    </View>
  );
}

/**
 * `.camera` — 4:3 viewfinder with a dashed guide (`face` = oval selfie guide).
 * `underlay` sits below the guide (the live preview, or a captured photo);
 * `noFrame` hides the guide; `frameStyle` recolours it (e.g. solid green on a match).
 */
export function CameraFrame({
  face,
  stamp,
  underlay,
  noFrame,
  frameStyle,
  children,
  style,
}: {
  face?: boolean;
  stamp?: ReactNode;
  underlay?: ReactNode;
  noFrame?: boolean;
  frameStyle?: StyleProp<ViewStyle>;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.camera, style]}>
      {underlay}
      {noFrame ? null : <View style={[styles.frame, face ? styles.face : styles.rect, frameStyle]} />}
      {children}
      {stamp ? (
        <View style={styles.camStamp}>
          <Txt pixel w={400} size={10} color="white">
            {stamp}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

/** Proof photo / video placeholders with their time + GPS stamp (`.thumb-grid`). */
export function ProofThumbs({ photos = [], video }: { photos?: ProofPhoto[]; video?: string | null }) {
  const list: { kind: 'photo' | 'video'; ts?: string; gps?: string; uri?: string }[] = [
    ...photos.map((p) => ({ kind: 'photo' as const, ts: p.ts, gps: p.gps, uri: p.uri })),
    ...(video ? [{ kind: 'video' as const }] : []),
  ];
  if (!list.length) return null;
  return (
    <Grid cols={3} gap={8}>
      {list.map((p, i) => (
        <View key={i} style={[styles.thumb, { backgroundImage: scene.thumbs[i % scene.thumbs.length] }]}>
          <Txt size={24}>{p.kind === 'video' ? '🎥' : '🖼️'}</Txt>
          {/* A real camera shot covers the placeholder. */}
          {p.uri ? <Image source={{ uri: p.uri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
          <View style={styles.thumbStamp}>
            <Txt size={8.5} color="white">
              {p.kind === 'video' ? 'VIDEO' : p.ts ? tanggalAngkaJam(p.ts) : ''}
              {p.gps ? `\n📍 ${p.gps}` : ''}
            </Txt>
          </View>
        </View>
      ))}
    </Grid>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute', width: 0, height: 0, alignItems: 'center', overflow: 'visible' },
  map: { borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  radius: { borderWidth: 2, borderStyle: 'dashed', borderColor: scene.radiusLine, backgroundColor: scene.radiusFill },
  pin: { alignItems: 'center' },
  bubble: { minWidth: 34, height: 30, paddingHorizontal: 7, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  // CSS border triangle: 6px transparent borders with a coloured top, pulled up 1px.
  arrow: { width: 0, height: 0, borderWidth: 6, borderColor: 'transparent', marginTop: -1 },
  meBox: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  pulse: { position: 'absolute', width: 16, height: 16, borderRadius: 8, backgroundColor: scene.pulse },
  me: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.teal, borderWidth: 3, borderColor: colors.white },
  legend: { position: 'absolute', left: 8, bottom: 8, backgroundColor: scene.mapLegend, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  camera: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.black,
    borderWidth: 2,
    borderColor: colors.line,
    aspectRatio: 4 / 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: { position: 'absolute', borderWidth: 2, borderStyle: 'dashed', borderColor: scene.frameLine },
  rect: { top: '14%', bottom: '14%', left: '14%', right: '14%', borderRadius: 12 },
  face: { top: '12%', bottom: '12%', left: '26%', right: '26%', borderRadius: '50%' },
  camStamp: { position: 'absolute', left: 8, bottom: 8, backgroundColor: scene.stamp, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 4 },
  thumb: {
    aspectRatio: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
  },
  thumbStamp: { position: 'absolute', left: 4, right: 4, bottom: 4, backgroundColor: scene.stamp, paddingHorizontal: 4, paddingVertical: 2, borderRadius: 3 },
});
