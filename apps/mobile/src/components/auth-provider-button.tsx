import { Pressable, StyleSheet, Text } from "react-native";

import { colors } from "@/theme";
import type { AuthProvider } from "@/types";

type AuthProviderButtonProps = {
  provider: AuthProvider;
  mode: "signin" | "signup";
  onPress: (provider: AuthProvider) => void;
};

const verbByMode = {
  signin: "Continue with",
  signup: "Sign up with",
} as const;

export function AuthProviderButton({ provider, mode, onPress }: AuthProviderButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={!provider.enabled}
      onPress={() => onPress(provider)}
      style={[styles.button, provider.enabled ? styles.buttonEnabled : styles.buttonDisabled]}
    >
      <Text style={[styles.label, !provider.enabled ? styles.labelDisabled : null]}>
        {verbByMode[mode]} {provider.label}
      </Text>
      {!provider.enabled ? <Text style={styles.helper}>Not configured yet</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  buttonEnabled: {
    borderColor: colors.slate300,
    backgroundColor: colors.white,
  },
  buttonDisabled: {
    borderColor: colors.slate200,
    backgroundColor: colors.paper,
    opacity: 0.7,
  },
  label: {
    textAlign: "center",
    fontWeight: "600",
    color: colors.ink,
  },
  labelDisabled: {
    color: colors.slate600,
  },
  helper: {
    marginTop: 6,
    textAlign: "center",
    fontSize: 12,
    color: colors.slate600,
  },
});
