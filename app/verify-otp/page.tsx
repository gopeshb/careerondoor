"use client"

import { useState, useEffect, type ChangeEvent, type FormEvent } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useDispatch } from "react-redux"
import { loginSuccess } from "@/redux/userSlice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ArrowLeft, KeyRound, RefreshCw, AlertCircle } from "lucide-react"
import toast from "react-hot-toast"
import Link from "next/link"


export default function VerifyOtpPage() {
  const [otp, setOtp] = useState("")
  const [loading, setLoading] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)
  const [resendUntil, setResendUntil] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const router = useRouter()
  const searchParams = useSearchParams()
  const dispatch = useDispatch()
  const email = searchParams?.get("email")

  // Handle OTP input change - only allow numbers and limit to 6 digits
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, "").slice(0, 6)
    setOtp(value)
    if (error) setError(null)
  }

  // Handle OTP verification submission
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (loading || resendLoading || !email) return
    setError(null)

    // Validate OTP
    if (!otp) {
      setError("OTP is required")
      return
    }

    if (otp.length !== 6) {
      setError("OTP must be 6 digits")
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
        credentials: "include",
        signal: AbortSignal.timeout(30_000),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok || !data?.user) {
        throw new Error(data?.message || "Could not verify the code. Try again.")
      }

      // Store user data in Redux after successful verification
      dispatch(loginSuccess(data.user))

      toast.success("Account verified successfully!")

      router.replace("/")
      return
    } catch (error) {
      setError(error instanceof Error && error.name !== "TimeoutError"
        ? error.message : "Verification timed out. Try again.")
      setLoading(false)
    }
  }

  // Handle resend OTP
  const handleResendOTP = async () => {
    if (loading || resendLoading || resendTimer > 0 || !email) return

    setResendLoading(true)
    setError(null)

    try {
      const response = await fetch(`/auth/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
        signal: AbortSignal.timeout(30_000),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok || !data?.success) {
        const retryAfter = Number(response.headers.get("Retry-After"))
        if (response.status === 429 && retryAfter > 0) {
          setResendTimer(retryAfter)
          setResendUntil(Date.now() + retryAfter * 1000)
        }
        throw new Error(data?.message || "Could not send a new code. Try again.")
      }

      setResendTimer(60)
      setResendUntil(Date.now() + 60_000)
      toast.success("Verification code sent.")
    } catch (error) {
      setError(error instanceof Error && error.name !== "TimeoutError"
        ? error.message : "Sending a new code timed out. Try again.")
    } finally {
      setResendLoading(false)
    }
  }

  useEffect(() => {
    if (!resendUntil) return

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((resendUntil - Date.now()) / 1000))
      setResendTimer(remaining)
      if (remaining === 0) clearInterval(interval)
    }, 1000)

    return () => clearInterval(interval)
  }, [resendUntil])

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-100">

      {/* Hero Section with Wavy Curve */}
      <div className="relative bg-gradient-to-r from-teal-400 to-blue-500 pt-16 pb-20 px-6 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center mb-8">
            <Link href="/signup" className="flex items-center text-white hover:text-white/80 transition-colors">
              <ArrowLeft className="h-5 w-5 mr-2" />
              <span>Back to Sign Up</span>
            </Link>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-center">Verify Your Account</h1>
          <p className="text-lg md:text-xl opacity-90 max-w-2xl mx-auto text-center">
            Confirm your email address to finish signing up.
          </p>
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

      {/* OTP Verification Form Section */}
      <div className="max-w-md mx-auto px-4 py-12 -mt-6 relative z-10">
        <Card className="border-0 shadow-lg">
          <CardHeader className="space-y-1">
            <div className="mx-auto bg-teal-100 p-3 rounded-full w-16 h-16 flex items-center justify-center mb-2">
              <KeyRound className="h-8 w-8 text-teal-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-center">Enter Verification Code</CardTitle>
            <CardDescription className="text-center">
              {email ? (
                <>
                  We've sent a 6-digit code to <span className="font-medium text-teal-600">{email}</span>
                </>
              ) : (
                "Return to sign up to request a verification code."
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-6" onSubmit={handleSubmit} aria-busy={loading || resendLoading}>
              <div className="space-y-2">
                <Label htmlFor="otp" className="text-sm font-medium">
                  Verification Code
                </Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "otp-error" : undefined}
                  disabled={loading || resendLoading || !email}
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  value={otp}
                  onChange={handleChange}
                  className={`text-center text-lg tracking-widest font-medium ${error ? "border-red-300 focus:ring-red-500" : ""}`}
                  required
                />

                {error && (
                  <div id="otp-error" role="alert" className="flex items-start mt-1.5 text-red-700 text-sm">
                    <AlertCircle className="h-4 w-4 mr-1.5 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              <Button
                type="submit"
                disabled={!email || loading || resendLoading || otp.length !== 6}
                className="w-full bg-gradient-to-r from-teal-500 to-blue-500 hover:from-teal-600 hover:to-blue-600 text-white py-2 rounded-lg shadow-md disabled:opacity-70 disabled:cursor-not-allowed h-11"
              >
                {loading ? "Verifying…" : "Verify account"}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-600 text-sm">
                Didn't receive the code?{" "}
                <button
                  onClick={handleResendOTP}
                  disabled={!email || loading || resendLoading || resendTimer > 0}
                  className={`text-teal-600 font-medium hover:underline flex items-center justify-center mx-auto mt-1 ${!email || loading || resendLoading || resendTimer > 0 ? "opacity-70 cursor-not-allowed" : ""}`}
                >
                  {resendLoading ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      Sending...
                    </>
                  ) : resendTimer > 0 ? (
                    `Resend in ${resendTimer}s`
                  ) : (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                      Resend Code
                    </>
                  )}
                </button>
              </p>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  )
}

