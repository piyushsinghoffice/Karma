import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ImagePickerAsset, launchCameraAsync, launchImageLibraryAsync, MediaTypeOptions } from "expo-image-picker";
import { type ReactNode, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";

import { Screen } from "@/components/screen";
import { useIssueDetail } from "@/hooks/use-issues";
import { formatLabel, formatTimestamp } from "@/lib/format";
import { getAppIssueUrl, getPublicIssueUrl, moderateIssue, postJson, reopenIssue, resolveIssue } from "@/lib/api";
import { useSessionStore } from "@/store/session-store";
import { colors } from "@/theme";
import type { IssueComment, IssueEvent, IssueResolution, IssueVerification } from "@/types";

type IssueDetailsProps = {
  navigation: {
    navigate: (screen: string, params?: Record<string, unknown>) => void;
  };
  route: {
    params: {
      issueId: number;
    };
  };
};

export function IssueDetailsScreen({ navigation, route }: IssueDetailsProps) {
  const issueId = route.params.issueId;
  const token = useSessionStore((state) => state.token);
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);
  const user = useSessionStore((state) => state.user);
  const queryClient = useQueryClient();
  const [commentBody, setCommentBody] = useState("");
  const [verificationNote, setVerificationNote] = useState("");
  const [resolutionNote, setResolutionNote] = useState("");
  const [reopenReason, setReopenReason] = useState("");
  const [moderationReason, setModerationReason] = useState("");
  const [duplicateOf, setDuplicateOf] = useState("");
  const [resolutionImages, setResolutionImages] = useState<ImagePickerAsset[]>([]);
  const issueQuery = useIssueDetail(issueId);
  const { data, isLoading, isError, refetch } = issueQuery;
  const isModerator = user?.role === "moderator" || user?.role === "admin";

  const invalidateIssue = async () => {
    await queryClient.invalidateQueries({ queryKey: ["issue", issueId] });
    await queryClient.invalidateQueries({ queryKey: ["issues"] });
  };

  const voteMutation = useMutation({
    mutationFn: () => postJson("/votes/", { issue: issueId }, token),
    onSuccess: invalidateIssue,
    onError: () => Alert.alert("Upvote failed", "Could not record your upvote."),
  });

  const commentMutation = useMutation({
    mutationFn: () => postJson("/comments/", { issue: issueId, body: commentBody }, token),
    onSuccess: async () => {
      setCommentBody("");
      await invalidateIssue();
    },
    onError: () => Alert.alert("Comment failed", "Could not add your comment."),
  });

  const verificationMutation = useMutation({
    mutationFn: (decision: "confirm" | "reject") =>
      postJson("/verification/", { issue: issueId, decision, note: verificationNote }, token),
    onSuccess: async () => {
      setVerificationNote("");
      await invalidateIssue();
    },
    onError: () => Alert.alert("Verification failed", "Could not submit your verification."),
  });

  const resolveMutation = useMutation({
    mutationFn: () =>
      resolveIssue(
        issueId,
        {
          note: resolutionNote,
          images: resolutionImages.map((image, index) => ({
            uri: image.uri,
            name: image.fileName ?? `resolution-${index}.jpg`,
            type: image.mimeType ?? "image/jpeg",
          })),
        },
        token as string,
      ),
    onSuccess: async () => {
      setResolutionNote("");
      setResolutionImages([]);
      await invalidateIssue();
    },
    onError: () => Alert.alert("Resolution failed", "Could not submit the resolution evidence."),
  });

  const reopenMutation = useMutation({
    mutationFn: () => reopenIssue(issueId, reopenReason, token as string),
    onSuccess: async () => {
      setReopenReason("");
      await invalidateIssue();
    },
    onError: () => Alert.alert("Reopen failed", "Could not reopen the issue."),
  });

  const moderationMutation = useMutation({
    mutationFn: (action: "reject_issue" | "mark_duplicate") =>
      moderateIssue(
        issueId,
        {
          action,
          reason: moderationReason,
          duplicate_of: duplicateOf ? Number(duplicateOf) : undefined,
        },
        token as string,
      ),
    onSuccess: async () => {
      setModerationReason("");
      setDuplicateOf("");
      await invalidateIssue();
    },
    onError: () => Alert.alert("Moderation failed", "Could not complete the moderation action."),
  });

  function requireAuth(actionLabel: string) {
    if (!isAuthenticated) {
      Alert.alert("Authentication required", `${actionLabel} requires sign in.`);
      return false;
    }
    return true;
  }

  async function handlePickResolutionImages() {
    const result = await launchImageLibraryAsync({
      mediaTypes: MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
      selectionLimit: 5,
    });
    if (!result.canceled) {
      setResolutionImages(result.assets.slice(0, 5));
    }
  }

  async function handleCaptureResolutionImage() {
    const result = await launchCameraAsync({
      mediaTypes: MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled) {
      setResolutionImages((current) => [...current, ...result.assets].slice(0, 5));
    }
  }

  if (isLoading) {
    return (
      <Screen title={`Issue #${issueId}`} subtitle="Loading public issue detail.">
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.civic} />
        </View>
      </Screen>
    );
  }

  if (isError || !data) {
    return (
      <Screen title={`Issue #${issueId}`} subtitle="Public timeline, media, and community activity.">
        <View style={styles.card}>
          <Text style={styles.body}>Issue details could not be loaded.</Text>
          <Pressable style={styles.primaryButton} onPress={() => refetch()}>
            <Text style={styles.primaryButtonText}>Retry</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const issue = data;

  async function handleShareIssue() {
    const appUrl = getAppIssueUrl(issueId);
    const shareUrl = getPublicIssueUrl(issueId);
    await Share.share({
      title: issue.title,
      message: `${issue.title}\nOpen in Karma: ${appUrl}\nPublic link: ${shareUrl}`,
      url: shareUrl,
    });
  }

  return (
    <Screen
      title={issue.title}
      subtitle={`${formatLabel(issue.category)} in public review`}
      refreshing={issueQuery.isRefetching}
      onRefresh={() => refetch().then(() => undefined)}
    >
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.statusPill}>{formatLabel(issue.status)}</Text>
          <Text style={styles.confidence}>{issue.community_confidence}% confidence</Text>
        </View>
        <Text style={styles.body}>{issue.description}</Text>
        <Text style={styles.location}>{issue.address || `${issue.latitude}, ${issue.longitude}`}</Text>
        {[issue.ward_name, issue.constituency_name, issue.state_name].some(Boolean) ? (
          <View style={styles.linkRow}>
            {issue.ward_name ? (
              <Text style={styles.contextText}>{issue.ward_name}</Text>
            ) : null}
            {issue.constituency_name ? (
              <Pressable
                style={styles.contextChip}
                onPress={() => {
                  if (issue.constituency_id) {
                    navigation.navigate("ConstituencyDetails", { constituencyId: issue.constituency_id });
                  }
                }}
              >
                <Text style={styles.contextChipText}>{issue.constituency_name}</Text>
              </Pressable>
            ) : null}
            {issue.state_name ? <Text style={styles.contextText}>{issue.state_name}</Text> : null}
          </View>
        ) : null}
        <Text style={styles.meta}>Reported {formatTimestamp(issue.created_at)}</Text>
        <View style={styles.metricRow}>
          <Metric label="Upvotes" value={String(issue.upvote_count)} />
          <Metric label="Comments" value={String(issue.comment_count)} />
          <Metric label="Verifications" value={String(issue.verification_count)} />
        </View>
        <Pressable style={styles.shareButton} onPress={handleShareIssue}>
          <Text style={styles.shareButtonText}>Share public link</Text>
        </Pressable>
      </View>

      <SectionCard title="Before images">
        {issue.images?.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imageRow}>
            {issue.images.map((image) => (
              <Image key={image.id} source={{ uri: image.image }} style={styles.issueImage} />
            ))}
          </ScrollView>
        ) : (
          <Text style={styles.emptyText}>No before images uploaded.</Text>
        )}
      </SectionCard>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Community actions</Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => {
            if (!requireAuth("Upvoting")) return;
            voteMutation.mutate();
          }}
        >
          <Text style={styles.primaryButtonText}>
            {voteMutation.isPending ? "Submitting upvote..." : "Upvote this issue"}
          </Text>
        </Pressable>

        <TextInput
          style={styles.input}
          value={commentBody}
          onChangeText={setCommentBody}
          placeholder="Add a public comment"
          placeholderTextColor={colors.slate500}
          multiline
        />
        <Pressable
          style={styles.secondaryButton}
          onPress={() => {
            if (!requireAuth("Commenting")) return;
            if (!commentBody.trim()) {
              Alert.alert("Comment required", "Write a short public comment before submitting.");
              return;
            }
            commentMutation.mutate();
          }}
        >
          <Text style={styles.secondaryButtonText}>
            {commentMutation.isPending ? "Posting comment..." : "Post comment"}
          </Text>
        </Pressable>

        <TextInput
          style={styles.input}
          value={verificationNote}
          onChangeText={setVerificationNote}
          placeholder="Verification note"
          placeholderTextColor={colors.slate500}
        />
        <View style={styles.dualRow}>
          <Pressable
            style={[styles.secondaryButton, styles.flexButton]}
            onPress={() => {
              if (!requireAuth("Verification")) return;
              verificationMutation.mutate("confirm");
            }}
          >
            <Text style={styles.secondaryButtonText}>
              {verificationMutation.isPending ? "Submitting..." : "Confirm issue"}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.ghostButton, styles.flexButton]}
            onPress={() => {
              if (!requireAuth("Verification")) return;
              verificationMutation.mutate("reject");
            }}
          >
            <Text style={styles.ghostButtonText}>Reject issue</Text>
          </Pressable>
        </View>

        <TextInput
          style={styles.input}
          value={resolutionNote}
          onChangeText={setResolutionNote}
          placeholder="Resolution note"
          placeholderTextColor={colors.slate500}
        />
        <View style={styles.dualRow}>
          <Pressable style={[styles.ghostButton, styles.flexButton, styles.noTopMargin]} onPress={handleCaptureResolutionImage}>
            <Text style={styles.ghostButtonText}>Capture after photo</Text>
          </Pressable>
          <Pressable style={[styles.ghostButton, styles.flexButton, styles.noTopMargin]} onPress={handlePickResolutionImages}>
            <Text style={styles.ghostButtonText}>Pick after photos</Text>
          </Pressable>
        </View>
        {resolutionImages.length ? (
          <Text style={styles.meta}>
            {resolutionImages.length} resolution photo{resolutionImages.length > 1 ? "s" : ""} selected
          </Text>
        ) : null}
        <Pressable
          style={styles.primaryButton}
          onPress={() => {
            if (!requireAuth("Resolution")) return;
            if (!resolutionImages.length) {
              Alert.alert("Evidence required", "Add at least one after image before resolving.");
              return;
            }
            resolveMutation.mutate();
          }}
        >
          <Text style={styles.primaryButtonText}>
            {resolveMutation.isPending ? "Submitting resolution..." : "Mark resolved with evidence"}
          </Text>
        </Pressable>

        <TextInput
          style={styles.input}
          value={reopenReason}
          onChangeText={setReopenReason}
          placeholder="Reason to reopen"
          placeholderTextColor={colors.slate500}
        />
        <Pressable
          style={styles.ghostButton}
          onPress={() => {
            if (!requireAuth("Reopening")) return;
            if (!reopenReason.trim()) {
              Alert.alert("Reason required", "Add a reason before reopening.");
              return;
            }
            reopenMutation.mutate();
          }}
        >
          <Text style={styles.ghostButtonText}>
            {reopenMutation.isPending ? "Reopening..." : "Reopen issue"}
          </Text>
        </Pressable>
      </View>

      {isModerator ? (
        <SectionCard title="Moderator actions">
          <TextInput
            style={styles.input}
            value={moderationReason}
            onChangeText={setModerationReason}
            placeholder="Moderation reason"
            placeholderTextColor={colors.slate500}
          />
          <Pressable
            style={styles.ghostButton}
            onPress={() => {
              if (!moderationReason.trim()) {
                Alert.alert("Reason required", "Add a moderation reason before rejecting.");
                return;
              }
              moderationMutation.mutate("reject_issue");
            }}
          >
            <Text style={styles.ghostButtonText}>
              {moderationMutation.isPending ? "Submitting..." : "Reject issue"}
            </Text>
          </Pressable>
          <TextInput
            style={styles.input}
            value={duplicateOf}
            onChangeText={setDuplicateOf}
            placeholder="Duplicate of issue ID"
            placeholderTextColor={colors.slate500}
            keyboardType="number-pad"
          />
          <Pressable
            style={styles.ghostButton}
            onPress={() => {
              if (!moderationReason.trim() || !duplicateOf.trim()) {
                Alert.alert("Missing details", "Provide both a reason and duplicate issue ID.");
                return;
              }
              moderationMutation.mutate("mark_duplicate");
            }}
          >
            <Text style={styles.ghostButtonText}>Mark duplicate</Text>
          </Pressable>
        </SectionCard>
      ) : null}

      <SectionCard title="Comments">
        {issue.comments.length === 0 ? (
          <Text style={styles.emptyText}>No public comments yet.</Text>
        ) : (
          issue.comments.map((comment: IssueComment) => (
            <View key={comment.id} style={styles.itemRow}>
              <Text style={styles.itemTitle}>{comment.author_name}</Text>
              <Text style={styles.body}>{comment.body}</Text>
              <Text style={styles.meta}>{formatTimestamp(comment.created_at)}</Text>
            </View>
          ))
        )}
      </SectionCard>

      <SectionCard title="Verifications">
        {issue.verifications.length === 0 ? (
          <Text style={styles.emptyText}>No community verification yet.</Text>
        ) : (
          issue.verifications.map((verification: IssueVerification) => (
            <View key={verification.id} style={styles.itemRow}>
              <View style={styles.headerRow}>
                <Text style={styles.itemTitle}>{verification.verifier_name}</Text>
                <Text style={styles.decision}>{formatLabel(verification.decision)}</Text>
              </View>
              {verification.note ? <Text style={styles.body}>{verification.note}</Text> : null}
              <Text style={styles.meta}>{formatTimestamp(verification.created_at)}</Text>
            </View>
          ))
        )}
      </SectionCard>

      <SectionCard title="Resolutions">
        {issue.resolutions.length === 0 ? (
          <Text style={styles.emptyText}>No resolution evidence yet.</Text>
        ) : (
          issue.resolutions.map((resolution: IssueResolution) => (
            <View key={resolution.id} style={styles.itemRow}>
              <Text style={styles.itemTitle}>{resolution.resolver_name}</Text>
              <Text style={styles.meta}>{resolution.verification_confidence}% confidence</Text>
              {resolution.note ? <Text style={styles.body}>{resolution.note}</Text> : null}
              <Text style={styles.meta}>{formatTimestamp(resolution.created_at)}</Text>
              <Text style={styles.meta}>{resolution.images.length} after photo(s)</Text>
              {resolution.images.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imageRow}>
                  {resolution.images.map((image) => (
                    <Image key={image.id} source={{ uri: image.image }} style={styles.issueImage} />
                  ))}
                </ScrollView>
              ) : null}
            </View>
          ))
        )}
      </SectionCard>

      <SectionCard title="Timeline">
        {issue.events.map((event: IssueEvent) => (
          <View key={event.id} style={styles.itemRow}>
            <Text style={styles.itemTitle}>{formatLabel(event.event_type)}</Text>
            <Text style={styles.meta}>{event.actor_name || "System"}</Text>
            <Text style={styles.meta}>{formatTimestamp(event.created_at)}</Text>
          </View>
        ))}
      </SectionCard>
    </Screen>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function SectionCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  centerState: {
    paddingVertical: 40,
    alignItems: "center",
  },
  card: {
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 16,
  },
  section: {
    marginTop: 16,
  },
  sectionCard: {
    marginTop: 16,
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  statusPill: {
    borderRadius: 999,
    backgroundColor: colors.civicTint,
    paddingHorizontal: 12,
    paddingVertical: 4,
    textTransform: "uppercase",
    color: colors.civic,
    fontSize: 12,
  },
  confidence: {
    color: colors.slate600,
    fontSize: 12,
  },
  body: {
    marginTop: 8,
    fontSize: 15,
    color: colors.slate700,
  },
  location: {
    marginTop: 10,
    fontSize: 13,
    color: colors.clay,
  },
  linkRow: {
    marginTop: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  contextText: {
    fontSize: 12,
    color: colors.slate500,
  },
  contextChip: {
    borderRadius: 999,
    backgroundColor: colors.civicTint,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  contextChipText: {
    color: colors.civic,
    fontSize: 12,
    fontWeight: "600",
  },
  imageRow: {
    gap: 12,
    paddingRight: 4,
  },
  issueImage: {
    width: 220,
    height: 160,
    borderRadius: 16,
    backgroundColor: colors.slate200,
  },
  metricRow: {
    marginTop: 16,
    flexDirection: "row",
    gap: 12,
  },
  metricCard: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: colors.paper,
    padding: 12,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.ink,
  },
  metricLabel: {
    marginTop: 4,
    fontSize: 12,
    color: colors.slate600,
    textTransform: "uppercase",
  },
  shareButton: {
    marginTop: 14,
    alignSelf: "flex-start",
    borderRadius: 14,
    backgroundColor: colors.clayTint,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  shareButtonText: {
    color: colors.clay,
    fontWeight: "600",
  },
  sectionTitle: {
    marginBottom: 12,
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
  input: {
    marginTop: 12,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate300,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: colors.ink,
  },
  primaryButton: {
    borderRadius: 14,
    backgroundColor: colors.civic,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  primaryButtonText: {
    textAlign: "center",
    fontWeight: "600",
    color: colors.white,
  },
  secondaryButton: {
    marginTop: 12,
    borderRadius: 14,
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  secondaryButtonText: {
    textAlign: "center",
    fontWeight: "600",
    color: colors.white,
  },
  ghostButton: {
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.slate300,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  ghostButtonText: {
    textAlign: "center",
    fontWeight: "600",
    color: colors.ink,
  },
  dualRow: {
    flexDirection: "row",
    gap: 12,
  },
  flexButton: {
    flex: 1,
  },
  noTopMargin: {
    marginTop: 0,
  },
  itemRow: {
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
    paddingVertical: 12,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
  },
  decision: {
    fontSize: 12,
    textTransform: "uppercase",
    color: colors.civic,
  },
  meta: {
    marginTop: 4,
    fontSize: 12,
    color: colors.slate500,
  },
  emptyText: {
    fontSize: 14,
    color: colors.slate600,
  },
});
