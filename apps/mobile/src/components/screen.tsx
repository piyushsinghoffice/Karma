import type { ReactNode, RefObject } from "react";
import { PropsWithChildren } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/theme";

type ScreenProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  hideHero?: boolean;
  leftAction?: {
    icon: ReactNode;
    label: string;
    onPress: () => void;
  };
  rightAction?: {
    icon: ReactNode;
    label: string;
    onPress: () => void;
  };
  scrollRef?: RefObject<ScrollView | null>;
  refreshing?: boolean;
  onRefresh?: () => void | Promise<void>;
}>;

export function Screen({ title, subtitle, hideHero = false, leftAction, rightAction, scrollRef, refreshing = false, onRefresh, children }: ScreenProps) {
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        refreshControl={
          onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.civic} /> : undefined
        }
      >
        <View style={styles.topBar}>
          <HeaderAction action={leftAction} />
          <Text style={styles.brand}>Karma</Text>
          <HeaderAction action={rightAction} tinted />
        </View>
        {hideHero ? null : (
          <View style={styles.hero}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        )}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

function HeaderAction({
  action,
  tinted = false,
}: {
  action?: ScreenProps["leftAction"];
  tinted?: boolean;
}) {
  if (!action) {
    return <View style={styles.headerSpacer} />;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={action.label}
      onPress={action.onPress}
      style={[styles.headerAction, tinted ? styles.headerActionTinted : null]}
    >
      {action.icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  topBar: {
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.ink,
  },
  headerSpacer: {
    width: 44,
    height: 44,
  },
  headerAction: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  headerActionTinted: {
    backgroundColor: colors.civicTint,
  },
  hero: {
    marginBottom: 24,
    borderRadius: 24,
    backgroundColor: colors.ink,
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  title: {
    fontSize: 30,
    fontWeight: "600",
    color: colors.paper,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 16,
    color: colors.slate200,
  },
});
