import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { changePassword } from "@/lib/api";
import { Screen } from "@/components/screen";
import { useSessionStore } from "@/store/session-store";
import { colors } from "@/theme";

export function ChangePasswordScreen({ navigation }: any) {
  const token = useSessionStore((state) => state.token);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const changeMutation = useMutation({
    mutationFn: () => changePassword(token as string, currentPassword, newPassword, confirmPassword),
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      Alert.alert("Password updated", "Your password was changed successfully.");
      navigation.goBack();
    },
    onError: (error) => {
      Alert.alert("Password change failed", error instanceof Error ? error.message : "Could not change password.");
    },
  });

  return (
    <Screen title="Change password" subtitle="Update your account password securely.">
      <View>
        <TextInput
          style={styles.input}
          placeholder="Current password"
          placeholderTextColor={colors.slate500}
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <TextInput
          style={styles.input}
          placeholder="New password"
          placeholderTextColor={colors.slate500}
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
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
            if (!currentPassword || !newPassword || !confirmPassword) {
              Alert.alert("Missing fields", "Complete all password fields.");
              return;
            }
            changeMutation.mutate();
          }}
        >
          <Text style={styles.buttonText}>
            {changeMutation.isPending ? "Updating password..." : "Update password"}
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
