"use client"

import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, Star, StarHalf, MapPin, Briefcase } from "lucide-react"

interface Company {
  _id: string
  name: string
  workEnv: number
  jobSec: number
  salary: number
  avgRating: number
  TotalReviews: number
}

interface JobProps {
  job: {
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
  }
}

// Render star rating with support for half stars
const renderStarRating = (rating: number) => {
  return (
    <div className="flex items-center">
      {[...Array(5)].map((_, i) => {
        // For full stars
        if (i < Math.floor(rating)) {
          return <Star key={i} className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
        }
        // For half stars
        else if (i < Math.floor(rating + 0.5)) {
          return <StarHalf key={i} className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
        }
        // For empty stars
        else {
          return <Star key={i} className="h-3.5 w-3.5 text-gray-300" />
        }
      })}
      <span className="ml-1 text-xs text-gray-600">({rating.toFixed(1)})</span>
    </div>
  )
}

// Format experience text
const formatExperience = (min: number, max?: number) => {
  if (min === 0 && !max) return "Fresher"
  if (min === 0 && max) return `Up to ${max} Years`
  if (min === max) return `${min} Years`
  if (min && max) return `${min}-${max} Years`
  return `${min}+ Years`
}

// Format salary with currency
const formatSalary = (min?: number, max?: number, currency = "INR") => {
  const currencySymbols: Record<string, string> = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
  }

  const symbol = currencySymbols[currency] || currency

  if (!min && !max) return "Not disclosed"
  if (min && !max) return `${symbol}${min} LPA`
  if (!min && max) return `Up to ${symbol}${max} LPA`
  return `${symbol}${min} - ${symbol}${max} LPA`
}

// Format location
const formatLocation = (country: string, cities: string[], remote: boolean) => {
  if (remote && (!cities || cities.length === 0)) return "Remote"
  if (remote && cities && cities.length > 0) return `${cities.join(", ")} or Remote`
  if (cities && cities.length > 0) return cities.join(", ")
  return country
}

export default function JobCard({ job }: JobProps) {
  return (
    <Card className="overflow-hidden rounded-xl border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="p-0">
        <div className="p-4 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row">
            <div className="min-w-0">
              <Link href={`/jobs/${job._id}`} className="hover:underline">
                <h3 className="break-words text-lg font-semibold tracking-tight text-slate-950 sm:text-xl">{job.role}</h3>
              </Link>
              <div className="flex items-center gap-2 text-gray-600 mt-1">
                <div className="flex items-center">
                  <Building2 className="h-4 w-4 mr-1" />
                  <span className="font-medium">{job.company.name}</span>
                </div>
                {job.company.TotalReviews > 0 && renderStarRating(job.company.avgRating)}
              </div>
            </div>
            <div className="shrink-0">
              <Badge variant="secondary" className="border-slate-200 bg-slate-50 text-slate-700">
                {job.min_salary || job.max_salary ? formatSalary(job.min_salary, job.max_salary, job.currency) : "Salary not disclosed"}
              </Badge>
            </div>
          </div>

          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">{job.description}</p>

          <div className="flex flex-wrap gap-2 empty:hidden mt-4">
            {job.skills_required.slice(0, 4).map((skill, index) => (
              <Badge key={index} variant="outline" className="bg-gray-100">
                {skill}
              </Badge>
            ))}
            {job.skills_required.length > 4 && (
              <Badge variant="outline" className="bg-gray-100">
                +{job.skills_required.length - 4} more
              </Badge>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mt-4 text-sm text-gray-600">
            <div className="flex items-center">
              <MapPin className="h-4 w-4 mr-1" />
              <span>{formatLocation(job.country, job.cities, job.remote)}</span>
            </div>
            <div className="flex items-center">
              <Briefcase className="h-4 w-4 mr-1" />
              <span>{formatExperience(job.min_experience, job.max_experience)}</span>
            </div>
            
          </div>

          <div className="pt-4 mt-4 border-t border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            {job.company.TotalReviews > 0 && <div className="flex flex-wrap gap-2 text-sm">
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                Environment: {job.company.workEnv}/5
              </Badge>
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                Pay rating: {job.company.salary}/5
              </Badge>
              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                Job Security: {job.company.jobSec}/5
              </Badge>
            </div>}

            <div className="ml-auto flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href={`/jobs/${job._id}`}>View details</Link>
              </Button>
              <Button asChild className="bg-teal-700 text-white hover:bg-teal-800">
                <Link href={job.applylink} target="_blank" rel="noopener noreferrer">Apply on employer site</Link>
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

