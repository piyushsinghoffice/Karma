import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  type ImagePickerAsset,
  launchCameraAsync,
  launchImageLibraryAsync,
  MediaTypeOptions,
  requestCameraPermissionsAsync,
  requestMediaLibraryPermissionsAsync,
} from "expo-image-picker";
import * as Location from "expo-location";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Screen } from "@/components/screen";
import { createIssue } from "@/lib/api";
import { useSessionStore } from "@/store/session-store";
import { colors } from "@/theme";

const ISSUE_CATEGORIES = [
  { key: "pothole", label: "Pothole" },
  { key: "road_damage", label: "Road Damage" },
  { key: "garbage", label: "Garbage" },
  { key: "broken_streetlight", label: "Broken Streetlight" },
  { key: "water_leakage", label: "Water Leakage" },
  { key: "drainage", label: "Drainage" },
  { key: "broken_footpath", label: "Broken Footpath" },
  { key: "illegal_dumping", label: "Illegal Dumping" },
  { key: "other", label: "Other" },
] as const;

export function ReportIssueScreen({ navigation }: any) {
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);
  const token = useSessionStore((state) => state.token);
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("pothole");
  const [images, setImages] = useState<ImagePickerAsset[]>([]);
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
    address: string;
  } | null>(null);

  const createIssueMutation = useMutation({
    mutationFn: async () =>
      createIssue(
        {
          title: title.trim(),
          description: description.trim(),
          category,
          latitude: location!.latitude,
          longitude: location!.longitude,
          address: location?.address,
          images: images.map((image, index) => ({
            uri: image.uri,
            name: image.fileName ?? `issue-${index}.jpg`,
            type: image.mimeType ?? "image/jpeg",
          })),
        },
        token as string,
      ),
    onSuccess: async (issue) => {
      setTitle("");
      setDescription("");
      setImages([]);
      setLocation(null);
      await queryClient.invalidateQueries({ queryKey: ["issues"] });
      navigation.navigate("IssueDetails", { issueId: issue.id });
    },
    onError: (error) => {
      Alert.alert("Issue submission failed", error instanceof Error ? error.message : "Could not submit issue.");
    },
  });

  async function handlePickImages() {
    const permission = await requestMediaLibraryPermissionsAsync();
    if (permission.status !== "granted") {
      Alert.alert("Photo library permission required", "Allow photo access to attach issue evidence.");
      return;
    }
    const result = await launchImageLibraryAsync({
      mediaTypes: MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
      selectionLimit: 5,
    });
    if (!result.canceled) {
      setImages(result.assets.slice(0, 5));
    }
  }

  async function handleCaptureImage() {
    const permission = await requestCameraPermissionsAsync();
    if (permission.status !== "granted") {
      Alert.alert("Camera permission required", "Allow camera access to capture issue evidence.");
      return;
    }

    try {
      const result = await launchCameraAsync({
        mediaTypes: MediaTypeOptions.Images,
        quality: 0.7,
      });
      if (!result.canceled) {
        setImages((current) => [...current, ...result.assets].slice(0, 5));
      }
    } catch (error) {
      Alert.alert("Camera unavailable", error instanceof Error ? error.message : "Could not open the camera.");
    }
  }

  async function handleCaptureLocation() {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== "granted") {
      Alert.alert("Location permission required", "Allow location access to capture the issue position.");
      return;
    }
    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const reverse = await Location.reverseGeocodeAsync({
      latitude: current.coords.latitude,
      longitude: current.coords.longitude,
    });
    const place = reverse[0];
    const address = place
      ? [place.name, place.street, place.city, place.region].filter(Boolean).join(", ")
      : "";
    setLocation({
      latitude: current.coords.latitude,
      longitude: current.coords.longitude,
      address,
    });
  }

  function validateAndSubmit() {
    if (!isAuthenticated || !token) {
      navigation.navigate("Login");
      return;
    }
    if (!title.trim() || !description.trim()) {
      Alert.alert("Missing details", "Enter a short title and description.");
      return;
    }
    if (!images.length) {
      Alert.alert("Evidence required", "Add at least one photo.");
      return;
    }
    if (!location) {
      Alert.alert("Location required", "Capture GPS location before submitting.");
      return;
    }
    createIssueMutation.mutate();
  }

  return (
    <Screen title="Report an issue" subtitle="Capture the problem, location, and evidence in under 30 seconds.">
      {!isAuthenticated ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            Anonymous users can browse the platform, but reporting requires an account.
          </Text>
        </View>
      ) : null}
      <TextInput
        style={styles.input}
        placeholder="Short title"
        placeholderTextColor={colors.slate500}
        value={title}
        onChangeText={setTitle}
      />
      <TextInput
        style={[styles.input, styles.multilineInput]}
        placeholder="Describe what happened"
        placeholderTextColor={colors.slate500}
        multiline
        numberOfLines={4}
        value={description}
        onChangeText={setDescription}
      />
      <Text style={styles.sectionLabel}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
        {ISSUE_CATEGORIES.map((item) => (
          <Pressable
            key={item.key}
            style={[styles.categoryChip, category === item.key ? styles.categoryChipActive : null]}
            onPress={() => setCategory(item.key)}
          >
            <Text style={[styles.categoryChipText, category === item.key ? styles.categoryChipTextActive : null]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.dualRow}>
        <Pressable style={[styles.button, styles.dashedButton, styles.flexButton]} onPress={handleCaptureImage}>
          <Text style={styles.civicButtonText}>Capture photo</Text>
        </Pressable>
        <Pressable style={[styles.button, styles.secondaryButton, styles.flexButton]} onPress={handlePickImages}>
          <Text style={styles.secondaryButtonText}>Pick from gallery</Text>
        </Pressable>
      </View>
      {images.length ? (
        <Text style={styles.helperText}>{images.length} photo{images.length > 1 ? "s" : ""} selected</Text>
      ) : null}
      <Pressable style={[styles.button, styles.secondaryButton]} onPress={handleCaptureLocation}>
        <Text style={styles.secondaryButtonText}>
          {location ? "GPS captured" : "Capture GPS location"}
        </Text>
      </Pressable>
      {location ? <Text style={styles.helperText}>{location.address || `${location.latitude}, ${location.longitude}`}</Text> : null}
      <Pressable
        style={[styles.button, isAuthenticated ? styles.primaryButton : styles.disabledButton]}
        onPress={validateAndSubmit}
      >
        <Text style={styles.primaryButtonText}>
          {isAuthenticated
            ? createIssueMutation.isPending
              ? "Submitting issue..."
              : "Submit issue"
            : "Sign in to submit"}
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: colors.clayTint,
    padding: 16,
  },
  bannerText: {
    fontSize: 14,
    lineHeight: 24,
    color: colors.clay,
  },
  input: {
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingVertical: 16,
    color: colors.ink,
  },
  multilineInput: {
    minHeight: 108,
    textAlignVertical: "top",
  },
  sectionLabel: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: colors.slate600,
  },
  categoryRow: {
    gap: 10,
    paddingBottom: 12,
  },
  categoryChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.slate300,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  categoryChipActive: {
    borderColor: colors.civic,
    backgroundColor: colors.civicTint,
  },
  categoryChipText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "500",
  },
  categoryChipTextActive: {
    color: colors.civic,
  },
  button: {
    marginBottom: 12,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  dashedButton: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.civic,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.slate300,
    backgroundColor: colors.white,
  },
  primaryButton: {
    backgroundColor: colors.civic,
  },
  disabledButton: {
    backgroundColor: colors.slate300,
  },
  civicButtonText: {
    textAlign: "center",
    fontWeight: "500",
    color: colors.civic,
  },
  secondaryButtonText: {
    textAlign: "center",
    fontWeight: "500",
    color: colors.ink,
  },
  primaryButtonText: {
    textAlign: "center",
    fontWeight: "600",
    color: colors.white,
  },
  helperText: {
    marginBottom: 12,
    fontSize: 12,
    color: colors.slate600,
  },
  dualRow: {
    flexDirection: "row",
    gap: 12,
  },
  flexButton: {
    flex: 1,
  },
});
