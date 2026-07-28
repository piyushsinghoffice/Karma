export const ISSUE_CATEGORIES = [
  { key: "pothole", label: "Pothole" },
  { key: "road_damage", label: "Road Damage" },
  { key: "garbage", label: "Garbage" },
  { key: "broken_streetlight", label: "Broken Streetlight" },
  { key: "water_leakage", label: "Water Leakage" },
  { key: "drainage", label: "Drainage" },
  { key: "broken_footpath", label: "Broken Footpath" },
  { key: "illegal_dumping", label: "Illegal Dumping" },
  { key: "open_manhole", label: "Open Manhole" },
  { key: "traffic_signal", label: "Traffic Signal" },
  { key: "public_toilet", label: "Public Toilet" },
  { key: "park_damage", label: "Park Damage" },
  { key: "encroachment", label: "Encroachment" },
  { key: "stray_animals", label: "Stray Animals" },
  { key: "other", label: "Other" },
] as const;

export type IssueCategoryKey = (typeof ISSUE_CATEGORIES)[number]["key"];
