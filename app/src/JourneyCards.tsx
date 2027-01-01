import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import type { Journey } from "./api";
import { formatClock, formatLeavesIn, formatStops, minutesBetween } from "./format";
import { colors } from "./theme";

function Platform({ platform, large }: { platform: string | null; large?: boolean }) {
  return (
    <View style={[styles.platform, large && styles.platformLarge, !platform && styles.platformUnknown]}>
      <Text style={[styles.platformLabel, large && styles.platformOnGo, !platform && styles.platformUnknownText]}>
        PLATFORM
      </Text>
      <Text
        style={[
          styles.platformNumber,
          large && styles.platformNumberLarge,
          large && styles.platformOnGo,
          !platform && styles.platformUnknownText,
        ]}
      >
        {platform ?? "TBC"}
      </Text>
    </View>
  );
}

/** The one train to take. */
export function BestJourney({ journey, slower, now }: { journey: Journey; slower?: Journey; now: number }) {
  const late = journey.departure > journey.scheduledDeparture;
  const { width } = useWindowDimensions();
  const leavesSoon = journey.departure - now < 2 * 60_000;
  return (
    <LinearGradient colors={[colors.horizon, colors.card]} style={styles.best}>
      <View style={styles.bestTop}>
        <View style={styles.bestTime}>
          <Text style={styles.eyebrow}>TAKE THE</Text>
          <Text style={[styles.bestClock, width < 360 && styles.smallClock]} adjustsFontSizeToFit numberOfLines={1}>{formatClock(journey.departure)}</Text>
          {late && <Text style={styles.wasDue}>was {formatClock(journey.scheduledDeparture)}</Text>}
        </View>
        <Platform platform={journey.platform} large />
      </View>

      <Text style={[styles.leaves, leavesSoon && styles.leavesSoon]}>
        {formatLeavesIn(journey.departure, now)}
      </Text>
      <Text style={styles.arrives}>
        Arrives {formatClock(journey.arrival)} · {minutesBetween(journey.departure, journey.arrival)} min ·{" "}
        {formatStops(journey.stops)}
      </Text>
      <Text style={styles.detail}>
        {[journey.operator, journey.destination && `to ${journey.destination}`, journey.coaches && `${journey.coaches} coaches`]
          .filter(Boolean)
          .join(" · ")}
      </Text>
      {journey.delayedUnknown && <Text style={styles.warning}>Delayed, no estimate yet. Times may slip.</Text>}
      {slower && (
        <Text style={styles.tip}>
          Skip the {formatClock(slower.departure)}. This one gets there{" "}
          {minutesBetween(journey.arrival, slower.arrival)} min sooner.
        </Text>
      )}
    </LinearGradient>
  );
}

export function JourneyRow({ journey, now, muted }: { journey: Journey; now: number; muted?: boolean }) {
  const late = journey.departure > journey.scheduledDeparture;
  return (
    <View style={[styles.row, muted && styles.rowMuted]}>
      <View style={styles.rowMain}>
        <Text style={styles.rowTimes}>
          {formatClock(journey.departure)} → {formatClock(journey.arrival)}
        </Text>
        <Text style={styles.rowDetail}>
          {formatLeavesIn(journey.departure, now)} · {minutesBetween(journey.departure, journey.arrival)} min ·{" "}
          {formatStops(journey.stops)}
          {journey.delayedUnknown ? " · Delayed" : late ? ` · ${minutesBetween(journey.scheduledDeparture, journey.departure)} min late` : ""}
        </Text>
      </View>
      <Platform platform={journey.platform} />
    </View>
  );
}

const styles = StyleSheet.create({
  best: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
  },
  bestTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  bestTime: { flexShrink: 1 },
  eyebrow: { color: colors.muted, fontSize: 13, fontWeight: "700", letterSpacing: 1.5 },
  bestClock: {
    color: colors.text,
    fontSize: 52,
    fontWeight: "800",
    lineHeight: 58,
    fontVariant: ["tabular-nums"],
  },
  smallClock: { fontSize: 42 },
  wasDue: { color: colors.late, fontSize: 15, fontWeight: "600" },
  leaves: { color: colors.go, fontSize: 24, fontWeight: "700", marginTop: 18 },
  leavesSoon: { color: colors.late },
  arrives: { color: colors.text, fontSize: 17, marginTop: 6 },
  detail: { color: colors.muted, fontSize: 15, marginTop: 4 },
  warning: { color: colors.late, fontSize: 15, marginTop: 12 },
  tip: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 16,
    paddingTop: 14,
    borderTopColor: colors.cardBorder,
    borderTopWidth: 1,
  },
  platform: {
    backgroundColor: colors.cardBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
    minWidth: 76,
  },
  platformLarge: { backgroundColor: colors.go, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, minWidth: 94 },
  platformUnknown: { backgroundColor: colors.cardBorder },
  platformLabel: { color: colors.text, fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  platformNumber: { color: colors.text, fontSize: 24, fontWeight: "800", fontVariant: ["tabular-nums"] },
  platformNumberLarge: { fontSize: 48, lineHeight: 54 },
  platformOnGo: { color: colors.goText },
  platformUnknownText: { color: colors.muted },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginTop: 10,
  },
  rowMuted: { opacity: 0.55 },
  rowMain: { flexShrink: 1, paddingRight: 12 },
  rowTimes: { color: colors.text, fontSize: 21, fontWeight: "700", fontVariant: ["tabular-nums"] },
  rowDetail: { color: colors.muted, fontSize: 14, marginTop: 4 },
});
