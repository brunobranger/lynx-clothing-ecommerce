const TOKEN_KEY = 'etiqueta.jwt'
const CART_KEY = 'etiqueta.cartToken'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* storage no disponible: seguimos en memoria */
  }
}

export const storage = {
  getJwt: () => read(TOKEN_KEY),
  setJwt: (v: string | null) => write(TOKEN_KEY, v),
  getCartToken: () => read(CART_KEY),
  setCartToken: (v: string | null) => write(CART_KEY, v),
}
