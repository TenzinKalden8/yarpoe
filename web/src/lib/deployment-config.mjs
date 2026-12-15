// @ts-check

export const demoProjectId = "demo-yarpoe-web";

/** @typedef {Readonly<Record<string, string | undefined>>} Environment */

/** @param {string | undefined} host */
function loopbackHost(host) {
  const port = host?.match(/^127\.0\.0\.1:([1-9]\d{0,4})$/)?.[1];
  return host && port && Number(port) <= 65535 ? host : undefined;
}

/**
 * @param {Environment} env
 * @returns {{ mode: "fixtures" } | { mode: "emulator", projectId: string, host: string, authHost: string }}
 */
export function readDeploymentConfig(env) {
  const environment = env.YARPOE_ENVIRONMENT;
  const mode = env.YARPOE_DATA_SOURCE;

  // These hosting signals also catch local settings copied into those runtimes.
  if (environment === "hosted" || env.VERCEL === "1" || env.VERCEL_ENV || env.K_SERVICE || env.K_REVISION) {
    throw new Error("Hosted Yarpoe is disabled until a live data source is implemented.");
  }
  if (environment !== "local") {
    throw new Error("Set YARPOE_ENVIRONMENT=local for a local Yarpoe run.");
  }

  const projectId = env.YARPOE_FIREBASE_PROJECT_ID;
  const projectHints = [env.GOOGLE_CLOUD_PROJECT, env.GCLOUD_PROJECT, env.GCP_PROJECT];
  const firestoreHost = env.FIRESTORE_EMULATOR_HOST;
  const authEmulatorHost = env.FIREBASE_AUTH_EMULATOR_HOST;
  if (env.GOOGLE_APPLICATION_CREDENTIALS || env.FIREBASE_CONFIG) {
    throw new Error("Remove Firebase credential and app configuration overrides from the local Yarpoe environment.");
  }

  if (mode === "fixtures") {
    if (projectId || projectHints.some(Boolean) || firestoreHost || authEmulatorHost) {
      throw new Error("Local fixture mode cannot be combined with Firebase project or emulator settings.");
    }
    return { mode };
  }
  if (mode !== "emulator") {
    throw new Error("Set YARPOE_DATA_SOURCE to fixtures or emulator for a local Yarpoe run.");
  }

  const host = loopbackHost(firestoreHost);
  const authHost = loopbackHost(authEmulatorHost);
  if (projectId !== demoProjectId || projectHints.some((id) => id && id !== demoProjectId) || !host || !authHost) {
    throw new Error("Emulator mode requires demo-yarpoe-web and loopback hosts for Firestore and Authentication.");
  }
  return { mode, projectId, host, authHost };
}

/** @param {Environment} env */
export function requireEmulatorConfig(env) {
  const config = readDeploymentConfig(env);
  if (config.mode !== "emulator") {
    throw new Error("This operation requires Yarpoe's local emulator mode.");
  }
  return config;
}
