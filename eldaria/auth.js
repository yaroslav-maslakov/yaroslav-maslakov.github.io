(() => {
  const CONFIG = window.ELDARIA_SUPABASE_CONFIG || window.APP_CONFIG || {};
  const SUPABASE_URL = CONFIG.supabaseUrl || CONFIG.url;
  const SUPABASE_KEY = CONFIG.supabaseAnonKey || CONFIG.publishableKey || CONFIG.anonKey;
  const LOGIN_PATH = "/eldaria/login/";
  const ACCOUNT_PATH = "/eldaria/account/";
  const AUTH_REDIRECT_ORIGIN = "https://feature-eldaria-interactive.journalist-site-staging.pages.dev";

  let client;
  function getClient() {
    if (client) return client;
    if (!window.supabase?.createClient || !SUPABASE_URL || !SUPABASE_KEY) {
      throw new Error("Не вдалося завантажити налаштування з’єднання з Ельдарією. Перевірте конфігурацію Supabase для цього середовища.");
    }
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }
    });
    return client;
  }

  function safeNext(value) {
    if (!value || typeof value !== "string" || !value.startsWith("/eldaria/") ||
        value.startsWith(LOGIN_PATH) || value.startsWith(ACCOUNT_PATH) ||
        value.startsWith("//") || value.includes("\\") ) return "/eldaria/account/";
    return value;
  }

  async function ensurePlayer(db) {
    const { error } = await db.rpc("eldaria_join_as_player");
    if (error) throw error;
    const { data, error: roleError } = await db
      .from("eldaria_user_roles")
      .select("role_id, eldaria_roles!inner(role_key)")
      .eq("user_id", (await db.auth.getUser()).data.user.id);
    if (roleError) throw roleError;
    const roles = (data || []).map(row => row.eldaria_roles?.role_key).filter(Boolean);
    if (!roles.includes("eldaria_player") && !roles.includes("eldaria_moderator") && !roles.includes("eldaria_admin")) {
      throw new Error("Для цього акаунта не вдалося підтвердити доступ до Ельдарії.");
    }
    return roles;
  }

  async function protectPage() {
    const db = getClient();
    const { data: { session }, error } = await db.auth.getSession();
    if (error) throw error;
    if (!session) {
      const next = location.pathname + location.search + location.hash;
      location.replace(LOGIN_PATH + "?next=" + encodeURIComponent(safeNext(next)));
      return false;
    }
    await ensurePlayer(db);
    document.documentElement.classList.remove("eldaria-auth-pending");
    document.body?.classList.remove("eldaria-auth-pending");
    return true;
  }

  async function initLogin() {
    const db = getClient();
    const form = document.getElementById("authForm");
    if (!form) return;
    const message = document.getElementById("authMessage");
    const submit = document.getElementById("authSubmit");
    const modeTitle = document.getElementById("authTitle");
    const modeCopy = document.getElementById("authIntro");
    const modeSwitch = document.getElementById("authModeSwitch");
    const nameField = document.getElementById("nameField");
    const passwordField = document.getElementById("passwordField");
    const forgot = document.getElementById("forgotPassword");
    const next = safeNext(new URLSearchParams(location.search).get("next"));
    const requestedMode = new URLSearchParams(location.search).get("mode");
    let mode = requestedMode === "signup" ? "signup" : requestedMode === "recovery" ? "recovery" : "login";

    function say(text, kind = "") {
      message.textContent = text;
      message.dataset.kind = kind;
    }
    function renderMode() {
      const signup = mode === "signup";
      const recovery = mode === "recovery";
      modeTitle.textContent = recovery ? "Відновлення доступу" : signup ? "Створи свій обліковий запис" : "Вхід до Ельдарії";
      modeCopy.textContent = recovery ? "Обери новий пароль, щоб знову відкрити свій літопис." : signup
        ? "Створи акаунт, щоб зберігати свою подорож у світі Ельдарії."
        : "На тебе чекає світ Ельдарії — відкривай його сторінку за сторінкою.";
      nameField.hidden = !signup;
      document.getElementById("displayName").required = signup;
      passwordField.autocomplete = signup || recovery ? "new-password" : "current-password";
      document.getElementById("passwordLabel").textContent = recovery ? "Новий пароль" : "Пароль";
      document.getElementById("password").placeholder = recovery ? "Введи новий пароль" : "Не менше 8 символів";
      submit.textContent = recovery ? "Зберегти новий пароль" : signup ? "Створити акаунт" : "Увійти";
      modeSwitch.hidden = recovery;
      modeSwitch.textContent = signup ? "Уже маєш акаунт? Увійти" : "Ще не маєш акаунта? Зареєструватися";
      forgot.hidden = signup || recovery;
      say("");
    }
    const socialProviders = [
      { id: "googleAuth", provider: "google", label: "Google", options: { queryParams: { prompt: "select_account" } } },
      { id: "appleAuth", provider: "apple", label: "Apple", options: {} },
      { id: "facebookAuth", provider: "facebook", label: "Facebook", options: { scopes: "email" } }
    ];
    socialProviders.forEach(({ id, provider, label, options }) => {
      const button = document.getElementById(id);
      button?.addEventListener("click", async () => {
        button.disabled = true;
        say("З’єднуємося з " + label + "…");
        try {
          const { error } = await db.auth.signInWithOAuth({
            provider,
            options: {
              ...options,
              redirectTo: AUTH_REDIRECT_ORIGIN + LOGIN_PATH + "?next=" + encodeURIComponent(next)
            }
          });
          if (error) throw error;
        } catch (error) {
          say(error.message || "Не вдалося увійти через " + label + ". Спробуй ще раз.", "error");
          button.disabled = false;
        }
      });
    });
    modeSwitch.addEventListener("click", () => { mode = mode === "login" ? "signup" : "login"; renderMode(); });
    forgot.addEventListener("click", async () => {
      const email = document.getElementById("email").value.trim();
      if (!email) return say("Спершу введи електронну пошту.", "error");
      forgot.disabled = true;
      const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: AUTH_REDIRECT_ORIGIN + LOGIN_PATH + "?mode=recovery" });
      forgot.disabled = false;
      say(error ? error.message : "Якщо для цієї адреси є акаунт, надішлемо лист із посиланням для відновлення пароля.", error ? "error" : "success");
    });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      submit.disabled = true;
      say("Зачекай, відчиняємо браму…");
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      try {
        if (mode === "recovery") {
          if (password.length < 8) throw new Error("Пароль має містити щонайменше 8 символів.");
          const { error } = await db.auth.updateUser({ password });
          if (error) throw error;
          say("Пароль оновлено. Твій особистий простір знову відкритий.", "success");
          setTimeout(() => location.replace(ACCOUNT_PATH), 900);
        } else if (mode === "signup") {
          const displayName = document.getElementById("displayName").value.trim();
          const { data, error } = await db.auth.signUp({
            email, password,
            options: {
              data: { application: "eldaria", display_name: displayName },
              emailRedirectTo: AUTH_REDIRECT_ORIGIN + LOGIN_PATH + "?next=" + encodeURIComponent(next)
            }
          });
          if (error) throw error;
          if (!data.session) {
            say("Майже готово! Перевір пошту та підтвердь адресу, щоб увійти до Ельдарії.", "success");
          } else {
            await ensurePlayer(db);
            location.assign(next);
          }
        } else {
          const { error } = await db.auth.signInWithPassword({ email, password });
          if (error) throw error;
          await ensurePlayer(db);
          location.assign(next);
        }
      } catch (error) {
        say(error.message || "Не вдалося виконати запит. Спробуй ще раз.", "error");
      } finally {
        submit.disabled = false;
      }
    });

    const { data: { session } } = await db.auth.getSession();
    if (session && mode !== "recovery") {
      try { await ensurePlayer(db); location.replace(next); return; }
      catch (error) { say(error.message, "error"); }
    }
    renderMode();
    // Reveal the login page after its controls are initialized.
    document.documentElement.classList.remove("eldaria-auth-pending");
    document.body.classList.remove("eldaria-auth-pending");
  }

  async function initAccount() {
    const db = getClient();
    const { data: { session }, error } = await db.auth.getSession();
    if (error) throw error;
    if (!session) {
      location.replace(LOGIN_PATH + "?next=" + encodeURIComponent(ACCOUNT_PATH));
      return;
    }
    const roles = await ensurePlayer(db);
    const user = session.user;
    const { data: profile, error: profileError } = await db
      .from("eldaria_profiles").select("display_name, avatar_url, preferences")
      .eq("user_id", user.id).maybeSingle();
    if (profileError) throw profileError;

    document.getElementById("accountEmail").textContent = user.email || "";
    document.getElementById("accountRole").textContent = roles.includes("eldaria_admin") ? "Адміністратор Ельдарії" :
      roles.includes("eldaria_moderator") ? "Модератор Ельдарії" : "Мандрівник Ельдарії";
    document.getElementById("displayName").value = profile?.display_name || user.user_metadata?.display_name || "";
    document.getElementById("profileForm").addEventListener("submit", async event => {
      event.preventDefault();
      const button = event.currentTarget.querySelector("button[type=submit]");
      button.disabled = true;
      const display_name = document.getElementById("displayName").value.trim();
      const { error } = await db.from("eldaria_profiles").upsert({ user_id: user.id, display_name, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
      const status = document.getElementById("profileMessage");
      status.textContent = error ? "Не вдалося зберегти зміни: " + error.message : "Профіль оновлено.";
      status.dataset.kind = error ? "error" : "success";
      button.disabled = false;
    });
    document.getElementById("logoutButton").addEventListener("click", async () => {
      const button = document.getElementById("logoutButton");
      button.disabled = true;
      const { error } = await db.auth.signOut();
      if (error) { button.disabled = false; document.getElementById("profileMessage").textContent = error.message; return; }
      location.replace("/eldaria/");
    });
    document.documentElement.classList.remove("eldaria-auth-pending");
    document.body.classList.remove("eldaria-auth-pending");
  }

  window.EldariaAuth = { getClient, protectPage, initLogin, initAccount, ensurePlayer, safeNext };
  document.addEventListener("DOMContentLoaded", async () => {
    const page = document.body.dataset.eldariaAuthPage;
    try {
      if (page === "protected") await protectPage();
      if (page === "login") await initLogin();
      if (page === "account") await initAccount();
    } catch (error) {
      if (page === "protected") {
        const next = location.pathname + location.search + location.hash;
        location.replace(LOGIN_PATH + "?next=" + encodeURIComponent(safeNext(next)));
        return;
      }
      const message = document.getElementById("authMessage") || document.getElementById("profileMessage");
      if (message) { message.textContent = error.message || "Помилка авторизації."; message.dataset.kind = "error"; }
      document.documentElement.classList.remove("eldaria-auth-pending");
      document.body.classList.remove("eldaria-auth-pending");
    }
  });
})();