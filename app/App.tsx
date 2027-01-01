import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Image,
  RefreshControl,
  ScrollView,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { formatClock } from "./src/format";
import { BestJourney, JourneyRow } from "./src/JourneyCards";
import { RoutePicker } from "./src/RoutePicker";
import { stationByCrs } from "./src/stations";
import { colors } from "./src/theme";
import { useJourneys } from "./src/useJourneys";
import { useRoutes } from "./src/useRoutes";

export default function App() {
  const routes = useRoutes();
  const [showResults, setShowResults] = useState(false);
  const { from, to } = routes.route;
  const clear = () => {
    routes.updateRoute({ from: null, to: null });
    setShowResults(false);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <LinearGradient colors={[colors.horizon, colors.background]} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.screen}>
        {!routes.ready ? (
          <ActivityIndicator style={styles.spinner} color={colors.go} />
        ) : showResults && from && to ? (
          <JourneyBoard
            from={from}
            to={to}
            saved={!!routes.selected}
            onSave={routes.toggleFavourite}
            onHome={() => setShowResults(false)}
            onClear={clear}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.bar}>
              <Text style={styles.title}>Simple Trains</Text>
              {(from || to) && (
                <Pressable accessibilityRole="button" onPress={clear} style={styles.control}>
                  <Text style={styles.link}>Clear</Text>
                </Pressable>
              )}
            </View>
            <View style={styles.poster}>
              <Image source={require("./assets/viaduct.png")} style={styles.landscape} accessible={false} />
            </View>
            <RoutePicker
              route={routes.route}
              updateRoute={routes.updateRoute}
              favourites={routes.favourites}
              onSearch={() => setShowResults(true)}
            />
          </ScrollView>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

interface BoardProps {
  from: string;
  to: string;
  saved: boolean;
  onSave: () => void;
  onHome: () => void;
  onClear: () => void;
}

function JourneyBoard({ from, to, saved, onSave, onHome, onClear }: BoardProps) {
  const { data, error, now, refresh } = useJourneys(from, to);
  const [entrance] = useState(() => new Animated.Value(1));

  const boardReady = !!data;
  // Animate a new route once. Polling should never move the board.
  useEffect(() => {
    if (!boardReady) return;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!active || reduced) return;
      entrance.setValue(0);
      Animated.timing(entrance, { toValue: 1, duration: 260, useNativeDriver: true }).start();
    });
    return () => {
      active = false;
      entrance.stopAnimation();
      entrance.setValue(1);
    };
  }, [entrance, boardReady, from, to]);

  // Trains can leave between refreshes, so re-check against the clock on every render.
  const journeys = data?.journeys.filter((j) => j.departure >= now - 60_000) ?? [];
  const best = journeys[0];
  const later = journeys.slice(1).filter((j) => !j.overtaken);
  const slower = journeys.slice(1).filter((j) => j.overtaken);
  // Only warn about a slower train if you could be tempted by it: it leaves before the best one.
  const tempting = best && slower.find((j) => j.departure < best.departure);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={colors.muted} />}
    >
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Home" onPress={onHome} style={styles.control}>
          <Text style={styles.link}>← Home</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onClear} style={styles.control}>
          <Text style={styles.link}>Clear</Text>
        </Pressable>
      </View>
      <Text accessibilityRole="header" style={styles.route}>
        {stationByCrs(from)?.name} → {stationByCrs(to)?.name}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={saved ? "Remove from favourites" : "Save journey"}
        accessibilityState={{ selected: saved }}
        onPress={onSave}
        style={styles.save}
      >
        <Text style={styles.star}>{saved ? "★ Saved" : "☆ Save journey"}</Text>
      </Pressable>
      <Animated.View
        style={{
          opacity: entrance,
          transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
        }}
      >
        {!data && error ? (
          <View>
            <Text style={[styles.message, styles.error]}>{error}</Text>
            <Pressable style={styles.retry} onPress={refresh} accessibilityRole="button">
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : !data ? (
          <ActivityIndicator style={styles.spinner} color={colors.muted} />
        ) : !best ? (
          <Text style={styles.message}>No direct trains in the next 2 hours.</Text>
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

        {data && (
          <Text style={styles.footer}>
            {data.demo ? "Demo data, not real trains · " : ""}
            {error ? "Couldn't refresh · last updated " : "Updated "}
            {formatClock(data.generatedAt)}
          </Text>
        )}
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, width: "100%", maxWidth: 650, alignSelf: "center" },
  title: { color: colors.text, fontSize: 34, letterSpacing: -1.5, fontWeight: "800", marginVertical: 12 },
  poster: { width: "100%", overflow: "hidden", aspectRatio: 2.6, borderRadius: 22, marginBottom: 14 },
  landscape: { width: "100%", height: "100%" },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  control: { minHeight: 44, justifyContent: "center" },
  link: { color: colors.go, fontSize: 16, fontWeight: "600" },
  route: { color: colors.text, fontSize: 26, fontWeight: "700", marginTop: 8 },
  save: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", marginBottom: 8 },
  star: { color: colors.late, fontSize: 16, fontWeight: "600" },
  message: {
    color: colors.muted,
    fontSize: 18,
    lineHeight: 26,
    textAlign: "center",
    marginTop: 24,
    paddingHorizontal: 24,
  },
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
