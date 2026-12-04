import { Metadata } from "next"

import { getBaseURL } from "@lib/util/env"
import Footer from "@modules/layout/templates/footer"
import Nav from "@modules/layout/templates/nav"
import { CartDrawerProvider } from "@lib/context/cart-drawer-context"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default async function PageLayout(props: { children: React.ReactNode }) {
  return (
    <CartDrawerProvider>
      <Nav />
      {props.children}
      <Footer />
    </CartDrawerProvider>
  )
}
