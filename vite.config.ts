import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

const REAL_DEV_API = "https://cfrgxy85j4.execute-api.ap-southeast-1.amazonaws.com/dev";

// TEMPORARY dev-only mock for GET /reviews so the ticker, dots, and bottom sheet
// can be previewed locally before `getPublicReviews` is deployed to AWS.
// Strictly inactive during `vite build` (apply: "serve").
function devReviewsMockPlugin(): Plugin {
  const mockReviews = [
    { id: "dev-r1", rating: 5, comment: "Fresh packing, right on time — vegetables arrived crisp!", hasComment: true, displayName: "Priya S.", createdAt: "2026-12-20T10:15:00.000Z", updatedAt: "2026-12-20T10:15:00.000Z", isCurrentUser: false },
    { id: "dev-r2", rating: 5, comment: "Finally authentic Madurai ghee and filter coffee powder in Singapore. Ordering again this week.", hasComment: true, displayName: "Karthik R.", createdAt: "2026-12-18T08:40:00.000Z", updatedAt: "2026-12-18T08:40:00.000Z", isCurrentUser: false },
    { id: "dev-r3", rating: 4, comment: "Great selection of South Indian groceries and very smooth PayNow checkout.", hasComment: true, displayName: "Ananya M.", createdAt: "2026-12-15T14:22:00.000Z", updatedAt: "2026-12-15T14:22:00.000Z", isCurrentUser: false },
    { id: "dev-r4", rating: 5, comment: "Everything well sealed, zero spills on the idli batter and oils. Customer care replies fast too!", hasComment: true, displayName: "Deepak N.", createdAt: "2026-12-12T06:05:00.000Z", updatedAt: "2026-12-12T06:05:00.000Z", isCurrentUser: false },
    { id: "dev-r5", rating: 5, comment: "Super convenient delivery window updates.", hasComment: true, displayName: "Meena V.", createdAt: "2026-12-10T11:30:00.000Z", updatedAt: "2026-12-10T11:30:00.000Z", isCurrentUser: false },
    { id: "dev-r6", rating: 4, comment: "Good prices on staples and rice bags.", hasComment: true, displayName: "Suresh K.", createdAt: "2026-12-08T17:10:00.000Z", updatedAt: "2026-12-08T17:10:00.000Z", isCurrentUser: false },
    { id: "dev-r7", rating: 5, comment: "Love the rewards points and monthly spin wheel!", hasComment: true, displayName: "Divya T.", createdAt: "2026-12-05T09:50:00.000Z", updatedAt: "2026-12-05T09:50:00.000Z", isCurrentUser: false },
    { id: "dev-r8", rating: 4, comment: "", hasComment: false, displayName: "Customer", createdAt: "2026-12-02T12:00:00.000Z", updatedAt: "2026-12-02T12:00:00.000Z", isCurrentUser: false },
  ];

  const distribution = {
    4: mockReviews.filter((r) => r.rating === 4).length,
    5: mockReviews.filter((r) => r.rating === 5).length,
  };
  const averageRating = Math.round((mockReviews.reduce((s, r) => s + r.rating, 0) / mockReviews.length) * 10) / 10;

  return {
    name: "dev-reviews-mock",
    apply: "serve",
    config() {
      return {
        define: {
          "import.meta.env.VITE_API_URL": JSON.stringify("/__dev_api"),
        },
        server: {
          proxy: {
            "/__dev_api": {
              target: REAL_DEV_API,
              changeOrigin: true,
              rewrite: (p) => p.replace(/^\/__dev_api/, ""),
            },
          },
        },
      };
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith("/__dev_api/reviews")) {
          return next();
        }
        const url = new URL(req.url, "http://localhost");
        // Only mock public GET /reviews (let /reviews/me and POST /reviews hit the real API)
        if (req.method === "GET" && url.pathname === "/__dev_api/reviews") {
          const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
          // Cap mock page size to 6 so both the 5-dot sliding window and "Load more" button can be previewed
          const limit = Math.min(6, Math.max(1, parseInt(url.searchParams.get("limit") || "6", 10) || 6));
          const start = (page - 1) * limit;
          const slice = mockReviews.slice(start, start + limit);
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              reviews: slice,
              pagination: {
                page,
                limit,
                totalCount: mockReviews.length,
                totalPages: Math.ceil(mockReviews.length / limit),
                hasMore: start + slice.length < mockReviews.length,
              },
              summary: {
                averageRating,
                totalCount: mockReviews.length,
                distribution,
              },
            })
          );
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    mode === "development" && devReviewsMockPlugin(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "icon-192.png", "icon-512.png", "icon-180.png"],
      manifest: {
        name: "Saaga Online",
        short_name: "Saaga",
        description: "Shop fresh products and get them delivered to your doorstep",
        theme_color: "#12b76a",
        background_color: "#ffffff",
        display: "standalone",
        scope: "/",
        start_url: "/",
        orientation: "portrait",
        icons: [
          {
            src: "icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff,woff2}"],
        cleanupOutdatedCaches: true,
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/keglxdjlwnxlxdwpkptv\.supabase\.co\/rest\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-api",
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24,
              },
              networkTimeoutSeconds: 10,
            },
          },
          {
            urlPattern: /^https:\/\/keglxdjlwnxlxdwpkptv\.supabase\.co\/storage\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "supabase-storage",
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  define: {
    global: "globalThis",
  },
}));
