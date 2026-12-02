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
    void fetch("/api/jobs/locations", { signal: controller.signal })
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
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    const params = new URLSearchParams(query)
    params.set("page", params.get("page") ?? "1")
    params.set("limit", "10")
    void fetch("/api/jobs?" + params, { signal: controller.signal })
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
  }, [query, retryCount])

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
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-100">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-teal-400 to-blue-500 pt-24 pb-16 px-6 text-white overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-center">Find Your Dream Job</h1>
          <p className="text-lg md:text-xl opacity-90 max-w-2xl mx-auto text-center mb-8">
            Discover top job opportunities from leading companies and take the next step in your career.
          </p>

          <form onSubmit={handleSearch} className="max-w-4xl mx-auto relative">
            <div className="flex flex-col md:flex-row gap-2 bg-white/10 backdrop-blur-sm p-2 rounded-lg">
              <Input
                aria-label="Search by role, skill or company"
                type="text"
                placeholder="Search by role, skills, or company..."
                maxLength={120}
                value={keywordDraft}
                onChange={(e) => setKeywordDraft(e.target.value)}
                className="w-full bg-white/90 border-0 placeholder:text-gray-500 text-gray-900 rounded-md"
              />

              <Select value={searchParams_.experience} onValueChange={handleExperienceChange}>
                <SelectTrigger aria-label="Experience" className="w-full md:w-[180px] bg-white/90 border-0 text-gray-900">
                  <SelectValue placeholder="Experience" />
                </SelectTrigger>
                <SelectContent className="bg-white/90">
                  <SelectItem value="all">All Experience</SelectItem>
                  {experienceOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                type="submit"
                className="bg-white font-semibold p-3 text-teal-600 hover:bg-white/90 flex items-center gap-2 px-4"
              >
                <Search size={18} /> Search
              </Button>
            </div>
          </form>
            <div className="mt-8 text-center my-1 py-1">
            <p className="mb-4 text-lg font-medium text-white/80">
              Have an opportunity to share?
            </p>
            <Button
              className="bg-white text-teal-600 font-semibold hover:bg-teal-50 hover:text-teal-700 transition-all duration-200 px-8 py-3 rounded-full shadow-md"
              asChild
            >
              <Link href="/jobs/create-job">Submit a Job</Link>
            </Button>
            </div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0 h-16 overflow-hidden">
          <svg
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className="absolute bottom-0 w-full h-full text-white fill-current"
          >
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V0C0,0,0,0,0,0z"></path>
          </svg>
        </div>
      </div>

      {/* Jobs Listing Section */}
      <div id="job-results" className="max-w-7xl mx-auto scroll-mt-20 px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Available Jobs</h2>
            {!loading && (
              <p className="text-gray-600 mt-1" aria-live="polite">
                {totalJobs} {totalJobs === 1 ? "job" : "jobs"} found
                {searchParams_.keyword && ` matching "${searchParams_.keyword}"`}
              </p>
            )}
          </div>

          {/* Additional filters */}
          <div className="mt-4 sm:mt-0 flex flex-wrap gap-2">
            <Select value={selectedCountry ?? searchParams_.country} onValueChange={handleCountryChange} disabled={loadingLocations}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Country" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Countries</SelectItem>
                {countries.map((country) => (
                  <SelectItem key={country} value={country}>
                    {country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={searchParams_.city}
              onValueChange={handleCityChange}
              disabled={loadingLocations || cityOptions.length === 0}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="City" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities</SelectItem>
                {cityOptions.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            <Select value={searchParams_.remote} onValueChange={handleRemoteChange}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Work Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="true">Remote Only</SelectItem>
                <SelectItem value="false">Non-remote</SelectItem>
              </SelectContent>
            </Select>

            {(searchParams_.keyword ||
              searchParams_.experience ||
              searchParams_.country ||
              searchParams_.city ||
              searchParams_.remote) && (
              <Button variant="ghost" onClick={clearFilters} className="text-gray-500">
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        {/* Jobs List */}
        {loading && jobs.length === 0 ? (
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
          <div aria-busy={loading} className={`space-y-4 transition-opacity motion-reduce:transition-none ${loading ? "opacity-60" : ""}`}>
            {loading && <span role="status" className="sr-only">Updating jobs</span>}
            {jobs.map((job) => (
              <JobCard key={job._id} job={job} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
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
      </div>
    </div>
  )
}
