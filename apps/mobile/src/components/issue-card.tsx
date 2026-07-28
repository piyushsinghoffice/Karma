import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { MessageCircle, ShieldCheck, Triangle } from "lucide-react-native";

import { formatLabel, formatRelativeTime } from "@/lib/format";
import { colors } from "@/theme";
import { Issue } from "@/types";

type Props = {
  issue: Issue;
  onPress?: () => void;
};

export function IssueCard({ issue, onPress }: Props) {
  const previewImage = issue.images?.[0]?.image;

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.metaHeader}>
        <Text style={styles.communityText}>{formatLabel(issue.category)}</Text>
        <Text style={styles.metaDot}>•</Text>
        <Text style={styles.metaText}>{formatRelativeTime(issue.created_at)}</Text>
      </View>
      {previewImage ? <Image source={{ uri: previewImage }} style={styles.previewImage} /> : null}
      <View style={styles.header}>
        <Text style={styles.title}>{issue.title}</Text>
        <Text style={styles.status}>{formatLabel(issue.status)}</Text>
      </View>
      <Text style={styles.description}>{issue.description}</Text>
      <Text style={styles.location}>
        {[issue.ward_name, issue.constituency_name, issue.address].filter(Boolean).join(" • ") || "Location pending"}
      </Text>
      <View style={styles.actionsRow}>
        <View style={styles.actionStat}>
          <Triangle size={14} color={colors.clay} strokeWidth={2.2} fill={colors.clay} />
          <Text style={styles.actionStatText}>{issue.upvote_count}</Text>
        </View>
        <View style={styles.actionStat}>
          <MessageCircle size={14} color={colors.slate600} strokeWidth={2.2} />
          <Text style={styles.actionStatText}>{issue.comment_count}</Text>
        </View>
        <View style={styles.actionStat}>
          <ShieldCheck size={14} color={colors.civic} strokeWidth={2.2} />
          <Text style={styles.actionStatText}>{issue.verification_count}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: 14,
    overflow: "hidden",
  },
  metaHeader: {
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  communityText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  metaDot: {
    fontSize: 12,
    color: colors.slate500,
  },
  previewImage: {
    height: 172,
    marginHorizontal: -14,
    marginBottom: 12,
    backgroundColor: colors.slate200,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "700",
    color: colors.ink,
  },
  status: {
    borderRadius: 999,
    backgroundColor: colors.paper,
    color: colors.slate600,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  description: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: colors.slate700,
  },
  location: {
    marginTop: 8,
    fontSize: 13,
    color: colors.slate600,
  },
  actionsRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  actionStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionStatText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.slate600,
  },
  metaText: {
    fontSize: 12,
    color: colors.slate500,
  },
});
