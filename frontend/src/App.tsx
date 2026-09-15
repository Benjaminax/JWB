import React, { useState, useEffect } from "react";
import { Routes, Route, useNavigate, useLocation, useParams, Navigate } from "react-router";
import { LandingPage } from "./pages/LandingPage";
import { DocumentationLayout } from "./pages/DocumentationLayout";
import { ProductsPage } from "./pages/ProductsPage";
import { UseCasesPage } from "./pages/UseCasesPage";
import { ChangelogPage } from "./pages/ChangelogPage";
import { HowItWorksPage } from "./pages/HowItWorksPage";
import { PricingPage } from "./pages/PricingPage";
import { LoginPage } from "./pages/LoginPage";
import { SignUpPage } from "./pages/SignUpPage";
import { DashboardPage } from "./pages/DashboardPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { BlogPage } from "./pages/BlogPage";
import { HelpCenter } from "./pages/HelpCenter";
import { TermsOfServicePage } from "./pages/TermsOfServicePage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { setAuthToken } from "./lib/api";

// New Pages
import { NotFoundPage } from "./pages/NotFoundPage";
import { AboutUsPage } from "./pages/AboutUsPage";
import { ContactUsPage } from "./pages/ContactUsPage";
import { SecurityCenterPage } from "./pages/SecurityCenterPage";

const AUTH_PAGES = new Set(["/login", "/signup", "/dashboard", "/admin"]);

// Guard: Redirects to /login if no auth token is present
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('jwb_access_token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

// Wrapper for Blog to pass slug from URL params
const BlogWrapper = ({ onNavigate }: { onNavigate: (path: string) => void }) => {
  const { slug } = useParams();
  return <BlogPage onNavigate={onNavigate} initialSlug={slug} />;
};

// Wrapper for Docs to pass activePage from URL
const DocsWrapper = ({ onNavigate }: { onNavigate: (path: string) => void }) => {
  const location = useLocation();
  // Strip leading slash
  const activePage = location.pathname.substring(1); 
  return <DocumentationLayout activePage={activePage} onNavigate={onNavigate} />;
};

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [previousPath, setPreviousPath] = useState("/");

  const handleNavigate = (path: string) => {
    let newPath = path;
    
    // Normalize path to start with /
    if (path === "landing") {
      newPath = "/";
    } else if (!path.startsWith("/")) {
      newPath = `/${path}`;
    }

    // Only track previous page when navigating TO an auth page
    if (AUTH_PAGES.has(newPath)) {
      setPreviousPath(location.pathname);
    }

    navigate(newPath);
    window.scrollTo(0, 0);
  };

  // Handle OAuth callbacks and legacy hash routes mapping
  useEffect(() => {
    // Convert legacy hash routes to real routes if user enters app via hash
    if (location.hash && location.pathname === "/") {
      const hash = location.hash.replace('#', '');
      
      if (hash.startsWith("oauth-callback?token=")) {
        const token = hash.split("=")[1];
        if (token) {
          setAuthToken(token);
          navigate("/dashboard", { replace: true });
        }
      } else if (hash.startsWith("login?error=")) {
        const error = hash.split("=")[1];
        console.error("OAuth error:", error);
        navigate(`/login?error=${error}`, { replace: true });
      } else {
        // Normal hash navigation like #pricing -> /pricing
        handleNavigate(hash);
      }
    }
  }, [location, navigate]);

  return (
    <Routes>
      <Route path="/" element={<LandingPage onNavigate={handleNavigate} />} />
      <Route path="/docs/*" element={<DocsWrapper onNavigate={handleNavigate} />} />
      <Route path="/products" element={<ProductsPage onNavigate={handleNavigate} initialHash={location.hash.replace('#', '')} />} />
      <Route path="/use-cases" element={<UseCasesPage onNavigate={handleNavigate} initialHash={location.hash.replace('#', '')} />} />
      <Route path="/changelog" element={<ChangelogPage onNavigate={handleNavigate} />} />
      <Route path="/how-it-works" element={<HowItWorksPage onNavigate={handleNavigate} />} />
      <Route path="/pricing" element={<PricingPage onNavigate={handleNavigate} />} />
      
      <Route path="/login" element={<LoginPage onNavigate={handleNavigate} previousPage={previousPath} />} />
      <Route path="/signup" element={<SignUpPage onNavigate={handleNavigate} previousPage={previousPath} />} />
      <Route path="/reset-password" element={<ResetPasswordPage onNavigate={handleNavigate} />} />
      
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage onNavigate={handleNavigate} /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute><AdminDashboard onNavigate={handleNavigate} /></ProtectedRoute>} />
      <Route path="/admin-login" element={<AdminLoginPage onNavigate={handleNavigate} />} />
      
      <Route path="/blog" element={<BlogPage onNavigate={handleNavigate} />} />
      <Route path="/blog/:slug" element={<BlogWrapper onNavigate={handleNavigate} />} />
      
      <Route path="/help-center" element={<HelpCenter onNavigate={handleNavigate} />} />
      <Route path="/terms" element={<TermsOfServicePage onNavigate={handleNavigate} />} />
      <Route path="/privacy" element={<PrivacyPolicyPage onNavigate={handleNavigate} />} />
      
      <Route path="/about" element={<AboutUsPage onNavigate={handleNavigate} />} />
      <Route path="/contact" element={<ContactUsPage onNavigate={handleNavigate} />} />
      <Route path="/security" element={<SecurityCenterPage onNavigate={handleNavigate} />} />
      
      <Route path="*" element={<NotFoundPage onNavigate={handleNavigate} />} />
    </Routes>
  );
}
