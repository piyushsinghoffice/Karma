import { Pressable, StyleSheet, Text, View } from "react-native";

import { formatLabel, formatRelativeTime } from "@/lib/format";
import { colors } from "@/theme";
import { Issue } from "@/types";

type Props = {
  issue: Issue;
  onPress?: () => void;
};

export function IssueCard({ issue, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{issue.title}</Text>
        <Text style={styles.status}>{formatLabel(issue.status)}</Text>
      </View>
      <Text style={styles.description}>{issue.description}</Text>
      <Text style={styles.category}>{formatLabel(issue.category)}</Text>
      <Text style={styles.location}>
        {[issue.ward_name, issue.constituency_name, issue.address].filter(Boolean).join(" • ") || "Location pending"}
      </Text>
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{formatRelativeTime(issue.created_at)}</Text>
        <Text style={styles.metaText}>{issue.upvote_count} upvotes</Text>
        <Text style={styles.metaText}>{issue.comment_count} comments</Text>
        <Text style={styles.metaText}>{issue.verification_count} verifications</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 16,
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: "600",
    color: colors.ink,
  },
  status: {
    borderRadius: 999,
    backgroundColor: colors.civicTint,
    color: colors.civic,
    fontSize: 12,
    textTransform: "uppercase",
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  description: {
    marginTop: 8,
    fontSize: 14,
    color: colors.slate600,
  },
  category: {
    marginTop: 12,
    fontSize: 12,
    color: colors.clay,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  location: {
    marginTop: 8,
    fontSize: 13,
    color: colors.slate600,
  },
  metaRow: {
    marginTop: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metaText: {
    fontSize: 12,
    color: colors.slate500,
  },
});
