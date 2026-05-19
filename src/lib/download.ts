import { toast } from "sonner";
import { createElement } from "react";
import { Info } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export const APP_STORE_URL = "https://apps.apple.com/ru/app/wharp/id6768300875";

const ANDROID_SOON: Record<string, string> = {
  ru: "Приложение на Android находится на финальной стадии разработки и будет готово в ближайшее время.",
  en: "The Android app is in the final stage of development and will be ready very soon.",
  es: "La app para Android está en la etapa final de desarrollo y estará lista muy pronto.",
  de: "Die Android-App befindet sich in der letzten Entwicklungsphase und wird sehr bald fertig sein.",
  fr: "L'application Android est en phase finale de développement et sera prête très bientôt.",
  pt: "O aplicativo Android está na fase final de desenvolvimento e ficará pronto em breve.",
  zh: "Android 应用正处于开发的最后阶段,即将完成。",
  ja: "Android アプリは開発の最終段階にあり、まもなく完成します。",
  ko: "Android 앱은 개발 최종 단계이며 곧 출시될 예정입니다.",
  hi: "Android ऐप विकास के अंतिम चरण में है और बहुत जल्द तैयार हो जाएगा।",
  ar: "تطبيق Android في المرحلة النهائية من التطوير وسيكون جاهزًا قريبًا.",
  tr: "Android uygulaması geliştirmenin son aşamasında ve çok yakında hazır olacak.",
};

const ANDROID_TITLE: Record<string, string> = {
  ru: "Версия для Android в разработке",
  en: "Android version in development",
  es: "Versión para Android en desarrollo",
  de: "Android-Version in Entwicklung",
  fr: "Version Android en développement",
  pt: "Versão para Android em desenvolvimento",
  zh: "Android 版本正在开发中",
  ja: "Android 版は開発中",
  ko: "Android 버전 개발 중",
  hi: "Android संस्करण विकास में है",
  ar: "إصدار Android قيد التطوير",
  tr: "Android sürümü geliştiriliyor",
};

export function notifyAndroidSoon(locale: Locale) {
  toast(ANDROID_TITLE[locale] ?? ANDROID_TITLE.en, {
    description: ANDROID_SOON[locale] ?? ANDROID_SOON.en,
    icon: createElement(Info, { className: "h-5 w-5" }),
  });
}
