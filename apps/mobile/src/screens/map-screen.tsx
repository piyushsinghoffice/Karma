import { useMemo, useState } from "react";
import { NativeModules, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Bell, ChevronDown, CirclePlus, Search } from "lucide-react-native";
import { WebView } from "react-native-webview";

import { IssueCard } from "@/components/issue-card";
import { Screen } from "@/components/screen";
import { ISSUE_CATEGORIES } from "@/constants/issue-categories";
import { useMapIssues } from "@/hooks/use-map-issues";
import { colors } from "@/theme";
import type { Issue } from "@/types";

const CATEGORY_FILTERS = [
  { key: "all", label: "All categories" },
  ...ISSUE_CATEGORIES,
] as const;

const STATUS_FILTERS = [
  { key: "all", label: "All statuses" },
  { key: "open", label: "Open" },
  { key: "verified", label: "Verified" },
  { key: "acknowledged", label: "Acknowledged" },
  { key: "in_progress", label: "In Progress" },
  { key: "resolved", label: "Resolved" },
  { key: "reopened", label: "Reopened" },
  { key: "closed", label: "Closed" },
  { key: "rejected", label: "Rejected" },
] as const;

const LAYER_FILTERS = [
  { key: "markers", label: "Markers" },
  { key: "heatmap", label: "Heatmap" },
] as const;

const DEFAULT_CENTER: [number, number] = [77.209, 28.6139];
const MAPLIBRE_AVAILABLE = Boolean(NativeModules.MLRNModule);
type FilterOption = { key: string; label: string };
const MAP_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "osm",
      type: "raster",
      source: "osm",
    },
  ],
};

export function MapScreen({ navigation }: any) {
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [layerMode, setLayerMode] = useState<(typeof LAYER_FILTERS)[number]["key"]>("markers");
  const [openDropdown, setOpenDropdown] = useState<"category" | "status" | null>(null);
  const issuesQuery = useMapIssues({ category, status });
  const { data } = issuesQuery;
  const issues = data?.results ?? [];
  const mapCenter = useMemo(() => getMapCenter(issues), [issues]);
  const geojson = useMemo(() => buildFeatureCollection(issues), [issues]);
  const MapLibre = MAPLIBRE_AVAILABLE ? require("@maplibre/maplibre-react-native") : null;

  return (
    <Screen
      title="Public map"
      subtitle="Explore issue markers, filters, and heatmap-ready data layers."
      leftAction={{
        icon: <CirclePlus size={20} color={colors.civic} />,
        label: "Report issue",
        onPress: () => navigation.navigate("Report"),
      }}
      rightAction={{
        icon: <Bell size={20} color={colors.civic} />,
        label: "Notifications",
        onPress: () => navigation.navigate("Notifications"),
      }}
      refreshing={issuesQuery.isRefetching}
      onRefresh={() => issuesQuery.refetch().then(() => undefined)}
    >
      {openDropdown ? (
        <Pressable testID="map-filter-dropdown-backdrop" style={styles.dropdownBackdrop} onPress={() => setOpenDropdown(null)} />
      ) : null}
      <View style={[styles.dropdownGrid, openDropdown ? styles.dropdownGridOpen : null]}>
        <FilterDropdown
          label="Category"
          options={CATEGORY_FILTERS}
          selectedKey={category}
          onSelect={setCategory}
          open={openDropdown === "category"}
          onOpenChange={(open) => setOpenDropdown(open ? "category" : null)}
          searchable
        />
        <FilterDropdown
          label="Status"
          options={STATUS_FILTERS}
          selectedKey={status}
          onSelect={setStatus}
          open={openDropdown === "status"}
          onOpenChange={(open) => setOpenDropdown(open ? "status" : null)}
        />
      </View>
      <Text style={styles.sectionLabel}>Layer</Text>
      <View style={styles.filterWrap}>
        {LAYER_FILTERS.map((item) => (
          <FilterChip
            key={item.key}
            active={layerMode === item.key}
            label={item.label}
            onPress={() => setLayerMode(item.key)}
          />
        ))}
      </View>
      <View style={styles.mapCard}>
        {MapLibre ? (
          <MapLibre.MapView
            style={styles.mapCanvas}
            mapStyle={MAP_STYLE}
            logoEnabled={false}
            attributionEnabled={false}
            compassEnabled
          >
            <MapLibre.Camera
              defaultSettings={{
                centerCoordinate: mapCenter,
                zoomLevel: issues.length ? 12 : 10,
              }}
            />
            <MapLibre.ShapeSource
              id="issues-source"
              shape={geojson}
              onPress={(event: { features?: Array<{ properties?: { issueId?: number } }> }) => {
                const issueId = event.features?.[0]?.properties?.issueId;
                if (issueId) {
                  navigation.navigate("IssueDetails", { issueId });
                }
              }}
            >
              <MapLibre.CircleLayer
                id="issues-circle-layer"
                style={{
                  circleColor: layerMode === "markers" ? colors.civic : "rgba(15, 118, 110, 0.18)",
                  circleRadius: layerMode === "markers" ? 6 : 10,
                  circleStrokeColor: colors.white,
                  circleStrokeWidth: layerMode === "markers" ? 2 : 0,
                  circleOpacity: layerMode === "markers" ? 0.95 : 0.2,
                }}
              />
              {layerMode === "heatmap" ? (
                <MapLibre.HeatmapLayer
                  id="issues-heatmap-layer"
                  style={{
                    heatmapIntensity: 0.8,
                    heatmapRadius: 22,
                    heatmapOpacity: 0.85,
                    heatmapColor: [
                      "interpolate",
                      ["linear"],
                      ["heatmap-density"],
                      0,
                      "rgba(15, 118, 110, 0)",
                      0.2,
                      "rgba(15, 118, 110, 0.25)",
                      0.4,
                      "rgba(34, 197, 94, 0.35)",
                      0.6,
                      "rgba(245, 158, 11, 0.45)",
                      0.8,
                      "rgba(249, 115, 22, 0.65)",
                      1,
                      "rgba(220, 38, 38, 0.9)",
                    ],
                  }}
                />
              ) : null}
            </MapLibre.ShapeSource>
          </MapLibre.MapView>
        ) : (
          <View style={styles.mapFallback}>
            <WebView
              originWhitelist={["*"]}
              source={{ html: buildWebMapHtml(issues, mapCenter, layerMode) }}
              style={styles.webMap}
              javaScriptEnabled
              onMessage={(event) => {
                const issueId = Number(event.nativeEvent.data);
                if (issueId) {
                  navigation.navigate("IssueDetails", { issueId });
                }
              }}
            />
          </View>
        )}
      </View>
      {issues.map((issue: Issue) => (
        <IssueCard
          key={issue.id}
          issue={issue}
          onPress={() => navigation.navigate("IssueDetails", { issueId: issue.id })}
        />
      ))}
    </Screen>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.filterChip, active ? styles.filterChipActive : null]} onPress={onPress}>
      <Text style={[styles.filterText, active ? styles.filterTextActive : null]}>{label}</Text>
    </Pressable>
  );
}

function FilterDropdown({
  label,
  options,
  selectedKey,
  onSelect,
  open,
  onOpenChange,
  searchable = false,
}: {
  label: string;
  options: readonly FilterOption[];
  selectedKey: string;
  onSelect: (key: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  searchable?: boolean;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const selected = options.find((option) => option.key === selectedKey) ?? options[0];
  const filteredOptions = searchable
    ? options.filter((option) => option.label.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : options;

  function setOpen(nextOpen: boolean) {
    if (!nextOpen) {
      setSearchQuery("");
    }
    onOpenChange(nextOpen);
  }

  return (
    <View style={[styles.dropdownBlock, open ? styles.dropdownBlockOpen : null]}>
      <Text style={styles.sectionLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} filter`}
        style={styles.dropdownButton}
        onPress={() => setOpen(!open)}
      >
        <Text style={styles.dropdownButtonText}>{selected.label}</Text>
        <ChevronDown size={18} color={colors.slate600} />
      </Pressable>
      {open ? (
        <View style={styles.dropdownMenu}>
          {searchable ? (
            <View style={styles.dropdownSearch}>
              <Search size={16} color={colors.slate500} />
              <TextInput
                accessibilityLabel={`${label} search`}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Search categories"
                placeholderTextColor={colors.slate500}
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={styles.dropdownSearchInput}
              />
            </View>
          ) : null}
          <ScrollView nestedScrollEnabled showsVerticalScrollIndicator contentContainerStyle={styles.dropdownMenuContent}>
            {filteredOptions.length ? (
              filteredOptions.map((option) => (
                <Pressable
                  key={option.key}
                  accessibilityRole="button"
                  style={[styles.dropdownOption, selectedKey === option.key ? styles.dropdownOptionActive : null]}
                  onPress={() => {
                    onSelect(option.key);
                    setOpen(false);
                  }}
                >
                  <Text style={[styles.dropdownOptionText, selectedKey === option.key ? styles.dropdownOptionTextActive : null]}>
                    {option.label}
                  </Text>
                </Pressable>
              ))
            ) : (
              <View style={styles.dropdownEmptyOption}>
                <Text style={styles.dropdownEmptyText}>No categories found</Text>
              </View>
            )}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

function hasValidCoordinates(issue: Issue) {
  return Number.isFinite(Number(issue.latitude)) && Number.isFinite(Number(issue.longitude));
}

function getMapCenter(issues: Issue[]): [number, number] {
  const validIssues = issues.filter(hasValidCoordinates);
  if (!validIssues.length) {
    return DEFAULT_CENTER;
  }

  const totals = validIssues.reduce(
    (accumulator, issue) => ({
      latitude: accumulator.latitude + Number(issue.latitude),
      longitude: accumulator.longitude + Number(issue.longitude),
    }),
    { latitude: 0, longitude: 0 },
  );

  return [totals.longitude / validIssues.length, totals.latitude / validIssues.length];
}

function buildFeatureCollection(issues: Issue[]) {
  return {
    type: "FeatureCollection" as const,
    features: issues
      .filter(hasValidCoordinates)
      .map((issue) => ({
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: [Number(issue.longitude), Number(issue.latitude)],
        },
        properties: {
          issueId: issue.id,
          status: issue.status,
          category: issue.category,
          confidence: Number(issue.community_confidence),
        },
      })),
  };
}

function buildWebMapHtml(
  issues: Issue[],
  mapCenter: [number, number],
  layerMode: (typeof LAYER_FILTERS)[number]["key"],
) {
  const markers = issues
    .filter(hasValidCoordinates)
    .map((issue) => ({
      id: issue.id,
      title: issue.title,
      category: issue.category,
      status: issue.status,
      confidence: Number(issue.community_confidence),
      latitude: Number(issue.latitude),
      longitude: Number(issue.longitude),
    }));

  return `
<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <link
      rel="stylesheet"
      href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
      crossorigin=""
    />
    <style>
      html, body, #map { height: 100%; margin: 0; padding: 0; }
      body { background: #f5f1e8; }
      .issue-popup { font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
      .issue-popup strong { display: block; margin-bottom: 4px; }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
      integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="
      crossorigin=""></script>
    <script>
      const map = L.map('map', { zoomControl: true }).setView([${mapCenter[1]}, ${mapCenter[0]}], ${markers.length ? 13 : 10});
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      const issues = ${JSON.stringify(markers)};
      const bounds = [];

      issues.forEach((issue) => {
        const latlng = [issue.latitude, issue.longitude];
        bounds.push(latlng);
        const marker = ${
          layerMode === "heatmap"
            ? `L.circleMarker(latlng, {
                radius: Math.max(10, Math.min(24, 8 + (issue.confidence / 8))),
                fillColor: '#0f766e',
                fillOpacity: 0.28,
                color: '#0f766e',
                weight: 1
              })`
            : `L.marker(latlng)`
        };
        marker
          .addTo(map)
          .bindPopup(\`<div class="issue-popup"><strong>\${issue.title}</strong>\${issue.category.replaceAll('_', ' ')} • \${issue.status.replaceAll('_', ' ')}<br/>Tap for details</div>\`)
          .on('click', () => {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(String(issue.id));
            }
          });
      });

      if (bounds.length) {
        map.fitBounds(bounds, { padding: [24, 24] });
      }
    </script>
  </body>
</html>
  `;
}

const styles = StyleSheet.create({
  sectionLabel: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: colors.slate600,
  },
  filterWrap: {
    marginBottom: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  dropdownGrid: {
    marginBottom: 12,
    gap: 12,
  },
  dropdownGridOpen: {
    zIndex: 60,
    elevation: 12,
  },
  dropdownBackdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: -1600,
    left: 0,
    zIndex: 20,
    elevation: 6,
  },
  dropdownBlock: {
    position: "relative",
  },
  dropdownBlockOpen: {
    zIndex: 50,
    elevation: 10,
  },
  dropdownButton: {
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
  dropdownButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  dropdownMenu: {
    position: "absolute",
    top: 82,
    left: 0,
    right: 0,
    zIndex: 40,
    elevation: 14,
    marginTop: 8,
    marginBottom: 4,
    maxHeight: 260,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  dropdownMenuContent: {
    paddingVertical: 0,
  },
  dropdownSearch: {
    minHeight: 46,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dropdownSearchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
  },
  dropdownOption: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
  },
  dropdownOptionActive: {
    backgroundColor: colors.civicTint,
  },
  dropdownOptionText: {
    fontSize: 14,
    color: colors.ink,
  },
  dropdownOptionTextActive: {
    fontWeight: "700",
    color: colors.civic,
  },
  dropdownEmptyOption: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dropdownEmptyText: {
    fontSize: 14,
    color: colors.slate500,
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.slate300,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  filterChipActive: {
    borderColor: colors.civic,
    backgroundColor: colors.civicTint,
  },
  filterText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "500",
  },
  filterTextActive: {
    color: colors.civic,
  },
  mapCard: {
    marginBottom: 16,
    borderRadius: 24,
    backgroundColor: colors.white,
    padding: 12,
  },
  mapCanvas: {
    height: 240,
    borderRadius: 20,
    overflow: "hidden",
  },
  mapFallback: {
    height: 240,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.paper,
    overflow: "hidden",
  },
  webMap: {
    flex: 1,
    borderRadius: 20,
    overflow: "hidden",
  },
});
