import { Platform, Pressable, StyleSheet, Text } from "react-native";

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
  const deviceEnabled = isProviderEnabledForDevice(provider);

  return (
    <Pressable
      accessibilityRole="button"
      disabled={!deviceEnabled}
      onPress={() => onPress(provider)}
      style={[styles.button, deviceEnabled ? styles.buttonEnabled : styles.buttonDisabled]}
    >
      <Text style={[styles.label, !deviceEnabled ? styles.labelDisabled : null]}>
        {verbByMode[mode]} {provider.label}
      </Text>
      {!deviceEnabled ? (
        <Text style={styles.helper}>{disabledReason(provider)}</Text>
      ) : null}
    </Pressable>
  );
}

function isProviderEnabledForDevice(provider: AuthProvider) {
  if (!provider.enabled) {
    return false;
  }
  if (provider.key === "google" && Platform.OS === "ios") {
    return Boolean(provider.ios_client_id);
  }
  if (provider.key === "google" && Platform.OS === "android") {
    return Boolean(provider.android_client_id);
  }
  return true;
}

function disabledReason(provider: AuthProvider) {
  if (provider.key === "google" && Platform.OS === "ios") {
    return "Set GOOGLE_IOS_CLIENT_ID for iOS.";
  }
  if (provider.key === "google" && Platform.OS === "android") {
    return "Set GOOGLE_ANDROID_CLIENT_ID for Android.";
  }
  return provider.configuration_hint || "Not configured yet";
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
