import { useMutation } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { AuthProviderButton } from "@/components/auth-provider-button";
import { Screen } from "@/components/screen";
import { ApiError, fetchAuthProviders, fetchCurrentUser, loginWithEmail } from "@/lib/api";
import { authenticateWithSocialProvider } from "@/lib/social-auth";
import { useSessionStore } from "@/store/session-store";
import { colors } from "@/theme";
import type { AuthProvider } from "@/types";

export function LoginScreen({ navigation }: any) {
  const setSession = useSessionStore((state) => state.setSession);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [providerError, setProviderError] = useState("");
  const [providers, setProviders] = useState<AuthProvider[]>([
    { key: "classic", label: "Email and Password", kind: "classic", enabled: true },
    { key: "google", label: "Google", kind: "social", enabled: false },
    { key: "facebook", label: "Facebook", kind: "social", enabled: false },
  ]);

  async function loadProviders() {
    setProviderError("");
    try {
      setProviders(await fetchAuthProviders());
    } catch (error) {
      setProviderError(error instanceof Error ? error.message : "Could not load sign in providers.");
    }
  }

  useEffect(() => {
    loadProviders();
  }, []);

  const socialProviders = providers.filter((provider) => provider.kind === "social");

  const loginMutation = useMutation({
    mutationFn: async () => {
      const token = await loginWithEmail(email.trim(), password);
      const user = await fetchCurrentUser(token);
      return { token, user };
    },
    onSuccess: ({ token, user }) => {
      setSession(token, user);
      navigation.replace("Main");
    },
    onError: (error) => {
      const message = error instanceof ApiError ? error.message : "Sign in failed.";
      Alert.alert("Sign in failed", message);
    },
  });

  const socialLoginMutation = useMutation({
    mutationFn: (provider: AuthProvider) => authenticateWithSocialProvider(provider),
    onSuccess: ({ token, user }) => {
      setSession(token, user);
      navigation.replace("Main");
    },
    onError: (error) => {
      const message = error instanceof ApiError ? error.message : "Social sign in failed.";
      Alert.alert("Social sign in failed", message);
    },
  });

  function handleSocialPress(provider: AuthProvider) {
    socialLoginMutation.mutate(provider);
  }

  function handleBackPress() {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
      return;
    }
    navigation.replace("Main", { screen: "Chat" });
  }

  return (
    <Screen
      title="Welcome back"
      subtitle="Log in to report and track issues."
      leftAction={{
        icon: <ArrowLeft color={colors.ink} size={22} strokeWidth={2.4} />,
        label: "Go back",
        onPress: handleBackPress,
      }}
    >
      <View>
        <Text style={styles.sectionLabel}>Classic sign in</Text>
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.slate500}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={colors.slate500}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Pressable
          style={[styles.button, styles.primaryButton]}
          onPress={() => {
            if (!email.trim() || !password) {
              Alert.alert("Missing credentials", "Enter your email and password.");
              return;
            }
            loginMutation.mutate();
          }}
        >
          <Text style={styles.primaryButtonText}>
            {loginMutation.isPending ? "Signing in..." : "Sign in with email"}
          </Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate("ForgotPassword")}>
          <Text style={styles.link}>Forgot password?</Text>
        </Pressable>
        <Text style={styles.sectionLabel}>Social sign in</Text>
        {providerError ? (
          <Pressable style={styles.providerError} onPress={loadProviders}>
            <Text style={styles.providerErrorText}>{providerError}</Text>
            <Text style={styles.providerErrorAction}>Tap to retry</Text>
          </Pressable>
        ) : null}
        {socialProviders.map((provider) => (
          <AuthProviderButton key={provider.key} provider={provider} mode="signin" onPress={handleSocialPress} />
        ))}
        {socialLoginMutation.isPending ? <Text style={styles.helper}>Opening provider authentication…</Text> : null}
        <Pressable onPress={() => navigation.navigate("Signup")}>
          <Text style={styles.link}>Create an account</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  button: {
    marginBottom: 12,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  primaryButton: {
    backgroundColor: colors.civic,
  },
  primaryButtonText: {
    textAlign: "center",
    fontWeight: "600",
    color: colors.white,
  },
  sectionLabel: {
    marginBottom: 10,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: colors.slate600,
  },
  link: {
    textAlign: "center",
    fontSize: 14,
    color: colors.slate600,
    marginBottom: 14,
  },
  helper: {
    marginBottom: 12,
    textAlign: "center",
    color: colors.slate600,
  },
  providerError: {
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: colors.paper,
    padding: 14,
  },
  providerErrorText: {
    textAlign: "center",
    color: colors.slate600,
  },
  providerErrorAction: {
    marginTop: 6,
    textAlign: "center",
    fontWeight: "700",
    color: colors.civic,
  },
});
