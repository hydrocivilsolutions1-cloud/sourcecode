import { supabase } from "./supabase.js";

export function formatPrice(amount) {
  if (!amount && amount !== 0) return "Free";
  return `MWK ${Number(amount).toLocaleString()}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric"
  });
}

export function renderStars(rating, size = "sm") {
  const full = Math.floor(rating || 0);
  const half = (rating || 0) - full >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  let html = '<span class="stars">';
  for (let i = 0; i < full; i++) html += '<i class="ti ti-star-filled"></i>';
  if (half) html += '<i class="ti ti-star-half-filled"></i>';
  for (let i = 0; i < empty; i++) html += '<i class="ti ti-star"></i>';
  html += "</span>";
  return html;
}

export function formatStatus(status) {
  const map = {
    pending: { label: "Pending", cls: "badge-warning" },
    approved: { label: "Approved", cls: "badge-success" },
    rejected: { label: "Rejected", cls: "badge-danger" },
    suspended: { label: "Suspended", cls: "badge-danger" },
    completed: { label: "Completed", cls: "badge-success" },
    refunded: { label: "Refunded", cls: "badge-info" },
    active: { label: "Active", cls: "badge-success" },
    banned: { label: "Banned", cls: "badge-danger" },
  };
  const s = map[status] || { label: status, cls: "badge-info" };
  return `<span class="badge ${s.cls}">${s.label}</span>`;
}

export function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

export function createBookCard(book) {
  const price = book.price > 0 ? formatPrice(book.price) : "Free";
  const rating = book.average_rating || 0;
  return `
    <div class="book-card" onclick="window.location='/book.html?id=${book.id}'">
      <div class="book-card-cover">
        <img src="${book.cover_url || 'https://placehold.co/200x280/e0f2fe/38bdf8?text=No+Cover'}" 
             alt="${book.title}" loading="lazy">
        ${book.format ? `<span class="format-badge">${book.format}</span>` : ""}
        <span class="price-pill">${price}</span>
      </div>
      <div class="book-card-body">
        <h3 class="book-title">${book.title}</h3>
        <p class="book-author">${book.author || ""}</p>
        <div class="book-meta">
          ${renderStars(rating)}
          <span class="rating-count">(${book.review_count || 0})</span>
        </div>
        <div class="book-actions">
          <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); addBookToCart('${book.id}')">
            <i class="ti ti-shopping-cart"></i> Add to Cart
          </button>
          <button class="btn btn-outline btn-sm btn-icon" onclick="event.stopPropagation(); toggleWishlist('${book.id}')">
            <i class="ti ti-heart"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

export async function loadPlatformStats() {
  const statsContainer = document.getElementById("platform-stats");
  if (!statsContainer) return;
  const [booksResult, sellersResult, ordersResult] = await Promise.all([
    supabase.from("books").select("id", { count: "exact", head: true }).eq("status", "approved"),
    supabase.from("seller_profiles").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "completed"),
  ]);
  const books = booksResult.count || 0;
  const sellers = sellersResult.count || 0;
  const orders = ordersResult.count || 0;
  statsContainer.innerHTML = `
    <div class="stat-pill"><i class="ti ti-books"></i> <strong>${books.toLocaleString()}</strong> Books</div>
    <div class="stat-pill"><i class="ti ti-store"></i> <strong>${sellers.toLocaleString()}</strong> Sellers</div>
    <div class="stat-pill"><i class="ti ti-users"></i> <strong>+</strong> Readers</div>
    <div class="stat-pill"><i class="ti ti-check"></i> <strong>${orders.toLocaleString()}</strong> Sold</div>
  `;
}

export async function loadCategories(containerId, limit = 8) {
  const { data: cats } = await supabase
    .from("categories")
    .select("*")
    .eq("visible", true)
    .limit(limit);
  const container = document.getElementById(containerId);
  if (!container || !cats) return;
  container.innerHTML = cats.map(cat => `
    <a href="/shop.html?category=${cat.slug}" class="category-tile">
      <div class="category-icon-wrap">
        <i class="ti ti-${cat.icon || 'book'}"></i>
      </div>
      <span>${cat.name}</span>
    </a>
  `).join("");
}

export async function loadBooks(containerId, query) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '<div class="loading-skeleton"><div class="sk-card"></div><div class="sk-card"></div><div class="sk-card"></div><div class="sk-card"></div></div>';
  const { data: books, error } = await query;
  if (error || !books || books.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="ti ti-books"></i><p>No books found</p></div>`;
    return;
  }
  container.innerHTML = books.map(createBookCard).join("");
}

window.addBookToCart = async (bookId) => {
  const { addToCart } = await import("./cart.js");
  const { data: book } = await supabase.from("books").select("id,title,author,price,cover_url,format,seller_id").eq("id", bookId).single();
  if (book) addToCart(book);
};

window.toggleWishlist = async (bookId) => {
  const { getSession } = await import("./auth.js");
  const session = await getSession();
  if (!session) {
    window.location.href = "/auth.html";
    return;
  }
  const { data: existing } = await supabase.from("wishlists").select("id").eq("user_id", session.user.id).eq("book_id", bookId).single();
  if (existing) {
    await supabase.from("wishlists").delete().eq("id", existing.id);
    window.showToast("Removed from wishlist", "info");
  } else {
    await supabase.from("wishlists").insert({ user_id: session.user.id, book_id: bookId });
    window.showToast("Added to wishlist!", "success");
  }
};
