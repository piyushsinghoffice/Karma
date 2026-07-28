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
import { ArrowLeft, ChevronDown, Search } from "lucide-react-native";
import { useRef, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";

import { Screen } from "@/components/screen";
import { ISSUE_CATEGORIES } from "@/constants/issue-categories";
import { createIssue } from "@/lib/api";
import { useSessionStore } from "@/store/session-store";
import { colors } from "@/theme";

const CATEGORY_DROPDOWN_MAX_HEIGHT = 260;

export function ReportIssueScreen({ navigation }: any) {
  const { height: windowHeight } = useWindowDimensions();
  const categoryDropdownRef = useRef<View>(null);
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);
  const token = useSessionStore((state) => state.token);
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("pothole");
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [categoryDropdownDirection, setCategoryDropdownDirection] = useState<"down" | "up">("down");
  const [categorySearch, setCategorySearch] = useState("");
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

  function handleBackPress() {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
      return;
    }
    navigation.replace?.("Main", { screen: "Chat" });
  }

  const selectedCategory = ISSUE_CATEGORIES.find((item) => item.key === category) ?? ISSUE_CATEGORIES[0];
  const filteredCategories = ISSUE_CATEGORIES.filter((item) =>
    item.label.toLowerCase().includes(categorySearch.trim().toLowerCase()),
  );

  function closeCategoryDropdown() {
    setCategoryDropdownOpen(false);
    setCategorySearch("");
  }

  function openCategoryDropdown() {
    setCategoryDropdownOpen(true);
    const field = categoryDropdownRef.current;
    if (!field?.measureInWindow) {
      setCategoryDropdownDirection("down");
      return;
    }

    field.measureInWindow((_x, y, _width, height) => {
      const spaceBelow = windowHeight - y - height;
      const spaceAbove = y;
      const shouldOpenDown = spaceBelow >= CATEGORY_DROPDOWN_MAX_HEIGHT + 16 || spaceBelow >= spaceAbove;
      setCategoryDropdownDirection(shouldOpenDown ? "down" : "up");
    });
  }

  return (
    <Screen
      title="Report an issue"
      subtitle="Capture the problem, location, and evidence in under 30 seconds."
      leftAction={{
        icon: <ArrowLeft color={colors.ink} size={22} strokeWidth={2.4} />,
        label: "Go back",
        onPress: handleBackPress,
      }}
    >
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
      <View
        ref={categoryDropdownRef}
        style={[styles.categoryDropdownBlock, categoryDropdownOpen ? styles.categoryDropdownBlockOpen : null]}
      >
        {categoryDropdownOpen ? (
          <Pressable
            testID="report-category-dropdown-backdrop"
            style={styles.categoryDropdownBackdrop}
            onPress={closeCategoryDropdown}
          />
        ) : null}
        <Text style={styles.sectionLabel}>Category</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Issue category"
          style={styles.categoryDropdownButton}
          onPress={() => {
            if (categoryDropdownOpen) {
              closeCategoryDropdown();
              return;
            }
            openCategoryDropdown();
          }}
        >
          <Text style={styles.categoryDropdownButtonText}>{selectedCategory.label}</Text>
          <ChevronDown size={18} color={colors.slate600} />
        </Pressable>
        {categoryDropdownOpen ? (
          <View
            style={[
              styles.categoryDropdownMenu,
              categoryDropdownDirection === "up" ? styles.categoryDropdownMenuUp : styles.categoryDropdownMenuDown,
            ]}
          >
            <View style={styles.categoryDropdownSearch}>
              <Search size={16} color={colors.slate500} />
              <TextInput
                accessibilityLabel="Category search"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Search categories"
                placeholderTextColor={colors.slate500}
                value={categorySearch}
                onChangeText={setCategorySearch}
                style={styles.categoryDropdownSearchInput}
              />
            </View>
            <ScrollView nestedScrollEnabled showsVerticalScrollIndicator contentContainerStyle={styles.categoryDropdownMenuContent}>
              {filteredCategories.length ? (
                filteredCategories.map((item) => (
                  <Pressable
                    key={item.key}
                    accessibilityRole="button"
                    style={[styles.categoryDropdownOption, category === item.key ? styles.categoryDropdownOptionActive : null]}
                    onPress={() => {
                      setCategory(item.key);
                      closeCategoryDropdown();
                    }}
                  >
                    <Text
                      style={[
                        styles.categoryDropdownOptionText,
                        category === item.key ? styles.categoryDropdownOptionTextActive : null,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))
              ) : (
                <View style={styles.categoryDropdownEmptyOption}>
                  <Text style={styles.categoryDropdownEmptyText}>No categories found</Text>
                </View>
              )}
            </ScrollView>
          </View>
        ) : null}
      </View>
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
  categoryDropdownBlock: {
    position: "relative",
    marginBottom: 12,
  },
  categoryDropdownBlockOpen: {
    zIndex: 50,
    elevation: 10,
  },
  categoryDropdownBackdrop: {
    position: "absolute",
    top: -1000,
    right: -40,
    bottom: -1600,
    left: -40,
    zIndex: 20,
    elevation: 10,
  },
  categoryDropdownButton: {
    zIndex: 30,
    elevation: 12,
    minHeight: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate300,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  categoryDropdownButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  categoryDropdownMenu: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 40,
    elevation: 14,
    maxHeight: CATEGORY_DROPDOWN_MAX_HEIGHT,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  categoryDropdownMenuDown: {
    top: 82,
    marginTop: 8,
  },
  categoryDropdownMenuUp: {
    bottom: 58,
    marginBottom: 8,
  },
  categoryDropdownSearch: {
    minHeight: 46,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  categoryDropdownSearchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
  },
  categoryDropdownMenuContent: {
    paddingVertical: 0,
  },
  categoryDropdownOption: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
  },
  categoryDropdownOptionActive: {
    backgroundColor: colors.civicTint,
  },
  categoryDropdownOptionText: {
    fontSize: 14,
    color: colors.ink,
  },
  categoryDropdownOptionTextActive: {
    fontWeight: "700",
    color: colors.civic,
  },
  categoryDropdownEmptyOption: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  categoryDropdownEmptyText: {
    fontSize: 14,
    color: colors.slate500,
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
