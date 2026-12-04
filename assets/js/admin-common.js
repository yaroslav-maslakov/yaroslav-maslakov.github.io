(() => {
  const SUPABASE_URL = "https://jtplvfweyguheyqyewal.supabase.co";

  // Встав сюди legacy anon key — той самий, що вже працює
  // у файлі assets/js/site.js. Не використовуй service_role.
  const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp0cGx2ZndleWd1aGV5cXlld2FsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA4NzEyMzIsImV4cCI6MjEwNjQ0NzIzMn0.VLbGVDdAGbCqIMK2DxfEm7ZS0cITPboqiHjeVbTtU5I";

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


  document.addEventListener("DOMContentLoaded", () => {
    const menuButton = document.querySelector(".menu-toggle");
    const menu = document.querySelector("header .admin-nav");
    const setMenu = (open) => {
      if (!menuButton || !menu) return;
      menu.classList.toggle("menu-open", open);
      menuButton.textContent = open ? "ЗАКРИТИ" : "МЕНЮ";
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
    };
    if (menuButton && menu) {
      menuButton.addEventListener("click", () => setMenu(!menu.classList.contains("menu-open")));
      document.addEventListener("click", event => {
        if (!menu.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
      });
      document.addEventListener("keydown", event => {
        if (event.key === "Escape") setMenu(false);
      });
      menu.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setMenu(false)));
      window.addEventListener("resize", () => {
        if (window.innerWidth > 1050) setMenu(false);
      });
    }
    const current = location.pathname.replace(/\/$/, "");
    document.querySelectorAll("header .admin-nav a").forEach(link => {
      const target = new URL(link.href, location.origin).pathname.replace(/\/$/, "");
      if (target === current) link.classList.add("active");
    });
  });

  window.AdminApp = { db, requireAdmin, logout };
})();
