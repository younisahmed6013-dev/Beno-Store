import { readFileSync, writeFileSync, globSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

const envPath = resolve(root, ".env");
let envContent;
try {
  envContent = readFileSync(envPath, "utf8");
} catch {
  console.error("No .env file found. Copy .env.example to .env and set REACT_APP_GTAG_ID.");
  process.exit(1);
}

const vars = Object.fromEntries(
  envContent
    .split("\n")
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const idx = line.indexOf("=");
      return [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    })
);

const gtagId = vars.REACT_APP_GTAG_ID;
if (!gtagId) {
  console.error("REACT_APP_GTAG_ID is not set in .env");
  process.exit(1);
}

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
