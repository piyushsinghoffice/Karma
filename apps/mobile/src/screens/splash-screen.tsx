import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { fetchCurrentUser } from "@/lib/api";
import { RootStackParamList } from "@/navigation/root-navigator";
import { useSessionStore } from "@/store/session-store";
import { colors } from "@/theme";

type Props = NativeStackScreenProps<RootStackParamList, "Splash">;

export function SplashScreen({ navigation }: Props) {
  const hasHydrated = useSessionStore((state) => state.hasHydrated);
  const token = useSessionStore((state) => state.token);
  const setSession = useSessionStore((state) => state.setSession);
  const clearToken = useSessionStore((state) => state.clearToken);

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    let active = true;

    const bootstrap = async () => {
      if (!token) {
        navigation.replace("Main", { screen: "Home" });
        return;
      }

      try {
        const user = await fetchCurrentUser(token);
        if (!active) {
          return;
        }
        setSession(token, user);
      } catch {
        if (!active) {
          return;
        }
        clearToken();
      }

      navigation.replace("Main", { screen: "Home" });
    };

    void bootstrap();

    return () => {
      active = false;
    };
  }, [clearToken, hasHydrated, navigation, setSession, token]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Karma</Text>
      <Text style={styles.subtitle}>Civic accountability in public view</Text>
      <ActivityIndicator style={styles.spinner} color={colors.paper} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  title: {
    fontSize: 48,
    fontWeight: "700",
    color: colors.paper,
  },
  subtitle: {
    marginTop: 12,
    fontSize: 16,
    color: colors.slate300,
  },
  spinner: {
    marginTop: 20,
  },
});
