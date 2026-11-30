(() => {
  const SUPABASE_URL="https://jtplvfweyguheyqyewal.supabase.co";
  const SUPABASE_KEY="sb_publishable_jAg0m8G8Pj30tCF7qND3ydQ_-WDv4EhP";
  const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true}});
  async function requireAdmin(){
    const {data,error}=await db.auth.getSession();
    if(error||!data.session){location.replace('/admin/login.html');return null;}
    const user=data.session.user;
    const profile=await db.from('profiles').select('role').eq('id',user.id).maybeSingle();
    if(profile.error||profile.data?.role!=='admin'){
      await db.auth.signOut();
      alert('Доступ дозволено лише адміністратору.');
      location.replace('/admin/login.html');return null;
    }
    document.body.classList.remove('admin-auth-pending');document.body.classList.add('admin-auth-ready');
    return {user,session:data.session};
  }
  async function logout(){await db.auth.signOut();location.replace('/admin/login.html');}
  document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('[data-logout]').forEach(b=>b.addEventListener('click',logout)));
  window.AdminApp={db,requireAdmin,logout};
})();
