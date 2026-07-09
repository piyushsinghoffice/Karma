import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { MapPinned, Timer, Wrench } from "lucide-react-native";

import { Screen } from "@/components/screen";
import { useConstituencyDetails } from "@/hooks/use-civic-directory";
import { colors } from "@/theme";

type Props = {
  route: {
    params: {
      constituencyId: number;
    };
  };
};

export function ConstituencyDetailsScreen({ route }: Props) {
  const { constituencyId } = route.params;
  const { directory, analytics } = useConstituencyDetails(constituencyId);
  const constituency = directory.data;
  const summary = analytics.data?.results[0];

  if (directory.isLoading || analytics.isLoading) {
    return (
      <Screen title="Constituency" subtitle="Public issue statistics and category pressure.">
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.civic} />
        </View>
      </Screen>
    );
  }

  if (!constituency) {
    return (
      <Screen title="Constituency" subtitle="Public issue statistics and category pressure.">
        <View style={styles.card}>
          <Text style={styles.body}>Constituency details could not be loaded.</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen title={constituency.name} subtitle={`${constituency.code} • ${constituency.state_name}`}>
      <View style={styles.card}>
        <Text style={styles.meta}>District</Text>
        <Text style={styles.body}>{constituency.district_name}</Text>
      </View>

      <View style={styles.statsRow}>
        <MetricCard icon={<MapPinned size={18} color={colors.civic} />} label="Total issues" value={String(summary?.total_issues ?? 0)} />
        <MetricCard icon={<Wrench size={18} color={colors.clay} />} label="Top category" value={summary?.top_category ?? "n/a"} />
        <MetricCard icon={<Timer size={18} color={colors.ink} />} label="Avg resolve" value={`${Math.round(Number(summary?.average_resolution_hours ?? 0))}h`} />
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Constituency pressure</Text>
        <Text style={styles.body}>Open issues: {summary?.open_issues ?? 0}</Text>
        <Text style={styles.body}>Resolved issues: {summary?.resolved_issues ?? 0}</Text>
        <Text style={styles.body}>Resolution rate: {Math.round(Number(summary?.resolution_rate ?? 0))}%</Text>
      </View>
    </Screen>
  );
}

function MetricCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <View style={styles.metricCard}>
      {icon}
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centerState: {
    paddingVertical: 40,
    alignItems: "center",
  },
  card: {
    marginBottom: 16,
    borderRadius: 20,
    backgroundColor: colors.white,
    padding: 16,
  },
  meta: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: colors.slate500,
  },
  heading: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.ink,
  },
  body: {
    marginTop: 8,
    color: colors.slate700,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: colors.white,
    padding: 16,
    gap: 8,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.ink,
  },
  metricLabel: {
    fontSize: 12,
    color: colors.slate600,
    textTransform: "uppercase",
  },
});
