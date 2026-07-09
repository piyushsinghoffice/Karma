import { StyleSheet, Text, View } from "react-native";
import { Bell, CirclePlus } from "lucide-react-native";

import { IssueCard } from "@/components/issue-card";
import { Screen } from "@/components/screen";
import { useAnalyticsOverview } from "@/hooks/use-analytics";
import { formatLabel } from "@/lib/format";
import { useIssues } from "@/hooks/use-issues";
import { colors } from "@/theme";
import type { AnalyticsOverview } from "@/types";
import type { Issue } from "@/types";

export function HomeScreen({ navigation }: any) {
  const issuesQuery = useIssues();
  const analyticsQuery = useAnalyticsOverview();
  const { data } = issuesQuery;
  const analytics = analyticsQuery.data;
  const issues = data?.results ?? [];
  const trending = [...issues]
    .sort((left, right) => right.upvote_count + right.verification_count - (left.upvote_count + left.verification_count))
    .slice(0, 3);
  const recentlyResolved = issues.filter((issue) => issue.status === "resolved" || issue.status === "closed").slice(0, 3);
  const nearby = issues.filter((issue) => issue.status !== "resolved" && issue.status !== "closed").slice(0, 5);

  return (
    <Screen
      title="Nearby civic issues"
      subtitle="Trending, unresolved, and recently resolved issues around you."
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
      refreshing={issuesQuery.isRefetching || analyticsQuery.isRefetching}
      onRefresh={() => Promise.all([issuesQuery.refetch(), analyticsQuery.refetch()]).then(() => undefined)}
    >
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Public feed</Text>
        <Text style={styles.summaryValue}>{analytics?.total_issues ?? data?.count ?? 0} tracked issues</Text>
        <Text style={styles.summaryMeta}>
          {analytics
            ? `${analytics.open_issues} open, ${analytics.resolved_issues} resolved`
            : `${data?.count ?? 0} visible issues in the current feed`}
        </Text>
      </View>
      <AnalyticsOverviewCard analytics={analytics} />
      <IssueSection title="Nearby issues" issues={nearby} navigation={navigation} />
      <IssueSection title="Trending now" issues={trending} navigation={navigation} />
      <IssueSection title="Recently resolved" issues={recentlyResolved} navigation={navigation} />
    </Screen>
  );
}

function AnalyticsOverviewCard({ analytics }: { analytics?: AnalyticsOverview }) {
  if (!analytics) {
    return null;
  }

  return (
    <View style={styles.analyticsCard}>
      <View style={styles.analyticsRow}>
        <MetricChip label="Resolution rate" value={`${Math.round(Number(analytics.resolution_rate))}%`} />
        <MetricChip label="Avg resolve time" value={`${Math.round(Number(analytics.average_resolution_hours))}h`} accent="clay" />
      </View>
      <Text style={styles.analyticsTitle}>Top reported categories</Text>
      <View style={styles.categoryRow}>
        {analytics.top_categories.slice(0, 3).map((category) => (
          <View key={`${category.category}-${category.count}`} style={styles.categoryChip}>
            <Text style={styles.categoryChipText}>{formatLabel(category.category)}</Text>
            <Text style={styles.categoryChipMeta}>{category.count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function MetricChip({
  label,
  value,
  accent = "civic",
}: {
  label: string;
  value: string;
  accent?: "civic" | "clay";
}) {
  const chipStyle = accent === "clay" ? styles.metricChipClay : styles.metricChipCivic;
  return (
    <View style={[styles.metricChip, chipStyle]}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function IssueSection({ title, issues, navigation }: { title: string; issues: Issue[]; navigation: any }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {issues.length ? (
        issues.map((issue) => (
          <IssueCard
            key={`${title}-${issue.id}`}
            issue={issue}
            onPress={() => navigation.navigate("IssueDetails", { issueId: issue.id })}
          />
        ))
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No issues in this section yet.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 16,
  },
  summaryLabel: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: colors.slate500,
  },
  summaryValue: {
    marginTop: 8,
    fontSize: 24,
    fontWeight: "600",
    color: colors.ink,
  },
  summaryMeta: {
    marginTop: 6,
    color: colors.slate600,
  },
  analyticsCard: {
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 16,
  },
  analyticsRow: {
    flexDirection: "row",
    gap: 12,
  },
  metricChip: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
  },
  metricChipCivic: {
    backgroundColor: colors.civicTint,
  },
  metricChipClay: {
    backgroundColor: colors.clayTint,
  },
  metricLabel: {
    fontSize: 12,
    color: colors.slate600,
  },
  metricValue: {
    marginTop: 6,
    fontSize: 22,
    fontWeight: "700",
    color: colors.ink,
  },
  analyticsTitle: {
    marginTop: 16,
    marginBottom: 10,
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  categoryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryChip: {
    borderRadius: 999,
    backgroundColor: colors.paper,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  categoryChipText: {
    color: colors.slate700,
    fontWeight: "500",
  },
  categoryChipMeta: {
    color: colors.slate500,
    fontSize: 12,
    fontWeight: "600",
  },
  section: {
    marginTop: 8,
  },
  sectionTitle: {
    marginBottom: 10,
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
  emptyCard: {
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 16,
  },
  emptyText: {
    color: colors.slate600,
  },
});
