"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { retrieveCart } from "@lib/data/cart"
import { useCartDrawer } from "@lib/context/cart-drawer-context"
import { HttpTypes } from "@medusajs/types"
import CartDropdown from "../cart-dropdown"

export default function CartButton() {
  const [cart, setCart] = useState<HttpTypes.StoreCart | null>(null)
  const { isOpen } = useCartDrawer()
  const pathname = usePathname()

  useEffect(() => {
    let active = true
    retrieveCart()
      .then((c) => {
        if (active) setCart(c)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isOpen, pathname])

  return <CartDropdown cart={cart} />
}
