import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { StationPicker } from "./StationPicker";
import { stationByCrs } from "./stations";
import { colors } from "./theme";
import type { Route, Favourite } from "./useRoutes";

interface Props {
  route: Route;
  updateRoute: (route: Route) => void;
  favourites: Favourite[];
  onSearch: () => void;
}

export function RoutePicker({ route, updateRoute, favourites, onSearch }: Props) {
  const [picking, setPicking] = useState<keyof Route | null>(null);
  const swap = () => updateRoute({ from: route.to, to: route.from });

  return (
    <>
      <View style={styles.ticket}>
        <View style={styles.fields}>
          <View style={styles.line} />
          {(["from", "to"] as const).map((side) => {
            const station = stationByCrs(route[side]);
            return (
              <Pressable
                key={side}
                accessibilityRole="button"
                onPress={() => setPicking(side)}
                style={({ pressed }) => [styles.field, pressed && styles.pressed]}
              >
                <View style={[styles.dot, side === "to" && styles.destination]} />
                <View style={[styles.station, side === "to" && styles.divider]}>
                  <Text style={styles.label}>{side === "from" ? "FROM" : "TO"}</Text>
                  <Text style={[styles.name, !station && styles.empty]} numberOfLines={1}>
                    {station?.name ?? "Choose station"}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          style={({ pressed }) => [styles.swap, pressed && styles.pressed]}
          onPress={swap}
          disabled={!route.from && !route.to}
          accessibilityRole="button"
          accessibilityLabel="Swap stations"
        >
          <Text style={styles.arrows}>↑↓</Text>
        </Pressable>
      </View>
      {route.from && route.to ? (
        <Pressable
          accessibilityRole="button"
          onPress={onSearch}
          style={({ pressed }) => [styles.search, pressed && styles.pressed]}
        >
          <Text style={styles.searchLabel}>Find trains →</Text>
        </Pressable>
      ) : (
        <Text style={styles.hint}>Choose two stations to find the direct train that gets you there first.</Text>
      )}
      {favourites.length > 0 && (
        <View style={styles.favourites}>
          <Text style={styles.label}>FAVOURITES</Text>
          <View style={styles.list}>
            {favourites.map((item) => (
              <Pressable
                key={item.from + item.to}
                accessibilityRole="button"
                onPress={() => {
                  updateRoute(item);
                  onSearch();
                }}
                style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
              >
                <Text style={styles.action}>
                  <Text style={styles.star}>★ </Text>
                  {stationByCrs(item.from)?.name} → {stationByCrs(item.to)?.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <StationPicker
        title={picking === null ? null : picking === "from" ? "From" : "To"}
        onClose={() => setPicking(null)}
        onPick={(station) => {
          if (!picking) return;
          const other = picking === "from" ? "to" : "from";
          if (route[other] === station.crs) swap();
          else updateRoute({ ...route, [picking]: station.crs });
          setPicking(null);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  ticket: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 22,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    paddingHorizontal: 20,
  },
  fields: { flex: 1 },
  field: { flexDirection: "row", alignItems: "center", gap: 16 },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 3,
    borderColor: colors.go,
    backgroundColor: colors.card,
  },
  destination: { borderColor: colors.late, backgroundColor: colors.late },
  line: { position: "absolute", top: "25%", bottom: "25%", left: 5, width: 2, backgroundColor: colors.cardBorder },
  station: { flex: 1, paddingVertical: 14 },
  divider: { borderTopColor: colors.cardBorder, borderTopWidth: 1 },
  label: { color: colors.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.6 },
  name: { color: colors.text, fontSize: 21, fontWeight: "700", marginTop: 3 },
  empty: { color: colors.faint, fontWeight: "500" },
  swap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    marginLeft: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.go,
  },
  arrows: { color: colors.goText, fontSize: 23, fontWeight: "700" },
  search: { backgroundColor: colors.go, borderRadius: 16, marginTop: 12, padding: 16, alignItems: "center" },
  searchLabel: { color: colors.goText, fontWeight: "700", fontSize: 18 },
  hint: { color: colors.muted, fontSize: 16, lineHeight: 23, marginTop: 16, textAlign: "center" },
  star: { color: colors.late },
  action: { color: colors.text, fontSize: 15, fontWeight: "600" },
  favourites: { marginBottom: 16, marginTop: 24 },
  list: { gap: 8, paddingTop: 8 },
  chip: {
    maxWidth: "100%",
    paddingVertical: 8,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  pressed: { opacity: 0.65 },
});
