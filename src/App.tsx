import React, { useEffect, useState } from "react";
import AdminDashboard from "./components/AdminDashboard";
import FormCreator from "./components/FormCreator";
import FormResults from "./components/FormResults";
import VoterFlow from "./components/VoterFlow";
import B2BAutomation from "./components/B2BAutomation";
import AdminLogin from "./components/AdminLogin";
import LeadTap from "./components/LeadTap";
import { Award, Layers, LogOut, CheckSquare, Compass, Sliders, ChevronDown } from "lucide-react";

export default function App() {
  const [currentView, setCurrentView] = useState<"admin-dashboard" | "form-builder" | "form-results" | "b2b-automator" | "lead-tap">("admin-dashboard");
  const [selectedFormId, setSelectedFormId] = useState<string | null>(null);
  const [selectedB2BId, setSelectedB2BId] = useState<string | null>(null);
  
  // Track authenticated admin email
  const [adminEmail, setAdminEmail] = useState<string | null>(() => {
    return localStorage.getItem("formx_admin_user");
  });

  // Track Guest Lead Tap view state (public card scan)
  const [isGuestLeadTap, setIsGuestLeadTap] = useState(false);

  // Custom router state tracking
  const [routePath, setRoutePath] = useState(window.location.pathname);

  // Monitor path changes for real-time responsiveness inside deep links
  useEffect(() => {
    const handleLocationChange = () => {
      setRoutePath(window.location.pathname);
    };
    window.addEventListener("popstate", handleLocationChange);
    return () => window.removeEventListener("popstate", handleLocationChange);
  }, []);

  // Sync state or route parameters safely
  // If we detect deep link format '/form/:formId' in the address bar, serve the responder flow directly
  const formMatch = routePath.match(/\/form\/([a-zA-Z0-9-_]+)/);
  const isVoterFlow = !!formMatch;
  const voterFormId = formMatch ? formMatch[1] : null;

  // Custom client-side router transition utilities
  const navigateToFormDeepLink = (formId: string) => {
    window.history.pushState({}, "", `/form/${formId}`);
    setRoutePath(`/form/${formId}`);
  };

  const navigateToAdminPortal = () => {
    window.history.pushState({}, "", "/");
    setRoutePath("/");
    setCurrentView("admin-dashboard");
    setSelectedFormId(null);
    setSelectedB2BId(null);
  };

  const handleAdminLogout = () => {
    localStorage.removeItem("formx_admin_user");
    localStorage.removeItem("formx_admin_session_active");
    setAdminEmail(null);
    navigateToAdminPortal();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-body selection:bg-indigo-500/20 selection:text-indigo-300 relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="ambient-blur blob-1"></div>
      <div className="ambient-blur blob-2"></div>
      <div className="ambient-blur blob-3"></div>
      
      {/* Top Demo Shortcut Portal - Render ONLY for authenticated admins for previewing */}
      {adminEmail && (
        <div className="no-print bg-slate-900/80 backdrop-blur-md border-b border-white/5 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 z-50">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Desire Events LIVE PREVIEW (ADMIN MODE ACTIVE)
            </span>
            <span className="text-slate-500 text-xs font-medium">|</span>
            <span className="text-[11px] text-slate-400 font-medium">
              Signed in: <strong className="text-slate-100 font-bold font-mono">{adminEmail}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isVoterFlow ? (
              <button
                onClick={navigateToAdminPortal}
                className="inline-flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] uppercase tracking-wider px-3.5 py-1.5 rounded-full transition-transform active:scale-97 shadow"
              >
                ← Back to Creator Core
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-400">Quick Test Responder View:</span>
                <button
                  onClick={() => navigateToFormDeepLink("india-travel-awards-2026")}
                  className="bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-full border border-slate-700 transition-colors"
                  title="Launch India Travel Awards Voter Flow"
                >
                  Travel Awards Form
                </button>
                <button
                  onClick={() => navigateToFormDeepLink("india-cargo-awards-2026")}
                  className="bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-full border border-slate-700 transition-colors"
                  title="Launch India Cargo Awards Voter Flow"
                >
                  Cargo Awards Form
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Container Core depending on Voter vs Creator modes */}
      {isVoterFlow && voterFormId ? (
        <VoterFlow
          formId={voterFormId}
          onBackToAdmin={adminEmail ? navigateToAdminPortal : undefined}
        />
      ) : (
        <div className="flex-1 flex flex-col justify-between relative z-10">
          
          {/* General App Header Bar for Admin Mode */}
          <header className="no-print glass-panel border-b border-white/10 sticky top-0 z-45 shrink-0">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
              
              {/* Brand logo */}
              <div
                onClick={navigateToAdminPortal}
                className="flex items-center gap-2 cursor-pointer group"
              >
                <div className="h-10 w-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center font-extrabold text-lg shadow-md shadow-indigo-600/20 group-hover:scale-103 transition-transform">
                  D
                </div>
                <div>
                  <span className="font-extrabold text-white font-display text-base tracking-tight block">
                    Desire Events
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold font-mono tracking-wide uppercase block -mt-1">
                    Enterprise Portal
                  </span>
                </div>
              </div>

              {/* Navigation profile section */}
              {adminEmail && (
                <div className="flex items-center gap-3">
                  <div className="hidden sm:flex items-center gap-2.5 bg-white/5 border border-white/5 rounded-full py-1.5 pl-2 pr-4 shadow-inner">
                    <img
                      src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2&w=80&h=80&q=80"
                      alt="Rajat Profile"
                      className="h-6 w-6 rounded-full ring-2 ring-indigo-500/10 object-cover"
                    />
                    <div className="text-left">
                      <span className="block text-[11px] font-black text-slate-205 -mb-0.5 leading-none">Rajat</span>
                      <span className="text-[9px] text-slate-400 font-bold">Solutions Architect</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdminLogout}
                    className="p-2 rounded-full hover:bg-white/10 border border-white/5 text-slate-400 hover:text-white transition-colors animate-fade-in"
                    title="Sign Out of Creator Core"
                  >
                    <LogOut className="h-4.5 w-4.5" />
                  </button>
                </div>
              )}
            </div>
          </header>

          {/* Core content body of creator screen */}
          <div className="flex-1">
            {isGuestLeadTap ? (
              <LeadTap
                onBack={() => setIsGuestLeadTap(false)}
                currentStaffUser="Guest Scanner"
              />
            ) : !adminEmail ? (
              <AdminLogin 
                onLoginSuccess={(email) => setAdminEmail(email)} 
                onGuestLeadTap={() => setIsGuestLeadTap(true)}
              />
            ) : (
              <>
                {currentView === "admin-dashboard" && (
                  <AdminDashboard
                    onSelectForm={(formId, view) => {
                      setSelectedFormId(formId);
                      setCurrentView(view === "edit" ? "form-builder" : "form-results");
                    }}
                    onSelectB2B={(sheetId) => {
                      setSelectedB2BId(sheetId);
                      setCurrentView("b2b-automator");
                    }}
                    onCreateNewForm={() => {
                      setSelectedFormId(null);
                      setCurrentView("form-builder");
                    }}
                    onCreateNewB2B={() => {
                      setSelectedB2BId(null);
                      setCurrentView("b2b-automator");
                    }}
                    onSelectLeadTap={() => {
                      setCurrentView("lead-tap");
                    }}
                  />
                )}

                {currentView === "form-builder" && (
                  <FormCreator
                    formId={selectedFormId}
                    onBack={navigateToAdminPortal}
                    onSaveCompleted={navigateToAdminPortal}
                  />
                )}

                {currentView === "form-results" && selectedFormId && (
                  <FormResults
                    formId={selectedFormId}
                    onBack={navigateToAdminPortal}
                  />
                )}

                {currentView === "b2b-automator" && (
                  <B2BAutomation
                    sheetId={selectedB2BId}
                    onBack={navigateToAdminPortal}
                    onSaveCompleted={navigateToAdminPortal}
                  />
                )}

                {currentView === "lead-tap" && (
                  <LeadTap
                    onBack={navigateToAdminPortal}
                    currentStaffUser={adminEmail || "Rajat"}
                  />
                )}
              </>
            )}
          </div>

          {/* Aesthetic Footer */}
          <footer className="no-print border-t border-white/5 py-6 text-center text-slate-400 text-xs font-body z-10 bg-transparent">
            <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span>© {new Date().getFullYear()} Desire Events Platform. Authorized under Google Workspace Admin.</span>
              <div className="flex items-center gap-4 text-slate-400 font-bold">
                <a href="#rules" onClick={(e) => { e.preventDefault(); alert("Encrypted with SSL & Secret Ballot Ledger logic."); }} className="hover:text-indigo-400 transition-all">Security</a>
                <span className="text-slate-700">|</span>
                <a href="#help" onClick={(e) => { e.preventDefault(); alert("Drop an email to digitallyrajat@gmail.com for premium support."); }} className="hover:text-indigo-400 transition-all">Support</a>
              </div>
            </div>
          </footer>
        </div>
      )}

    </div>
  );
}
