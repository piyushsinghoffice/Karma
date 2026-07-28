import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Bell, ChevronDown, CirclePlus } from "lucide-react-native";

import { IssueCard } from "@/components/issue-card";
import { Screen } from "@/components/screen";
import { useAnalyticsOverview } from "@/hooks/use-analytics";
import { formatLabel } from "@/lib/format";
import { useIssues } from "@/hooks/use-issues";
import { colors } from "@/theme";
import type { AnalyticsOverview } from "@/types";
import type { Issue } from "@/types";

const ISSUE_SECTIONS = [
  { key: "nearby", label: "Nearby issues" },
  { key: "trending", label: "Trending now" },
  { key: "resolved", label: "Recently resolved" },
] as const;

type IssueSectionKey = (typeof ISSUE_SECTIONS)[number]["key"];

export function HomeScreen({ navigation }: any) {
  const [selectedSection, setSelectedSection] = useState<IssueSectionKey>("nearby");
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
  const selectedIssues = {
    nearby,
    trending,
    resolved: recentlyResolved,
  }[selectedSection];
  const selectedLabel = ISSUE_SECTIONS.find((section) => section.key === selectedSection)?.label ?? "Nearby issues";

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
      <View style={styles.feedHeader}>
        <Text style={styles.feedTitle}>Public feed</Text>
        <Text style={styles.feedMeta}>
          {analytics
            ? `${analytics.total_issues} tracked · ${analytics.open_issues} open · ${analytics.resolved_issues} resolved`
            : `${data?.count ?? 0} visible issues in the current feed`}
        </Text>
      </View>
      <AnalyticsOverviewCard analytics={analytics} />
      <IssueSectionDropdown selectedKey={selectedSection} onSelect={setSelectedSection} />
      <IssueSection title={selectedLabel} issues={selectedIssues} navigation={navigation} />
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

function IssueSectionDropdown({
  selectedKey,
  onSelect,
}: {
  selectedKey: IssueSectionKey;
  onSelect: (key: IssueSectionKey) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = ISSUE_SECTIONS.find((section) => section.key === selectedKey) ?? ISSUE_SECTIONS[0];

  return (
    <View style={[styles.sectionSelector, open ? styles.dropdownBlockOpen : null]}>
      {open ? (
        <Pressable testID="home-section-dropdown-backdrop" style={styles.dropdownOutsideLayer} onPress={() => setOpen(false)} />
      ) : null}
      <Text style={styles.sectionSelectorLabel}>Show</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Home issue section"
        style={styles.dropdownButton}
        onPress={() => setOpen((current) => !current)}
      >
        <Text style={styles.dropdownButtonText}>{selected.label}</Text>
        <ChevronDown size={18} color={colors.slate600} />
      </Pressable>
      {open ? (
        <View style={styles.dropdownMenu}>
          {ISSUE_SECTIONS.map((section) => (
            <Pressable
              key={section.key}
              accessibilityRole="button"
              style={[styles.dropdownOption, selectedKey === section.key ? styles.dropdownOptionActive : null]}
              onPress={() => {
                onSelect(section.key);
                setOpen(false);
              }}
            >
              <Text style={[styles.dropdownOptionText, selectedKey === section.key ? styles.dropdownOptionTextActive : null]}>
                {section.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  feedHeader: {
    marginBottom: 16,
    paddingHorizontal: 2,
  },
  feedTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.ink,
  },
  feedMeta: {
    marginTop: 4,
    fontSize: 13,
    color: colors.slate600,
  },
  analyticsCard: {
    marginBottom: 16,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: 14,
  },
  analyticsRow: {
    flexDirection: "row",
    gap: 12,
  },
  metricChip: {
    flex: 1,
    borderRadius: 12,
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
    fontSize: 14,
    fontWeight: "700",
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
    paddingVertical: 7,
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
  sectionSelector: {
    marginBottom: 12,
  },
  dropdownBlockOpen: {
    zIndex: 50,
    elevation: 10,
  },
  sectionSelectorLabel: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "700",
    color: colors.slate600,
  },
  dropdownButton: {
    zIndex: 30,
    elevation: 12,
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  dropdownMenu: {
    position: "absolute",
    top: 82,
    left: 0,
    right: 0,
    zIndex: 40,
    elevation: 14,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  dropdownOutsideLayer: {
    position: "absolute",
    top: -1000,
    right: -40,
    bottom: -1000,
    left: -40,
    zIndex: 20,
    elevation: 10,
  },
  dropdownOption: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
  },
  dropdownOptionActive: {
    backgroundColor: colors.civicTint,
  },
  dropdownOptionText: {
    fontSize: 14,
    color: colors.ink,
  },
  dropdownOptionTextActive: {
    fontWeight: "700",
    color: colors.civic,
  },
  sectionTitle: {
    marginBottom: 12,
    fontSize: 16,
    fontWeight: "700",
    color: colors.ink,
  },
  emptyCard: {
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: 16,
  },
  emptyText: {
    color: colors.slate600,
  },
});
