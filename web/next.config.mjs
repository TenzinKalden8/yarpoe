import { readDeploymentConfig } from "./src/lib/deployment-config.mjs";

export default function nextConfig() {
  readDeploymentConfig(process.env);
  return {};
}
