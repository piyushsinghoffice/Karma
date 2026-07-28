import { useMutation } from "@tanstack/react-query";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Bell, CirclePlus } from "lucide-react-native";

import { IssueCard } from "@/components/issue-card";
import { Screen } from "@/components/screen";
import { ENABLE_DEV_MOCK_DATA, mockReputationProfile } from "@/dev/mock-data";
import { useFilteredIssues } from "@/hooks/use-issues";
import { useReputationProfile } from "@/hooks/use-reputation";
import { logout } from "@/lib/api";
import { useSessionStore } from "@/store/session-store";
import { colors } from "@/theme";
import type { Issue, ReputationEvent, UserBadge } from "@/types";

export function ProfileScreen({ navigation }: any) {
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);
  const token = useSessionStore((state) => state.token);
  const user = useSessionStore((state) => state.user);
  const clearToken = useSessionStore((state) => state.clearToken);
  const reputationQuery = useReputationProfile();
  const { data, isLoading } = reputationQuery;
  const previewProfile = ENABLE_DEV_MOCK_DATA ? mockReputationProfile : undefined;
  const profile = data ?? previewProfile;
  const profileUserId = user?.id ?? profile?.user.id;
  const reportedIssues = useFilteredIssues({ reporter: profileUserId }, Boolean(profileUserId));
  const verifiedIssues = useFilteredIssues({ verified_by: profileUserId }, Boolean(profileUserId));

  const logoutMutation = useMutation({
    mutationFn: async () => {
      if (token) {
        await logout(token);
      }
    },
    onSettled: () => {
      clearToken();
    },
  });

  return (
    <Screen
      title="Profile"
      subtitle="Track civic karma, trust level, and your public contribution history."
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
      refreshing={reputationQuery.isRefetching || reportedIssues.isRefetching || verifiedIssues.isRefetching}
      onRefresh={
        isAuthenticated
          ? () =>
              Promise.all([
                reputationQuery.refetch(),
                reportedIssues.refetch(),
                verifiedIssues.refetch(),
              ]).then(() => undefined)
          : undefined
      }
    >
      {isAuthenticated || previewProfile ? (
        <>
          {!isAuthenticated && previewProfile ? (
            <View style={styles.previewBanner}>
              <Text style={styles.previewBannerText}>Development preview</Text>
            </View>
          ) : null}
          <View style={styles.card}>
            <Text style={styles.score}>{profile?.user.civic_karma ?? user?.civic_karma ?? 100} Civic Karma</Text>
            <Text style={styles.heading}>{profile?.user.full_name ?? user?.full_name ?? "Citizen"}</Text>
            <Text style={styles.bodySecondary}>{profile?.user.email ?? user?.email ?? "dev.citizen@karma.local"}</Text>
            <Text style={styles.bodySecondary}>{profile?.user.gender ?? user?.gender ?? "Prefer not to say"}</Text>
            <Text style={styles.bodySecondary}>{profile?.user.role ?? user?.role ?? "citizen"} trust level</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.heading}>Badges</Text>
            {isLoading ? (
              <ActivityIndicator color={colors.civic} />
            ) : profile?.badges.length ? (
              profile.badges.map((badge: UserBadge) => (
                <View key={badge.key} style={styles.listRow}>
                  <Text style={styles.listTitle}>{badge.label}</Text>
                  <Text style={styles.bodySecondary}>{badge.description || badge.key}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.bodySecondary}>No badges awarded yet.</Text>
            )}
          </View>
          <View style={styles.card}>
            <Text style={styles.heading}>Recent activity</Text>
            {isLoading ? (
              <ActivityIndicator color={colors.civic} />
            ) : profile?.recent_events.length ? (
              profile.recent_events.map((event: ReputationEvent) => (
                <View key={event.id} style={styles.listRow}>
                  <Text style={styles.listTitle}>{event.event_type}</Text>
                  <Text style={styles.bodySecondary}>
                    {event.delta > 0 ? "+" : ""}
                    {event.delta} karma
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.bodySecondary}>No reputation events yet.</Text>
            )}
          </View>
          <View style={styles.card}>
            <Text style={styles.heading}>Reported issues</Text>
            {reportedIssues.isLoading ? (
              <ActivityIndicator color={colors.civic} />
            ) : reportedIssues.data?.results.length ? (
              reportedIssues.data.results.slice(0, 3).map((issue: Issue) => (
                <IssueCard
                  key={`reported-${issue.id}`}
                  issue={issue}
                  onPress={() => navigation.navigate("IssueDetails", { issueId: issue.id })}
                />
              ))
            ) : (
              <Text style={styles.bodySecondary}>No reported issues yet.</Text>
            )}
          </View>
          <View style={styles.card}>
            <Text style={styles.heading}>Verified issues</Text>
            {verifiedIssues.isLoading ? (
              <ActivityIndicator color={colors.civic} />
            ) : verifiedIssues.data?.results.length ? (
              verifiedIssues.data.results.slice(0, 3).map((issue: Issue) => (
                <IssueCard
                  key={`verified-${issue.id}`}
                  issue={issue}
                  onPress={() => navigation.navigate("IssueDetails", { issueId: issue.id })}
                />
              ))
            ) : (
              <Text style={styles.bodySecondary}>No verified issues yet.</Text>
            )}
          </View>
          {isAuthenticated ? (
            <>
              <Pressable style={styles.signOutButton} onPress={() => logoutMutation.mutate()}>
                <Text style={styles.signOutText}>{logoutMutation.isPending ? "Signing out..." : "Sign out"}</Text>
              </Pressable>
              <Pressable style={styles.changePasswordButton} onPress={() => navigation.navigate("ChangePassword")}>
                <Text style={styles.changePasswordText}>Change password</Text>
              </Pressable>
            </>
          ) : null}
        </>
      ) : (
        <View style={styles.card}>
          <Text style={styles.heading}>Sign in required</Text>
          <Text style={styles.bodySecondary}>
            Reporting, civic karma, and contribution history are available after authentication.
          </Text>
          <Pressable style={styles.signInButton} onPress={() => navigation.navigate("Login")}>
            <Text style={styles.signInText}>Go to sign in</Text>
          </Pressable>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 16,
  },
  previewBanner: {
    marginBottom: 12,
    borderRadius: 999,
    alignSelf: "flex-start",
    backgroundColor: colors.civicTint,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  previewBannerText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.civic,
  },
  score: {
    fontSize: 30,
    fontWeight: "600",
    color: colors.ink,
  },
  heading: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.ink,
  },
  bodySecondary: {
    marginTop: 8,
    color: colors.slate600,
  },
  signOutButton: {
    marginTop: 16,
    borderRadius: 16,
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  signOutText: {
    textAlign: "center",
    fontWeight: "600",
    color: colors.white,
  },
  changePasswordButton: {
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate300,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  changePasswordText: {
    textAlign: "center",
    fontWeight: "600",
    color: colors.ink,
  },
  listRow: {
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
    paddingVertical: 12,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
  },
  signInButton: {
    marginTop: 16,
    borderRadius: 16,
    backgroundColor: colors.civic,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  signInText: {
    textAlign: "center",
    fontWeight: "600",
    color: colors.white,
  },
});
