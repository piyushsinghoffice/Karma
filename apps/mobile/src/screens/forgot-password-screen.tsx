import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { requestPasswordReset } from "@/lib/api";
import { Screen } from "@/components/screen";
import { colors } from "@/theme";

export function ForgotPasswordScreen({ navigation }: any) {
  const [email, setEmail] = useState("");

  const resetMutation = useMutation({
    mutationFn: () => requestPasswordReset(email.trim()),
    onSuccess: () => {
      Alert.alert("Reset email sent", "If that account exists, a password reset email has been sent.");
      navigation.goBack();
    },
    onError: (error) => {
      Alert.alert("Reset failed", error instanceof Error ? error.message : "Could not request a password reset.");
    },
  });

  return (
    <Screen title="Reset password" subtitle="Request a password reset link for your Karma account.">
      <View>
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.slate500}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Pressable
          style={styles.button}
          onPress={() => {
            if (!email.trim()) {
              Alert.alert("Email required", "Enter the email linked to your account.");
              return;
            }
            resetMutation.mutate();
          }}
        >
          <Text style={styles.buttonText}>
            {resetMutation.isPending ? "Requesting reset..." : "Send reset email"}
          </Text>
        </Pressable>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.link}>Back to sign in</Text>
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
  link: {
    textAlign: "center",
    fontSize: 14,
    color: colors.slate600,
  },
});
