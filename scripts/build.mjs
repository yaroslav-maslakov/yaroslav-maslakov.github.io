import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "dist");
const env = process.env.APP_ENV;
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const ga4MeasurementId = env === "production" ? (process.env.GA4_MEASUREMENT_ID || "") : "";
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
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (excluded.has(entry.name)) continue;
  const source = path.join(root, entry.name);
  fs.cpSync(source, path.join(out, entry.name), {
    recursive: true,
    filter: item => !item.includes(path.sep + ".git" + path.sep) &&
      !item.includes(path.sep + "node_modules" + path.sep) &&
      !item.includes(path.sep + "dist" + path.sep)
  });
}
const configPath = path.join(out, "assets", "js", "app-config.js");
fs.mkdirSync(path.dirname(configPath), { recursive: true });
fs.writeFileSync(configPath, `// Generated during build. Public browser configuration only.
window.APP_CONFIG = Object.freeze({
  environment: ${JSON.stringify(env)},
  supabaseUrl: ${JSON.stringify(expectedUrl)},
  supabaseAnonKey: ${JSON.stringify(supabaseAnonKey)}
});
`, "utf8");

// Generate the same GA4 runtime config for both environments. Staging always remains disabled.
const ga4ConfigPath = path.join(out, "assets", "js", "ga4-config.js");
fs.mkdirSync(path.dirname(ga4ConfigPath), { recursive: true });
if (env === "production" && ga4MeasurementId && !/^G-[A-Z0-9]+$/.test(ga4MeasurementId)) {
  throw new Error("GA4_MEASUREMENT_ID must be a valid GA4 Measurement ID (G-XXXXXXXXXX).");
}
fs.writeFileSync(ga4ConfigPath, `// Generated during build. GA4 is enabled only in production.\nwindow.GA4_MEASUREMENT_ID = ${JSON.stringify(ga4MeasurementId)};\nwindow.GA4_ENABLED = ${JSON.stringify(env === "production" && Boolean(ga4MeasurementId))};\n`, "utf8");

// Ensure every page loads the generated config before shared or inline Supabase code.
const wireConfig = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) wireConfig(file);
    else if (entry.name.endsWith(".html")) {
      let html = fs.readFileSync(file, "utf8");
      const tag = '<script src="/assets/js/app-config.js"></script>';
      if (html.includes("/assets/js/site.js") && !html.includes(tag)) {
        html = html.replace('<script src="/assets/js/site.js"></script>', tag + '<script src="/assets/js/site.js"></script>');
      }
      if (html.includes("/assets/js/admin-common.js") && !html.includes(tag)) {
        html = html.replace('<script src="/assets/js/admin-common.js"></script>', tag + '<script src="/assets/js/admin-common.js"></script>');
      }
      if (/window\.APP_CONFIG/.test(html) && !html.includes(tag)) {
        html = html.replace('</head>', tag + '</head>');
      }
      fs.writeFileSync(file, html, "utf8");
    }
  }
};
wireConfig(out);

// Load the same GA4 environment config on every page. Only public pages load the tracking script.
const wireGA4 = (dir, isAdmin = false) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) wireGA4(file, isAdmin || entry.name === "admin");
    else if (entry.name.endsWith(".html")) {
      let html = fs.readFileSync(file, "utf8");
      const configTag = '<script src="/assets/js/ga4-config.js"></script>';
      const loaderTag = '<script src="/assets/js/ga4-loader.js"></script>';
      if (!html.includes(configTag)) {
        html = html.replace("</head>", configTag + "</head>");
        if (!isAdmin) html = html.replace("</body>", loaderTag + "</body>");
      } else if (!isAdmin && !html.includes(loaderTag)) {
        html = html.replace("</body>", loaderTag + "</body>");
      }
      fs.writeFileSync(file, html, "utf8");
    }
  }
};
wireGA4(out);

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
      if (/SUPABASE_SERVICE_ROLE_KEY\s*=|service_role\s*[:=]\s*["\x27`]/i.test(text)) {
        throw new Error(`Privileged service-role reference found in ${path.relative(out, file)}`);
      }
    }
  }
};
scan(out);
console.log(`Built ${env} site with isolated Supabase project ${expectedRefs[env]}.`);
