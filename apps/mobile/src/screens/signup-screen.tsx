import { useMutation } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { AuthProviderButton } from "@/components/auth-provider-button";
import { Screen } from "@/components/screen";
import { ApiError, fetchAuthProviders, fetchCurrentUser, loginWithEmail, signupWithEmail } from "@/lib/api";
import { authenticateWithSocialProvider } from "@/lib/social-auth";
import { useSessionStore } from "@/store/session-store";
import { colors } from "@/theme";
import type { AuthProvider } from "@/types";

export function SignupScreen({ navigation }: any) {
  const setSession = useSessionStore((state) => state.setSession);
  const [fullName, setFullName] = useState("");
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
      setProviderError(error instanceof Error ? error.message : "Could not load sign up providers.");
    }
  }

  useEffect(() => {
    loadProviders();
  }, []);

  const socialProviders = providers.filter((provider) => provider.kind === "social");

  const signupMutation = useMutation({
    mutationFn: async () => {
      const tokenFromSignup = await signupWithEmail({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
      const token = tokenFromSignup ?? (await loginWithEmail(email.trim(), password));
      const user = await fetchCurrentUser(token);
      return { token, user };
    },
    onSuccess: ({ token, user }) => {
      setSession(token, user);
      navigation.replace("Main");
    },
    onError: (error) => {
      const message = error instanceof ApiError ? error.message : "Sign up failed.";
      Alert.alert("Sign up failed", message);
    },
  });

  const socialSignupMutation = useMutation({
    mutationFn: (provider: AuthProvider) => authenticateWithSocialProvider(provider),
    onSuccess: ({ token, user }) => {
      setSession(token, user);
      navigation.replace("Main");
    },
    onError: (error) => {
      const message = error instanceof ApiError ? error.message : "Social sign up failed.";
      Alert.alert("Social sign up failed", message);
    },
  });

  function handleSocialPress(provider: AuthProvider) {
    socialSignupMutation.mutate(provider);
  }

  function handleBackPress() {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
      return;
    }
    navigation.replace("Login");
  }

  return (
    <Screen
      title="Join Karma"
      subtitle="Create an account to participate in civic reporting."
      leftAction={{
        icon: <ArrowLeft color={colors.ink} size={22} strokeWidth={2.4} />,
        label: "Go back",
        onPress: handleBackPress,
      }}
    >
      <View>
        <Text style={styles.sectionLabel}>Classic sign up</Text>
        <TextInput
          style={styles.input}
          placeholder="Full name"
          placeholderTextColor={colors.slate500}
          value={fullName}
          onChangeText={setFullName}
        />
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
          style={styles.button}
          onPress={() => {
            if (!fullName.trim() || !email.trim() || !password) {
              Alert.alert("Missing fields", "Enter your full name, email, and password.");
              return;
            }
            signupMutation.mutate();
          }}
        >
          <Text style={styles.buttonText}>
            {signupMutation.isPending ? "Creating account..." : "Create account with email"}
          </Text>
        </Pressable>
        <Text style={styles.sectionLabel}>Social sign up</Text>
        {providerError ? (
          <Pressable style={styles.providerError} onPress={loadProviders}>
            <Text style={styles.providerErrorText}>{providerError}</Text>
            <Text style={styles.providerErrorAction}>Tap to retry</Text>
          </Pressable>
        ) : null}
        {socialProviders.map((provider) => (
          <AuthProviderButton key={provider.key} provider={provider} mode="signup" onPress={handleSocialPress} />
        ))}
        {socialSignupMutation.isPending ? <Text style={styles.helper}>Opening provider authentication…</Text> : null}
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.link}>Back to login</Text>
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
    backgroundColor: colors.civic,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  buttonText: {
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
