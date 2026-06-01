import { defineConfig } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

const rawPort = process.env.PORT;
const port = rawPort ? Number(rawPort) : 3000;

const basePath = process.env.BASE_PATH ?? "/";

export default defineConfig({
  base: basePath,
  build: {
    outDir: path.resolve(__dirname, "dist/public"),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main:             path.resolve(__dirname, "index.html"),
        shop:             path.resolve(__dirname, "shop.html"),
        book:             path.resolve(__dirname, "book.html"),
        auth:             path.resolve(__dirname, "auth.html"),
        cart:             path.resolve(__dirname, "cart.html"),
        donate:           path.resolve(__dirname, "donate.html"),
        success:          path.resolve(__dirname, "success.html"),
        dashboard:        path.resolve(__dirname, "dashboard.html"),
        sellerDashboard:  path.resolve(__dirname, "seller/dashboard.html"),
        sellerListings:   path.resolve(__dirname, "seller/listings.html"),
        sellerUpload:     path.resolve(__dirname, "seller/upload.html"),
        sellerOrders:     path.resolve(__dirname, "seller/orders.html"),
        sellerEarnings:   path.resolve(__dirname, "seller/earnings.html"),
        adminIndex:       path.resolve(__dirname, "admin/index.html"),
        adminUsers:       path.resolve(__dirname, "admin/users.html"),
        adminBooks:       path.resolve(__dirname, "admin/books.html"),
        adminOrders:      path.resolve(__dirname, "admin/orders.html"),
        adminFinances:    path.resolve(__dirname, "admin/finances.html"),
        adminSellers:     path.resolve(__dirname, "admin/sellers.html"),
        adminReviews:     path.resolve(__dirname, "admin/reviews.html"),
        adminCategories:  path.resolve(__dirname, "admin/categories.html"),
        adminSettings:    path.resolve(__dirname, "admin/settings.html"),
      }
    }
  },
  server: {
    port,
    strictPort: true,
    host: "0.0.0.0",
    allowedHosts: true,
  },
  preview: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
  },
});
