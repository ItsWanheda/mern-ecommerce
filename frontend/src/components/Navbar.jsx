import { useEffect, useMemo, useRef, useState } from "react";
import axios from "../lib/axios";
import { useDialogAccessibility } from "../lib/useDialogAccessibility.js";
import {
  formatPrice,
  getProductDiscountPercent,
  getProductDiscountedPrice,
} from "../lib/commerce";
import {
  ShoppingCart,
  Truck,
  Heart,
  Home,
  ShoppingBag,
  Grid2X2,
  ChevronLeft,
  LogIn,
  LogOut,
  Lock,
  Menu,
  UserRound,
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  FolderTree,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useUserStore } from "../stores/useUserStore";
import { useCartStore } from "../stores/useCartStore";
import { useWishlistStore } from "../stores/useWishlistStore";
import ThemeSwitcher from "./ThemeSwitcher.jsx";
import { useCategoryStore } from "../stores/useCategoryStore";

const sortOptions = [
  ["newest", "جدیدترین"],
  ["popular", "محبوب‌ترین‌ها"],
  ["oldest", "قدیمی‌ترین"],
  ["priceAsc", "ارزان‌ترین"],
  ["priceDesc", "گران‌ترین"],
  ["discount", "بیشترین تخفیف"],
  ["nameAsc", "نام محصول (الف تا ی)"],
];

const defaultFilters = {
  q: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  sort: "newest",
};

const categoryLabel = (value, dynamicCategories = []) =>
  dynamicCategories.find((category) => category.slug === value)?.name?.fa ||
  dynamicCategories.find((category) => category.slug === value)?.name?.en ||
  value ||
  "همه دسته‌بندی‌ها";

const categoryPath = (category, categories) => {
  const byId = new Map(categories.map((item) => [String(item._id), item]));
  const parts = [];
  let current = category;
  let remaining = 20;
  while (current && remaining-- > 0) {
    parts.unshift(current.name?.fa || current.name?.en || current.slug);
    current = byId.get(String(current.parentId || ""));
  }
  return parts.join(" / ");
};

const RECENT_SEARCHES_KEY = "computer-hardware-recent-searches";

const fieldClass =
  "mt-1 min-h-11 w-full rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-sm text-[var(--ui-text)] outline-none transition focus:border-[var(--ui-accent)] focus:ring-2 focus:ring-[var(--ui-focus)]/20";

const Navbar = () => {
  const { user, logout } = useUserStore();
  const isAdmin = user?.role === "admin";
  const {
    cart,
    total: cartTotal,
    removeFromCart,
    updateQuantity,
  } = useCartStore();
  const { items: savedProducts } = useWishlistStore();
  const { categories: dynamicCategories, fetchCategories } = useCategoryStore();
  const categories = useMemo(
    () => [
      ["", "همه دسته‌بندی‌ها"],
      ...dynamicCategories
        .filter(
          (category) =>
            category.isActive !== false && category.showInNavigation !== false,
        )
        .map((category) => [
          category.slug,
          categoryPath(category, dynamicCategories),
        ]),
    ],
    [dynamicCategories],
  );

  const navigationTree = useMemo(() => {
    const navigable = dynamicCategories.filter(
      (category) =>
        category.isActive !== false && category.showInNavigation !== false,
    );
    const navigableIds = new Set(
      navigable.map((category) => String(category._id)),
    );
    const roots = [];
    const childrenByParent = new Map();
    const sortCategories = (items) =>
      items.sort(
        (a, b) =>
          Number(a.sortOrder || 0) - Number(b.sortOrder || 0) ||
          String(a.name?.fa || a.name?.en || "").localeCompare(
            String(b.name?.fa || b.name?.en || ""),
            "fa",
          ),
      );

    navigable.forEach((category) => {
      const parentId = String(category.parentId || "");
      if (parentId && !navigableIds.has(parentId)) return;
      if (!parentId) {
        roots.push(category);
        return;
      }
      const children = childrenByParent.get(parentId) || [];
      children.push(category);
      childrenByParent.set(parentId, children);
    });

    childrenByParent.forEach(sortCategories);
    return { roots: sortCategories(roots), childrenByParent };
  }, [dynamicCategories, categories]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith("/secret-dashboard");
  const navigate = useNavigate();
  useEffect(() => {
    const slug = location.pathname.startsWith("/category/")
      ? decodeURIComponent(location.pathname.slice("/category/".length))
      : "";
    const currentCategory = dynamicCategories.find(
      (item) => item.slug === slug,
    );
    if (!currentCategory) return;

    setExpandedCategories((current) => {
      const next = { ...current };
      const byId = new Map(
        dynamicCategories.map((item) => [String(item._id), item]),
      );
      let parentId = String(currentCategory.parentId || "");
      let depth = 0;
      while (parentId && depth++ < 20) {
        next[parentId] = true;
        parentId = String(byId.get(parentId)?.parentId || "");
      }
      return next;
    });
  }, [dynamicCategories, location.pathname]);
  const desktopSearchRef = useRef(null);
  const accountMenuRef = useRef(null);
  const [shippingAnnouncement, setShippingAnnouncement] = useState({
    loading: true,
    error: false,
    flatRate: 0,
    freeShippingThreshold: 0,
    currency: "IRT",
  });
  const [globalPriceBounds, setGlobalPriceBounds] = useState({
    minPrice: 0,
    maxPrice: 1,
    count: 0,
  });
  const [filters, setFilters] = useState(defaultFilters);
  const [desktopFiltersOpen, setDesktopFiltersOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuScrollPositionRef = useRef(0);
  const [expandedCategories, setExpandedCategories] = useState({});
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [activeSearchSurface, setActiveSearchSurface] = useState(null);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [searchSuggestions, setSearchSuggestions] = useState({
    products: [],
    loading: false,
    error: false,
  });
  const mobileMenuDialogRef = useDialogAccessibility(mobileMenuOpen, () =>
    setMobileMenuOpen(false),
  );
  const mobileSearchDialogRef = useDialogAccessibility(mobileSearchOpen, () => {
    setMobileSearchOpen(false);
    setActiveSearchSurface(null);
  });
  const cartDrawerDialogRef = useDialogAccessibility(cartDrawerOpen, () =>
    setCartDrawerOpen(false),
  );
  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(RECENT_SEARCHES_KEY) || "[]");
      setRecentSearches(
        Array.isArray(stored)
          ? stored.filter((query) => typeof query === "string" && query.trim()).slice(0, 5)
          : [],
      );
    } catch {
      setRecentSearches([]);
    }
  }, []);
  const suggestionQuery = filters.q.trim();
  const recentSearchOptions = suggestionQuery.length < 2 ? recentSearches : [];
  const appliedFilterParams = new URLSearchParams(
    location.pathname === "/shop" ? location.search : "",
  );
  const appliedSort = appliedFilterParams.get("sort") || "newest";
  const activeFilterCount = [
    appliedFilterParams.get("q"),
    appliedFilterParams.get("category"),
    appliedFilterParams.get("minPrice"),
    appliedFilterParams.get("maxPrice"),
    appliedSort !== "newest" ? appliedSort : "",
  ].filter(Boolean).length;
  const categorySuggestions =
    suggestionQuery.length >= 2
      ? categories
          .filter(
            ([value, label]) =>
              value &&
              (label.toLowerCase().includes(suggestionQuery.toLowerCase()) ||
                value.toLowerCase().includes(suggestionQuery.toLowerCase())),
          )
          .slice(0, 3)
      : [];

  useEffect(() => {
    let active = true;
    axios
      .get("/shipping?subtotal=0")
      .then(({ data }) => {
        if (!active) return;
        setShippingAnnouncement({
          loading: false,
          error: false,
          flatRate: Number(data.flatRate || 0),
          freeShippingThreshold: Number(data.freeShippingThreshold || 0),
          currency: String(data.currency || "IRT").toUpperCase(),
        });
      })
      .catch(() => {
        if (active)
          setShippingAnnouncement((current) => ({
            ...current,
            loading: false,
            error: true,
          }));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    axios
      .get("/products/price-bounds")
      .then(({ data }) => {
        if (!active) return;
        const bounds = data.priceBounds || {};
        const minPrice = Number(bounds.minPrice);
        const maxPrice = Number(bounds.maxPrice);
        const count = Number(bounds.count);
        setGlobalPriceBounds({
          minPrice: Number.isFinite(minPrice)
            ? Math.max(0, Math.floor(minPrice))
            : 0,
          maxPrice: Number.isFinite(maxPrice)
            ? Math.max(1, Math.ceil(maxPrice))
            : 1,
          count: Number.isFinite(count) ? Math.max(0, count) : 0,
        });
      })
      .catch(() => {
        if (active)
          setGlobalPriceBounds({ minPrice: 0, maxPrice: 1, count: 0 });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setFilters({
      q: params.get("q") || "",
      category: params.get("category") || "",
      minPrice: params.get("minPrice") || "",
      maxPrice: params.get("maxPrice") || "",
      sort: params.get("sort") || "newest",
    });
  }, [location.pathname, location.search]);

  useEffect(() => {
    const query = suggestionQuery;
    if (activeSearchSurface === null || query.length < 2) {
      setSearchSuggestions({ products: [], loading: false, error: false });
      setActiveSuggestionIndex(-1);
      return undefined;
    }

    const controller = new AbortController();
    setSearchSuggestions({ products: [], loading: true, error: false });
    setActiveSuggestionIndex(-1);

    const timeoutId = window.setTimeout(() => {
      const params = new URLSearchParams({
        q: query,
        limit: "5",
        page: "1",
        sort: "newest",
      });
      axios
        .get(`/products/search?${params.toString()}`, {
          signal: controller.signal,
        })
        .then(({ data }) => {
          if (controller.signal.aborted) return;
          setSearchSuggestions({
            products: Array.isArray(data.products)
              ? data.products.slice(0, 5)
              : [],
            loading: false,
            error: false,
          });
        })
        .catch((error) => {
          if (controller.signal.aborted || error.code === "ERR_CANCELED")
            return;
          setSearchSuggestions({ products: [], loading: false, error: true });
        });
    }, 250);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [activeSearchSurface, suggestionQuery]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!desktopSearchRef.current?.contains(event.target)) {
        setDesktopFiltersOpen(false);
        if (activeSearchSurface === "desktop") setActiveSearchSurface(null);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [activeSearchSurface]);

  useEffect(() => {
    if (!accountMenuOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!accountMenuRef.current?.contains(event.target))
        setAccountMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setAccountMenuOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (!accountMenuOpen) return undefined;

    const positionAccountMenu = () => {
      const container = accountMenuRef.current;
      const trigger = container?.querySelector(
        '[aria-controls="account-menu"]',
      );
      const menu = container?.querySelector("#account-menu");

      if (!container || !trigger || !menu) return;

      const viewportWidth = document.documentElement.clientWidth;
      const containerRect = container.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();

      const margin = 12;
      const menuWidth = Math.min(256, viewportWidth - margin * 2);

      // Center the menu below the account button.
      const preferredLeft =
        triggerRect.left + triggerRect.width / 2 - menuWidth / 2;

      // Prevent the menu from leaving the viewport.
      const safeLeft = Math.max(
        margin,
        Math.min(preferredLeft, viewportWidth - menuWidth - margin),
      );

      // Position relative to the account-controls container.
      menu.style.left = `${safeLeft - containerRect.left}px`;
      menu.style.right = "auto";
      menu.style.width = `${menuWidth}px`;
    };

    const container = accountMenuRef.current;
    const resizeObserver =
      container && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(positionAccountMenu)
        : null;

    resizeObserver?.observe(container);

    const frame = window.requestAnimationFrame(positionAccountMenu);

    window.addEventListener("resize", positionAccountMenu);
    window.addEventListener("scroll", positionAccountMenu, true);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", positionAccountMenu);
      window.removeEventListener("scroll", positionAccountMenu, true);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (location.pathname || location.search) {
      setMobileMenuOpen(false);
      setAccountMenuOpen(false);
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const scrollContainer = mobileMenuDialogRef.current?.querySelector(
      "[data-mobile-menu-scroll]",
    );
    if (scrollContainer)
      scrollContainer.scrollTop = mobileMenuScrollPositionRef.current;

    return () => {
      if (scrollContainer)
        mobileMenuScrollPositionRef.current = scrollContainer.scrollTop;
    };
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] ${isActive ? "bg-[var(--ui-surface-raised)] text-[var(--ui-text)]" : "text-[var(--ui-muted)] hover:bg-[var(--ui-surface-raised)] hover:text-[var(--ui-text)]"}`;

  const rememberSearch = (value) => {
    const query = String(value || "").trim();
    if (!query) return;
    const next = [
      query,
      ...recentSearches.filter(
        (entry) => entry.toLocaleLowerCase("fa") !== query.toLocaleLowerCase("fa"),
      ),
    ].slice(0, 5);
    setRecentSearches(next);
    try {
      window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    } catch {
      // Search remains usable when browser storage is unavailable.
    }
  };

  const selectRecentSearch = (query) => {
    rememberSearch(query);
    setFilters({ ...defaultFilters, q: query });
    setActiveSuggestionIndex(-1);
    const params = new URLSearchParams();
    params.set("q", query);
    params.set("page", "1");
    navigateToShop(params);
  };

  const navigateToShop = (params) => {
    const query = params.toString();
    navigate({ pathname: "/shop", search: query ? `?${query}` : "" });
    setDesktopFiltersOpen(false);
    setMobileSearchOpen(false);
    setActiveSearchSurface(null);
  };

  const selectProductSuggestion = (product) => {
    rememberSearch(suggestionQuery);
    setActiveSearchSurface(null);
    setDesktopFiltersOpen(false);
    setMobileSearchOpen(false);
    navigate(`/product/${product._id}`);
  };

  const selectCategorySuggestion = (category) => {
    setFilters({ ...defaultFilters, category: "" });
    setActiveSearchSurface(null);
    setDesktopFiltersOpen(false);
    setMobileSearchOpen(false);
    navigate("/category/" + encodeURIComponent(category));
  };

  const handleSuggestionKeyDown = (event) => {
    const suggestionCount =
      recentSearchOptions.length + categorySuggestions.length + searchSuggestions.products.length;
    if (event.key === "Escape") {
      setActiveSearchSurface(null);
      setActiveSuggestionIndex(-1);
      return;
    }
    if (!suggestionCount) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestionIndex((current) => (current + 1) % suggestionCount);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestionIndex((current) =>
        current <= 0 ? suggestionCount - 1 : current - 1,
      );
    } else if (event.key === "Enter" && activeSuggestionIndex >= 0) {
      event.preventDefault();
      if (activeSuggestionIndex < recentSearchOptions.length) {
        selectRecentSearch(recentSearchOptions[activeSuggestionIndex]);
      } else if (activeSuggestionIndex < recentSearchOptions.length + categorySuggestions.length) {
        selectCategorySuggestion(
          categorySuggestions[activeSuggestionIndex - recentSearchOptions.length][0],
        );
      } else {
        selectProductSuggestion(
          searchSuggestions.products[
            activeSuggestionIndex - recentSearchOptions.length - categorySuggestions.length
          ],
        );
      }
    }
  };

  const renderSearchSuggestions = (surface) => {
    if (activeSearchSurface !== surface || (suggestionQuery.length < 2 && recentSearchOptions.length === 0))
      return null;
    const hasSuggestions =
      recentSearchOptions.length > 0 || categorySuggestions.length > 0 || searchSuggestions.products.length > 0;

    return (
      <div
        id={`${surface}-search-suggestions`}
        role="listbox"
        aria-label="پیشنهادهای جست‌وجو"
        className={`${surface === "desktop" ? "absolute left-0 right-0 top-[calc(100%+0.65rem)] z-[60]" : "relative mt-2"} max-h-80 overflow-y-auto rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2 shadow-[0_20px_55px_-24px_rgba(37,39,34,0.35)]`}
      >
        {recentSearchOptions.length > 0 && (
          <div className="pb-2">
            <div className="flex items-center justify-between gap-2 px-3 pb-1 pt-2">
              <p className="text-[11px] font-semibold text-[var(--ui-muted)]">جست‌وجوهای اخیر</p>
              <button
                type="button"
                onClick={() => {
                  setRecentSearches([]);
                  try { window.localStorage.removeItem(RECENT_SEARCHES_KEY); } catch {}
                }}
                className="text-[10px] font-semibold text-[var(--ui-accent)] hover:underline"
              >
                پاک‌کردن
              </button>
            </div>
            {recentSearchOptions.map((query, index) => (
              <button
                key={query}
                type="button"
                role="option"
                aria-selected={activeSuggestionIndex === index}
                onMouseEnter={() => setActiveSuggestionIndex(index)}
                onClick={() => selectRecentSearch(query)}
                className={`flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-right text-sm transition ${activeSuggestionIndex === index ? "bg-[var(--ui-hover)] text-[var(--ui-text)]" : "text-[var(--ui-muted)] hover:bg-[var(--ui-surface-raised)] hover:text-[var(--ui-text)]"}`}
              >
                <Search size={14} className="shrink-0 text-[var(--ui-muted)]" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{query}</span>
              </button>
            ))}
          </div>
        )}
        {categorySuggestions.length > 0 && (
          <div className={recentSearchOptions.length ? "border-t border-border pt-2" : "pb-2"}>
            <p className="px-3 pb-1 pt-2 text-[11px] font-semibold text-[var(--ui-muted)]">
              دسته‌بندی‌های پیشنهادی
            </p>
            {categorySuggestions.map(([value, label], index) => (
              <button
                key={value}
                type="button"
                role="option"
                aria-selected={activeSuggestionIndex === recentSearchOptions.length + index}
                onMouseEnter={() => setActiveSuggestionIndex(recentSearchOptions.length + index)}
                onClick={() => selectCategorySuggestion(value)}
                className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-right text-sm transition ${activeSuggestionIndex === index ? "bg-[var(--ui-hover)] text-[var(--ui-text)]" : "text-[var(--ui-muted)] hover:bg-[var(--ui-surface-raised)] hover:text-[var(--ui-text)]"}`}
              >
                <span>{label}</span>
                <span className="text-xs text-[var(--ui-muted)]">
                  مشاهده دسته‌بندی
                </span>
              </button>
            ))}
          </div>
        )}

        {searchSuggestions.products.length > 0 && (
          <div
            className={
              categorySuggestions.length || recentSearchOptions.length ? "border-t border-border pt-2" : ""
            }
          >
            <p className="px-3 pb-1 pt-1 text-[11px] font-semibold text-[var(--ui-muted)]">
              محصولات
            </p>
            {searchSuggestions.products.map((product, index) => {
              const optionIndex = recentSearchOptions.length + categorySuggestions.length + index;
              return (
                <button
                  key={product._id}
                  type="button"
                  role="option"
                  aria-selected={activeSuggestionIndex === optionIndex}
                  onMouseEnter={() => setActiveSuggestionIndex(optionIndex)}
                  onClick={() => selectProductSuggestion(product)}
                  className={`flex min-h-[4.25rem] w-full items-center gap-3 rounded-xl px-2.5 py-2 text-right transition ${activeSuggestionIndex === optionIndex ? "bg-[var(--ui-hover)]" : "hover:bg-[var(--ui-canvas)]"}`}
                >
                  {product.image ? (
                    <img
                      src={product.image}
                      alt=""
                      loading="lazy"
                      className="h-12 w-12 shrink-0 rounded-lg bg-[var(--ui-surface-raised)] object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-surface-raised)] text-[var(--ui-muted)]"
                    >
                      <Search size={17} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-[var(--ui-text)]">
                      {product.name}
                    </span>
                    <span className="mt-1 block truncate text-xs text-[var(--ui-muted)]">
                      {categoryLabel(product.category, dynamicCategories)}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-[var(--ui-text-strong)]">
                    {getProductDiscountPercent(product) > 0
                      ? formatPrice(getProductDiscountedPrice(product))
                      : formatPrice(product.price)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {searchSuggestions.loading && (
          <p role="status" className="px-3 py-3 text-sm text-[var(--ui-muted)]">
            در حال جست‌وجوی محصولات…
          </p>
        )}
        {searchSuggestions.error && !searchSuggestions.loading && (
          <p role="status" className="px-3 py-3 text-sm text-[var(--ui-muted)]">
            پیشنهادها موقتاً در دسترس نیستند؛ جست‌وجو را ادامه دهید.
          </p>
        )}
        {!searchSuggestions.loading &&
          !searchSuggestions.error &&
          !hasSuggestions && (
            <p className="px-3 py-3 text-sm text-[var(--ui-muted)]">
              پیشنهادی پیدا نشد؛ عبارت دیگری را امتحان کنید.
            </p>
          )}
      </div>
    );
  };

  const renderNavigationCategory = (category, depth = 0) => {
    const id = String(category._id);
    const children = navigationTree.childrenByParent.get(id) || [];
    const expanded = Boolean(expandedCategories[id]);
    const label = category.name?.fa || category.name?.en || category.slug;
    const isRoot = depth === 0;
    const isActive =
      location.pathname === "/category/" + encodeURIComponent(category.slug);

    return (
      <div
        key={id}
        className={
          isRoot
            ? "overflow-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] shadow-sm"
            : "relative min-w-0"
        }
      >
        <div
          className={
            "relative flex min-w-0 items-center gap-2 transition " +
            (isRoot
              ? "px-2 py-1"
              : "rounded-xl px-2 py-0.5 hover:bg-[var(--ui-hover)]") +
            (isActive ? " bg-[var(--ui-hover)]" : "")
          }
        >
          {!isRoot && (
            <span
              aria-hidden="true"
              className="absolute right-0 top-1/2 h-px w-3 bg-border-strong"
            />
          )}
          <Link
            to={"/category/" + encodeURIComponent(category.slug)}
            onClick={() => setMobileMenuOpen(false)}
            aria-current={isActive ? "page" : undefined}
            className={
              "flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl px-2 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] " +
              (isActive
                ? "font-bold text-[var(--ui-accent)]"
                : isRoot
                  ? "font-semibold text-[var(--ui-text-strong)]"
                  : "font-medium text-[var(--ui-muted)]")
            }
          >
            <span
              className={
                "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg " +
                (isRoot
                  ? "bg-[var(--ui-surface-raised)] text-[var(--ui-accent)]"
                  : "text-[var(--ui-muted)]")
              }
            >
              {isRoot ? (
                <FolderTree size={16} aria-hidden="true" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-disabled" />
              )}
            </span>
            <span className="min-w-0 flex-1 truncate">{label}</span>
            {isRoot && children.length > 0 && (
              <span className="shrink-0 rounded-full bg-[var(--ui-surface-raised)] px-2 py-0.5 text-[10px] font-medium text-[var(--ui-muted)]">
                {new Intl.NumberFormat("fa-IR").format(children.length)}{" "}
                زیر‌دسته
              </span>
            )}
          </Link>
          {children.length > 0 && (
            <button
              type="button"
              aria-label={
                (expanded ? "بستن" : "نمایش") + " زیر‌دسته‌های " + label
              }
              aria-expanded={expanded}
              aria-controls={"category-children-" + id}
              onClick={() =>
                setExpandedCategories((current) => ({
                  ...current,
                  [id]: !current[id],
                }))
              }
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--ui-accent)] transition hover:bg-[var(--ui-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
            >
              <ChevronDown
                size={17}
                className={
                  "transition-transform duration-200 " +
                  (expanded ? "rotate-180" : "")
                }
                aria-hidden="true"
              />
            </button>
          )}
        </div>
        {expanded && children.length > 0 && (
          <div
            id={"category-children-" + id}
            className={
              isRoot
                ? "mx-3 mb-3 mt-1 space-y-1 rounded-xl bg-[var(--ui-canvas)] p-2"
                : "relative mr-4 space-y-1 border-r border-dashed border-[var(--ui-border-strong)] py-1 pr-3"
            }
          >
            {children.map((child) =>
              renderNavigationCategory(child, depth + 1),
            )}
          </div>
        )}
      </div>
    );
  };

  const handleDesktopSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams(
      location.pathname === "/shop" ? location.search : "",
    );
    const query = filters.q.trim();
    rememberSearch(query);
    if (query) params.set("q", query);
    else params.delete("q");
    params.delete("page");
    navigateToShop(params);
  };

  const applyFilters = (event) => {
    event.preventDefault();
    rememberSearch(filters.q);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      const normalized = String(value).trim();
      if (normalized) params.set(key, normalized);
    });
    params.set("page", "1");
    navigateToShop(params);
  };

  const clearFilters = () => {
    const query = filters.q.trim();
    setFilters({ ...defaultFilters, q: query });
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    navigateToShop(params);
  };

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const renderFilterFields = () => {
    const rangeMin = Math.max(0, globalPriceBounds.minPrice);
    const rangeMax = Math.max(rangeMin + 1, globalPriceBounds.maxPrice);
    const rangeSpan = rangeMax - rangeMin;
    const sliderStep = Math.max(1, Math.ceil(rangeSpan / 1200));
    const parsedMin =
      filters.minPrice.trim() === "" ? rangeMin : Number(filters.minPrice);
    const parsedMax =
      filters.maxPrice.trim() === "" ? rangeMax : Number(filters.maxPrice);
    const clamp = (value, fallback) =>
      Number.isFinite(value)
        ? Math.min(rangeMax, Math.max(rangeMin, value))
        : fallback;
    const minCandidate = clamp(parsedMin, rangeMin);
    const maxCandidate = clamp(parsedMax, rangeMax);
    const sliderMinValue = Math.min(minCandidate, maxCandidate);
    const sliderMaxValue = Math.max(minCandidate, maxCandidate);
    const sliderMinPercent = ((sliderMinValue - rangeMin) / rangeSpan) * 100;
    const sliderMaxPercent = ((sliderMaxValue - rangeMin) / rangeSpan) * 100;

    const updateSlider = (field, rawValue) => {
      const value = clamp(
        Math.round(Number(rawValue)),
        field === "minPrice" ? sliderMinValue : sliderMaxValue,
      );
      setFilters((current) => {
        const currentMin =
          current.minPrice.trim() === ""
            ? rangeMin
            : clamp(Number(current.minPrice), rangeMin);
        const currentMax =
          current.maxPrice.trim() === ""
            ? rangeMax
            : clamp(Number(current.maxPrice), rangeMax);
        if (field === "minPrice") {
          const nextMin = Math.min(value, currentMax);
          return {
            ...current,
            minPrice: nextMin <= rangeMin ? "" : String(nextMin),
          };
        }
        const nextMax = Math.max(value, currentMin);
        return {
          ...current,
          maxPrice: nextMax >= rangeMax ? "" : String(nextMax),
        };
      });
    };

    return (
      <div className="space-y-3">
        <div>
          <p className="text-xs font-medium text-[var(--ui-muted)]">
            محدوده قیمت ({formatPrice(rangeMin)} تا {formatPrice(rangeMax)})
          </p>
          <div className="mt-1 grid grid-cols-2 gap-3">
            <label className="text-xs text-[var(--ui-muted)]">
              از
              <input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                dir="ltr"
                placeholder="بدون محدودیت"
                className={fieldClass}
                value={filters.minPrice}
                onChange={(event) =>
                  updateFilter("minPrice", event.target.value)
                }
              />
            </label>
            <label className="text-xs text-[var(--ui-muted)]">
              تا
              <input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                dir="ltr"
                placeholder="بدون محدودیت"
                className={fieldClass}
                value={filters.maxPrice}
                onChange={(event) =>
                  updateFilter("maxPrice", event.target.value)
                }
              />
            </label>
          </div>
          <div className="mt-2 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-canvas)] px-3 py-3">
            <div className="mb-2 flex items-center justify-between gap-3 text-xs text-[var(--ui-muted)]">
              <span>
                از{" "}
                <strong className="tabular-nums text-[var(--ui-text)]">
                  {formatPrice(sliderMinValue)}
                </strong>
              </span>
              <span>
                تا{" "}
                <strong className="tabular-nums text-[var(--ui-text)]">
                  {formatPrice(sliderMaxValue)}
                </strong>
              </span>
            </div>
            <div
              className={
                "relative h-7 " +
                (globalPriceBounds.count > 0 ? "" : "opacity-50")
              }
              dir="ltr"
            >
              <div className="absolute left-0 right-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--ui-chart-grid)]" />
              <div
                className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--ui-accent)]"
                style={{
                  left: sliderMinPercent + "%",
                  right: 100 - sliderMaxPercent + "%",
                }}
              />
              <input
                type="range"
                min={rangeMin}
                max={rangeMax}
                step={sliderStep}
                value={sliderMinValue}
                disabled={globalPriceBounds.count === 0}
                aria-label="حداقل قیمت"
                aria-valuetext={formatPrice(sliderMinValue)}
                onChange={(event) =>
                  updateSlider("minPrice", event.target.value)
                }
                className="price-range-slider"
                style={{
                  zIndex: sliderMinValue >= sliderMaxValue - sliderStep ? 5 : 4,
                }}
              />
              <input
                type="range"
                min={rangeMin}
                max={rangeMax}
                step={sliderStep}
                value={sliderMaxValue}
                disabled={globalPriceBounds.count === 0}
                aria-label="حداکثر قیمت"
                aria-valuetext={formatPrice(sliderMaxValue)}
                onChange={(event) =>
                  updateSlider("maxPrice", event.target.value)
                }
                className="price-range-slider"
                style={{
                  zIndex: sliderMinValue >= sliderMaxValue - sliderStep ? 4 : 5,
                }}
              />
            </div>
          </div>
        </div>

        <label className="block text-xs font-medium text-[var(--ui-muted)]">
          مرتب‌سازی
          <select
            className={fieldClass}
            value={filters.sort}
            onChange={(event) => updateFilter("sort", event.target.value)}
          >
            {sortOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  };

  const renderFilterActions = () => (
    <div className="mt-5 flex gap-2 border-t border-border pt-4">
      <button
        type="submit"
        className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ui-strong-surface)] px-4 py-2 text-sm font-semibold text-[var(--ui-inverse-text)] transition hover:bg-[var(--ui-strong-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
      >
        نمایش محصولات
        <Search size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={clearFilters}
        className="min-h-11 rounded-xl border border-[var(--ui-border-strong)] px-4 py-2 text-sm font-semibold text-[var(--ui-text-strong)] transition hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-canvas)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
      >
        پاک‌کردن فیلترها
      </button>
    </div>
  );

  return (
    <>
      <header
        dir="rtl"
        className="storefront-header fixed inset-x-0 top-0 z-40 w-full border-b border-[var(--ui-border)] bg-[var(--ui-canvas)]/95 text-[var(--ui-text)] shadow-[0_8px_24px_-22px_var(--ui-shadow-color)] backdrop-blur-xl"
      >
        <div className="hidden border-b border-[var(--ui-border)] bg-[var(--ui-surface-raised)] text-[var(--ui-text-strong)] sm:block">
          <div className="mx-auto flex min-h-9 max-w-[1920px] items-center justify-center gap-2 px-3 py-2 text-center sm:justify-between sm:px-6 lg:px-8 2xl:px-12">
            <p className="flex min-w-0 items-center justify-center gap-2 text-[11px] font-medium leading-5 sm:justify-start sm:text-xs">
              <Truck
                size={15}
                className="shrink-0 text-[var(--ui-accent)]"
                aria-hidden="true"
              />
              <span>
                {shippingAnnouncement.loading || shippingAnnouncement.error
                  ? "هزینه نهایی و شرایط ارسال در سبد خرید مشخص می‌شود"
                  : shippingAnnouncement.flatRate <= 0
                    ? "ارسال سفارش‌ها در حال حاضر رایگان است"
                    : shippingAnnouncement.freeShippingThreshold > 0
                      ? `ارسال رایگان برای سفارش‌های حداقل ${formatPrice(shippingAnnouncement.freeShippingThreshold, shippingAnnouncement.currency)}`
                      : `هزینه ارسال ${formatPrice(shippingAnnouncement.flatRate, shippingAnnouncement.currency)} · مبلغ نهایی در سبد خرید`}
              </span>
            </p>
            <Link
              to="/shop"
              className="hidden shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-[var(--ui-accent)] transition hover:bg-[var(--ui-accent-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] sm:inline-flex"
            >
              مشاهده محصولات
              <ChevronLeft size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="mx-auto max-w-[1920px] px-3 sm:px-6 lg:px-8 2xl:px-12">
          <div className="relative flex min-h-14 flex-wrap items-center justify-between gap-x-2 gap-y-2 py-2.5 sm:gap-x-4 sm:py-3 xl:grid xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:justify-normal">
            <div
              ref={accountMenuRef}
              className="relative z-50 hidden shrink-0 items-center gap-1 md:flex xl:col-start-3 xl:row-start-1 xl:justify-self-end xl:gap-2"
            >
              {!isAdminPage && <ThemeSwitcher />}
              <button
                type="button"
                aria-label={
                  accountMenuOpen
                    ? "بستن منوی حساب کاربری"
                    : "باز کردن منوی حساب کاربری"
                }
                aria-expanded={accountMenuOpen}
                aria-controls="account-menu"
                onClick={() => setAccountMenuOpen((open) => !open)}
                className="order-2 hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-text-strong)] shadow-sm transition hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] md:inline-flex"
              >
                {accountMenuOpen ? (
                  <X size={19} aria-hidden="true" />
                ) : (
                  <UserRound size={19} aria-hidden="true" />
                )}
              </button>

              <Link
                to="/wishlist"
                aria-label={
                  savedProducts.length > 0
                    ? `علاقه‌مندی‌ها، ${new Intl.NumberFormat("fa-IR").format(savedProducts.length)} کالا`
                    : "علاقه‌مندی‌ها"
                }
                className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--ui-muted)] transition hover:bg-[var(--ui-surface-raised)] hover:text-[var(--ui-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
              >
                <Heart size={18} aria-hidden="true" />
                {savedProducts.length > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--ui-accent)] px-1 py-0.5 text-[10px] font-bold text-[var(--ui-button-text)]">
                    {new Intl.NumberFormat("fa-IR").format(
                      savedProducts.length,
                    )}
                  </span>
                )}
              </Link>

              {isAdminPage ? (
                <Link
                  to="/cart"
                  aria-label={
                    cart.length > 0
                      ? `سبد خرید، ${new Intl.NumberFormat("fa-IR").format(cart.length)} کالا`
                      : "سبد خرید"
                  }
                  className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--ui-muted)] transition hover:bg-[var(--ui-surface-raised)] hover:text-[var(--ui-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] lg:order-1 lg:h-10 lg:w-auto lg:gap-2 lg:px-3"
                >
                  <ShoppingCart size={18} aria-hidden="true" />
                  <span className="hidden lg:inline">سبد خرید</span>
                  {cart.length > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--ui-accent)] px-1.5 py-0.5 text-xs font-semibold text-[var(--ui-button-text)]">
                      {new Intl.NumberFormat("fa-IR").format(cart.length)}
                    </span>
                  )}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(true)}
                  aria-expanded={cartDrawerOpen}
                  aria-controls="store-cart-drawer"
                  aria-label={
                    cart.length > 0
                      ? `سبد خرید، ${new Intl.NumberFormat("fa-IR").format(cart.length)} کالا`
                      : "سبد خرید"
                  }
                  className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--ui-muted)] transition hover:bg-[var(--ui-surface-raised)] hover:text-[var(--ui-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] lg:order-1 lg:h-10 lg:w-auto lg:gap-2 lg:px-3"
                >
                  <ShoppingCart size={18} aria-hidden="true" />
                  <span className="hidden lg:inline">سبد خرید</span>
                  {cart.length > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--ui-accent)] px-1.5 py-0.5 text-xs font-semibold text-[var(--ui-button-text)]">
                      {new Intl.NumberFormat("fa-IR").format(cart.length)}
                    </span>
                  )}
                </button>
              )}

              {accountMenuOpen && (
                <div
                  id="account-menu"
                  dir="rtl"
                  className="absolute left-0 top-[calc(100%+0.75rem)] z-[70] hidden w-64 max-w-[calc(100vw-1.5rem)] max-h-[min(70dvh,32rem)] overflow-y-auto overflow-x-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2 shadow-[0_24px_70px_-24px_rgba(37,39,34,0.35)] md:block"
                >
                  <div className="border-b border-border px-3 py-3">
                    <p className="text-sm font-bold text-[var(--ui-text)]">
                      حساب کاربری
                    </p>
                    {user && (
                      <p className="mt-1 break-words text-xs text-[var(--ui-muted)]">
                        {user.name || user.email || "کاربر فروشگاه"}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1 py-2">
                    {!user ? (
                      <>
                        <Link
                          to="/login"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ui-text-strong)] transition hover:bg-[var(--ui-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                        >
                          <LogIn size={17} aria-hidden="true" />
                          ورود به حساب
                        </Link>
                        <Link
                          to="/signup"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ui-text-strong)] transition hover:bg-[var(--ui-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                        >
                          <UserRound size={17} aria-hidden="true" />
                          ایجاد حساب کاربری
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to="/profile"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ui-text-strong)] transition hover:bg-[var(--ui-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                        >
                          <UserRound size={17} aria-hidden="true" />
                          پروفایل و نشانی‌ها
                        </Link>
                        <Link
                          to="/orders"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ui-text-strong)] transition hover:bg-[var(--ui-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                        >
                          <Truck size={17} aria-hidden="true" />
                          سفارش‌های من و رهگیری
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/secret-dashboard"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ui-text-strong)] transition hover:bg-[var(--ui-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                          >
                            <Lock size={17} aria-hidden="true" />
                            داشبورد مدیریت
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-right text-sm font-medium text-[var(--ui-danger)] transition hover:bg-[var(--ui-danger-bg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                        >
                          <LogOut size={17} aria-hidden="true" />
                          خروج از حساب
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/"
              aria-label="صفحه اصلی Computer Hardware"
              className="relative z-10 inline-flex shrink-0 items-center justify-center whitespace-nowrap text-sm font-extrabold tracking-tight text-[var(--ui-text)] transition hover:text-[var(--ui-accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ui-focus)] sm:text-xl xl:absolute xl:left-1/2 xl:top-3 xl:-translate-x-1/2 xl:col-start-2 xl:row-start-1 xl:justify-self-center"
            >
              Computer Hardware
            </Link>

            <div className="flex min-w-0 flex-1 items-center justify-end gap-1 sm:gap-3 md:order-last md:basis-full md:justify-start xl:order-none xl:basis-auto xl:col-start-1 2xl:row-start-1 2xl:w-full 2xl:flex-initial 2xl:justify-self-stretch">
              <nav
                aria-label="پیمایش اصلی"
                className="hidden shrink-0 items-center gap-1"
              >
                <NavLink to="/" end className={linkClass}>
                  صفحه اصلی
                </NavLink>
                <NavLink to="/shop" className={linkClass}>
                  محصولات
                </NavLink>
                <NavLink to="/categories" className={linkClass}>
                  دسته‌بندی‌ها
                </NavLink>
                <NavLink to="/bestsellers" className={linkClass}>
                  محبوب‌ترین‌ها
                </NavLink>
                <NavLink to="/new-arrivals" className={linkClass}>
                  تازه‌واردها
                </NavLink>
                <NavLink to="/wishlist" className={linkClass}>
                  <Heart size={15} aria-hidden="true" />
                  علاقه‌مندی‌ها
                  {savedProducts.length > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--ui-accent)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--ui-button-text)]">
                      {new Intl.NumberFormat("fa-IR").format(
                        savedProducts.length,
                      )}
                    </span>
                  )}
                </NavLink>
              </nav>

              <div
                ref={desktopSearchRef}
                className="relative hidden min-w-0 max-w-none flex-1 items-center md:flex 2xl:max-w-[34rem]"
              >
                <form
                  onSubmit={handleDesktopSearch}
                  role="search"
                  aria-label="جست‌وجوی محصولات"
                  className="storefront-search-form flex min-h-12 min-w-0 flex-1 items-center gap-1.5 rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-1.5 shadow-[0_8px_26px_-20px_var(--ui-shadow-color)] transition focus-within:border-[var(--ui-accent)] focus-within:ring-4 focus-within:ring-[var(--ui-accent-soft)]"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ui-surface-raised)] text-[var(--ui-accent)]">
                    <Search size={18} aria-hidden="true" />
                  </span>
                  <input
                    type="search"
                    value={filters.q}
                    onFocus={() => {
                      setDesktopFiltersOpen(false);
                      setActiveSearchSurface("desktop");
                    }}
                    onKeyDown={handleSuggestionKeyDown}
                    onChange={(event) => updateFilter("q", event.target.value)}
                    aria-label="نام یا توضیحات محصول"
                    aria-autocomplete="list"
                    aria-controls="desktop-search-suggestions"
                    aria-expanded={
                      activeSearchSurface === "desktop" &&
                      (suggestionQuery.length >= 2 || recentSearchOptions.length > 0)
                    }
                    autoComplete="off"
                    placeholder="نام قطعه، برند یا مدل را جست‌وجو کنید..."
                    className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-[var(--ui-text)] outline-none placeholder:text-[var(--ui-muted)]"
                  />
                  <button
                    type="submit"
                    aria-label="جست‌وجو"
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--ui-accent)] px-3.5 text-sm font-bold text-[var(--ui-button-text)] shadow-sm transition hover:bg-[var(--ui-accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
                  >
                    <Search size={16} aria-hidden="true" />
                    <span className="hidden 2xl:inline">جست‌وجو</span>
                  </button>
                  <button
                    type="button"
                    aria-label={
                      activeFilterCount > 0
                        ? `نمایش فیلترها، ${new Intl.NumberFormat("fa-IR").format(activeFilterCount)} فیلتر فعال`
                        : "نمایش فیلترها"
                    }
                    aria-expanded={desktopFiltersOpen}
                    aria-controls="desktop-product-filters"
                    onClick={() => {
                      setActiveSearchSurface(null);
                      setDesktopFiltersOpen((open) => !open);
                    }}
                    className={`inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl border px-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] ${desktopFiltersOpen ? "border-[var(--ui-accent)] bg-[var(--ui-hover)] text-[var(--ui-text-strong)]" : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-muted)] hover:bg-[var(--ui-surface-raised)]"}`}
                  >
                    <SlidersHorizontal size={16} aria-hidden="true" />
                    <span>فیلترها</span>
                    {activeFilterCount > 0 && (
                      <span
                        aria-label={`${new Intl.NumberFormat("fa-IR").format(activeFilterCount)} فیلتر فعال`}
                        className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--ui-accent)] px-1.5 py-0.5 text-[11px] font-bold leading-none text-[var(--ui-button-text)]"
                      >
                        {new Intl.NumberFormat("fa-IR").format(
                          activeFilterCount,
                        )}
                      </span>
                    )}
                    <ChevronDown
                      size={14}
                      className={`transition-transform ${desktopFiltersOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </form>

                {renderSearchSuggestions("desktop")}

                {desktopFiltersOpen && (
                  <form
                    id="desktop-product-filters"
                    onSubmit={applyFilters}
                    className="absolute left-0 right-auto top-[calc(100%+0.75rem)] z-50 max-h-[min(70dvh,34rem)] w-[min(27rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5 shadow-[0_24px_70px_-24px_rgba(37,39,34,0.35)]"
                  >
                    <div className="mb-4">
                      <p className="text-sm font-bold text-[var(--ui-text)]">
                        فیلتر محصولات
                      </p>
                      <p className="mt-1 text-xs text-[var(--ui-muted)]">
                        نتیجه‌ها را دقیق‌تر و سریع‌تر پیدا کنید.
                      </p>
                    </div>
                    {renderFilterFields()}
                    {renderFilterActions()}
                  </form>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileSearchOpen(true)}
                aria-label={
                  activeFilterCount > 0
                    ? `باز کردن جست‌وجو و فیلتر محصولات، ${new Intl.NumberFormat("fa-IR").format(activeFilterCount)} فیلتر فعال`
                    : "باز کردن جست‌وجو و فیلتر محصولات"
                }
                className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--ui-border-strong)] bg-[var(--ui-surface-raised)] p-0 text-[var(--ui-text-strong)] shadow-sm transition hover:border-[var(--ui-accent)] hover:bg-[var(--ui-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] md:hidden"
              >
                <Search size={18} aria-hidden="true" />

                {activeFilterCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full border-2 border-[var(--ui-canvas)] bg-[var(--ui-accent)] px-1 py-0.5 text-[10px] font-bold leading-none text-[var(--ui-button-text)]">
                    {new Intl.NumberFormat("fa-IR").format(activeFilterCount)}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {cartDrawerOpen && !isAdminPage && (
        <div dir="rtl" className="fixed inset-0 z-[110]">
          <button
            type="button"
            aria-label="بستن سبد خرید"
            onClick={() => setCartDrawerOpen(false)}
            className="absolute inset-0 h-full w-full bg-black/60 backdrop-blur-sm"
          />
          <aside
            ref={cartDrawerDialogRef}
            id="store-cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="store-cart-drawer-title"
            className="absolute inset-y-0 left-0 flex h-[100dvh] w-[min(94vw,28rem)] flex-col border-r border-[var(--ui-border)] bg-[var(--ui-canvas)] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--ui-border)] px-5 py-4">
              <div>
                <h2 id="store-cart-drawer-title" className="text-lg font-bold text-[var(--ui-text)]">سبد خرید شما</h2>
                <p className="mt-1 text-xs text-[var(--ui-muted)]">
                  {new Intl.NumberFormat("fa-IR").format(cart.length)} قلم کالا
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                aria-label="بستن سبد خرید"
                data-dialog-initial-focus
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-muted)] hover:text-[var(--ui-text)]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
              {cart.length ? cart.map((item) => (
                <article
                  key={item.cartItemId || item._id + ":" + (item.selectedSize || "") + ":" + (item.selectedColor || "")}
                  className="flex gap-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3"
                >
                  <Link to={"/product/" + item._id} onClick={() => setCartDrawerOpen(false)} className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--ui-surface-raised)]">
                    {item.image || item.images?.[0] ? (
                      <img src={item.image || item.images?.[0]} alt="" loading="lazy" className="h-full w-full object-contain p-1" />
                    ) : null}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={"/product/" + item._id} onClick={() => setCartDrawerOpen(false)} className="line-clamp-2 text-sm font-semibold text-[var(--ui-text)] hover:text-[var(--ui-accent)]">
                      {item.name}
                    </Link>
                    {(item.selectedSize || item.selectedColor) && (
                      <p className="mt-1 truncate text-[10px] text-[var(--ui-muted)]">
                        {[item.selectedSize, item.selectedColor].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <p className="mt-2 text-sm font-bold tabular-nums text-[var(--ui-text-strong)]">
                      {formatPrice(getProductDiscountedPrice(item))}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-canvas)] p-0.5">
                        <button type="button" aria-label="کاهش تعداد" onClick={() => updateQuantity(item, Number(item.quantity || 1) - 1)} className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--ui-surface-raised)]">
                          <Minus size={13} aria-hidden="true" />
                        </button>
                        <span className="min-w-6 text-center text-xs tabular-nums">{new Intl.NumberFormat("fa-IR").format(item.quantity || 1)}</span>
                        <button type="button" aria-label="افزایش تعداد" onClick={() => updateQuantity(item, Number(item.quantity || 1) + 1)} className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--ui-surface-raised)]">
                          <Plus size={13} aria-hidden="true" />
                        </button>
                      </div>
                      <button type="button" onClick={() => removeFromCart(item)} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-[var(--ui-danger)] hover:bg-[var(--ui-danger-bg)]">
                        <Trash2 size={13} aria-hidden="true" />
                        حذف
                      </button>
                    </div>
                  </div>
                </article>
              )) : (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-5 text-center">
                  <ShoppingCart size={28} className="text-[var(--ui-muted)]" aria-hidden="true" />
                  <h3 className="mt-3 text-sm font-bold text-[var(--ui-text)]">سبد خرید خالی است</h3>
                  <p className="mt-1 text-xs leading-6 text-[var(--ui-muted)]">محصولات موردنیازتان را اضافه کنید تا اینجا نمایش داده شوند.</p>
                  <button type="button" onClick={() => setCartDrawerOpen(false)} className="mt-4 min-h-10 rounded-xl bg-[var(--ui-accent)] px-4 text-xs font-bold text-[var(--ui-button-text)]">ادامه خرید</button>
                </div>
              )}
            </div>
            <div className="border-t border-[var(--ui-border)] bg-[var(--ui-surface)] px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-sm text-[var(--ui-muted)]">مبلغ قابل پرداخت کالاها</span>
                <strong className="text-base font-extrabold tabular-nums text-[var(--ui-text)]">{formatPrice(cartTotal)}</strong>
              </div>
              <Link to="/cart" onClick={() => setCartDrawerOpen(false)} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ui-accent)] px-4 py-3 text-sm font-bold text-[var(--ui-button-text)] transition hover:bg-[var(--ui-accent-hover)]">
                مشاهده سبد و ادامه خرید
                <ChevronLeft size={16} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      )}

      {mobileMenuOpen && (
        <div id="store-menu-panel" dir="rtl" className="fixed inset-0 z-[90]">
          <button
            type="button"
            aria-label="بستن منوی فروشگاه"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 h-full w-full bg-strong/45 backdrop-blur-sm"
          />
          <aside
            ref={mobileMenuDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="store-nav-heading"
            className="absolute inset-y-0 right-0 flex h-[100dvh] w-[min(92vw,28rem)] flex-col border-l border-[var(--ui-border)] bg-[var(--ui-canvas)] shadow-[0_24px_80px_-20px_rgba(37,39,34,0.42)] animate-[searchPanelIn_180ms_ease-out]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--ui-border)] px-5 py-4">
              <div>
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-serif text-2xl font-semibold tracking-tight text-[var(--ui-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ui-focus)]"
                >
                  Computer Hardware
                </Link>
                <p
                  id="store-nav-heading"
                  className="mt-1 text-xs text-[var(--ui-muted)]"
                >
                  منوی فروشگاه
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="بستن منوی فروشگاه"
                data-dialog-initial-focus
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-muted)] transition hover:bg-[var(--ui-surface-raised)] hover:text-[var(--ui-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div
              className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-4"
              data-mobile-menu-scroll
            >
              {user ? (
                <section className="rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-hover)] p-4">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--ui-surface)] text-[var(--ui-accent)]">
                      <UserRound size={20} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[var(--ui-accent)]">
                        حساب کاربری شما
                      </p>
                      <p className="mt-1 break-words text-sm font-bold text-[var(--ui-text)]">
                        {user.name || user.email || "کاربر Computer Hardware"}
                      </p>
                      {isAdmin && (
                        <span className="mt-2 inline-flex rounded-full bg-[var(--ui-strong-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-inverse-text)]">
                          مدیر فروشگاه
                        </span>
                      )}
                    </div>
                  </div>
                </section>
              ) : (
                <section className="rounded-2xl bg-[var(--ui-strong-surface)] p-4 text-[var(--ui-inverse-text)]">
                  <p className="text-xs font-semibold tracking-wide text-[var(--ui-accent)]">
                    به Computer Hardware خوش آمدید
                  </p>
                  <h2 className="mt-2 font-serif text-xl font-medium">
                    سیستم دلخواهتان را هوشمندانه بسازید.
                  </h2>
                  <p className="mt-2 text-xs leading-5 text-white/70">
                    وارد حساب شوید یا برای تجربه خرید شخصی‌تر ثبت‌نام کنید.
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--ui-surface)] px-3 py-2 text-sm font-semibold text-[var(--ui-text)] transition hover:bg-[var(--ui-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <LogIn size={16} aria-hidden="true" />
                      ورود
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 px-3 py-2 text-sm font-semibold text-white transition hover:bg-surface/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <UserRound size={16} aria-hidden="true" />
                      ثبت‌نام
                    </Link>
                  </div>
                </section>
              )}

              <section aria-labelledby="mobile-quick-links-heading">
                <div className="mb-3 flex items-center justify-between px-1">
                  <h3
                    id="mobile-quick-links-heading"
                    className="text-sm font-bold text-[var(--ui-text)]"
                  >
                    دسترسی سریع
                  </h3>
                  <span className="text-[11px] text-[var(--ui-muted)]">
                    همه‌چیز یک‌جا
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[4.25rem] items-center gap-3 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-3 text-sm font-semibold text-[var(--ui-text-strong)] transition hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ui-surface-raised)] text-[var(--ui-accent)]">
                      <Home size={18} aria-hidden="true" />
                    </span>
                    صفحه اصلی
                  </Link>
                  <Link
                    to="/shop"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[4.25rem] items-center gap-3 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-3 text-sm font-semibold text-[var(--ui-text-strong)] transition hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ui-surface-raised)] text-[var(--ui-accent)]">
                      <ShoppingBag size={18} aria-hidden="true" />
                    </span>
                    همه محصولات
                  </Link>
                  <Link
                    to="/wishlist"
                    onClick={() => setMobileMenuOpen(false)}
                    className="col-span-2 flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-3 text-sm font-semibold text-[var(--ui-text-strong)] transition hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ui-surface-raised)] text-[var(--ui-accent)]">
                        <Heart size={18} aria-hidden="true" />
                      </span>
                      علاقه‌مندی‌ها
                    </span>
                    {savedProducts.length > 0 && (
                      <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[var(--ui-accent)] px-2 py-1 text-xs font-bold text-[var(--ui-button-text)]">
                        {new Intl.NumberFormat("fa-IR").format(
                          savedProducts.length,
                        )}
                      </span>
                    )}
                  </Link>
                  {isAdminPage ? (
                    <Link
                      to="/cart"
                      onClick={() => setMobileMenuOpen(false)}
                      className="col-span-2 flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-3 text-sm font-semibold text-[var(--ui-text-strong)] transition hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ui-surface-raised)] text-[var(--ui-accent)]">
                          <ShoppingCart size={18} aria-hidden="true" />
                        </span>
                        سبد خرید
                      </span>
                      {cart.length > 0 && (
                        <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[var(--ui-accent)] px-2 py-1 text-xs font-bold text-[var(--ui-button-text)]">
                          {new Intl.NumberFormat("fa-IR").format(cart.length)}
                        </span>
                      )}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setCartDrawerOpen(true);
                      }}
                      className="col-span-2 flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-3 text-sm font-semibold text-[var(--ui-text-strong)] transition hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ui-surface-raised)] text-[var(--ui-accent)]">
                          <ShoppingCart size={18} aria-hidden="true" />
                        </span>
                        سبد خرید
                      </span>
                      {cart.length > 0 && (
                        <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[var(--ui-accent)] px-2 py-1 text-xs font-bold text-[var(--ui-button-text)]">
                          {new Intl.NumberFormat("fa-IR").format(cart.length)}
                        </span>
                      )}
                    </button>
                  )}
                </div>
                {!isAdminPage && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3">
                    <span className="shrink-0 text-xs font-semibold text-[var(--ui-text)]">ظاهر فروشگاه</span>
                    <div className="min-w-0 flex-1">
                      <ThemeSwitcher variant="mobile" />
                    </div>
                  </div>
                )}
              </section>

              <section aria-labelledby="store-categories-heading">
                <div className="mb-3 flex items-center justify-between gap-3 px-1">
                  <div className="flex items-center gap-2">
                    <Grid2X2
                      size={17}
                      className="text-[var(--ui-accent)]"
                      aria-hidden="true"
                    />
                    <h3
                      id="store-categories-heading"
                      className="text-sm font-bold text-[var(--ui-text)]"
                    >
                      دسته‌بندی‌ها
                    </h3>
                  </div>
                  <Link
                    to="/categories"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-semibold text-[var(--ui-accent)] transition hover:bg-[var(--ui-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                  >
                    مشاهده همه
                    <ChevronLeft size={14} aria-hidden="true" />
                  </Link>
                </div>
                <div className="space-y-1 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2">
                  {navigationTree.roots.length > 0 ? (
                    navigationTree.roots.map((category) =>
                      renderNavigationCategory(category),
                    )
                  ) : (
                    <p className="px-3 py-4 text-sm text-[var(--ui-muted)]">
                      دسته‌بندی قابل نمایشی وجود ندارد.
                    </p>
                  )}
                </div>
              </section>

              {(isAdmin || user) && (
                <section
                  aria-label="حساب و مدیریت"
                  className="space-y-2 border-t border-[var(--ui-border)] pt-4"
                >
                  {user && (
                    <Link
                      to="/profile"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-3 text-sm font-semibold text-[var(--ui-text-strong)] transition hover:bg-[var(--ui-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                    >
                      <UserRound size={17} aria-hidden="true" />
                      پروفایل و نشانی‌ها
                      <ChevronLeft
                        size={15}
                        className="mr-auto text-[var(--ui-accent)]"
                        aria-hidden="true"
                      />
                    </Link>
                  )}
                  {user && (
                    <Link
                      to="/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-[var(--ui-text-strong)] transition hover:bg-[var(--ui-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                    >
                      <Truck size={17} aria-hidden="true" />
                      سفارش‌های من و رهگیری
                      <ChevronLeft
                        size={15}
                        className="mr-auto text-[var(--ui-accent)]"
                        aria-hidden="true"
                      />
                    </Link>
                  )}
                  {isAdmin && (
                    <Link
                      to="/secret-dashboard?tab=categories"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-3 text-sm font-semibold text-[var(--ui-text-strong)] transition hover:bg-[var(--ui-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                    >
                      <FolderTree size={17} aria-hidden="true" />
                      مدیریت دسته‌بندی‌ها
                      <ChevronLeft
                        size={15}
                        className="mr-auto text-[var(--ui-accent)]"
                        aria-hidden="true"
                      />
                    </Link>
                  )}
                  {isAdmin && (
                    <Link
                      to="/secret-dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl bg-[var(--ui-hover)] px-3 py-3 text-sm font-semibold text-[var(--ui-text-strong)] transition hover:bg-[var(--ui-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                    >
                      <Lock size={17} aria-hidden="true" />
                      داشبورد مدیریت
                      <ChevronLeft
                        size={15}
                        className="mr-auto text-[var(--ui-accent)]"
                        aria-hidden="true"
                      />
                    </Link>
                  )}
                  {user && (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-semibold text-[var(--ui-danger)] transition hover:bg-[var(--ui-danger-bg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                    >
                      <LogOut size={17} aria-hidden="true" />
                      خروج از حساب کاربری
                    </button>
                  )}
                </section>
              )}
            </div>
            <div className="border-t border-[var(--ui-border)] bg-surface/70 px-5 py-3 text-center text-[11px] text-[var(--ui-muted)]">
              انتخاب هوشمند، خرید مطمئن
            </div>
          </aside>
        </div>
      )}

      {mobileSearchOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[100] flex items-center justify-center px-3 py-4 sm:px-6 sm:py-8 lg:hidden"
        >
          <button
            type="button"
            aria-label="بستن جست‌وجو"
            onClick={() => {
              setMobileSearchOpen(false);
              setActiveSearchSurface(null);
            }}
            className="absolute inset-0 h-full w-full bg-black/70 backdrop-blur-md"
          />

          <section
            ref={mobileSearchDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-search-heading"
            className="relative z-10 max-h-[min(88dvh,48rem)] w-full max-w-lg animate-[searchPanelIn_180ms_ease-out] overflow-y-auto rounded-[1.75rem] border border-white/70 bg-surface/95 p-4 shadow-[0_32px_100px_-28px_rgba(37,39,34,0.5)] backdrop-blur-2xl sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="mb-1 text-xs font-semibold tracking-[0.16em] text-[var(--ui-accent)]">
                  جست‌وجوی هوشمند
                </p>
                <h2
                  id="mobile-search-heading"
                  className="font-serif text-2xl font-medium text-[var(--ui-text)]"
                >
                  دنبال چه چیزی هستید؟
                </h2>
                <p className="mt-1 text-sm leading-6 text-[var(--ui-muted)]">
                  محصولات را جست‌وجو و نتیجه‌ها را فیلتر کنید.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileSearchOpen(false);
                  setActiveSearchSurface(null);
                }}
                aria-label="بستن پنجره جست‌وجو"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-muted)] transition hover:bg-[var(--ui-surface-raised)] hover:text-[var(--ui-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={applyFilters}>
              <label htmlFor="mobile-product-search" className="sr-only">
                نام یا توضیحات محصول
              </label>
              <div className="mb-5 flex min-h-12 items-center gap-2 rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-1.5 transition focus-within:border-[var(--ui-accent)] focus-within:ring-4 focus-within:ring-brand/10">
                <Search
                  size={19}
                  className="mr-2 shrink-0 text-[var(--ui-accent)]"
                  aria-hidden="true"
                />
                <input
                  id="mobile-product-search"
                  data-dialog-initial-focus
                  type="search"
                  value={filters.q}
                  onFocus={() => setActiveSearchSurface("mobile")}
                  onKeyDown={handleSuggestionKeyDown}
                  onChange={(event) => updateFilter("q", event.target.value)}
                  aria-autocomplete="list"
                  aria-controls="mobile-search-suggestions"
                  aria-expanded={
                    activeSearchSurface === "mobile" &&
                    (suggestionQuery.length >= 2 || recentSearchOptions.length > 0)
                  }
                  autoComplete="off"
                  placeholder="مثلاً پردازنده، کارت گرافیک، حافظه یا مانیتور..."
                  className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-[var(--ui-text)] outline-none placeholder:text-[var(--ui-muted)]"
                />
              </div>

              {renderSearchSuggestions("mobile")}

              <div className="mb-4 flex items-center gap-2 border-b border-[var(--ui-border)] pb-3">
                <SlidersHorizontal
                  size={17}
                  className="text-[var(--ui-accent)]"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-semibold text-[var(--ui-text)]">
                  فیلترها
                </h3>
                <span className="text-xs text-[var(--ui-muted)]">
                  قیمت و مرتب‌سازی
                </span>
              </div>

              {renderFilterFields()}
              {renderFilterActions()}
            </form>
          </section>
        </div>
      )}
    </>
  );
};

export default Navbar;
