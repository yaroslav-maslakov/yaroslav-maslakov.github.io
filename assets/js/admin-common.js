(() => {
  const SUPABASE_URL = "https://jtplvfweyguheyqyewal.supabase.co";

  // Встав сюди legacy anon key — той самий, що вже працює
  // у файлі assets/js/site.js. Не використовуй service_role.
  const SUPABASE_KEY = "ВСТАВ_LEGACY_ANON_KEY";

  const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      auth: {
        flowType: "pkce",
        detectSessionInUrl: true,
        persistSession: true
      }
    }
  );

  async function requireAdmin() {
    const { data, error } = await db.auth.getSession();

    if (error || !data?.session) {
      console.error("Помилка отримання сесії:", error);
      location.replace("/admin/login.html");
      return null;
    }

    const user = data.session.user;

    const { data: profile, error: profileError } = await db
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Помилка перевірки профілю:", profileError);
      alert("Не вдалося перевірити права доступу. Перевірте з'єднання та налаштування Supabase.");
      return null;
    }

    if (!profile || profile.role !== "admin") {
      console.warn("Доступ відхилено. Роль профілю:", profile?.role);
      await db.auth.signOut();
      alert("Доступ дозволено лише адміністратору.");
      location.replace("/admin/login.html");
      return null;
    }

    document.body.classList.remove("admin-auth-pending");
    document.body.classList.add("admin-auth-ready");

    return { user, session: data.session };
  }

  async function logout() {
    await db.auth.signOut();
    location.replace("/admin/login.html");
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-logout]").forEach(button => {
      button.addEventListener("click", logout);
    });
  });

  window.AdminApp = { db, requireAdmin, logout };
})();
