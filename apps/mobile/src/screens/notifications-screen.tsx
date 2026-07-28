import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components/screen";
import { useNotifications } from "@/hooks/use-notifications";
import { formatTimestamp } from "@/lib/format";
import { markNotificationRead } from "@/lib/api";
import { useSessionStore } from "@/store/session-store";
import { colors } from "@/theme";
import type { AppNotification } from "@/types";
import { Pressable } from "react-native";

export function NotificationsScreen({ navigation }: any) {
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);
  const token = useSessionStore((state) => state.token);
  const notificationsQuery = useNotifications();
  const { data, isLoading } = notificationsQuery;
  const queryClient = useQueryClient();

  const readMutation = useMutation({
    mutationFn: (notificationId: number) => markNotificationRead(notificationId, token as string),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  function handleBackPress() {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
      return;
    }
    navigation.replace?.("Main", { screen: "Chat" });
  }

  return (
    <Screen
      title="Notifications"
      subtitle="Issue updates, community activity, and resolution progress."
      leftAction={{
        icon: <ArrowLeft color={colors.ink} size={22} strokeWidth={2.4} />,
        label: "Go back",
        onPress: handleBackPress,
      }}
      refreshing={isAuthenticated ? notificationsQuery.isRefetching : false}
      onRefresh={isAuthenticated ? () => notificationsQuery.refetch().then(() => undefined) : undefined}
    >
      <View style={styles.card}>
        {!isAuthenticated ? (
          <Text style={styles.body}>Sign in to receive issue updates and community activity alerts.</Text>
        ) : isLoading ? (
          <ActivityIndicator color={colors.civic} />
        ) : data?.results.length ? (
          data.results.map((notification: AppNotification) => (
            <Pressable
              key={notification.id}
              style={[styles.item, !notification.is_read ? styles.itemUnread : null]}
              onPress={async () => {
                if (!notification.is_read) {
                  await readMutation.mutateAsync(notification.id);
                }
                const issueId = getNotificationIssueId(notification);
                if (issueId) {
                  navigation.navigate("IssueDetails", { issueId });
                }
              }}
            >
              <Text style={styles.title}>{notification.title}</Text>
              <Text style={styles.body}>{notification.body}</Text>
              <Text style={styles.meta}>{notification.type}</Text>
              <Text style={styles.meta}>{formatTimestamp(notification.created_at)}</Text>
            </Pressable>
          ))
        ) : (
          <Text style={styles.body}>No updates yet.</Text>
        )}
      </View>
    </Screen>
  );
}

function getNotificationIssueId(notification: AppNotification): number | null {
  const metadataIssueId = notification.metadata.issue_id;
  if (typeof metadataIssueId === "number") {
    return metadataIssueId;
  }

  const linkMatch = notification.link.match(/\/issues\/(\d+)/);
  if (linkMatch) {
    return Number(linkMatch[1]);
  }

  return null;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 16,
  },
  body: {
    fontSize: 16,
    color: colors.slate700,
  },
  item: {
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
    paddingVertical: 12,
  },
  itemUnread: {
    backgroundColor: colors.civicTint,
    borderRadius: 12,
    paddingHorizontal: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  meta: {
    marginTop: 6,
    fontSize: 12,
    textTransform: "uppercase",
    color: colors.slate500,
  },
});
