import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Loader2, Eye, EyeOff } from "lucide-react";
import ParticleBg from "@/components/landing/ParticleBg";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/core/store/authStore";
import { Logo } from "@/components/ui/Logo";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  component: SignUp,
});

function SignUp() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuthStore();
  
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [role, setRole] = useState("SOC Analyst");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && user) {
      navigate({ to: "/dashboard" });
    }
  }, [user, authLoading, navigate]);

  // Passphrase strength analyzer
  const passwordStrength = useMemo(() => {
    if (!password) return { score: 0, label: "Null", color: "text-white/20" };
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    switch (score) {
      case 0:
      case 1:
        return { score: 1, label: "WEAK CORE KEY", color: "bg-[#FF4D6D]", text: "text-[#FF4D6D]" };
      case 2:
      case 3:
        return { score: 2, label: "SECURE PROFILE", color: "bg-[#FF9F43]", text: "text-[#FF9F43]" };
      case 4:
        return { score: 3, label: "HIGH QUANTUM SAFE", color: "bg-[#00FFC8]", text: "text-[#00FFC8]" };
      default:
        return { score: 0, label: "Null", color: "bg-white/10", text: "text-white/20" };
    }
  }, [password]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validation checks
    if (password.length < 8) {
      setError("Passphrase key must contain at least 8 characters.");
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passphrase keys do not match. Re-verify credentials.");
      setLoading(false);
      return;
    }

    if (!acceptTerms) {
      setError("You must accept operational terms to request console access clearance.");
      setLoading(false);
      return;
    }

    // Supabase Authentication SignUp
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          organization_name: organizationName,
          role: role,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      toast.error(`Clearance Request Failed: ${signUpError.message}`);
      setLoading(false);
      return;
    }

    const createdUser = data?.user;
    if (createdUser) {
      // Save profile to public.profiles table
      try {
        const { error: profileError } = await supabase.from("profiles").insert({
          id: createdUser.id,
          full_name: fullName,
          email,
          organization_name: organizationName,
          role: role,
        });

        if (profileError) {
          console.warn("DB profiles write error (table may not exist yet):", profileError.message);
          // Don't crash the user flow per Rule 10: database failure does not crash the UI
        }
      } catch (dbErr) {
        console.error("DB connection failure:", dbErr);
      }

      setSuccess(true);
      toast.success("Security enclave clearance requested. Check your email.");
      
      // Auto redirect to dashboard in 3 seconds if session is active (auto-login enabled in Supabase config)
      setTimeout(() => {
        navigate({ to: "/dashboard" });
      }, 3000);
    }
    setLoading(false);
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-[#05070A] text-[#F5F7FA] overflow-hidden py-12 px-4">
      <ParticleBg />
      
      {/* Home / Logo */}
      <div className="absolute top-8 left-8 z-20">
        <Link to="/" className="flex items-center gap-2 transition hover:opacity-80">
          <Logo variant="full" />
        </Link>
      </div>

      <div className="relative z-10 w-full max-w-lg p-8 md:p-10 rounded-3xl border border-white/10 bg-black/40 backdrop-blur-xl shadow-[0_20px_50px_-20px_rgba(0,229,255,0.25)] my-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-2 font-sans tracking-tight">Request Clearance</h1>
          <p className="text-[10px] text-white/50 font-mono tracking-[0.2em] uppercase">Register new operator identity</p>
        </div>

        {success ? (
          <div className="flex flex-col gap-5 text-center font-mono py-6">
            <div className="bg-[#00FFC8]/10 border border-[#00FFC8]/30 text-[#00FFC8] p-4 rounded-xl text-xs leading-relaxed">
              <span className="font-bold block mb-1">OPERATOR CLEARANCE REGISTERED</span>
              Identity successfully created. If your Supabase instance auto-confirms signups, you will be redirected to the operational console dashboard shortly...
            </div>
            <Link
              to="/signin"
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#6C63FF] px-4 py-3 text-sm font-bold text-black shadow-[0_0_20px_rgba(0,229,255,0.3)] transition"
            >
              Initialize Session Now <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={handleSignUp}>
            {error && (
              <div className="bg-[#FF4D6D]/10 border border-[#FF4D6D]/30 text-[#FF4D6D] p-3.5 rounded-xl text-xs font-mono">
                <span className="text-[#FF4D6D] font-bold">ERROR // </span>
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Full Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-mono text-[#00E5FF] uppercase tracking-wider ml-1">
                  Operator Callsign / Name
                </label>
                <input 
                  type="text" 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. John Doe" 
                  disabled={loading}
                  className="w-full rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-2.5 text-xs text-white placeholder-white/20 outline-none transition-all focus:border-[#00E5FF]/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-[#00E5FF]/30 disabled:opacity-50"
                  required
                />
              </div>

              {/* Secure Email */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-mono text-[#00E5FF] uppercase tracking-wider ml-1">
                  Secure Email Address
                </label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="agent@aishadow.net" 
                  disabled={loading}
                  className="w-full rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-2.5 text-xs text-white placeholder-white/20 outline-none transition-all focus:border-[#00E5FF]/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-[#00E5FF]/30 disabled:opacity-50"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Organization */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-mono text-[#00E5FF] uppercase tracking-wider ml-1">
                  Organization / Station
                </label>
                <input 
                  type="text" 
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g. Cyber Defence Command" 
                  disabled={loading}
                  className="w-full rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-2.5 text-xs text-white placeholder-white/20 outline-none transition-all focus:border-[#00E5FF]/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-[#00E5FF]/30 disabled:opacity-50"
                  required
                />
              </div>

              {/* Operational Role Select */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-mono text-[#00E5FF] uppercase tracking-wider ml-1">
                  Assigned Security Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  disabled={loading}
                  className="w-full rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-2.5 text-xs text-white outline-none transition-all focus:border-[#00E5FF]/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-[#00E5FF]/30 disabled:opacity-50 select-none appearance-none"
                  style={{ backgroundImage: "none" }}
                  required
                >
                  <option className="bg-[#05070A] text-white" value="SOC Analyst">SOC Analyst</option>
                  <option className="bg-[#05070A] text-white" value="Security Engineer">Security Engineer</option>
                  <option className="bg-[#05070A] text-white" value="CISO">CISO</option>
                  <option className="bg-[#05070A] text-white" value="Threat Researcher">Threat Researcher</option>
                  <option className="bg-[#05070A] text-white" value="Administrator">Administrator</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Passphrase key */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-mono text-[#00E5FF] uppercase tracking-wider ml-1">
                  Passphrase Key
                </label>
                <div className="relative w-full">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••" 
                    disabled={loading}
                    className="w-full rounded-xl border border-white/[0.06] bg-white/[0.03] pl-4 pr-10 py-2.5 text-xs text-white placeholder-white/20 outline-none transition-all focus:border-[#00E5FF]/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-[#00E5FF]/30 disabled:opacity-50"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors cursor-pointer select-none"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              {/* Confirm Passphrase */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-mono text-[#00E5FF] uppercase tracking-wider ml-1">
                  Confirm Key
                </label>
                <div className="relative w-full">
                  <input 
                    type={showConfirmPassword ? "text" : "password"} 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••" 
                    disabled={loading}
                    className="w-full rounded-xl border border-white/[0.06] bg-white/[0.03] pl-4 pr-10 py-2.5 text-xs text-white placeholder-white/20 outline-none transition-all focus:border-[#00E5FF]/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-[#00E5FF]/30 disabled:opacity-50"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={loading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors cursor-pointer select-none"
                  >
                    {showConfirmPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Passphrase key Strength feedback widget */}
            {password && (
              <div className="flex flex-col gap-1.5 bg-white/[0.01] border border-white/5 rounded-xl p-3 font-mono text-[9px] mt-1">
                <div className="flex justify-between items-center">
                  <span className="text-white/40 uppercase">Key Strength:</span>
                  <span className={`font-bold ${passwordStrength.text}`}>{passwordStrength.label}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 mt-1 h-1.5">
                  <div className={`rounded-sm transition-all duration-350 ${passwordStrength.score >= 1 ? passwordStrength.color : "bg-white/5"}`} />
                  <div className={`rounded-sm transition-all duration-350 ${passwordStrength.score >= 2 ? passwordStrength.color : "bg-white/5"}`} />
                  <div className={`rounded-sm transition-all duration-350 ${passwordStrength.score >= 3 ? passwordStrength.color : "bg-white/5"}`} />
                </div>
              </div>
            )}

            {/* Terms checkbox */}
            <div className="flex items-start gap-2.5 ml-1 mt-2">
              <input
                type="checkbox"
                id="acceptTerms"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                disabled={loading}
                className="h-4 w-4 rounded border-white/20 bg-white/5 text-[#00E5FF] focus:ring-[#00E5FF]/30 cursor-pointer mt-0.5 disabled:opacity-50"
                required
              />
              <label 
                htmlFor="acceptTerms" 
                className="text-[11px] text-white/50 hover:text-white/80 cursor-pointer select-none leading-tight font-sans"
              >
                I confirm security clearance guidelines and accept operational network Terms of Engagement.
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || !fullName || !email || !password || !confirmPassword || !organizationName || !acceptTerms}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#6C63FF] px-4 py-3.5 text-sm font-bold text-black shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all hover:shadow-[0_0_30px_rgba(0,229,255,0.7)] hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Request Clearance <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}

        <div className="mt-8 text-center border-t border-white/5 pt-6">
          <p className="text-xs text-white/50">
            Already cleared?{" "}
            <Link to="/signin" className="text-[#00E5FF] font-semibold hover:underline hover:text-white transition-colors">
              Initialize session
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
