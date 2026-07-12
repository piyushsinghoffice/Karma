const fs = require("fs");
const path = require("path");

const appJson = require("./app.json");

const GOOGLE_CLIENT_SUFFIX = ".apps.googleusercontent.com";

function readEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  return fs
    .readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .reduce((values, line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        return values;
      }
      const separatorIndex = trimmed.indexOf("=");
      if (separatorIndex === -1) {
        return values;
      }
      const key = trimmed.slice(0, separatorIndex).trim();
      const value = trimmed.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, "");
      values[key] = value;
      return values;
    }, {});
}

function reverseGoogleIosClientId(clientId) {
  if (!clientId || !clientId.endsWith(GOOGLE_CLIENT_SUFFIX)) {
    return "";
  }
  return `com.googleusercontent.apps.${clientId.slice(0, -GOOGLE_CLIENT_SUFFIX.length)}`;
}

const rootEnv = readEnvFile(path.resolve(__dirname, "../../.env"));
const mobileEnv = readEnvFile(path.resolve(__dirname, ".env.local"));
const googleIosClientId =
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ||
  process.env.GOOGLE_IOS_CLIENT_ID ||
  mobileEnv.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ||
  rootEnv.GOOGLE_IOS_CLIENT_ID;
const facebookAppId =
  process.env.EXPO_PUBLIC_FACEBOOK_APP_ID ||
  process.env.FACEBOOK_APP_ID ||
  mobileEnv.EXPO_PUBLIC_FACEBOOK_APP_ID ||
  rootEnv.FACEBOOK_APP_ID;
const googleIosScheme = reverseGoogleIosClientId(googleIosClientId);
const facebookScheme = facebookAppId ? `fb${facebookAppId}` : "";
const baseScheme = mobileEnv.EXPO_PUBLIC_APP_SCHEME || process.env.EXPO_PUBLIC_APP_SCHEME || appJson.expo.scheme;
const androidPackageScheme = appJson.expo.android?.package;
const schemes = [baseScheme, androidPackageScheme, googleIosScheme, facebookScheme].filter(Boolean);
const plugins = [...(appJson.expo.plugins || [])];

if (googleIosScheme && !plugins.some((plugin) => Array.isArray(plugin) && plugin[0] === "@react-native-google-signin/google-signin")) {
  plugins.push([
    "@react-native-google-signin/google-signin",
    {
      iosUrlScheme: googleIosScheme,
    },
  ]);
}

module.exports = {
  ...appJson.expo,
  scheme: Array.from(new Set(schemes)),
  plugins,
};
