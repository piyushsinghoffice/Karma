import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Landmark, Timer, TriangleAlert } from "lucide-react-native";

import { Screen } from "@/components/screen";
import { useRepresentativeDetails } from "@/hooks/use-civic-directory";
import { colors } from "@/theme";

type Props = {
  route: {
    params: {
      representativeId: number;
    };
  };
};

export function RepresentativeDetailsScreen({ route }: Props) {
  const { representativeId } = route.params;
  const { directory, analytics } = useRepresentativeDetails(representativeId);
  const representative = directory.data;
  const summary = analytics.data?.results[0];

  if (directory.isLoading || analytics.isLoading) {
    return (
      <Screen title="Representative" subtitle="Public accountability summary.">
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.civic} />
        </View>
      </Screen>
    );
  }

  if (!representative) {
    return (
      <Screen title="Representative" subtitle="Public accountability summary.">
        <View style={styles.card}>
          <Text style={styles.body}>Representative details could not be loaded.</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen title={representative.name} subtitle={`${representative.role} • ${representative.party}`}>
      <View style={styles.card}>
        <Text style={styles.meta}>{representative.constituency_name}</Text>
        <Text style={styles.body}>
          {representative.district_name}, {representative.state_name}
        </Text>
        <Text style={styles.body}>
          Term: {representative.term_start} {representative.term_end ? `to ${representative.term_end}` : "to present"}
        </Text>
      </View>

      <View style={styles.statsRow}>
        <MetricCard icon={<TriangleAlert size={18} color={colors.civic} />} label="Open issues" value={String(summary?.open_issues ?? 0)} />
        <MetricCard icon={<Landmark size={18} color={colors.clay} />} label="Total issues" value={String(summary?.total_issues ?? 0)} />
        <MetricCard icon={<Timer size={18} color={colors.ink} />} label="Avg resolve" value={`${Math.round(Number(summary?.average_resolution_hours ?? 0))}h`} />
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Accountability snapshot</Text>
        <Text style={styles.body}>Resolution rate: {Math.round(Number(summary?.resolution_rate ?? 0))}%</Text>
        <Text style={styles.body}>Resolved issues: {summary?.resolved_issues ?? 0}</Text>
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
    fontSize: 22,
    fontWeight: "700",
    color: colors.ink,
  },
  metricLabel: {
    fontSize: 12,
    color: colors.slate600,
    textTransform: "uppercase",
  },
});
