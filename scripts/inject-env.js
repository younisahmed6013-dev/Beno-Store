import { readFileSync, writeFileSync, globSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

const envPath = resolve(root, ".env");
let vars = {};

try {
  const envContent = readFileSync(envPath, "utf8");
  for (const line of envContent.split("\n")) {
    if (line && !line.startsWith("#") && line.includes("=")) {
      const idx = line.indexOf("=");
      vars[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
} catch {
  console.warn("No .env file found — falling back to process.env (Vercel build).");
}

const gtagId = vars.REACT_APP_GTAG_ID || process.env.REACT_APP_GTAG_ID;
if (!gtagId) {
  console.warn("REACT_APP_GTAG_ID is not set — skipping gtag injection.");
} else {
  const htmlFiles = globSync("public/**/*.html", { cwd: root });
  let count = 0;

  for (const file of htmlFiles) {
    const filePath = resolve(root, file);
    let content = readFileSync(filePath, "utf8");
    const updated = content.replaceAll("%REACT_APP_GTAG_ID%", gtagId);
    if (updated !== content) {
      writeFileSync(filePath, updated, "utf8");
      count++;
    }
  }

  console.log(`Injected REACT_APP_GTAG_ID=${gtagId} into ${count} file(s).`);
}
