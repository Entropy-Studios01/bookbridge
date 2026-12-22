const stripTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const isLocalhostUrl = (value: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(value.trim());

const isProduction = process.env.NODE_ENV === 'production';

function resolveSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured && !(isProduction && isLocalhostUrl(configured))) {
    return stripTrailingSlash(configured);
  }

  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProdUrl) {
    return `https://${stripTrailingSlash(vercelProdUrl)}`;
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${stripTrailingSlash(vercelUrl)}`;
  }

  return isProduction ? 'https://bookbridge-website-zeta.vercel.app' : 'http://localhost:3001';
}

function resolveAppUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_BOOKBRIDGE_APP_URL?.trim();
  if (!configured) return null;
  if (isProduction && isLocalhostUrl(configured)) return null;
  return stripTrailingSlash(configured);
}

export const SITE_URL = resolveSiteUrl();
export const APP_URL = resolveAppUrl();
export const IS_APP_LIVE = APP_URL !== null;

export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null;

export const APP_ROUTES = IS_APP_LIVE
  ? {
      home: `${APP_URL}`,
      browse: `${APP_URL}/browse`,
      browseSale: `${APP_URL}/browse?listingType=SALE`,
      browseDonation: `${APP_URL}/browse?listingType=DONATION`,
      browseExchange: `${APP_URL}/browse?listingType=EXCHANGE`,
      categories: `${APP_URL}/categories`,
      sell: `${APP_URL}/sell`,
      login: `${APP_URL}/login`,
      register: `${APP_URL}/register`,
      help: `${APP_URL}/help`,
      safety: `${APP_URL}/policies/safety`,
      privacy: `${APP_URL}/policies/privacy`,
      terms: `${APP_URL}/policies/terms`,
    }
  : {
      home: '/',
      browse: '/#experience',
      browseSale: '/#experience',
      browseDonation: '/#experience',
      browseExchange: '/#experience',
      categories: '/#experience',
      sell: '/app-coming-soon?action=sell',
      login: '/app-coming-soon?action=login',
      register: '/app-coming-soon?action=register',
      help: '/how-it-works',
      safety: '/safety',
      privacy: '/privacy',
      terms: '/terms',
    };

export const BRAND_COPY = {
  name: 'BookBridge',
  tagline: 'Where Every Book Finds Its Next Chapter.',
  description:
    'A community platform where students and readers discover, buy, sell, donate, and exchange pre-loved books through direct, privacy-first coordination.',
} as const;
