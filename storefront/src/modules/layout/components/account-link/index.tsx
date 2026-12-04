"use client"

import { useEffect, useState } from "react"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { retrieveCustomer } from "@lib/data/customer"

export default function AccountLink() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  useEffect(() => {
    let active = true
    retrieveCustomer()
      .then((c) => {
        if (active && c) setIsLoggedIn(true)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  return (
    <LocalizedClientLink href="/account" className="hover:text-white transition-colors shrink-0">
      {isLoggedIn ? "Account" : "Log In"}
    </LocalizedClientLink>
  )
}
