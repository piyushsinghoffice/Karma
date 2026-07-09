import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Bell, Building2, CircleGauge, CirclePlus, Landmark, UsersRound } from "lucide-react-native";

import { Screen } from "@/components/screen";
import { useCivicInsights } from "@/hooks/use-civic-insights";
import { colors } from "@/theme";
import type {
  ConstituencyAnalytics,
  RepresentativeAnalytics,
  RepresentativeDirectoryItem,
} from "@/types";

export function InsightsScreen({ navigation = { navigate: () => undefined } }: any) {
  const { overview, constituencies, representatives, directory } = useCivicInsights();

  return (
    <Screen
      title="Public insights"
      subtitle="Constituency and representative accountability from the public issue ledger."
      leftAction={{
        icon: <CirclePlus size={20} color={colors.civic} />,
        label: "Report issue",
        onPress: () => navigation.navigate("Report"),
      }}
      rightAction={{
        icon: <Bell size={20} color={colors.civic} />,
        label: "Notifications",
        onPress: () => navigation.navigate("Notifications"),
      }}
      refreshing={
        overview.isRefetching ||
        constituencies.isRefetching ||
        representatives.isRefetching ||
        directory.isRefetching
      }
      onRefresh={() =>
        Promise.all([
          overview.refetch(),
          constituencies.refetch(),
          representatives.refetch(),
          directory.refetch(),
        ]).then(() => undefined)
      }
    >
      <View style={styles.card}>
        {overview.isLoading ? (
          <ActivityIndicator color={colors.civic} />
        ) : overview.data ? (
          <>
            <Text style={styles.eyebrow}>National overview</Text>
            <Text style={styles.heroValue}>{overview.data.total_issues} tracked civic issues</Text>
            <Text style={styles.body}>
              {overview.data.open_issues} open, {overview.data.resolved_issues} resolved,{" "}
              {Math.round(Number(overview.data.resolution_rate))}% resolution rate
            </Text>
            <Text style={styles.meta}>
              Average resolution time: {Math.round(Number(overview.data.average_resolution_hours))}h
            </Text>
          </>
        ) : (
          <Text style={styles.body}>Analytics snapshot unavailable.</Text>
        )}
      </View>

      <View style={styles.card}>
        <SectionHeader icon={<Building2 size={18} color={colors.civic} />} title="Top constituencies" />
        {constituencies.isLoading ? (
          <ActivityIndicator color={colors.civic} />
        ) : constituencies.data?.results.length ? (
          constituencies.data.results
            .slice(0, 5)
            .map((item) => (
              <ConstituencyRow
                key={item.constituency}
                item={item}
                onPress={() => navigation.navigate("ConstituencyDetails", { constituencyId: item.constituency })}
              />
            ))
        ) : (
          <Text style={styles.body}>No constituency analytics yet.</Text>
        )}
      </View>

      <View style={styles.card}>
        <SectionHeader icon={<CircleGauge size={18} color={colors.clay} />} title="Representative accountability" />
        {representatives.isLoading ? (
          <ActivityIndicator color={colors.civic} />
        ) : representatives.data?.results.length ? (
          representatives.data.results
            .slice(0, 5)
            .map((item) => (
              <RepresentativeRow
                key={item.representative}
                item={item}
                onPress={() => navigation.navigate("RepresentativeDetails", { representativeId: item.representative })}
              />
            ))
        ) : (
          <Text style={styles.body}>No representative analytics yet.</Text>
        )}
      </View>

      <View style={styles.card}>
        <SectionHeader icon={<UsersRound size={18} color={colors.ink} />} title="Active representatives" />
        {directory.isLoading ? (
          <ActivityIndicator color={colors.civic} />
        ) : directory.data?.results.length ? (
          directory.data.results
            .slice(0, 6)
            .map((item) => (
              <RepresentativeDirectoryRow
                key={item.id}
                item={item}
                onPress={() => navigation.navigate("RepresentativeDetails", { representativeId: item.id })}
              />
            ))
        ) : (
          <Text style={styles.body}>No representative directory records yet.</Text>
        )}
      </View>
    </Screen>
  );
}

function SectionHeader({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <View style={styles.sectionHeader}>
      {icon}
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

function ConstituencyRow({ item, onPress }: { item: ConstituencyAnalytics; onPress: () => void }) {
  return (
    <Pressable style={styles.row} onPress={onPress}>
      <Text style={styles.rowTitle}>{item.constituency_name}</Text>
      <Text style={styles.rowBody}>
        {item.total_issues} issues, {Math.round(Number(item.resolution_rate))}% resolved
      </Text>
      <Text style={styles.rowMeta}>Top category: {item.top_category}</Text>
    </Pressable>
  );
}

function RepresentativeRow({ item, onPress }: { item: RepresentativeAnalytics; onPress: () => void }) {
  return (
    <Pressable style={styles.row} onPress={onPress}>
      <Text style={styles.rowTitle}>{item.representative_name}</Text>
      <Text style={styles.rowBody}>
        {item.total_issues} issues, {item.open_issues} still open
      </Text>
      <Text style={styles.rowMeta}>
        Resolution rate: {Math.round(Number(item.resolution_rate))}% • Avg time {Math.round(Number(item.average_resolution_hours))}h
      </Text>
    </Pressable>
  );
}

function RepresentativeDirectoryRow({ item, onPress }: { item: RepresentativeDirectoryItem; onPress: () => void }) {
  return (
    <Pressable style={styles.row} onPress={onPress}>
      <Text style={styles.rowTitle}>{item.name}</Text>
      <Text style={styles.rowBody}>
        {item.role} • {item.party}
      </Text>
      <Text style={styles.rowMeta}>
        {item.constituency_name}, {item.state_name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 20,
    backgroundColor: colors.white,
    padding: 16,
  },
  eyebrow: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: colors.slate500,
  },
  heroValue: {
    marginTop: 8,
    fontSize: 24,
    fontWeight: "700",
    color: colors.ink,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.ink,
  },
  sectionHeader: {
    marginBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  body: {
    marginTop: 8,
    color: colors.slate700,
  },
  meta: {
    marginTop: 6,
    color: colors.slate500,
  },
  row: {
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
    paddingVertical: 12,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  rowBody: {
    marginTop: 4,
    color: colors.slate700,
  },
  rowMeta: {
    marginTop: 4,
    color: colors.slate500,
  },
});
