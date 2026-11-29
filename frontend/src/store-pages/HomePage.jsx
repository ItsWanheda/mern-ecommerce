"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Cpu,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { Link } from "react-router-dom";
import axios from "../lib/axios";
import { attachCampaignProducts, getCampaignProductIds } from "../lib/campaign-products.js";
import CategoryItem from "../components/CategoryItem";
import ProductCard from "../components/ProductCard";
import { useProductStore } from "../stores/useProductStore";
import { useCategoryStore } from "../stores/useCategoryStore";
import { getCampaignPath } from "../lib/campaign-url";
import { optimizeCloudinaryImageUrl } from "../lib/image-optimization.js";

const benefits = [
  { icon: Truck, title: "ارسال شفاف", text: "هزینه ارسال پیش از پرداخت مشخص است." },
  { icon: ShieldCheck, title: "پرداخت امن", text: "پرداخت از مسیر رسمی و امن انجام می‌شود." },
  { icon: PackageCheck, title: "اطلاعات دقیق", text: "مشخصات فنی و موجودی را پیش از خرید ببینید." },
  { icon: RefreshCw, title: "پشتیبانی خرید", text: "برای انتخاب و پیگیری سفارش همراهتان هستیم." },
];

const SectionHeading = ({ title, href, linkLabel = "مشاهده همه" }) => (
  <div className="mb-4 flex min-h-10 items-center justify-between gap-3 sm:mb-5">
    <h2 className="min-w-0 text-lg font-extrabold tracking-tight text-[var(--ui-text)] sm:text-xl">{title}</h2>
    {href && (
      <Link to={href} className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-[11px] font-semibold text-[var(--ui-text-strong)] transition hover:border-[var(--ui-accent)] hover:bg-[var(--ui-accent-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] sm:text-xs">
        {linkLabel}<ArrowLeft size={14} aria-hidden="true" />
      </Link>
    )}
  </div>
);

const ProductGridSkeleton = ({ count = 4 }) => (
  <div className="storefront-product-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-5">
    {Array.from({ length: count }).map((_, index) => (
      <div key={index} aria-hidden="true" className="overflow-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)]">
        <div className="aspect-square animate-pulse bg-[var(--ui-surface-raised)]" />
        <div className="space-y-3 p-3 sm:p-4">
          <div className="h-3 w-4/5 animate-pulse rounded-full bg-[var(--ui-surface-raised)]" />
          <div className="h-3 w-1/2 animate-pulse rounded-full bg-[var(--ui-surface-raised)]" />
          <div className="h-10 animate-pulse rounded-xl bg-[var(--ui-surface-raised)]" />
        </div>
      </div>
    ))}
  </div>
);

const EmptyCollection = ({ title, text, href = "/shop", action = "مشاهده محصولات" }) => (
  <div className="rounded-2xl border border-dashed border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-5 py-8 text-center sm:py-10">
    <Cpu size={27} className="mx-auto text-[var(--ui-accent)]" aria-hidden="true" />
    <h3 className="mt-3 text-sm font-bold text-[var(--ui-text)]">{title}</h3>
    <p className="mt-1 text-xs leading-6 text-[var(--ui-muted)]">{text}</p>
    <Link to={href} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--ui-accent)] px-4 py-2 text-xs font-bold text-[var(--ui-button-text)] transition hover:bg-[var(--ui-accent-hover)]">
      {action}<ArrowLeft size={14} aria-hidden="true" />
    </Link>
  </div>
);

const HomePage = ({ initialData = null }) => {
  const [campaigns, setCampaigns] = useState(() =>
    Array.isArray(initialData?.campaigns) ? initialData.campaigns : []
  );
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [heroPaused, setHeroPaused] = useState(false);
  const [newestLoaded, setNewestLoaded] = useState(() => Array.isArray(initialData?.newestProducts));
  const [newestError, setNewestError] = useState(false);
  const [bestSellingProducts, setBestSellingProducts] = useState(() =>
    Array.isArray(initialData?.bestSellingProducts) ? initialData.bestSellingProducts : []
  );
  const [bestSellingLoaded, setBestSellingLoaded] = useState(() => Array.isArray(initialData?.bestSellingProducts));
  const [recommendedProducts, setRecommendedProducts] = useState(() =>
    Array.isArray(initialData?.recommendedProducts) ? initialData.recommendedProducts : []
  );
  const [recommendationsLoaded, setRecommendationsLoaded] = useState(() => Array.isArray(initialData?.recommendedProducts));
  const [recentlyViewedProducts, setRecentlyViewedProducts] = useState([]);

  const {
    fetchFeaturedProducts,
    featuredProducts: storedFeaturedProducts,
    fetchNewestProducts,
    newestProducts: storedNewestProducts,
  } = useProductStore();
  const {
    categories: storeCategories,
    categoriesLoaded: storedCategoriesLoaded,
    categoriesError,
    fetchCategories,
    setCategories,
  } = useCategoryStore();

  const featuredProducts = Array.isArray(initialData?.featuredProducts)
    ? initialData.featuredProducts
    : storedFeaturedProducts;
  const newestProducts = Array.isArray(initialData?.newestProducts)
    ? initialData.newestProducts
    : storedNewestProducts;
  const categoryData = Array.isArray(initialData?.categories)
    ? initialData.categories
    : storeCategories;
  const categoriesLoaded = Array.isArray(initialData?.categories) || storedCategoriesLoaded;

  const categories = useMemo(() => categoryData
    .filter((category) => !category.parentId && category.isActive !== false && category.showInNavigation !== false)
    .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
    .map((category) => ({
      href: "/category/" + encodeURIComponent(category.slug),
      name: category.name?.fa || category.name?.en || category.slug,
      imageUrl: category.image || "/hardware-category-placeholder.svg",
    })), [categoryData]);

  useEffect(() => {
    let active = true;

    if (Array.isArray(initialData?.categories)) setCategories(initialData.categories);
    else fetchCategories();

    if (!Array.isArray(initialData?.featuredProducts)) fetchFeaturedProducts();

    if (Array.isArray(initialData?.newestProducts)) {
      setNewestLoaded(true);
    } else {
      Promise.resolve(fetchNewestProducts())
        .then((succeeded) => { if (active) setNewestError(succeeded === false); })
        .finally(() => { if (active) setNewestLoaded(true); });
    }

    if (!Array.isArray(initialData?.bestSellingProducts)) {
      axios.get("/products/bestsellers?limit=8")
        .then(({ data }) => {
          if (active) setBestSellingProducts(Array.isArray(data?.products) ? data.products : []);
        })
        .catch((error) => console.error("Could not load best-selling products:", error.message))
        .finally(() => { if (active) setBestSellingLoaded(true); });
    }

    if (!Array.isArray(initialData?.recommendedProducts)) {
      axios.get("/products/recommendations")
        .then(({ data }) => {
          if (active) setRecommendedProducts(Array.isArray(data) ? data : []);
        })
        .catch((error) => console.error("Could not load recommended products:", error.message))
        .finally(() => { if (active) setRecommendationsLoaded(true); });
    }

    if (!Array.isArray(initialData?.campaigns)) {
      const loadCampaigns = async () => {
        const { data } = await axios.get("/campaigns?includeProducts=1");
        const campaignList = Array.isArray(data.campaigns) ? data.campaigns : [];
        const productIds = getCampaignProductIds(campaignList);
        const productResults = await Promise.allSettled(
          productIds.map((productId) => axios.get("/products/" + productId))
        );
        const productsById = new Map();
        productResults.forEach((result, index) => {
          if (result.status !== "fulfilled") return;
          const product = result.value?.data;
          if (product?._id && String(product._id) === productIds[index] && product.isActive !== false) {
            productsById.set(productIds[index], product);
          }
        });
        if (active) setCampaigns(attachCampaignProducts(campaignList, productsById));
      };

      loadCampaigns().catch((error) => console.error("Could not load campaigns:", error.message));
    }

    return () => { active = false; };
  }, [initialData, fetchFeaturedProducts, fetchNewestProducts, fetchCategories, setCategories]);

  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem("computer-hardware-recently-viewed") || "[]");
      setRecentlyViewedProducts(Array.isArray(stored)
        ? stored.filter((item) => item?._id && item.isActive !== false).slice(0, 6)
        : []);
    } catch {
      setRecentlyViewedProducts([]);
    }
  }, []);

  // The existing campaign manager supplies the hero slides. Admins can publish
  // several active campaigns with images to create a multi-image home carousel.
  const heroCampaigns = campaigns.filter((campaign) => {
    const hasTitle = typeof campaign?.title === "string" && campaign.title.trim();
    const hasImage = typeof campaign?.image === "string" && campaign.image.trim();
    const href = campaign?.href;
    return hasTitle && hasImage && typeof href === "string" && href.startsWith("/") && !href.startsWith("//");
  });
  const heroCampaign = heroCampaigns.length
    ? heroCampaigns[heroSlideIndex % heroCampaigns.length]
    : null;
  useEffect(() => setHeroImageFailed(false), [heroCampaign?._id]);
  useEffect(() => {
    setHeroSlideIndex((index) => heroCampaigns.length ? index % heroCampaigns.length : 0);
  }, [heroCampaigns.length]);
  useEffect(() => {
    if (heroCampaigns.length < 2 || heroPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const intervalId = window.setInterval(() => {
      setHeroSlideIndex((index) => (index + 1) % heroCampaigns.length);
    }, 6500);
    return () => window.clearInterval(intervalId);
  }, [heroCampaigns.length, heroPaused]);

  const discountCampaigns = campaigns
    .filter((campaign) => campaign?.image && campaign?.title)
    .slice(0, 3);
  const campaignProducts = campaigns
    .flatMap((campaign) => Array.isArray(campaign.productIds) ? campaign.productIds : [])
    .filter((product) => product && typeof product === "object" && product._id && product.isActive !== false)
    .filter((product, index, all) => all.findIndex((item) => String(item._id) === String(product._id)) === index);

  const featuredBrands = useMemo(() => {
    const sourceProducts = [
      ...featuredProducts,
      ...bestSellingProducts,
      ...newestProducts,
      ...recommendedProducts,
      ...campaignProducts,
    ];
    const seen = new Set();
    return sourceProducts
      .map((item) => item?.brand?.name || item?.brandName || item?.brand || "")
      .filter((brand) => typeof brand === "string" && brand.trim())
      .map((brand) => brand.trim())
      .filter((brand) => {
        const key = brand.toLocaleLowerCase("fa");
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 12);
  }, [featuredProducts, bestSellingProducts, newestProducts, recommendedProducts, campaignProducts]);

  const retryNewest = async () => {
    setNewestLoaded(false);
    setNewestError(false);
    try {
      setNewestError((await fetchNewestProducts()) === false);
    } catch {
      setNewestError(true);
    } finally {
      setNewestLoaded(true);
    }
  };

  return (
    <main dir="rtl" className="storefront-page storefront-home min-h-screen bg-[var(--ui-canvas)] text-[var(--ui-text)]">
      <div className="mx-auto w-full max-w-none space-y-8 px-3 pb-12 pt-5 sm:space-y-10 sm:px-6 sm:pb-16 sm:pt-7 lg:px-10 2xl:px-14">
        {heroCampaigns.length > 0 && heroCampaign && (
          <section
            aria-label="پیشنهادهای ویژه فروشگاه"
            aria-roledescription="carousel"
            className="storefront-hero w-full overflow-hidden rounded-[1.5rem] border border-[var(--ui-border)] bg-[var(--ui-surface)] shadow-[0_18px_45px_-38px_var(--ui-shadow-color)]"
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
            onFocusCapture={() => setHeroPaused(true)}
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setHeroPaused(false);
            }}
          >
            <div className="relative min-h-[260px] overflow-hidden bg-[var(--ui-surface-raised)] sm:min-h-[340px] lg:min-h-[420px] xl:min-h-[470px]">
              <Link
                to={getCampaignPath(heroCampaign)}
                aria-label={"مشاهده پیشنهاد " + heroCampaign.title}
                className="absolute inset-0 z-0 block"
                tabIndex={0}
              >
                {heroImageFailed ? (
                  <span aria-hidden="true" className="absolute inset-0 block bg-gradient-to-br from-[var(--ui-surface-raised)] via-[var(--ui-accent-soft)] to-[var(--ui-surface)]" />
                ) : (
                  <img
                    src={optimizeCloudinaryImageUrl(heroCampaign.image, 1800)}
                    alt={heroCampaign.title}
                    fetchPriority="high"
                    onError={() => setHeroImageFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700"
                  />
                )}
              </Link>
              <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-l from-black/80 via-black/35 to-black/5" />
              <div className="pointer-events-none relative z-10 flex min-h-[260px] items-end px-4 pb-12 pt-6 sm:min-h-[340px] sm:items-center sm:px-8 sm:py-9 lg:min-h-[420px] lg:px-12 xl:min-h-[470px]">
                <div className="w-full max-w-xl text-white">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/15 px-3 py-1.5 text-[10px] font-bold text-white/90 backdrop-blur-sm sm:text-xs">
                    <Sparkles size={14} aria-hidden="true" />
                    پیشنهاد ویژه فروشگاه
                  </span>
                  <h1 className="mt-3 max-w-lg text-xl font-extrabold leading-[1.5] tracking-tight text-white sm:mt-4 sm:text-3xl sm:leading-[1.45] lg:text-4xl">
                    <bdi dir="auto">{heroCampaign.title}</bdi>
                  </h1>
                  {heroCampaign.description && (
                    <p className="mt-2 max-w-lg text-xs leading-6 text-white/85 sm:mt-3 sm:text-sm sm:leading-7">
                      {heroCampaign.description}
                    </p>
                  )}
                  <span className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-white sm:mt-6 sm:text-sm">
                    مشاهده پیشنهاد<ArrowLeft size={15} aria-hidden="true" />
                  </span>
                </div>
              </div>
              {heroCampaigns.length > 1 && (
                <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center sm:bottom-5" aria-label="انتخاب پیشنهاد">
                  <div className="flex items-center justify-center gap-2 rounded-full border border-white/25 bg-black/25 px-3 py-2 backdrop-blur-md">
                    {heroCampaigns.map((campaign, index) => (
                      <button
                        key={campaign._id || index}
                        type="button"
                        onClick={() => setHeroSlideIndex(index)}
                        aria-label={"نمایش پیشنهاد " + campaign.title}
                        aria-pressed={heroSlideIndex === index}
                        className={"h-1 rounded-full transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white " + (heroSlideIndex === index ? "w-7 bg-white" : "w-3 bg-white/55 hover:bg-white/85")}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        <section id="shop-by-category" aria-labelledby="shop-by-category-heading" className="scroll-mt-28">
          <SectionHeading title="دسته‌بندی‌ها" href="/categories" />
          {!categoriesLoaded ? (
            <div className="storefront-category-strip flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 sm:gap-4" tabIndex={0} aria-label="دسته‌بندی‌های فروشگاه">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="w-[min(76vw,17rem)] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)]">
                  <div className="overflow-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)]">
                    <div className="aspect-[1.3/1] animate-pulse bg-[var(--ui-surface-raised)]" />
                    <div className="h-[4.25rem] animate-pulse bg-[var(--ui-surface)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : categoriesError && categories.length === 0 ? (
            <div role="alert" className="rounded-2xl border border-[var(--ui-danger-border)] bg-[var(--ui-danger-bg)] px-5 py-7 text-center text-sm text-[var(--ui-danger)]">
              <p className="font-semibold">دریافت دسته‌بندی‌های فروشگاه ناموفق بود.</p>
              <p className="mt-1 text-xs leading-6">{categoriesError}</p>
              <button type="button" onClick={() => fetchCategories()} className="mt-3 inline-flex min-h-9 items-center justify-center rounded-xl border border-[var(--ui-danger-border)] px-4 text-xs font-semibold">تلاش دوباره</button>
            </div>
          ) : categories.length > 0 ? (
            <div className="storefront-category-strip flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 sm:gap-4" tabIndex={0} aria-label="دسته‌بندی‌های فروشگاه">
              {categories.map((category) => (
                <div key={category.href} className="w-[min(76vw,17rem)] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)]">
                  <CategoryItem category={category} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyCollection title="هنوز دسته‌بندی فعالی ثبت نشده است" text="دسته‌بندی‌های فعال پس از ثبت توسط مدیریت فروشگاه اینجا نمایش داده می‌شوند." href="/shop" />
          )}
        </section>





        <section aria-label="مزایای خرید از فروشگاه" className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3 sm:grid-cols-4 sm:gap-3 sm:p-4">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex min-w-0 items-center gap-2.5 rounded-xl px-2 py-2 sm:gap-3 sm:px-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--ui-accent-soft)] text-[var(--ui-accent)] sm:h-10 sm:w-10"><Icon size={18} aria-hidden="true" /></span>
              <span className="min-w-0">
                <strong className="block truncate text-xs font-bold text-[var(--ui-text)] sm:text-sm">{title}</strong>
                <span className="mt-0.5 block text-[10px] leading-4 text-[var(--ui-muted)] sm:text-[11px]">{text}</span>
              </span>
            </div>
          ))}
        </section>

        {discountCampaigns.length > 0 && (
          <section aria-labelledby="special-discounts-heading">
            <SectionHeading title="تخفیف‌های ویژه" href="/campaigns" linkLabel="همه پیشنهادها" />
            <div className="storefront-campaign-strip flex snap-x snap-mandatory flex-nowrap gap-3 overflow-x-auto pb-2 sm:gap-4" tabIndex={0} aria-label="پیشنهادهای ویژه فروشگاه">
              {discountCampaigns.map((campaign) => (
                <Link
                  key={campaign._id}
                  to={getCampaignPath(campaign)}
                  className="group relative isolate flex h-[145px] w-[min(84vw,26rem)] shrink-0 snap-start items-end overflow-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface-raised)] p-4 sm:h-[170px] sm:w-[calc((100%-1rem)/2)] sm:p-5 lg:h-[185px] lg:w-[calc((100%-2rem)/3)]"
                >
                  <img src={optimizeCloudinaryImageUrl(campaign.image, 640)} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]" />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                  <div className="max-w-full text-white">
                    <h3 className="line-clamp-2 text-base font-extrabold leading-7 sm:text-lg"><bdi dir="auto">{campaign.title}</bdi></h3>
                    <span className="mt-2 inline-flex items-center gap-2 text-xs font-bold">مشاهده پیشنهاد<ArrowLeft size={14} aria-hidden="true" /></span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {campaignProducts.length > 0 && (
          <section aria-labelledby="campaign-products-heading">
            <SectionHeading title="محصولات پیشنهادها" href="/campaigns" />
            <div className="storefront-product-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-5">
              {campaignProducts.slice(0, 8).map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          </section>
        )}

        {bestSellingLoaded && bestSellingProducts.length > 0 && (
          <section aria-labelledby="bestselling-products-heading">
            <SectionHeading title="پرفروش‌ترین‌ها" href="/bestsellers" />
            <div className="storefront-product-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-5">
              {bestSellingProducts.slice(0, 8).map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          </section>
        )}

        <section aria-labelledby="featured-products-heading">
          <SectionHeading title="منتخب فروشگاه" href="/featured-products" />
          {featuredProducts.length > 0 ? (
            <div className="storefront-product-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-5">
              {featuredProducts.slice(0, 8).map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          ) : (
            <EmptyCollection
              title="هنوز محصولی برای منتخب فروشگاه انتخاب نشده است"
              text="محصولاتی که مدیریت فروشگاه پیشنهاد می‌کند، پس از فعال‌سازی در این بخش نمایش داده می‌شوند."
              href="/shop"
            />
          )}
        </section>

        <section aria-labelledby="newest-products-heading">
          <SectionHeading title="تازه‌واردها" href="/new-arrivals" />
          {!newestLoaded ? (
            <ProductGridSkeleton />
          ) : newestError ? (
            <div role="alert" className="rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-5 py-8 text-center">
              <p className="text-sm font-semibold text-[var(--ui-text)]">تازه‌واردها بارگذاری نشدند.</p>
              <p className="mt-1 text-xs text-[var(--ui-muted)]">برای دریافت آخرین محصولات دوباره تلاش کن.</p>
              <button type="button" onClick={retryNewest} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--ui-accent)] px-4 py-2 text-xs font-bold text-[var(--ui-button-text)]">
                <RefreshCw size={14} aria-hidden="true" />تلاش دوباره
              </button>
            </div>
          ) : newestProducts.length > 0 ? (
            <div className="storefront-product-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-5">
              {newestProducts.slice(0, 8).map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          ) : (
            <EmptyCollection title="محصول تازه‌ای برای نمایش وجود ندارد" text="محصولات جدید پس از ثبت در فروشگاه اینجا نمایش داده می‌شوند." href="/shop" />
          )}
        </section>


        {recommendationsLoaded && recommendedProducts.length > 0 && (
          <section aria-labelledby="recommended-products-heading">
            <SectionHeading title="پیشنهادهایی برای شما" href="/shop" />
            <div className="storefront-product-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-5">
              {recommendedProducts.slice(0, 8).map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          </section>
        )}

        {featuredBrands.length > 0 && (
          <section aria-labelledby="featured-brands-heading">
            <SectionHeading title="برندهای سخت‌افزار" href="/shop" />
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {featuredBrands.map((brand) => (
                <Link
                  key={brand}
                  to={"/shop?q=" + encodeURIComponent(brand)}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-2 text-sm font-semibold text-[var(--ui-text)] transition hover:border-[var(--ui-accent)] hover:bg-[var(--ui-accent-soft)] hover:text-[var(--ui-text-strong)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
                >
                  {brand}
                </Link>
              ))}
            </div>
          </section>
        )}

        {recentlyViewedProducts.length > 0 && (
          <section aria-labelledby="recently-viewed-products-heading">
            <SectionHeading title="بازدیدهای اخیر شما" href="/shop" />
            <div className="storefront-product-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-5">
              {recentlyViewedProducts.slice(0, 6).map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          </section>
        )}

      </div>
    </main>
  );
};

export default HomePage;
