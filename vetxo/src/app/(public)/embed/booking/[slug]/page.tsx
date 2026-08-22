"use client"

import { useParams } from "next/navigation"
import dynamic from "next/dynamic"

const BookingContent = dynamic(() => import("./booking-content"), { ssr: false })

export default function EmbedBookingPage() {
  const params = useParams()
  return <BookingContent slug={params.slug as string} />
}
