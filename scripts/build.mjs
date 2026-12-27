import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "dist");
const env = process.env.APP_ENV;
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const expectedRefs = {
  staging: "fjdwyhzfqchrnxozeitv",
  production: "jtplvfweyguheyqyewal"
};

if (!Object.hasOwn(expectedRefs, env)) {
  throw new Error("APP_ENV must be exactly 'staging' or 'production'.");
}
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY are required.");
}
const expectedUrl = `https://${expectedRefs[env]}.supabase.co`;
if (supabaseUrl.replace(/\/$/, "") !== expectedUrl) {
  throw new Error(`Supabase URL does not match APP_ENV=${env}. Expected ${expectedUrl}.`);
}
if (/service[_-]?role/i.test(supabaseAnonKey)) {
  throw new Error("A privileged service-role credential must never be used in the browser.");
}
if (process.argv.includes("--check-only")) {
  console.log(`Config check passed for ${env} (${expectedRefs[env]}).`);
  process.exit(0);
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const excluded = new Set([".git", "node_modules", "dist", ".wrangler"]);
fs.cpSync(root, out, {
  recursive: true,
  filter: source => !excluded.has(path.basename(source)) &&
    !source.includes(path.sep + ".git" + path.sep) &&
    !source.includes(path.sep + "node_modules" + path.sep)
});
const configPath = path.join(out, "assets", "js", "app-config.js");
fs.mkdirSync(path.dirname(configPath), { recursive: true });
fs.writeFileSync(configPath, `// Generated during build. Public browser configuration only.
window.APP_CONFIG = Object.freeze({
  environment: ${JSON.stringify(env)},
  supabaseUrl: ${JSON.stringify(expectedUrl)},
  supabaseAnonKey: ${JSON.stringify(supabaseAnonKey)}
});
`, "utf8");

// Verify that no hard-coded Supabase project URL remains in built application source.
const scan = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) scan(file);
    else if (/\.(html|js)$/.test(entry.name) && !file.endsWith("app-config.js")) {
      const text = fs.readFileSync(file, "utf8");
      if (/https:\/\/[a-z0-9]+\.supabase\.co/i.test(text) || /sb_publishable_[A-Za-z0-9_-]+/.test(text)) {
        throw new Error(`Hard-coded Supabase configuration found in ${path.relative(out, file)}`);
      }
      if (/service_role|service-role/i.test(text)) {
        throw new Error(`Privileged service-role reference found in ${path.relative(out, file)}`);
      }
    }
  }
};
scan(out);
console.log(`Built ${env} site with isolated Supabase project ${expectedRefs[env]}.`);
