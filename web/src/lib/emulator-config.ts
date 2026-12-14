export const demoProjectId = "demo-yarpoe-web";

function loopbackHost(host: string | undefined) {
  const port = host?.match(/^127\.0\.0\.1:([1-9]\d{0,4})$/)?.[1];
  return host && port && Number(port) <= 65535 ? host : undefined;
}

export function requireEmulatorConfig(env: Readonly<Record<string, string | undefined>>) {
  const host = loopbackHost(env.FIRESTORE_EMULATOR_HOST);
  if (env.YARPOE_DATA_SOURCE !== "emulator" || env.YARPOE_FIREBASE_PROJECT_ID !== demoProjectId ||
      !host) {
    throw new Error("Yarpoe requires its demo project and a loopback Firestore emulator.");
  }
  return { projectId: demoProjectId, host };
}

export function requireAuthEmulatorConfig(env: Readonly<Record<string, string | undefined>>) {
  const firestore = requireEmulatorConfig(env);
  const authHost = loopbackHost(env.FIREBASE_AUTH_EMULATOR_HOST);
  if (!authHost) throw new Error("Yarpoe requires a loopback Authentication emulator.");
  return { ...firestore, authHost };
}
