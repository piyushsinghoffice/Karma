import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { confirmPasswordReset } from "@/lib/api";
import { Screen } from "@/components/screen";
import { colors } from "@/theme";

type Props = {
  navigation: { navigate: (screen: string) => void };
  route: { params: { uid: string; token: string } };
};

export function ResetPasswordConfirmScreen({ navigation, route }: Props) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const resetMutation = useMutation({
    mutationFn: () =>
      confirmPasswordReset(route.params.uid, route.params.token, password, confirmPassword),
    onSuccess: () => {
      Alert.alert("Password reset", "Your password has been updated. Sign in with the new password.");
      navigation.navigate("Login");
    },
    onError: (error) => {
      Alert.alert("Reset failed", error instanceof Error ? error.message : "Could not reset the password.");
    },
  });

  return (
    <Screen title="Set new password" subtitle="Create a new password for your Karma account.">
      <View>
        <TextInput
          style={styles.input}
          placeholder="New password"
          placeholderTextColor={colors.slate500}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <TextInput
          style={styles.input}
          placeholder="Confirm new password"
          placeholderTextColor={colors.slate500}
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <Pressable
          style={styles.button}
          onPress={() => {
            if (!password || !confirmPassword) {
              Alert.alert("Missing fields", "Enter and confirm the new password.");
              return;
            }
            resetMutation.mutate();
          }}
        >
          <Text style={styles.buttonText}>
            {resetMutation.isPending ? "Resetting password..." : "Update password"}
          </Text>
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
});
