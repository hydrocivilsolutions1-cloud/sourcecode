import { supabase } from "./supabase.js";

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

export async function getUser() {
  const session = await getSession();
  if (!session) return null;
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", session.user.id)
    .single();
  if (error) return null;
  return data;
}

// Race-condition-safe version: retries once, then self-heals by creating the
// users row if Supabase trigger hasn't fired yet (common right after sign-up).
export async function getUserSafe(defaultRole = "buyer") {
  let user = await getUser();
  if (user) return user;

  // Wait and retry once
  await new Promise(r => setTimeout(r, 1500));
  user = await getUser();
  if (user) return user;

  // Still missing — create the row from auth metadata
  const { data: { user: authUser } } = await supabase.auth.getUser();
  if (!authUser) return null;
  await supabase.from("users").upsert({
    id: authUser.id,
    email: authUser.email,
    full_name: authUser.user_metadata?.full_name || "",
    role: defaultRole,
  });
  if (defaultRole === "seller") {
    await supabase.from("seller_profiles").upsert({ user_id: authUser.id });
  }
  return await getUser();
}

export async function requireAuth(redirectTo = "/auth.html") {
  const session = await getSession();
  if (!session) {
    window.location.href = redirectTo;
    return null;
  }
  return session;
}

export async function requireRole(role, redirectTo = "/dashboard.html") {
  const user = await getUser();
  if (!user || user.role !== role) {
    window.location.href = redirectTo;
    return null;
  }
  return user;
}

export async function requireAdmin() {
  document.body.style.visibility = "hidden";
  const user = await getUser();
  if (!user || user.role !== "admin") {
    window.location.href = "/index.html";
    return null;
  }
  document.body.style.visibility = "visible";
  return user;
}

export async function signOut() {
  await supabase.auth.signOut();
  window.location.href = "/index.html";
}

export function renderAuthNav(user) {
  const authArea = document.getElementById("auth-area");
  if (!authArea) return;
  if (user) {
    authArea.innerHTML = `
      <a href="${user.role === 'admin' ? '/admin/index.html' : user.role === 'seller' ? '/seller/dashboard.html' : '/dashboard.html'}" 
         class="nav-link">
        <i class="ti ti-user-circle"></i> ${user.full_name || "Account"}
      </a>
      <button onclick="signOutUser()" class="btn btn-ghost nav-link">Sign Out</button>
    `;
  } else {
    authArea.innerHTML = `
      <a href="/auth.html" class="btn btn-primary btn-sm">Login / Register</a>
    `;
  }
}

window.signOutUser = async () => {
  await supabase.auth.signOut();
  window.location.href = "/index.html";
};
