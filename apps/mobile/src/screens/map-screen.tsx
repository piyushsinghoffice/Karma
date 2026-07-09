import { useMemo, useState } from "react";
import { NativeModules, Pressable, StyleSheet, Text, View } from "react-native";
import { Bell, CirclePlus } from "lucide-react-native";
import { WebView } from "react-native-webview";

import { IssueCard } from "@/components/issue-card";
import { Screen } from "@/components/screen";
import { useMapIssues } from "@/hooks/use-map-issues";
import { colors } from "@/theme";
import type { Issue } from "@/types";

const CATEGORY_FILTERS = [
  { key: "all", label: "All" },
  { key: "pothole", label: "Pothole" },
  { key: "garbage", label: "Garbage" },
  { key: "broken_streetlight", label: "Streetlight" },
  { key: "drainage", label: "Drainage" },
];

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "verified", label: "Verified" },
  { key: "resolved", label: "Resolved" },
  { key: "reopened", label: "Reopened" },
];

const LAYER_FILTERS = [
  { key: "markers", label: "Markers" },
  { key: "heatmap", label: "Heatmap" },
] as const;

const DEFAULT_CENTER: [number, number] = [77.209, 28.6139];
const MAPLIBRE_AVAILABLE = Boolean(NativeModules.MLRNModule);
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
      <Text style={styles.sectionLabel}>Category</Text>
      <View style={styles.filterWrap}>
        {CATEGORY_FILTERS.map((item) => (
          <FilterChip
            key={item.key}
            active={category === item.key}
            label={item.label}
            onPress={() => setCategory(item.key)}
          />
        ))}
      </View>
      <Text style={styles.sectionLabel}>Status</Text>
      <View style={styles.filterWrap}>
        {STATUS_FILTERS.map((item) => (
          <FilterChip
            key={item.key}
            active={status === item.key}
            label={item.label}
            onPress={() => setStatus(item.key)}
          />
        ))}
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
        <Text style={styles.mapHeading}>Public issue map</Text>
        <Text style={styles.mapSubheading}>
          {issues.length} issues in current filter • {layerMode === "heatmap" ? "density view" : "individual markers"}
        </Text>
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
            <Text style={styles.mapFallbackTitle}>Interactive map fallback</Text>
            <Text style={styles.mapFallbackBody}>
              Expo Go cannot load the native MapLibre module, so Karma uses an embedded OpenStreetMap view during development.
            </Text>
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
    padding: 20,
  },
  mapHeading: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.ink,
  },
  mapSubheading: {
    marginTop: 6,
    fontSize: 13,
    color: colors.slate600,
  },
  mapCanvas: {
    marginTop: 16,
    height: 240,
    borderRadius: 20,
    overflow: "hidden",
  },
  mapFallback: {
    marginTop: 16,
    minHeight: 320,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.paper,
    padding: 20,
    justifyContent: "center",
  },
  mapFallbackTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.ink,
  },
  mapFallbackBody: {
    marginTop: 8,
    marginBottom: 14,
    color: colors.slate600,
    lineHeight: 20,
  },
  webMap: {
    height: 240,
    borderRadius: 20,
    overflow: "hidden",
  },
});
