import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { formatClock } from "./src/format";
import { BestJourney, JourneyRow } from "./src/JourneyCards";
import { StationPicker } from "./src/StationPicker";
import { stationByCrs, type Station } from "./src/stations";
import { colors } from "./src/theme";
import { useJourneys } from "./src/useJourneys";

const STORAGE_KEY = "route";

interface Route {
  from: string | null;
  to: string | null;
}

function StationButton({ label, station, onPress }: { label: string; station: Station | null; onPress: () => void }) {
  return (
    <Pressable style={styles.station} onPress={onPress} accessibilityRole="button">
      <Text style={styles.stationLabel}>{label}</Text>
      <Text style={[styles.stationName, !station && styles.stationEmpty]} numberOfLines={1}>
        {station?.name ?? "Choose station"}
      </Text>
    </Pressable>
  );
}

export default function App() {
  const [route, setRoute] = useState<Route | null>(null);
  const [picking, setPicking] = useState<"from" | "to" | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => setRoute(saved ? JSON.parse(saved) : { from: null, to: null }))
      .catch(() => setRoute({ from: null, to: null }));
  }, []);

  const updateRoute = (next: Route) => {
    setRoute(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  };

  const from = stationByCrs(route?.from ?? null);
  const to = stationByCrs(route?.to ?? null);
  const { data, error, now, refresh } = useJourneys(from?.crs ?? null, to?.crs ?? null);

  // Trains can leave between refreshes, so re-check against the clock on every render.
  const journeys = data?.journeys.filter((j) => j.departure >= now - 60_000) ?? [];
  const best = journeys[0];
  const later = journeys.slice(1).filter((j) => !j.overtaken);
  const slower = journeys.slice(1).filter((j) => j.overtaken);
  // Only warn about a slower train if you could be tempted by it: it leaves before the best one.
  const tempting = best && slower.find((j) => j.departure < best.departure);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={colors.muted} />}
        >
          <View style={styles.route}>
            <View style={styles.stations}>
              <StationButton label="FROM" station={from} onPress={() => setPicking("from")} />
              <View style={styles.divider} />
              <StationButton label="TO" station={to} onPress={() => setPicking("to")} />
            </View>
            <Pressable
              style={styles.swap}
              onPress={() => route && updateRoute({ from: route.to, to: route.from })}
              accessibilityRole="button"
              accessibilityLabel="Swap stations"
            >
              <Text style={styles.swapIcon}>⇅</Text>
            </Pressable>
          </View>

          {!from || !to ? (
            <Text style={styles.message}>Pick where you are and where you're going.</Text>
          ) : !data && error ? (
            <View>
              <Text style={[styles.message, styles.error]}>{error}</Text>
              <Pressable style={styles.retry} onPress={refresh} accessibilityRole="button">
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : !data ? (
            <ActivityIndicator style={styles.spinner} color={colors.muted} />
          ) : !best ? (
            <Text style={styles.message}>
              No direct trains from {from.name} to {to.name} in the next 2 hours.
            </Text>
          ) : (
            <>
              <BestJourney journey={best} slower={tempting} now={now} />
              {later.length > 0 && <Text style={styles.heading}>IF YOU MISS IT</Text>}
              {later.map((journey) => (
                <JourneyRow key={journey.id} journey={journey} now={now} />
              ))}
              {slower.length > 0 && <Text style={styles.heading}>SLOWER, SKIP THESE</Text>}
              {slower.map((journey) => (
                <JourneyRow key={journey.id} journey={journey} now={now} muted />
              ))}
            </>
          )}

          {data && from && to && (
            <Text style={styles.footer}>
              {data.demo ? "Demo data, not real trains · " : ""}
              {error ? "Couldn't refresh · last updated " : "Updated "}
              {formatClock(data.generatedAt)}
            </Text>
          )}
        </ScrollView>

        <StationPicker
          title={picking === "from" ? "From" : picking === "to" ? "To" : null}
          onClose={() => setPicking(null)}
          onPick={(station) => {
            if (!route || !picking) return;
            const other = picking === "from" ? "to" : "from";
            // Picking the station already on the other side means the user wants a swap.
            updateRoute(
              route[other] === station.crs
                ? { from: route.to, to: route.from }
                : { ...route, [picking]: station.crs },
            );
            setPicking(null);
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40, width: "100%", maxWidth: 560, alignSelf: "center" },
  route: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: 24,
    paddingLeft: 22,
    paddingRight: 14,
    marginBottom: 14,
  },
  stations: { flex: 1 },
  station: { paddingVertical: 14 },
  stationLabel: { color: colors.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.5 },
  stationName: { color: colors.text, fontSize: 22, fontWeight: "700", marginTop: 2 },
  stationEmpty: { color: colors.faint, fontWeight: "500" },
  divider: { height: 1, backgroundColor: colors.cardBorder },
  swap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.cardBorder,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  swapIcon: { color: colors.text, fontSize: 22 },
  message: { color: colors.muted, fontSize: 18, lineHeight: 26, textAlign: "center", marginTop: 48, paddingHorizontal: 24 },
  error: { color: colors.danger },
  retry: {
    alignSelf: "center",
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.cardBorder,
  },
  retryText: { color: colors.text, fontSize: 16, fontWeight: "600" },
  spinner: { marginTop: 64 },
  heading: { color: colors.muted, fontSize: 12, fontWeight: "700", letterSpacing: 1.5, marginTop: 26, marginLeft: 6 },
  footer: { color: colors.faint, fontSize: 13, textAlign: "center", marginTop: 28 },
});
