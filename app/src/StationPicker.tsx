import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { searchStations, type Station } from "./stations";
import { colors } from "./theme";

interface Props {
  title: string | null;
  onPick: (station: Station) => void;
  onClose: () => void;
}

export function StationPicker({ title, onPick, onClose }: Props) {
  const [query, setQuery] = useState("");
  const close = () => {
    setQuery("");
    onClose();
  };

  return (
    <Modal visible={title !== null} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <Pressable onPress={close} hitSlop={12} accessibilityRole="button">
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
        </View>
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          placeholder="Station name or code"
          placeholderTextColor={colors.faint}
          autoFocus
          autoCorrect={false}
          autoCapitalize="words"
          clearButtonMode="while-editing"
        />
        <FlatList
          data={searchStations(query)}
          keyExtractor={(station) => station.crs}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() => {
                setQuery("");
                onPick(item);
              }}
            >
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.crs}>{item.crs}</Text>
            </Pressable>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
  },
  title: { color: colors.text, fontSize: 22, fontWeight: "700" },
  cancel: { color: colors.go, fontSize: 17 },
  input: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: 14,
    color: colors.text,
    fontSize: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomColor: colors.cardBorder,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  name: { color: colors.text, fontSize: 18 },
  crs: { color: colors.muted, fontSize: 14, fontVariant: ["tabular-nums"] },
});
