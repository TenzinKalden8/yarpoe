export const demoProjectId = "demo-yarpoe-web";

export function requireEmulatorConfig(env: Readonly<Record<string, string | undefined>>) {
  const host = env.FIRESTORE_EMULATOR_HOST;
  const port = host?.match(/^127\.0\.0\.1:([1-9]\d{0,4})$/)?.[1];
  if (env.YARPOE_DATA_SOURCE !== "emulator" || env.YARPOE_FIREBASE_PROJECT_ID !== demoProjectId ||
      !host || !port || Number(port) > 65535) {
    throw new Error("Yarpoe requires its demo project and a loopback Firestore emulator.");
  }
  return { projectId: demoProjectId, host };
}
