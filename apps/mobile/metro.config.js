const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

config.resolver.unstable_enablePackageExports = false;
config.resolver.useWatchman = false;
config.watcher.unstable_lazySha1 = false;
config.watcher.watchman = {
  ...config.watcher.watchman,
  useWatchman: false,
};

module.exports = config;
