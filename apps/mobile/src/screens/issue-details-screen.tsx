import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ImagePickerAsset, launchCameraAsync, launchImageLibraryAsync, MediaTypeOptions } from "expo-image-picker";
import { ArrowLeft, Camera, Ellipsis, History, MapPin, MessageCircle, RotateCcw, Share2, ThumbsUp } from "lucide-react-native";
import { type ReactNode, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";

import { Screen } from "@/components/screen";
import { useIssueDetail } from "@/hooks/use-issues";
import { formatLabel, formatTimestamp } from "@/lib/format";
import { getAppIssueUrl, getPublicIssueUrl, moderateIssue, postJson, reopenIssue, resolveIssue } from "@/lib/api";
import { useSessionStore } from "@/store/session-store";
import { colors } from "@/theme";

type IssueDetailsProps = {
  navigation: {
    canGoBack?: () => boolean;
    goBack?: () => void;
    navigate: (screen: string, params?: Record<string, unknown>) => void;
    replace?: (screen: string, params?: Record<string, unknown>) => void;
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
  const [isActionSheetOpen, setIsActionSheetOpen] = useState(false);
  const commentInputRef = useRef<TextInput>(null);
  const scrollRef = useRef<ScrollView>(null);
  const updatesOffsetRef = useRef(0);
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

  function handleBackPress() {
    if (navigation.canGoBack?.()) {
      navigation.goBack?.();
      return;
    }
    navigation.replace?.("Main", { screen: "Chat" });
  }

  const backAction = {
    icon: <ArrowLeft color={colors.ink} size={22} strokeWidth={2.4} />,
    label: "Go back",
    onPress: handleBackPress,
  };

  if (isLoading) {
    return (
      <Screen title={`Issue #${issueId}`} subtitle="Loading public issue detail." leftAction={backAction}>
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.civic} />
        </View>
      </Screen>
    );
  }

  if (isError || !data) {
    return (
      <Screen title={`Issue #${issueId}`} subtitle="Public timeline, media, and community activity." leftAction={backAction}>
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
  const canSubmitResolution = !["resolved", "closed", "rejected"].includes(issue.status);
  const canReopen = ["resolved", "closed"].includes(issue.status);
  const discussionItems = [
    ...issue.comments.map((comment) => ({
      id: `comment-${comment.id}`,
      kind: "comment" as const,
      author: comment.author_name,
      body: comment.body,
      meta: null,
      created_at: comment.created_at,
    })),
    ...issue.verifications.map((verification) => ({
      id: `verification-${verification.id}`,
      kind: "verification" as const,
      author: verification.verifier_name,
      body: verification.note || "Verification submitted.",
      meta: formatLabel(verification.decision),
      created_at: verification.created_at,
    })),
  ].sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());
  const updateItems = [
    ...issue.resolutions.map((resolution) => ({
      id: `resolution-${resolution.id}`,
      title: `${resolution.resolver_name} posted a resolution`,
      body: resolution.note || `${resolution.images.length} after photo(s) uploaded.`,
      meta: `${resolution.verification_confidence}% confidence`,
      created_at: resolution.created_at,
      images: resolution.images,
      tone: "civic" as const,
    })),
    ...issue.events.map((event) => ({
      id: `event-${event.id}`,
      title: formatLabel(event.event_type),
      body: event.actor_name || "System",
      meta: null,
      created_at: event.created_at,
      images: [],
      tone: "neutral" as const,
    })),
  ].sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());

  async function handleShareIssue() {
    const appUrl = getAppIssueUrl(issueId);
    const shareUrl = getPublicIssueUrl(issueId);
    await Share.share({
      title: issue.title,
      message: `${issue.title}\nOpen in Karma: ${appUrl}\nPublic link: ${shareUrl}`,
      url: shareUrl,
    });
  }

  function openActionSheet() {
    if (!requireAuth("Issue actions")) return;
    setIsActionSheetOpen(true);
  }

  function jumpToUpdates() {
    scrollRef.current?.scrollTo({
      y: Math.max(updatesOffsetRef.current - 84, 0),
      animated: true,
    });
  }

  return (
    <Screen
      title={issue.title}
      leftAction={backAction}
      hideHero
      scrollRef={scrollRef}
      refreshing={issueQuery.isRefetching}
      onRefresh={() => refetch().then(() => undefined)}
    >
      <View style={styles.issueSurface}>
        <View style={styles.postCommunityRow}>
          <Text style={styles.communityLabel}>{formatLabel(issue.category)}</Text>
          <Text style={styles.metaDot}>•</Text>
          {issue.constituency_name ? (
            <Pressable
              onPress={() => {
                if (issue.constituency_id) {
                  navigation.navigate("ConstituencyDetails", { constituencyId: issue.constituency_id });
                }
              }}
            >
              <Text style={styles.communityLink}>{issue.constituency_name}</Text>
            </Pressable>
          ) : null}
          {issue.constituency_name ? <Text style={styles.metaDot}>•</Text> : null}
          <Text style={styles.metaInline}>{formatTimestamp(issue.created_at)}</Text>
        </View>
        <Text style={styles.postTitle}>{issue.title}</Text>
        <View style={styles.postMetaRow}>
          <View style={styles.postLocationRow}>
            <MapPin color={colors.slate500} size={14} strokeWidth={2.2} />
            <Text style={styles.postLocationText}>{issue.address || `${issue.latitude}, ${issue.longitude}`}</Text>
          </View>
          <View style={styles.statusInline}>
            <Text style={styles.statusInlineText}>{formatLabel(issue.status)}</Text>
          </View>
          <Text style={styles.confidence}>{issue.community_confidence}% confidence</Text>
        </View>
        {[issue.ward_name, issue.state_name].some(Boolean) ? (
          <Text style={styles.postContextLine}>{[issue.ward_name, issue.state_name].filter(Boolean).join(" • ")}</Text>
        ) : null}

        {issue.images?.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imageRow} style={styles.imageStrip}>
            {issue.images.map((image) => (
              <Image key={image.id} source={{ uri: image.image }} style={styles.issueImage} />
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.detailBlock}>
          <Text style={styles.body}>{issue.description}</Text>
        </View>

        <View style={styles.engagementBar}>
          <StatIconButton
            icon={<ThumbsUp color={colors.civic} size={18} strokeWidth={2.2} />}
            value={String(issue.upvote_count)}
            accessibilityLabel="Upvote"
            onPress={() => {
              if (!requireAuth("Upvoting")) return;
              voteMutation.mutate();
            }}
          />
          <StatIconButton
            icon={<MessageCircle color={colors.ink} size={18} strokeWidth={2.2} />}
            value={String(issue.comment_count)}
            accessibilityLabel="Comment"
            onPress={() => commentInputRef.current?.focus()}
          />
          <StatIconButton
            icon={<Camera color={colors.ink} size={18} strokeWidth={2.2} />}
            value={String(issue.verification_count)}
            accessibilityLabel="Verification stats"
            onPress={() => undefined}
          />
          <IconButton
            icon={<Share2 color={colors.ink} size={18} strokeWidth={2.2} />}
            accessibilityLabel="Share"
            onPress={handleShareIssue}
          />
          <IconButton
            icon={<Ellipsis color={colors.ink} size={18} strokeWidth={2.2} />}
            accessibilityLabel="More actions"
            onPress={openActionSheet}
          />
          <IconButton
            icon={<History color={colors.ink} size={18} strokeWidth={2.2} />}
            accessibilityLabel="Updates"
            onPress={jumpToUpdates}
          />
        </View>
      </View>

      <View style={styles.sheet}>
        <Text style={styles.sectionTitle}>Comments</Text>
        <View style={styles.discussionComposer}>
          <View style={styles.composerAvatar}>
            <Text style={styles.composerAvatarText}>K</Text>
          </View>
          <View style={styles.composerMain}>
            <TextInput
              ref={commentInputRef}
              style={styles.commentInput}
              value={commentBody}
              onChangeText={setCommentBody}
              placeholder="Add a public comment"
              placeholderTextColor={colors.slate500}
              multiline
            />
            <Pressable
              style={styles.commentSubmitButton}
              onPress={() => {
                if (!requireAuth("Commenting")) return;
                if (!commentBody.trim()) {
                  Alert.alert("Comment required", "Write a short public comment before submitting.");
                  return;
                }
                commentMutation.mutate();
              }}
            >
              <Text style={styles.commentSubmitText}>
                {commentMutation.isPending ? "Posting..." : "Post"}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.discussionList}>
          {discussionItems.length === 0 ? (
            <Text style={styles.emptyText}>No public discussion yet.</Text>
          ) : (
            discussionItems.map((item) => (
              <View key={item.id} style={styles.threadRow}>
                <View style={styles.threadRail}>
                  <View style={[styles.threadDot, item.kind === "verification" ? styles.verificationDot : null]} />
                  <View style={styles.threadLine} />
                </View>
                <View style={styles.threadContent}>
                  <View style={styles.threadHeader}>
                    <Text style={styles.itemTitle}>{item.author}</Text>
                    <Text style={styles.meta}>{formatTimestamp(item.created_at)}</Text>
                  </View>
                  {item.meta ? <Text style={styles.decision}>{item.meta}</Text> : null}
                  <Text style={styles.threadBody}>{item.body}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </View>

      <Modal visible={isActionSheetOpen} animationType="fade" transparent onRequestClose={() => setIsActionSheetOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setIsActionSheetOpen(false)}>
          <Pressable style={styles.actionSheet} onPress={() => undefined}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sectionTitle}>Actions</Text>

            <View style={styles.actionSheetBlock}>
              <Text style={styles.actionSheetTitle}>Trusted verification note</Text>
              <TextInput
                style={styles.input}
                value={verificationNote}
                onChangeText={setVerificationNote}
                placeholder="Add what you observed on site"
                placeholderTextColor={colors.slate500}
              />
              <View style={styles.dualRow}>
                <Pressable
                  style={[styles.secondaryButton, styles.flexButton]}
                  onPress={() => {
                    if (!requireAuth("Verification")) return;
                    verificationMutation.mutate("confirm");
                    setIsActionSheetOpen(false);
                  }}
                >
                  <Text style={styles.secondaryButtonText}>
                    {verificationMutation.isPending ? "Submitting..." : "Issue is present"}
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.ghostButton, styles.flexButton]}
                  onPress={() => {
                    if (!requireAuth("Verification")) return;
                    verificationMutation.mutate("reject");
                    setIsActionSheetOpen(false);
                  }}
                >
                  <Text style={styles.ghostButtonText}>Issue is not present</Text>
                </Pressable>
              </View>
            </View>

            {canSubmitResolution ? (
              <View style={styles.actionSheetBlock}>
                <Text style={styles.actionSheetTitle}>Resolution</Text>
                <TextInput
                  style={styles.input}
                  value={resolutionNote}
                  onChangeText={setResolutionNote}
                  placeholder="Describe what was fixed"
                  placeholderTextColor={colors.slate500}
                />
                <View style={[styles.dualRow, styles.resolutionPhotoRow]}>
                  <Pressable style={[styles.ghostButton, styles.flexButton, styles.noTopMargin]} onPress={handleCaptureResolutionImage}>
                    <Text style={styles.ghostButtonText}>Take after photo</Text>
                  </Pressable>
                  <Pressable style={[styles.ghostButton, styles.flexButton, styles.noTopMargin]} onPress={handlePickResolutionImages}>
                    <Text style={styles.ghostButtonText}>Choose photos</Text>
                  </Pressable>
                </View>
                {resolutionImages.length ? (
                  <Text style={styles.selectionText}>
                    {resolutionImages.length} photo{resolutionImages.length > 1 ? "s" : ""} selected
                  </Text>
                ) : null}
                <Pressable
                  style={[styles.primaryButton, styles.resolveButton]}
                  onPress={() => {
                    if (!requireAuth("Resolution")) return;
                    if (!resolutionImages.length) {
                      Alert.alert("Evidence required", "Add at least one after image before resolving.");
                      return;
                    }
                    resolveMutation.mutate();
                    setIsActionSheetOpen(false);
                  }}
                >
                  <Text style={styles.primaryButtonText}>
                    {resolveMutation.isPending ? "Submitting resolution..." : "Mark as resolved"}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {canReopen ? (
              <View style={[styles.actionSheetBlock, styles.warningComposerBlock]}>
                <Text style={styles.actionSheetTitle}>Reopen report</Text>
                <TextInput
                  style={styles.input}
                  value={reopenReason}
                  onChangeText={setReopenReason}
                  placeholder="Explain why this should be reopened"
                  placeholderTextColor={colors.slate500}
                />
                <Pressable
                  style={styles.warningButton}
                  onPress={() => {
                    if (!requireAuth("Reopening")) return;
                    if (!reopenReason.trim()) {
                      Alert.alert("Reason required", "Add a reason before reopening.");
                      return;
                    }
                    reopenMutation.mutate();
                    setIsActionSheetOpen(false);
                  }}
                >
                  <Text style={styles.warningButtonText}>
                    {reopenMutation.isPending ? "Reopening..." : "Reopen this report"}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {isModerator ? (
        <View style={styles.sheet}>
          <Text style={styles.sectionTitle}>Moderator actions</Text>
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
        </View>
      ) : null}

      <View
        style={styles.sheet}
        onLayout={(event) => {
          updatesOffsetRef.current = event.nativeEvent.layout.y;
        }}
      >
        <Text style={styles.sectionTitle}>Updates</Text>
        {updateItems.length === 0 ? (
          <Text style={styles.emptyText}>No public updates yet.</Text>
        ) : (
          updateItems.map((item) => (
            <View key={item.id} style={styles.updateRow}>
              <View style={[styles.updateMarker, item.tone === "civic" ? styles.updateMarkerCivic : null]} />
              <View style={styles.updateContent}>
                <View style={styles.updateHeader}>
                  <Text style={styles.updateTitle}>{item.title}</Text>
                  <Text style={styles.meta}>{formatTimestamp(item.created_at)}</Text>
                </View>
                {item.meta ? <Text style={styles.updateMeta}>{item.meta}</Text> : null}
                <Text style={styles.threadBody}>{item.body}</Text>
                {item.images.length ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imageRow} style={styles.inlineImageStrip}>
                    {item.images.map((image) => (
                      <Image key={image.id} source={{ uri: image.image }} style={styles.updateImage} />
                    ))}
                  </ScrollView>
                ) : null}
              </View>
            </View>
          ))
        )}
      </View>
    </Screen>
  );
}

function StatIconButton({
  icon,
  value,
  accessibilityLabel,
  onPress,
}: {
  icon: ReactNode;
  value: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={styles.statIconButton} onPress={onPress}>
      <View style={styles.iconButtonIcon}>{icon}</View>
      <Text style={styles.statIconValue}>{value}</Text>
    </Pressable>
  );
}

function IconButton({
  icon,
  accessibilityLabel,
  onPress,
}: {
  icon: ReactNode;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={styles.iconButton} onPress={onPress}>
      <View style={styles.iconButtonIcon}>{icon}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  centerState: {
    paddingVertical: 40,
    alignItems: "center",
  },
  issueSurface: {
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: 14,
  },
  postCommunityRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  communityLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  communityLink: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.civic,
  },
  metaDot: {
    fontSize: 12,
    color: colors.slate500,
  },
  metaInline: {
    fontSize: 12,
    color: colors.slate500,
  },
  postTitle: {
    marginTop: 10,
    fontSize: 22,
    lineHeight: 29,
    fontWeight: "700",
    color: colors.ink,
  },
  postMetaRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  postLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  postLocationText: {
    fontSize: 13,
    color: colors.slate500,
  },
  statusInline: {
    borderRadius: 999,
    backgroundColor: colors.paper,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusInlineText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    textTransform: "uppercase",
  },
  postContextLine: {
    marginTop: 10,
    fontSize: 12,
    color: colors.slate500,
  },
  imageStrip: {
    marginTop: 14,
  },
  detailBlock: {
    marginTop: 14,
  },
  card: {
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 16,
  },
  engagementBar: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
  },
  sheet: {
    marginTop: 16,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: 14,
  },
  confidence: {
    color: colors.slate600,
    fontSize: 12,
  },
  body: {
    fontSize: 15,
    color: colors.slate700,
    lineHeight: 22,
  },
  imageRow: {
    gap: 12,
    paddingRight: 4,
  },
  issueImage: {
    width: 252,
    height: 184,
    borderRadius: 12,
    backgroundColor: colors.slate200,
  },
  statIconButton: {
    minWidth: 44,
    paddingVertical: 4,
    paddingHorizontal: 4,
    alignItems: "center",
    gap: 8,
  },
  iconButton: {
    width: 44,
    paddingVertical: 4,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButtonIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  statIconValue: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
  },
  sectionTitle: {
    marginBottom: 12,
    fontSize: 16,
    fontWeight: "700",
    color: colors.ink,
  },
  composerBlock: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
  },
  warningComposerBlock: {
    borderTopColor: "rgba(180, 83, 9, 0.2)",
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
  warningButton: {
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.clay,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  warningButtonText: {
    textAlign: "center",
    fontWeight: "600",
    color: colors.clay,
  },
  dualRow: {
    flexDirection: "row",
    gap: 12,
  },
  resolutionPhotoRow: {
    marginTop: 14,
    marginBottom: 12,
  },
  resolveButton: {
    marginTop: 14,
  },
  selectionText: {
    marginTop: 0,
    color: colors.civic,
    fontSize: 12,
    fontWeight: "600",
  },
  flexButton: {
    flex: 1,
  },
  noTopMargin: {
    marginTop: 0,
  },
  itemRow: {
    paddingVertical: 12,
  },
  threadRow: {
    flexDirection: "row",
    gap: 10,
    paddingVertical: 12,
  },
  threadRail: {
    width: 18,
    alignItems: "center",
  },
  threadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.slate300,
  },
  verificationDot: {
    backgroundColor: colors.civic,
  },
  threadLine: {
    marginTop: 4,
    flex: 1,
    width: 2,
    borderRadius: 999,
    backgroundColor: colors.slate200,
  },
  threadContent: {
    flex: 1,
    paddingBottom: 2,
  },
  threadHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.ink,
  },
  decision: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    color: colors.civic,
  },
  threadBody: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: colors.slate700,
  },
  meta: {
    fontSize: 12,
    color: colors.slate500,
  },
  emptyText: {
    fontSize: 14,
    color: colors.slate600,
  },
  discussionList: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
  },
  discussionComposer: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  composerAvatar: {
    marginTop: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.civicTint,
    alignItems: "center",
    justifyContent: "center",
  },
  composerAvatarText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.civic,
  },
  composerMain: {
    flex: 1,
  },
  commentInput: {
    minHeight: 50,
    borderRadius: 18,
    backgroundColor: colors.paper,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    textAlignVertical: "top",
  },
  commentSubmitButton: {
    marginTop: 8,
    alignSelf: "flex-end",
    borderRadius: 999,
    backgroundColor: colors.ink,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  commentSubmitText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.white,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.28)",
    justifyContent: "flex-end",
    padding: 16,
  },
  actionSheet: {
    borderRadius: 24,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 46,
    height: 5,
    borderRadius: 999,
    backgroundColor: colors.slate300,
    marginBottom: 14,
  },
  actionSheetBlock: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
  },
  actionSheetTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
  },
  inlineImageStrip: {
    marginTop: 10,
  },
  updateRow: {
    flexDirection: "row",
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
  },
  updateMarker: {
    marginTop: 4,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.slate300,
  },
  updateMarkerCivic: {
    backgroundColor: colors.civic,
  },
  updateContent: {
    flex: 1,
  },
  updateHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  updateTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.ink,
  },
  updateMeta: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "700",
    color: colors.civic,
    textTransform: "uppercase",
  },
  updateImage: {
    width: 168,
    height: 124,
    borderRadius: 10,
    backgroundColor: colors.slate200,
  },
});
