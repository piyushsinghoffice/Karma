const fs = require("fs");
const path = require("path");

const indexPath = path.join(__dirname, "..", "node_modules", "react-native", "index.js");
const before = "require('./Libraries/ReactNative/I18nManager').default";
const after = "require('./Libraries/ReactNative/I18nManager.js').default";

if (!fs.existsSync(indexPath)) {
  process.exit(0);
}

const source = fs.readFileSync(indexPath, "utf8");
if (source.includes(after)) {
  process.exit(0);
}

if (!source.includes(before)) {
  console.warn("React Native I18nManager require pattern was not found; skipping patch.");
  process.exit(0);
}

fs.writeFileSync(indexPath, source.replace(before, after));
console.log("Patched react-native/index.js I18nManager require.");
