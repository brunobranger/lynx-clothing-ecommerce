import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { EmptyBlock, LinkButton } from './components/ui'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ToastProvider } from './context/ToastContext'
import AuthPage from './pages/AuthPage'
import CartPage from './pages/CartPage'
import Catalog from './pages/Catalog'
import Checkout from './pages/Checkout'
import Home from './pages/Home'
import MyOrders from './pages/MyOrders'
import OrderPage from './pages/OrderPage'
import ProductDetail from './pages/ProductDetail'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
  },
})

function NotFound() {
  return (
    <EmptyBlock title="Página no encontrada">
      <LinkButton to="/" className="mt-6" arrow>
        Volver al inicio
      </LinkButton>
    </EmptyBlock>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="catalogo" element={<Catalog />} />
                  <Route path="producto/:id" element={<ProductDetail />} />
                  <Route path="carrito" element={<CartPage />} />
                  <Route path="ingresar" element={<AuthPage />} />
                  <Route path="checkout" element={<Checkout />} />
                  <Route path="pedido/:publicId" element={<OrderPage />} />
                  <Route path="mis-pedidos" element={<MyOrders />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
