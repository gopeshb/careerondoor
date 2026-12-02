"use client"

import { useEffect, useRef, useState } from "react"
import { Star } from "lucide-react"

interface RatedCompany {
  _id: string
  name: string
  avgRating: number
  TotalReviews: number
}

export function HomeTopCompanies() {
  const section = useRef<HTMLDivElement>(null)
  const [companies, setCompanies] = useState<RatedCompany[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!section.current) return
    const controller = new AbortController()

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)])

      void fetch("/api/companies/top/rating", { signal })
        .then((response) => {
          if (!response.ok) throw new Error("Could not load companies")
          return response.json()
        })
        .then((data: RatedCompany[]) => {
          if (!controller.signal.aborted) setCompanies(data)
        })
        .catch(() => {
          if (!controller.signal.aborted) setFailed(true)
        })
    }, { rootMargin: "400px 0px" })

    observer.observe(section.current)
    return () => {
      observer.disconnect()
      controller.abort()
    }
  }, [])

  return (
    <div ref={section} aria-busy={!failed && companies === null}>
      {failed ? (
        <p className="text-sm text-slate-600">Company ratings are temporarily unavailable.</p>
      ) : companies === null ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-32 rounded-xl border border-slate-200 bg-slate-100 first:block max-sm:hidden motion-safe:animate-pulse" />
          ))}
        </div>
      ) : companies.length === 0 ? (
        <p className="text-sm text-slate-600">No company ratings are available yet.</p>
      ) : (
        <ul className="flex snap-x gap-4 overflow-x-auto pb-3 sm:grid sm:grid-cols-2 lg:grid-cols-4">
          {companies.map((company) => (
            <li key={company._id} className="min-w-[75%] snap-start rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:min-w-0">
              <h3 className="font-semibold text-slate-900">{company.name}</h3>
              <div className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                <span>{company.avgRating.toFixed(1)} out of 5</span>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                {company.TotalReviews} {company.TotalReviews === 1 ? "review" : "reviews"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
