import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { WishlistProvider } from "@/contexts/WishlistContext";
import { BottomNav } from "@/components/BottomNav";
import { App as CapacitorApp } from "@capacitor/app";
import HomePage from "./pages/HomePage";
import SearchPage from "./pages/SearchPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import CartPage from "./pages/CartPage";
import WishlistPage from "./pages/WishlistPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrdersPage from "./pages/OrdersPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import ProfilePage from "./pages/ProfilePage";
import AddressesPage from "./pages/AddressesPage";
import AddAddressPage from "./pages/AddAddressPage";
import EditAddressPage from "./pages/EditAddressPage";
import AuthPage from "./pages/AuthPage";
import PaymentMethodsPage from "./pages/PaymentMethodsPage";
import SupportPage from "./pages/SupportPage";
import SettingsPage from "./pages/SettingsPage";
import EditProfilePage from "./pages/EditProfilePage";
import CategoryProductsPage from "./pages/CategoryProductsPage";
import CategoriesPage from "./pages/CategoriesPage";
import UnsubscribePage from "./pages/UnsubscribePage";
import PaymentReturnPage from "./pages/PaymentReturnPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsPage from "./pages/TermsPage";
import RewardsPage from "./pages/RewardsPage";
import { ConsentGate } from "@/components/ConsentGate";
import { PendingPayNowRecovery } from "@/components/PendingPayNowRecovery";
import { ReferralHandler } from "@/components/ReferralHandler";
import ReviewPage from "./pages/ReviewPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function BackButtonHandler() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handler = CapacitorApp.addListener("backButton", ({ canGoBack }) => {
      if (location.pathname === "/") {
        CapacitorApp.exitApp();
      } else if (canGoBack) {
        navigate(-1);
      } else {
        navigate("/");
      }
    });

    return () => {
      handler.then((h) => h.remove());
    };
  }, [navigate, location.pathname]);

  return null;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <TooltipProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <Toaster />
              <Sonner position="top-center" />
              <BrowserRouter>
                <BackButtonHandler />
                <div className="max-w-lg mx-auto min-h-screen bg-background relative">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/search" element={<SearchPage />} />
                    <Route path="/categories" element={<CategoriesPage />} />
                    <Route path="/category/:category" element={<CategoryProductsPage />} />
                    <Route path="/product/:id" element={<ProductDetailPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/wishlist" element={<WishlistPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/orders" element={<OrdersPage />} />
                    <Route path="/orders/:orderId" element={<OrderDetailPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/profile/edit" element={<EditProfilePage />} />
                    <Route path="/addresses" element={<AddressesPage />} />
                    <Route path="/addresses/new" element={<AddAddressPage />} />
                    <Route path="/addresses/:addressId/edit" element={<EditAddressPage />} />
                    <Route path="/payment-methods" element={<PaymentMethodsPage />} />
                    <Route path="/support" element={<SupportPage />} />
                    <Route path="/review" element={<ReviewPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/auth" element={<AuthPage />} />
                    <Route path="/unsubscribe" element={<UnsubscribePage />} />
                    <Route path="/payment-return" element={<PaymentReturnPage />} />
                    <Route path="/privacy" element={<PrivacyPolicyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="/rewards" element={<RewardsPage />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  <BottomNav />
                  <ConsentGate />
                  <PendingPayNowRecovery />
                  <ReferralHandler />
                </div>
              </BrowserRouter>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
