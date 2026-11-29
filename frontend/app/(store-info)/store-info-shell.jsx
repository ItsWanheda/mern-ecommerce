"use client";

import { useEffect, useState } from "react";
import { BrowserRouter, MemoryRouter, useLocation } from "react-router-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/src/components/ThemeProvider.jsx";

import Navbar from "@/src/components/Navbar.jsx";
import MobileBottomNavigation from "@/src/components/MobileBottomNavigation.jsx";
import StoreFooter from "@/src/components/StoreFooter.jsx";
import SmoothScroll from "@/src/components/SmoothScroll.jsx";
import LoadingSpinner from "@/src/components/LoadingSpinner.jsx";
import { completeInitialBoot } from "@/src/lib/initial-boot.js";
import NextRouteSync from "@/src/components/NextRouteSync.jsx";
import { useUserStore } from "@/src/stores/useUserStore.js";
import { useCartStore } from "@/src/stores/useCartStore.js";
import { useWishlistStore } from "@/src/stores/useWishlistStore.js";
import { isProtectedCustomerRoute } from "@/src/lib/next-route-paths.js";
import { buildAuthPagePath } from "@/src/lib/auth-route-state.js";

function StoreInfoChrome({ children, themeable = true }) {
  const location = useLocation();
  const router = useRouter();
  const { user, checkAuth, checkingAuth, authInitialized } = useUserStore();
  const { setAuthenticated, initializeGuestCart, mergeGuestCart } = useCartStore();
  const setWishlistAuthenticated = useWishlistStore(state => state.setAuthenticated);
  const initializeLocalWishlist = useWishlistStore(state => state.initializeLocalWishlist);
  const hideMobileBottomNavigation = /^\/product\//.test(location.pathname) ||
    location.pathname.startsWith("/secret-dashboard") ||
    ["/login", "/signup", "/forgot-password", "/reset-password", "/purchase-success", "/purchase-cancel"].includes(location.pathname);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!authInitialized) return;

    setAuthenticated(Boolean(user), user?._id);
    if (!user) {
      void setWishlistAuthenticated(false);
      initializeLocalWishlist();
      initializeGuestCart();
      return;
    }
    void setWishlistAuthenticated(true, user._id);
    mergeGuestCart();
  }, [authInitialized, user, setAuthenticated, setWishlistAuthenticated, initializeLocalWishlist, initializeGuestCart, mergeGuestCart]);

  const requiresAuthentication = authInitialized && !user && isProtectedCustomerRoute(location.pathname);

  useEffect(() => {
    if (!requiresAuthentication) return;
    const returnPath = location.pathname + location.search + location.hash;
    router.replace(buildAuthPagePath("/login", returnPath));
  }, [location.hash, location.pathname, location.search, requiresAuthentication, router]);

  if (!authInitialized && checkingAuth && isProtectedCustomerRoute(location.pathname)) {
    return <LoadingSpinner />;
  }

  const shell = (
    <div className={themeable ? "storefront-theme-root" : "admin-theme-boundary"}>
      <div className={"min-h-screen overflow-x-hidden bg-[var(--ui-canvas)] text-[var(--ui-text)] " + (hideMobileBottomNavigation ? "" : "pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0")}>
      <NextRouteSync mode="all" />
      <SmoothScroll />
      <div className="relative z-50 pt-20 sm:pt-32 md:pt-44 min-[1680px]:pt-32">
        <Navbar />
        {requiresAuthentication ? (
          <main className="mx-auto flex min-h-[40vh] max-w-7xl items-center justify-center px-4 py-12 text-center">
            <p role="status" className="text-sm text-[var(--ui-muted)]">در حال انتقال به صفحه ورود…</p>
          </main>
        ) : children}
        {!hideMobileBottomNavigation && <MobileBottomNavigation />}
      </div>
      <StoreFooter />
      <Toaster />
      </div>
    </div>
  );
  return themeable ? <ThemeProvider>{shell}</ThemeProvider> : shell;
}

export default function StoreInfoShell({ children, themeable = true }) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const search = searchParams?.toString() || "";
  const initialLocation = pathname + (search ? "?" + search : "");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    completeInitialBoot();
    setMounted(true);
  }, []);

  // MemoryRouter renders deterministically on the server and during hydration.
  // Switch to browser history after hydration without changing the active URL.
  if (!mounted) {
    return (
      <MemoryRouter initialEntries={[initialLocation]}>
        <StoreInfoChrome themeable={themeable}>{children}</StoreInfoChrome>
      </MemoryRouter>
    );
  }

  return (
    <BrowserRouter>
      <StoreInfoChrome themeable={themeable}>{children}</StoreInfoChrome>
    </BrowserRouter>
  );
}
