const { withAndroidManifest } = require('expo/config-plugins');

const PELVIFLOW_PACKAGE = 'com.pelviflow.app';

/**
 * Adds Android 11+ <queries><package android:name="com.pelviflow.app" /></queries>
 * so IronVital can detect and launch the PelviFlow companion app cleanly after workouts.
 */
module.exports = function withPelviFlowQueries(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    if (!manifest.queries) {
      manifest.queries = [{}];
    }
    const queriesBlock = manifest.queries[0] || {};
    const existingPackages = queriesBlock.package || [];
    const alreadyPresent = existingPackages.some(
      (entry) => entry.$ && entry.$['android:name'] === PELVIFLOW_PACKAGE
    );
    if (!alreadyPresent) {
      queriesBlock.package = [
        ...existingPackages,
        { $: { 'android:name': PELVIFLOW_PACKAGE } },
      ];
    }
    manifest.queries[0] = queriesBlock;
    return modConfig;
  });
};
