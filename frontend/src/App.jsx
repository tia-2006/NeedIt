import { useState } from 'react';
import { BrowserRouter, Link, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowLeft, Leaf } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import Footer from './components/Footer.jsx';
import { Button } from './components/Button.jsx';
import { MarketplaceProvider } from './services/MarketplaceContext.jsx';
import { AuthProvider } from './services/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import ExplorePage from './pages/ExplorePage.jsx';
import ItemDetailsPage from './pages/ItemDetailsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import AddItemPage from './pages/AddItemPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import PublicProfilePage from './pages/PublicProfilePage.jsx';
import MyItemsPage from './pages/MyItemsPage.jsx';
import BorrowRequestsPage from './pages/BorrowRequestsPage.jsx';
import BorrowedItemsPage from './pages/BorrowedItemsPage.jsx';
import ReviewsPage from './pages/ReviewsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import AuthPage from './pages/AuthPage.jsx';

const workspaceRoutes = new Set([
  '/dashboard',
  '/my-items',
  '/requests',
  '/borrowed',
  '/reviews',
  '/settings',
]);

function AppLayout() {
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const workspace = workspaceRoutes.has(pathname);

  return (
    <>
      <Navbar
        workspace={workspace}
        onMenuClick={() => setSidebarOpen(true)}
      />
      <div className={`app-frame ${workspace ? 'workspace-frame' : ''}`}>
        {workspace && (
          <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        )}
        <main className="main-content">
          <Outlet />
        </main>
      </div>
      <Footer />
    </>
  );
}

function NotFoundPage() {
  return (
    <div className="page-container empty-state not-found-page">
      <span className="not-found-leaf"><Leaf size={24} /></span>
      <span className="eyebrow">Looks like this page wandered off</span>
      <h1>We can’t find that page</h1>
      <p>Let’s get you back to the good things happening nearby.</p>
      <div className="not-found-actions">
        <Button to="/"><ArrowLeft size={15} /> Go home</Button>
        <Link className="text-link" to="/explore">Explore items</Link>
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="items/:id" element={<ItemDetailsPage />} />
        <Route path="dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="add-item" element={<ProtectedRoute><AddItemPage /></ProtectedRoute>} />
        <Route path="profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="users/:userId" element={<PublicProfilePage />} />
        <Route path="my-items" element={<ProtectedRoute><MyItemsPage /></ProtectedRoute>} />
        <Route path="requests" element={<ProtectedRoute><BorrowRequestsPage /></ProtectedRoute>} />
        <Route path="borrowed" element={<ProtectedRoute><BorrowedItemsPage /></ProtectedRoute>} />
        <Route path="reviews" element={<ProtectedRoute><ReviewsPage /></ProtectedRoute>} />
        <Route path="settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
      </Route>
      <Route path="login" element={<AuthPage />} />
      <Route path="register" element={<AuthPage mode="register" />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <MarketplaceProvider>
          <AppRoutes />
        </MarketplaceProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
