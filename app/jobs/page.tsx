"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Search, Briefcase } from "lucide-react"
import JobCard from "@/components/job-card"

// Define interfaces based on the actual API response
interface Company {
  _id: string
  name: string
  workEnv: number
  jobSec: number
  salary: number
  avgRating: number
  TotalReviews: number
}

interface Job {
  _id: string
  role: string
  min_experience: number
  max_experience?: number
  description: string
  country: string
  cities: string[]
  remote: boolean
  skills_required: string[]
  company: Company
  min_salary?: number
  max_salary?: number
  currency: string
  applylink: string
  last_date?: string
}

interface SearchParams {
  keyword: string
  experience: string
  country: string
  city: string
  remote: string
  page: number
}

export default function Jobs() {
  const BASE_API_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:5000"
  const searchParams = useSearchParams()

  const page = Number(searchParams.get("page"))
  const searchParams_: SearchParams = {
    keyword: searchParams.get("keyword")?.trim() || "",
    experience: searchParams.get("experience") || "",
    country: searchParams.get("country") || "",
    city: searchParams.get("city") || "",
    remote: searchParams.get("remote") || "",
    page: Number.isSafeInteger(page) && page > 0 && page <= 100000 ? page : 1,
  }
  const [keywordDraft, setKeywordDraft] = useState(searchParams_.keyword)
  const [jobs, setJobs] = useState<Job[]>([])
  const [totalJobs, setTotalJobs] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [countries, setCountries] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const [citiesByCountry, setCitiesByCountry] = useState<Record<string, string[]>>({})
  const [loadingLocations, setLoadingLocations] = useState(true)
  const [retryCount, setRetryCount] = useState(0)

  const experienceOptions = [
    { value: "fresher", label: "Fresher (0 years)" },
    { value: "0-2", label: "0–2 Years" },
    { value: "2-5", label: "2–5 Years" },
    { value: "5+", label: "5+ Years" },
  ]
  const selectedCountry = countries.find(country => country.toLowerCase() === searchParams_.country.toLowerCase())
  const cityOptions = selectedCountry ? citiesByCountry[selectedCountry] ?? cities : cities

  function toQuery(filters: SearchParams) {
    const params = new URLSearchParams()
    for (const field of ["keyword", "experience", "country", "city", "remote"] as const) {
      const value = filters[field]
      if (value && value !== "all") params.set(field, value)
    }
    if (filters.page > 1) params.set("page", String(filters.page))
    return params
  }

  const query = toQuery(searchParams_).toString()
  const hasFilters = Boolean(searchParams_.keyword || searchParams_.experience || searchParams_.country || searchParams_.city || searchParams_.remote)
  useEffect(() => {
    setKeywordDraft(searchParams_.keyword)
  }, [searchParams_.keyword])

  useEffect(() => {
    const controller = new AbortController()
    setLoadingLocations(true)
    void fetch(BASE_API_URL + "/api/jobs/locations", { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Failed to fetch locations")
        return response.json()
      })
      .then(data => {
        if (controller.signal.aborted) return
        setCountries(data.countries)
        setCities(data.cities)
        setCitiesByCountry(data.citiesByCountry ?? {})
      })
      .catch(error => {
        if (!controller.signal.aborted) console.error(error)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingLocations(false)
      })
    return () => controller.abort()
  }, [BASE_API_URL])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    const params = new URLSearchParams(query)
    params.set("page", params.get("page") ?? "1")
    params.set("limit", "10")
    void fetch(BASE_API_URL + "/api/jobs?" + params, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Failed to fetch jobs")
        return response.json()
      })
      .then(data => {
        if (controller.signal.aborted) return
        if (data.totalPages > 0 && Number(params.get("page")) > data.totalPages) {
          const validParams = new URLSearchParams(query)
          if (data.totalPages === 1) validParams.delete("page")
          else validParams.set("page", String(data.totalPages))
          const validQuery = validParams.toString()
          window.history.replaceState(null, "", validQuery ? "/jobs?" + validQuery : "/jobs")
          return
        }
        setJobs(data.jobs)
        setTotalJobs(data.totalJobs)
        setTotalPages(data.totalPages)
      })
      .catch(error => {
        if (controller.signal.aborted) return
        setError(error.message)
        setJobs([])
        setTotalJobs(0)
        setTotalPages(0)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [BASE_API_URL, query, retryCount])

  function updateFilters(updates: Partial<SearchParams>) {
    const params = toQuery({ ...searchParams_, page: 1, ...updates }).toString()
    if (params !== query) window.history.pushState(null, "", params ? "/jobs?" + params : "/jobs")
  }

  function handleSearch(event: React.FormEvent) {
    event.preventDefault()
    updateFilters({ keyword: keywordDraft.trim() })
  }

  const handleExperienceChange = (experience: string) => updateFilters({ experience })
  const handleCountryChange = (country: string) => updateFilters({ country, city: "" })
  const handleCityChange = (city: string) => updateFilters({ city })
  const handleRemoteChange = (remote: string) => updateFilters({ remote })

  function pageHref(page: number) {
    const params = toQuery({ ...searchParams_, page }).toString()
    return params ? "/jobs?" + params : "/jobs"
  }

  function handlePageChange(event: React.MouseEvent<HTMLAnchorElement>, page: number) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (page < 1 || page > totalPages || page === searchParams_.page) return
    updateFilters({ page })
    document.getElementById("job-results")?.scrollIntoView()
  }

  function clearFilters() {
    setKeywordDraft("")
    if (query) window.history.pushState(null, "", "/jobs")
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="border-b border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Find your next job</h1>
              <p className="mt-2 max-w-xl text-sm text-slate-300 sm:text-base">
                Explore open roles and apply on the employer’s website.
              </p>
            </div>
            <Button asChild variant="outline" className="border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white">
              <Link href="/jobs/create-job">Submit a job</Link>
            </Button>
          </div>
          <form onSubmit={handleSearch} className="mt-6 flex gap-2 rounded-xl bg-white p-1.5 shadow-lg sm:max-w-2xl">
            <Input
              type="search"
              aria-label="Search by role, skill or company"
              placeholder="Role, skill or company"
              maxLength={120}
              value={keywordDraft}
              onChange={(event) => setKeywordDraft(event.target.value)}
              className="h-10 min-w-0 border-0 bg-white text-slate-950 shadow-none"
            />
            <Button type="submit" className="h-10 shrink-0 bg-teal-700 text-white hover:bg-teal-800">
              <Search aria-hidden="true" /> Search
            </Button>
          </form>
        </div>
      </section>

      <section id="job-results" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-7 sm:px-6 lg:px-8" aria-labelledby="jobs-heading">
        <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="jobs-heading" className="text-xl font-semibold tracking-tight text-slate-950">Available jobs</h2>
              <p className="mt-1 text-sm text-slate-600" aria-live="polite">
                {loading ? "Loading jobs…" : error ? "Results unavailable" : (
                  <>
                    {totalJobs} {totalJobs === 1 ? "job" : "jobs"} found
                    {searchParams_.keyword && ` matching “${searchParams_.keyword}”`}
                  </>
                )}
              </p>
            </div>
            {hasFilters && <Button type="button" variant="ghost" onClick={clearFilters}>Clear filters</Button>}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Select value={searchParams_.experience} onValueChange={handleExperienceChange}>
              <SelectTrigger aria-label="Experience" className="w-full"><SelectValue placeholder="Experience" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All experience</SelectItem>
                {experienceOptions.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={selectedCountry ?? searchParams_.country} onValueChange={handleCountryChange} disabled={loadingLocations}>
              <SelectTrigger aria-label="Country" className="w-full"><SelectValue placeholder="Country" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All countries</SelectItem>
                {countries.map(country => <SelectItem key={country} value={country}>{country}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={searchParams_.city} onValueChange={handleCityChange} disabled={loadingLocations || cityOptions.length === 0}>
              <SelectTrigger aria-label="City" className="w-full"><SelectValue placeholder="City" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All cities</SelectItem>
                {cityOptions.map(city => <SelectItem key={city} value={city}>{city}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={searchParams_.remote} onValueChange={handleRemoteChange}>
              <SelectTrigger aria-label="Work type" className="w-full"><SelectValue placeholder="Work type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All work types</SelectItem>
                <SelectItem value="true">Remote</SelectItem>
                <SelectItem value="false">Non-remote</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Jobs List */}
        {loading ? (
          <div className="space-y-4" aria-hidden="true">
            {[...Array(3)].map((_, index) => (
              <Card key={index} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="h-6 bg-gray-200 rounded w-16"></div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center mt-4">
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-8 bg-gray-200 rounded w-24"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-white p-6">
            <p role="alert" className="font-medium text-slate-950">Couldn’t load jobs. Please try again.</p>
            <Button className="mt-3" variant="outline" onClick={() => setRetryCount(count => count + 1)}>Try again</Button>
          </div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
            <Briefcase className="mx-auto h-12 w-12 text-gray-400" />
            <p className="text-gray-500 text-lg mt-4">No jobs found</p>
            {hasFilters && (
              <Button className="mt-4" variant="outline" onClick={clearFilters}>Clear filters</Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => (
              <JobCard key={job._id} job={job} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="mt-8">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href={searchParams_.page > 1 ? pageHref(searchParams_.page - 1) : undefined}
                    aria-disabled={searchParams_.page <= 1}
                    onClick={(event) => handlePageChange(event, searchParams_.page - 1)}
                    className={searchParams_.page <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  />
                </PaginationItem>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNumber: number

                  // Logic to show relevant page numbers
                  if (totalPages <= 5) {
                    pageNumber = i + 1
                  } else if (searchParams_.page <= 3) {
                    pageNumber = i + 1
                  } else if (searchParams_.page >= totalPages - 2) {
                    pageNumber = totalPages - 4 + i
                  } else {
                    pageNumber = searchParams_.page - 2 + i
                  }

                  return (
                    <PaginationItem key={i}>
                      <PaginationLink
                        href={pageHref(pageNumber)}
                        aria-label={"Page " + pageNumber}
                        onClick={(event) => handlePageChange(event, pageNumber)}
                        isActive={pageNumber === searchParams_.page}
                      >
                        {pageNumber}
                      </PaginationLink>
                    </PaginationItem>
                  )
                })}

                {totalPages > 5 && searchParams_.page < totalPages - 2 && (
                  <PaginationItem>
                    <PaginationEllipsis />
                  </PaginationItem>
                )}

                <PaginationItem>
                  <PaginationNext
                    href={searchParams_.page < totalPages ? pageHref(searchParams_.page + 1) : undefined}
                    aria-disabled={searchParams_.page >= totalPages}
                    onClick={(event) => handlePageChange(event, searchParams_.page + 1)}
                    className={searchParams_.page >= totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </section>
    </div>
  )
}
