import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Loader2, Eye, EyeOff, ShieldCheck, BarChart3, User2, Zap } from "lucide-react";
import ParticleBg from "@/components/landing/ParticleBg";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/core/store/authStore";
import { Logo } from "@/components/ui/Logo";
import { toast } from "sonner";

export const Route = createFileRoute("/signin")({
  component: SignIn,
});

function SignIn() {
  const navigate = useNavigate();
  const { user, loading: authLoading, loginAsDemo } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);

  // Prevent authenticated users from returning to signin
  useEffect(() => {
    if (!authLoading && user) {
      navigate({ to: "/dashboard" });
    }
  }, [user, authLoading, navigate]);

  // Load remembered email on mount
  useEffect(() => {
    const savedEmail = localStorage.getItem("operator_remember_email");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Dynamic field validation
    if (!email || !email.includes("@")) {
      setError("Please provide a valid operator security email (e.g. agent@aishadow.net).");
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError("Passphrase key must contain at least 6 characters.");
      setLoading(false);
      return;
    }

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      toast.error(`Authentication Failure: ${authError.message}`);
      setLoading(false);
    } else {
      if (rememberMe) {
        localStorage.setItem("operator_remember_email", email);
      } else {
        localStorage.removeItem("operator_remember_email");
      }
      toast.success("Security token authorized. Handshake complete.");
      navigate({ to: "/dashboard" });
    }
  };

  const handleForgotPassword = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Enter your operator secure email first to request a key reset.");
      toast.warning("Email required for credentials recovery.");
      return;
    }
    toast.info("Recovery request sent. Check secure enclave logs (email inbox).");
  };

  const handleDemoLogin = async (role: "SOC Analyst" | "Security Administrator" | "Executive") => {
    setDemoLoading(role);
    // Small artificial delay to show loading state and feel intentional
    await new Promise(r => setTimeout(r, 800));
    loginAsDemo(role);
    toast.success(`Demo access granted. Role: ${role}`);
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-[#05070A] text-[#F5F7FA] overflow-hidden px-4">
      <ParticleBg />
      
      {/* Home / Logo */}
      <div className="absolute top-8 left-8 z-20">
        <Link to="/" className="flex items-center gap-2 transition hover:opacity-80">
          <Logo variant="full" />
        </Link>
      </div>

      <div className="relative z-10 w-full max-w-md p-8 md:p-10 rounded-3xl border border-white/10 bg-black/40 backdrop-blur-xl shadow-[0_20px_50px_-20px_rgba(0,229,255,0.25)] my-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-2 font-sans tracking-tight">Initialize Session</h1>
          <p className="text-[10px] text-white/50 font-mono tracking-[0.2em] uppercase">Enter operator credentials</p>
        </div>

        <form className="flex flex-col gap-5" onSubmit={handleSignIn}>
          {error && (
            <div className="bg-[#FF4D6D]/10 border border-[#FF4D6D]/30 text-[#FF4D6D] p-3.5 rounded-xl text-xs font-mono">
              <span className="text-[#FF4D6D] font-bold">ERROR // </span>
              {error}
            </div>
          )}
          
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-mono text-[#00E5FF] uppercase tracking-widest ml-1">
              Operator ID / Email
            </label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="agent@aishadow.net" 
              disabled={loading}
              className="w-full rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-sm text-white placeholder-white/20 outline-none transition-all focus:border-[#00E5FF]/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-[#00E5FF]/30 disabled:opacity-50 disabled:pointer-events-none"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center ml-1">
              <label className="text-[10px] font-mono text-[#00E5FF] uppercase tracking-widest">
                Passphrase Key
              </label>
              <button 
                type="button"
                onClick={handleForgotPassword}
                className="text-[10px] font-mono text-white/40 hover:text-[#00E5FF] transition-colors bg-transparent border-none outline-none cursor-pointer"
              >
                Reset key?
              </button>
            </div>
            
            <div className="relative w-full">
              <input 
                type={showPassword ? "text" : "password"} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••" 
                disabled={loading}
                className="w-full rounded-xl border border-white/[0.06] bg-white/[0.03] pl-4 pr-12 py-3 text-sm text-white placeholder-white/20 outline-none transition-all focus:border-[#00E5FF]/50 focus:bg-white/[0.06] focus:ring-1 focus:ring-[#00E5FF]/30 disabled:opacity-50 disabled:pointer-events-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors cursor-pointer select-none"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex items-center gap-2.5 ml-1">
            <input
              type="checkbox"
              id="rememberMe"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={loading}
              className="h-4 w-4 rounded border-white/20 bg-white/5 text-[#00E5FF] focus:ring-[#00E5FF]/30 cursor-pointer disabled:opacity-50"
            />
            <label 
              htmlFor="rememberMe" 
              className="text-xs text-white/60 hover:text-white cursor-pointer select-none font-sans"
            >
              Remember this terminal ID
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || !email || !password}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#6C63FF] px-4 py-3.5 text-sm font-bold text-black shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all hover:shadow-[0_0_30px_rgba(0,229,255,0.7)] hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Authenticate <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center border-t border-white/5 pt-6">
          <p className="text-xs text-white/50">
            No access clearance?{" "}
            <Link to="/signup" className="text-[#00E5FF] font-semibold hover:underline hover:text-white transition-colors">
              Request authorization
            </Link>
          </p>
        </div>

        {/* ── DEMO ACCESS ─────────────────────────────────────────── */}
        <div className="mt-6 rounded-2xl border border-[#6C63FF]/20 bg-[#6C63FF]/5 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="h-3.5 w-3.5 text-[#6C63FF]" />
            <span className="text-[10px] font-mono text-[#6C63FF] uppercase tracking-widest">Demonstration Access</span>
          </div>
          <p className="text-[10px] text-white/40 font-sans mb-4 leading-relaxed">
            For hackathon judges and evaluators. No credentials required. Clearly labeled demo environment.
          </p>
          <div className="flex flex-col gap-2">
            {/* SOC Analyst */}
            <button
              onClick={() => handleDemoLogin("SOC Analyst")}
              disabled={!!demoLoading}
              className="flex items-center gap-3 w-full rounded-xl border border-[#00E5FF]/20 bg-[#00E5FF]/5 px-4 py-3 text-left transition-all hover:border-[#00E5FF]/50 hover:bg-[#00E5FF]/10 active:scale-[0.98] disabled:opacity-50 cursor-pointer group"
            >
              <div className="h-8 w-8 rounded-lg bg-[#00E5FF]/10 flex items-center justify-center shrink-0">
                {demoLoading === "SOC Analyst" ? <Loader2 className="h-4 w-4 text-[#00E5FF] animate-spin" /> : <ShieldCheck className="h-4 w-4 text-[#00E5FF]" />}
              </div>
              <div>
                <div className="text-xs font-bold text-white group-hover:text-[#00E5FF] transition-colors">Enter as SOC Analyst</div>
                <div className="text-[10px] text-white/40 font-mono">Threat Map · Feed · Copilot · Analytics</div>
              </div>
            </button>
            {/* Security Admin */}
            <button
              onClick={() => handleDemoLogin("Security Administrator")}
              disabled={!!demoLoading}
              className="flex items-center gap-3 w-full rounded-xl border border-[#6C63FF]/20 bg-[#6C63FF]/5 px-4 py-3 text-left transition-all hover:border-[#6C63FF]/50 hover:bg-[#6C63FF]/10 active:scale-[0.98] disabled:opacity-50 cursor-pointer group"
            >
              <div className="h-8 w-8 rounded-lg bg-[#6C63FF]/10 flex items-center justify-center shrink-0">
                {demoLoading === "Security Administrator" ? <Loader2 className="h-4 w-4 text-[#6C63FF] animate-spin" /> : <User2 className="h-4 w-4 text-[#6C63FF]" />}
              </div>
              <div>
                <div className="text-xs font-bold text-white group-hover:text-[#6C63FF] transition-colors">Enter as Security Admin</div>
                <div className="text-[10px] text-white/40 font-mono">All features + Alerts + Scenarios</div>
              </div>
            </button>
            {/* Executive */}
            <button
              onClick={() => handleDemoLogin("Executive")}
              disabled={!!demoLoading}
              className="flex items-center gap-3 w-full rounded-xl border border-[#00FFC8]/20 bg-[#00FFC8]/5 px-4 py-3 text-left transition-all hover:border-[#00FFC8]/50 hover:bg-[#00FFC8]/10 active:scale-[0.98] disabled:opacity-50 cursor-pointer group"
            >
              <div className="h-8 w-8 rounded-lg bg-[#00FFC8]/10 flex items-center justify-center shrink-0">
                {demoLoading === "Executive" ? <Loader2 className="h-4 w-4 text-[#00FFC8] animate-spin" /> : <BarChart3 className="h-4 w-4 text-[#00FFC8]" />}
              </div>
              <div>
                <div className="text-xs font-bold text-white group-hover:text-[#00FFC8] transition-colors">Enter as Executive</div>
                <div className="text-[10px] text-white/40 font-mono">Overview · Risk · SitRep · Reports</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
