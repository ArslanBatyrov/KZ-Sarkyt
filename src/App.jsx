import { NavLink, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { t } from './i18n'
import Home from './pages/Home.jsx'
import BagDetail from './pages/BagDetail.jsx'
import Orders from './pages/Orders.jsx'
import PartnerLogin from './pages/PartnerLogin.jsx'
import PartnerDashboard from './pages/PartnerDashboard.jsx'

function CustomerLayout() {
  const tabs = [
    { to: '/', label: t('nav.feed'), icon: '🛍️', end: true },
    { to: '/orders', label: t('nav.orders'), icon: '🧾' },
    { to: '/partner', label: t('nav.partner'), icon: '🏪' },
  ]
  return (
    <div className="mx-auto min-h-screen max-w-md bg-slate-50 pb-20">
      <Outlet />
      <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-md border-t border-slate-200 bg-white">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${
                isActive ? 'font-semibold text-kz-600' : 'text-slate-500'
              }`
            }
          >
            <span aria-hidden="true" className="text-lg leading-none">
              {tab.icon}
            </span>
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/bag/:id" element={<BagDetail />} />
        <Route path="/orders" element={<Orders />} />
      </Route>
      <Route path="/partner/login" element={<PartnerLogin />} />
      <Route path="/partner" element={<PartnerDashboard />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
