import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normalizeThemePreference, resolveTheme, THEME_INITIALIZATION_SCRIPT, THEME_STORAGE_KEY } from "../src/lib/theme.js";
const readSource = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("storefront theme preference supports light, dark and system resolution", () => {
  assert.deepEqual(["system", "light", "dark"].map(normalizeThemePreference), ["system", "light", "dark"]);
  assert.equal(normalizeThemePreference("invalid"), "system");
  assert.equal(resolveTheme("light", "dark"), "light");
  assert.equal(resolveTheme("dark", "light"), "dark");
  assert.equal(resolveTheme("system", "dark"), "dark");
  assert.equal(resolveTheme("system", "light"), "light");
  assert.equal(THEME_STORAGE_KEY, "computer-hardware-theme");
});

test("theme is initialized before hydration from storage or system preference", async () => {
  const layout = await readSource("../app/layout.jsx");
  const provider = await readSource("../src/components/ThemeProvider.jsx");
  assert.match(layout, /strategy="beforeInteractive"/);
  assert.match(layout, /THEME_INITIALIZATION_SCRIPT/);
  assert.match(THEME_INITIALIZATION_SCRIPT, /localStorage\.getItem/);
  assert.match(THEME_INITIALIZATION_SCRIPT, /prefers-color-scheme/);
  assert.match(THEME_INITIALIZATION_SCRIPT, /#101114/);
  assert.match(THEME_INITIALIZATION_SCRIPT, /dataset\.themePreference/);
  assert.match(THEME_INITIALIZATION_SCRIPT, /dataset\.theme\s*=\s*resolved/);
  assert.match(provider, /localStorage\.setItem/);
  assert.match(provider, /addEventListener\("change"/);
  assert.match(provider, /removeEventListener\("change"/);
  assert.match(provider, /theme-color/);
});

test("semantic palette aliases are complete and scoped without conflicting global schemes", async () => {
  const css = await readSource("../src/index.css");
  assert.match(css, /html\[data-theme="light"\] \.storefront-theme-root/);
  assert.match(css, /html\[data-theme="dark"\] \.storefront-theme-root/);
  for (const token of ["--ui-hover", "--ui-strong-surface", "--ui-strong-hover", "--ui-inverse-text",
    "--ui-success", "--ui-danger", "--ui-danger-bg", "--ui-warning", "--ui-disabled-bg",
    "--ui-disabled-text", "--store-canvas", "--store-surface", "--store-ink", "--store-muted",
    "--brand-primary", "--brand-hover", "--brand-muted", "--brand-soft"]) {
    assert.ok(css.includes(token + ":"), "missing semantic variable " + token);
  }
  assert.doesNotMatch(css, /--ui-shadow-color:\s*var\(--ui-shadow-color\)/);
  assert.doesNotMatch(css, /html,\s*body,\s*#root,[\s\S]{0,160}color-scheme:\s*dark/);
  assert.match(css, /\.admin-theme-boundary\s*\{\s*color-scheme:\s*dark;/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /--color-canvas:\s*16 17 20/);
  assert.match(css, /--color-ink:\s*245 245 247/);
  assert.match(css, /--color-muted:\s*161 161 170/);
  assert.match(css, /--color-brand:\s*168 85 247/);
  assert.match(css, /--color-brand-secondary:\s*232 121 249/);
  assert.match(css, /--color-brand-tertiary:\s*124 58 237/);
  assert.doesNotMatch(css, /storefrontVioletAmbient|animation:\s*storefrontVioletAmbient/);
  assert.match(css, /rgb\(var\(--color-brand-tertiary\)\s*\/\s*0\.12\)/);
});

test("theme provider is applied to storefront/account shells but excluded from admin", async () => {
  const storeShell = await readSource("../app/(store-info)/store-info-shell.jsx");
  const accountShell = await readSource("../app/(account)/account-shell.jsx");
  const adminShell = await readSource("../app/(admin)/admin-shell.jsx");
  const switcher = await readSource("../src/components/ThemeSwitcher.jsx");
  const navbar = await readSource("../src/components/Navbar.jsx");
  assert.match(storeShell, /themeable = true/);
  assert.match(storeShell, /ThemeProvider/);
  assert.match(storeShell, /storefront-theme-root/);
  assert.match(accountShell, /ThemeProvider/);
  assert.match(accountShell, /storefront-theme-root/);
  assert.match(adminShell, /themeable=\{false\}/);
  assert.match(switcher, /value: "system"/);
  assert.match(switcher, /value: "light"/);
  assert.match(switcher, /value: "dark"/);
  assert.match(navbar, /ThemeSwitcher/);
  assert.match(navbar, /!isAdminPage/);
});

test("browser theme-color reflects the resolved theme", async () => {
  const layout = await readSource("../app/layout.jsx");
  const provider = await readSource("../src/components/ThemeProvider.jsx");
  assert.match(layout, /name="theme-color"/);
  assert.match(provider, /#101114/);
  assert.match(provider, /#f5f7fa/);
});

test("home separates actual best sellers from admin-curated featured products", async () => {
  const home = await readSource("../src/store-pages/HomePage.jsx");
  const collection = await readSource("../src/store-pages/CollectionPage.jsx");
  const bestsellersRoute = await readSource("../app/(shopping)/bestsellers/page.jsx");
  const featuredRoute = await readSource("../app/(shopping)/featured-products/page.jsx");

  assert.match(home, /bestSellingProducts\.slice/);
  assert.match(home, /href="\/bestsellers"/);
  assert.match(home, /featuredProducts\.slice/);
  assert.match(home, /href="\/featured-products"/);
  assert.match(collection, /title: "پرفروش‌ترین‌ها"/);
  assert.match(collection, /axios\.get\("\/products\/bestsellers\?limit=24"\)/);
  assert.match(collection, /title: "منتخب فروشگاه"/);
  assert.match(collection, /axios\.get\("\/products\/featured"\)/);
  assert.match(bestsellersRoute, /type="bestsellers"/);
  assert.match(featuredRoute, /type="featured"/);
});

 
test("storefront hero and campaign cards use wide responsive layouts", async () => {
  const home = await readSource("../src/store-pages/HomePage.jsx");

  assert.match(home, /storefront-hero/);
  assert.match(home, /storefront-campaign-strip/);
  assert.match(home, /snap-x snap-mandatory/);
  assert.doesNotMatch(home, /سیستم دلخواهت را با/);
  assert.doesNotMatch(home, /قطعات را بر اساس بودجه/);
});

test("compact footer retains core navigation, trust seal and newsletter functionality", async () => {
  const footer = await readSource("../src/components/StoreFooter.jsx");

  assert.match(footer, /پیوندهای اصلی فروشگاه/);
  assert.match(footer, /نماد اعتماد الکترونیکی/);
  assert.ok(footer.includes('axios.post("/newsletter/subscribe"'));
  assert.match(footer, /newsletter-unsubscribe/);
  assert.doesNotMatch(footer, /فضای نشانی فروشگاه آماده است/);
  assert.doesNotMatch(footer, /ShieldCheck|Truck/);
});

test("homepage keeps categories swipeable while product sections remain vertical responsive grids", async () => {
  const home = await readSource("../src/store-pages/HomePage.jsx");
  const css = await readSource("../src/index.css");

  assert.match(home, /SectionHeading title="دسته‌بندی‌ها" href="\/categories"/);
  assert.match(home, /storefront-category-strip flex snap-x snap-mandatory/);
  assert.match(home, /overflow-x-auto overscroll-x-contain/);
  assert.match(home, /categories\.map\(\(category\) => \(/);
  assert.match(home, /storefront-product-grid grid grid-cols-2/);
  assert.match(home, /campaignProducts\.slice\(0, 8\)/);
  assert.match(home, /featuredProducts\.slice\(0, 8\)/);
  assert.match(home, /newestProducts\.slice\(0, 8\)/);
  assert.match(home, /پرفروش‌ترین‌ها/);
  assert.match(home, /منتخب فروشگاه/);
  assert.match(home, /پیشنهادهایی برای شما/);
  assert.match(home, /برندهای سخت‌افزار/);
  assert.match(home, /بازدیدهای اخیر شما/);
  assert.match(home, /2xl:grid-cols-5/);
  assert.match(css, /\.storefront-category-strip\s*\{/);
  assert.match(css, /overscroll-behavior-inline:\s*contain/);
});


test("product cards show image-first layouts and explicit stock status", async () => {
  const card = await readSource("../src/components/ProductCard.jsx");
  assert.match(card, /aspect-square/);
  assert.match(card, /line-clamp-2/);
  assert.match(card, /موجودی محدود/);
  assert.match(card, /ناموجود/);
  assert.match(card, /موجود/);
  assert.match(card, /getProductDiscountPercent/);
});

test("storefront search history, cart drawer and product comparison remain available", async () => {
  const navbar = await readSource("../src/components/Navbar.jsx");
  const details = await readSource("../src/store-pages/ProductDetailsPage.jsx");

  assert.match(navbar, /RECENT_SEARCHES_KEY/);
  assert.match(navbar, /جست‌وجوهای اخیر/);
  assert.match(navbar, /store-cart-drawer/);
  assert.match(navbar, /aria-modal="true"/);
  assert.match(navbar, /updateQuantity\(item/);
  assert.match(details, /مقایسه با محصولات مشابه/);
  assert.match(details, /product-specification-comparison/);
  assert.match(details, /comparisonSpecificationRows/);
});


test("popularity sorting is based on paid-order sales rankings across search and categories", async () => {
  const controller = await readSource("../../backend/controllers/product.controller.js");
  const navbar = await readSource("../src/components/Navbar.jsx");
  const category = await readSource("../src/store-pages/CategoryPage.jsx");
  const shop = await readSource("../src/store-pages/ShopPage.jsx");

  assert.match(controller, /getCachedProductSalesRanking/);
  assert.match(controller, /paymentStatus: "paid", status: "paid"/);
  assert.match(controller, /sortProductIdsByPopularity/);
  assert.match(controller, /req\.query\.sort === "popular"/);
  assert.match(controller, /sortKey === "popular"/);
  assert.match(navbar, /\["popular", "محبوب‌ترین‌ها"\]/);
  assert.match(category, /\["popular", "محبوب‌ترین‌ها"\]/);
  assert.match(category, /"popular".*includes\(sort\)/);
  assert.match(shop, /popular: "محبوب‌ترین‌ها"/);
});
