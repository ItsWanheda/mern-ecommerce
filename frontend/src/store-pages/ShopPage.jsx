"use client";

import { useEffect, useRef, useState } from "react";
import PageMeta from "../components/PageMeta";
import { hasIndexExcludedQuery } from "../lib/seo-utils.js";
import { Search, LoaderCircle, Sparkles, ShoppingBag, SlidersHorizontal, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "../lib/axios";
import ProductCard from "../components/ProductCard";
import { formatPrice } from "../lib/commerce";
import { useCategoryStore } from "../stores/useCategoryStore";

const sortLabels = {
  popular: "محبوب‌ترین‌ها",
  oldest: "قدیمی‌ترین",
  priceAsc: "ارزان‌ترین",
  priceDesc: "گران‌ترین",
  discount: "بیشترین تخفیف",
  nameAsc: "نام محصول (الف تا ی)",
};

const persianNumber = (value) =>
  new Intl.NumberFormat("fa-IR").format(Number(value) || 0);

const ShopPage = ({ initialData = null }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearchMatches = Boolean(
    initialData &&
    initialData.search === searchParams.toString() &&
    Array.isArray(initialData.products)
  );
  const [products, setProducts] = useState(() => initialSearchMatches ? initialData.products : []);
  const [pagination, setPagination] = useState(() =>
    initialSearchMatches
      ? (initialData.pagination || { page: 1, total: 0, totalPages: 0 })
      : { page: 1, total: 0, totalPages: 0 }
  );
  const [loading, setLoading] = useState(() => !initialSearchMatches);
  const [error, setError] = useState("");
  const appliedInitialSearchRef = useRef(null);
  const {
    categories: storedCategories,
    fetchCategories,
    setCategories,
  } = useCategoryStore();
  const categories = Array.isArray(initialData?.categories)
    ? initialData.categories
    : storedCategories;

  useEffect(() => {
    if (Array.isArray(initialData?.categories)) setCategories(initialData.categories);
    else fetchCategories();
  }, [initialData, fetchCategories, setCategories]);

  useEffect(() => {
    let active = true;

    if (
      initialSearchMatches &&
      appliedInitialSearchRef.current !== initialData.search
    ) {
      appliedInitialSearchRef.current = initialData.search;
      setProducts(initialData.products);
      setPagination(
        initialData.pagination || { page: 1, total: 0, totalPages: 0 },
      );
      setLoading(false);
      setError("");
      return () => { active = false; };
    }

    setLoading(true);
    setError("");

    axios
      .get(`/products/search?${searchParams.toString()}`)
      .then(({ data }) => {
        if (!active) return;
        setProducts(data.products || []);
        setPagination(
          data.pagination || { page: 1, total: 0, totalPages: 0 },
        );
      })
      .catch((requestError) => {
        if (!active) return;
        setProducts([]);
        setPagination({ page: 1, total: 0, totalPages: 0 });
        setError(
          requestError.response?.data?.message ||
            "دریافت محصولات ناموفق بود.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchParams, initialSearchMatches, initialData]);

  const changePage = (page) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(page));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const query = searchParams.get("q")?.trim() || "";
  const category = searchParams.get("category") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const sort = searchParams.get("sort") || "newest";
  const activeFilters = [
    category ? { key: "category", label: "دسته‌بندی: " + (categories.find((item) => item.slug === category)?.name?.fa || categories.find((item) => item.slug === category)?.name?.en || category) } : null,
    minPrice ? { key: "minPrice", label: `از ${formatPrice(minPrice)}` } : null,
    maxPrice ? { key: "maxPrice", label: `تا ${formatPrice(maxPrice)}` } : null,
    sort !== "newest" && sortLabels[sort]
      ? { key: "sort", label: `مرتب‌سازی: ${sortLabels[sort]}` }
      : null,
  ].filter(Boolean);

  const removeFilter = (key) => {
    const next = new URLSearchParams(searchParams);
    next.delete(key);
    next.delete("page");
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    setSearchParams(next);
  };

  return (
    <main
      dir="rtl"
      className="storefront-page min-h-screen bg-[var(--ui-canvas)] px-3 py-7 text-[var(--ui-text)] sm:px-6 sm:py-9 lg:px-8"
    >
      <PageMeta title="فروشگاه قطعات کامپیوتر" description="جست‌وجو، فیلتر و خرید قطعات و تجهیزات کامپیوتر با مشخصات فنی روشن." path="/shop" type="collection" itemList={products} robots={hasIndexExcludedQuery(Object.fromEntries(searchParams.entries())) ? "noindex, follow" : "index, follow, max-image-preview:large"} />
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5 sm:mb-7 sm:flex-row sm:items-end sm:justify-between sm:p-7">
          <div className="min-w-0">
            <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-brand">
              <Sparkles size={15} aria-hidden="true" />
              مجموعه فروشگاه
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {query ? "نتایج جست‌وجو" : "محصولات منتخب"}
              <span className="text-brand">.</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-soft">
              {query ? (
                <>
                  نتیجه‌های مرتبط با{" "}
                  <span className="font-semibold text-ink-strong">
                    «{query}»
                  </span>
                </>
              ) : (
                "محصول موردنظرتان را با جست‌وجو و فیلترهای نوار بالای صفحه پیدا کنید."
              )}
            </p>
          </div>

          <div
            aria-live="polite"
            className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted sm:self-auto"
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={16}
                  className="animate-spin text-brand"
                  aria-hidden="true"
                />
                در حال جست‌وجو…
              </>
            ) : (
              <>
                <ShoppingBag
                  size={16}
                  className="text-brand"
                  aria-hidden="true"
                />
                {persianNumber(pagination.total)} محصول
              </>
            )}
          </div>
        </header>

        {activeFilters.length > 0 && (
          <section aria-label="فیلترهای فعال" className="mb-6 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 pl-1 text-xs font-semibold text-muted">
              <SlidersHorizontal size={15} className="text-brand" aria-hidden="true" />
              فیلترهای فعال
              <span className="tabular-nums text-muted-soft">({persianNumber(activeFilters.length)})</span>
            </span>
            {activeFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={() => removeFilter(filter.key)}
                aria-label={`حذف فیلتر ${filter.label}`}
                className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-strong transition hover:border-muted-soft hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span>{filter.label}</span>
                <X size={13} className="text-muted-soft" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex min-h-9 items-center rounded-full px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand-soft hover:text-ink-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              پاک‌کردن همه فیلترها
            </button>
          </section>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-5"
            role="status"
            aria-label="در حال دریافت محصولات"
            aria-busy="true"
          >
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="overflow-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)]">
                <div className="aspect-square animate-pulse bg-[var(--ui-surface-raised)]" />
                <div className="space-y-3 p-3"><div className="h-3 w-4/5 animate-pulse rounded-full bg-[var(--ui-surface-raised)]" /><div className="h-10 animate-pulse rounded-xl bg-[var(--ui-surface-raised)]" /></div>
              </div>
            ))}
          </div>
        ) : products.length ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          !error && (
            <section className="flex min-h-72 flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-surface px-5 py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <Search size={24} aria-hidden="true" />
              </div>
              <h2 className="font-serif text-2xl font-medium">
                محصولی پیدا نشد
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-soft">
                عبارت جست‌وجو یا فیلترها را تغییر دهید تا نتیجه‌های بیشتری ببینید.
              </p>
              <Link
                to="/shop"
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-strong px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-strong-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                نمایش همه محصولات
              </Link>
            </section>
          )
        )}

        {!loading && pagination.totalPages > 1 && (
          <nav
            aria-label="صفحه‌بندی محصولات"
            className="mt-8 flex items-center justify-center gap-3 border-t border-border pt-6"
          >
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => changePage(pagination.page - 1)}
              className="min-h-11 rounded-full border border-border-strong bg-surface px-4 text-sm font-medium transition hover:border-muted-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              قبلی
            </button>
            <span className="text-sm tabular-nums text-muted">
              صفحه {persianNumber(pagination.page)} از{" "}
              {persianNumber(pagination.totalPages)}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => changePage(pagination.page + 1)}
              className="min-h-11 rounded-full border border-border-strong bg-surface px-4 text-sm font-medium transition hover:border-muted-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              بعدی
            </button>
          </nav>
        )}
      </div>
    </main>
  );
};

export default ShopPage;
