import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";


function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "wharp — Быстрый интернет на смартфоне. Без ограничений." },
      {
        name: "description",
        content:
          "wharp — современное приложение для быстрого и стабильного интернета на iPhone и Android. YouTube в 4K, Telegram и Instagram без тормозов. Без регистрации, без логов, без настроек.",
      },
      {
        name: "keywords",
        content:
          "wharp, быстрый интернет, стабильный интернет, ускоритель сети, прокси, VLESS, доступ к YouTube, Telegram без тормозов, Instagram, TikTok, приложение для iPhone, приложение для Android, без регистрации, без логов",
      },
      { name: "author", content: "wharp" },
      { name: "theme-color", content: "#000000" },
      { property: "og:site_name", content: "wharp" },
      { property: "og:title", content: "wharp — Быстрый интернет на смартфоне" },
      {
        property: "og:description",
        content:
          "Скачай, открой и включи — и любимые сервисы снова летают. YouTube в 4K, Telegram, Instagram без тормозов. Без регистрации и без логов.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://wharp.pro/" },
      { property: "og:locale", content: "ru_RU" },
      { property: "og:image", content: "https://wharp.pro/og-image.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "wharp — интернет без границ" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "wharp — Быстрый интернет на смартфоне" },
      {
        name: "twitter:description",
        content:
          "Скачай, открой и включи — и любимые сервисы снова летают. YouTube в 4K, Telegram, Instagram без тормозов.",
      },
      { name: "twitter:image", content: "https://wharp.pro/og-image.jpg" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "preconnect", href: "https://flagcdn.com" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              name: "wharp",
              url: "https://wharp.pro/",
              logo: "https://wharp.pro/favicon.svg",
            },
            {
              "@type": "WebSite",
              name: "wharp",
              url: "https://wharp.pro/",
              inLanguage: "ru-RU",
            },
            {
              "@type": "SoftwareApplication",
              name: "wharp",
              operatingSystem: "iOS, Android",
              applicationCategory: "UtilitiesApplication",
              description:
                "Современное приложение для быстрого и стабильного интернета на смартфоне. YouTube в 4K, Telegram и Instagram без тормозов.",
              offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "RUB",
              },
            },
          ],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster />
    </QueryClientProvider>
  );
}

