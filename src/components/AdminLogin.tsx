import React, { useState } from "react";
import { Lock, Mail, ShieldAlert, Sparkles, LogIn, Key, Eye, EyeOff, Camera } from "lucide-react";
import { motion } from "motion/react";

interface AdminLoginProps {
  onLoginSuccess: (email: string) => void;
  onGuestLeadTap: () => void;
}

export default function AdminLogin({ onLoginSuccess, onGuestLeadTap }: AdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError("Please fill in both email and passcode credentials.");
      return;
    }

    setLoading(true);
    // Add artificial delay for organic security clearance aura
    setTimeout(() => {
      const lowercasedEmail = email.trim().toLowerCase();
      
      // Let's authorize digitallyrajat@gmail.com with passcode 'admin'
      if (lowercasedEmail === "digitallyrajat@gmail.com" && password === "admin") {
        localStorage.setItem("formx_admin_user", lowercasedEmail);
        localStorage.setItem("formx_admin_session_active", "true");
        onLoginSuccess(lowercasedEmail);
      } else {
        setError("Unauthorized Admin credentials. Access denied.");
        setLoading(false);
      }
    }, 800);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 relative z-10">
      {/* Background radial highlight */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.08)_0%,transparent_70%)] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md"
      >
        <div className="glass-panel border border-white/10 rounded-2xl p-8 sm:p-10 shadow-2xl relative overflow-hidden backdrop-blur-xl bg-slate-900/40">
          
          {/* Accent top gradient line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
          
          <div className="text-center mb-8">
            <div className="inline-flex h-14 w-14 bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 rounded-2xl items-center justify-center mb-4 shadow-inner">
              <Lock className="h-6 w-6 animate-pulse" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-display">
              Creator Core Gate
            </h2>
            <p className="mt-2 text-slate-400 text-sm font-body">
              Enterprise solutions architecture clearance required.
            </p>
          </div>

          {/* Guest access option */}
          <div className="mb-6 p-4 rounded-xl border border-rose-500/10 bg-rose-500/5 text-center">
            <p className="text-xs text-slate-300 mb-2.5 font-medium leading-relaxed">
              No admin credentials? Scan & qualify business cards as a guest directly.
            </p>
            <button
              type="button"
              onClick={onGuestLeadTap}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-rose-750 hover:from-rose-550 hover:to-rose-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-rose-600/15 transition-all duration-200 cursor-pointer active:scale-97"
            >
              <Camera className="h-4 w-4" />
              <span>Lead Capture</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-2.5 text-rose-300 text-xs font-semibold leading-relaxed"
              >
                <ShieldAlert className="h-4.5 w-4.5 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}

            {/* Email Field */}
            <div>
              <label htmlFor="email-address" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Administrator Email Address
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail className="h-4.5 w-4.5" />
                </div>
                <input
                  id="email-address"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="block w-full pl-10 pr-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all text-sm font-medium"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="passcode" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Access Passcode
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Key className="h-4.5 w-4.5" />
                </div>
                <input
                  id="passcode"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-10 py-3 bg-slate-950/60 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-350 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-505 hover:to-indigo-650 text-white text-sm font-bold shadow-lg shadow-indigo-600/15 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {loading ? (
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Verify Identity & Authenticate</span>
                </>
              )}
            </button>
          </form>

        </div>
      </motion.div>
    </div>
  );
}
