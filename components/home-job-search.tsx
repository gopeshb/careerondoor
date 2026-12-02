"use client"

import type { FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function HomeJobSearch() {
  const router = useRouter()

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const keyword = String(new FormData(event.currentTarget).get("keyword") ?? "").trim()
    router.push(keyword ? "/jobs?" + new URLSearchParams({ keyword }) : "/jobs")
  }

  return (
    <form action="/jobs" onSubmit={handleSearch} role="search" className="relative max-w-xl">
      <div className="flex gap-2 bg-white/10 backdrop-blur-sm p-2 rounded-lg">
        <Input
          type="text"
          placeholder="Job title, skill, or company"
          name="keyword"
          aria-label="Search jobs"
          className="min-w-0 flex-1 bg-white/90 border-0 placeholder:text-gray-500 text-gray-900 rounded-md"
        />
        <Button
          type="submit"
          className="bg-white font-semibold p-3 text-teal-600 hover:bg-white/90 flex items-center gap-2 px-4"
        >
          <Search size={18} /> Search
        </Button>
      </div>
    </form>
  )
}
