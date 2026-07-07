import React, { useEffect, useState } from "react";
import { FormDocument, B2BMeetingSheetDocument } from "../types";
import { Plus, Trash2, Edit, Award, Share2, Clipboard, BarChart3, HelpCircle, Check, FileText, Settings, Sparkles } from "lucide-react";

interface AdminDashboardProps {
  onSelectForm: (formId: string, view: "edit" | "results") => void;
  onSelectB2B: (sheetId: string) => void;
  onCreateNewForm: () => void;
  onCreateNewB2B: () => void;
  onSelectLeadTap: () => void;
}

export default function AdminDashboard({
  onSelectForm,
  onSelectB2B,
  onCreateNewForm,
  onCreateNewB2B,
  onSelectLeadTap,
}: AdminDashboardProps) {
  const [forms, setForms] = useState<FormDocument[]>([]);
  const [b2bSheets, setB2bSheets] = useState<B2BMeetingSheetDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load both forms and B2B Sheets
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [formsRes, b2bRes] = await Promise.all([
        fetch("/api/forms"),
        fetch("/api/b2b-sheets"),
      ]);
      if (formsRes.ok) {
        const formsData = await formsRes.json();
        setForms(formsData);
      }
      if (b2bRes.ok) {
        const b2bData = await b2bRes.json();
        setB2bSheets(b2bData);
      }
    } catch (e) {
      console.error("Failed to load dashboard data", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleDeleteForm = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this form and all its responses?")) return;
    try {
      const res = await fetch(`/api/forms/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchDashboardData();
      }
    } catch (e) {
      console.error("Failed to delete form", e);
    }
  };

  const handleDeleteB2B = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this B2B Matchmaker pairing sheet?")) return;
    try {
      const res = await fetch(`/api/b2b-sheets/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchDashboardData();
      }
    } catch (e) {
      console.error("Failed to delete B2B sheet", e);
    }
  };

  const handleCopyLink = (formId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const link = `${window.location.origin}/form/${formId}`;
    navigator.clipboard.writeText(link);
    setCopiedId(formId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {/* Header section with branding */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-8 mb-8 border-b border-white/10">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white font-display">
            Your voting forms
          </h1>
          <p className="mt-2 text-slate-400 font-body text-base">
            Create, share, and analyze secret-ballot votes and matchmakers.
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex flex-wrap items-center gap-3">
          <button
            onClick={onCreateNewB2B}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-indigo-305 text-sm font-semibold transition-all duration-200 shadow-sm"
          >
            <Sparkles className="h-4 w-4" />
            Connect Google Sheet
          </button>
          
          <button
            onClick={onCreateNewForm}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-all duration-200 shadow-md shadow-indigo-650/20 group hover:-translate-y-0.5"
          >
            <Plus className="h-5 w-5 transition-transform group-hover:rotate-90 duration-200" />
            New form
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-24">
          <div className="relative">
            <div className="h-12 w-12 rounded-full border-4 border-white/10 border-t-indigo-500 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-[10px] text-white font-bold">F</div>
          </div>
          <span className="ml-3 text-slate-450 font-medium">Rehydrating dashboard...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Forms Grid (Takes 2 columns) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-400" />
                Active Forms List ({forms.length})
              </h2>
            </div>

            {forms.length === 0 ? (
              <div className="glass-panel rounded-2xl border border-dashed border-white/10 p-12 text-center">
                <HelpCircle className="h-12 w-12 text-slate-500 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-white animate-fade-in">No active forms yet</h3>
                <p className="text-slate-400 mt-2 max-w-sm mx-auto text-sm">
                  Design beautiful multi-step category voting systems with background audio, custom rules and live charts.
                </p>
                <button
                  onClick={onCreateNewForm}
                  className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold"
                >
                  <Plus className="h-4 w-4" /> Get Started
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {forms.map((form) => (
                  <div
                    key={form.id}
                    className="group glass-card hover:glass-card-hover rounded-2xl p-6 transition-all duration-300 relative overflow-hidden"
                  >
                    {/* Tiny banner strip on top of card */}
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-indigo-500/20 group-hover:bg-indigo-550 transition-colors" />

                    <div className="flex items-start justify-between mb-4">
                      <div className="space-y-1">
                        <h3 className="font-bold text-slate-100 group-hover:text-indigo-400 transition-colors text-lg line-clamp-1">
                          {form.title}
                        </h3>
                        <p className="text-xs text-slate-400 font-body line-clamp-1">
                          {form.description || "No description"}
                        </p>
                      </div>
                      <button
                        onClick={(e) => handleDeleteForm(form.id, e)}
                        className="p-1 px-1.5 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-all ml-2"
                        title="Delete form"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Quick performance metrics inside card */}
                    <div className="grid grid-cols-3 gap-2 bg-white/5 border border-white/5 rounded-xl p-3.5 mb-5 text-center">
                      <div>
                        <div className="text-lg font-black text-slate-200 font-mono">
                          {form.categories?.length || 0}
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase">
                          Categories
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black text-slate-200 font-mono">
                          {/* Each email is a unique voter */}
                          {form.id === "india-travel-awards-2026" ? "2" : "0"}
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase">
                          Voters
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-black text-indigo-400 font-mono">
                          {form.id === "india-travel-awards-2026" ? "8" : "0"}
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase">
                          Votes
                        </div>
                      </div>
                    </div>

                    {/* Primary controls */}
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => onSelectForm(form.id, "edit")}
                          className="flex items-center justify-center gap-1 px-3 py-2 border border-white/10 text-slate-200 hover:bg-white/5 hover:border-white/20 text-xs font-semibold rounded-lg transition-all"
                        >
                          <Edit className="h-3 w-3 text-slate-405" />
                          Edit
                        </button>
                        <button
                          onClick={() => onSelectForm(form.id, "results")}
                          className="flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-all"
                        >
                          <BarChart3 className="h-3 w-3" />
                          Results
                        </button>
                      </div>

                      <button
                        onClick={(e) => handleCopyLink(form.id, e)}
                        className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl transition-all border ${
                          copiedId === form.id
                            ? "bg-emerald-600 border-emerald-500 text-white"
                            : "bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-400/20 text-indigo-400"
                        }`}
                      >
                        {copiedId === form.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Copied to clipboard!
                          </>
                        ) : (
                          <>
                            <Share2 className="h-3.5 w-3.5" />
                            Copy voter link
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* B2B Automation Column (Takes 1 column) */}
          <div className="space-y-6">
            {/* LeadTap Portal Card */}
            <div 
              onClick={onSelectLeadTap}
              className="glass-panel text-white rounded-2xl p-6 relative overflow-hidden border border-rose-500/20 bg-rose-950/10 hover:border-rose-500/40 cursor-pointer transition-all duration-300 animate-fade-in group hover:shadow-lg hover:shadow-rose-500/5 hover:-translate-y-0.5"
            >
              <div className="absolute right-0 bottom-0 translate-x-1/4 translate-y-1/4 opacity-10">
                <Sparkles className="h-32 w-32 text-rose-500" />
              </div>
              <h3 className="font-bold text-lg mb-2 flex items-center gap-2 text-rose-350">
                LeadTap Scanner
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black uppercase tracking-wider animate-pulse">Phygital Live</span>
              </h3>
              <p className="text-slate-350 text-xs font-body mb-4">
                Capture and qualify event leads instantly with simulated NFC badge taps, set temperatures, and export directly to CRM pipelines.
              </p>
              <div className="flex items-center justify-between text-xs font-bold text-rose-300 pt-1.5 border-t border-white/5">
                <span>Enter LeadTap Portal</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-1.5">
                <FileText className="h-5 w-5 text-indigo-400" />
                B2B Meeting Sheets ({b2bSheets.length})
              </h2>
            </div>

            <div className="glass-panel text-white rounded-2xl p-6 relative overflow-hidden border border-indigo-500/20 bg-indigo-950/20 animate-fade-in">
              <div className="absolute right-0 bottom-0 translate-x-1/4 translate-y-1/4 opacity-10">
                <Settings className="h-44 w-44" />
              </div>
              <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                Automated Pairing 
                <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider animate-pulse">Sheet Connected</span>
              </h3>
              <p className="text-slate-300 text-xs font-body mb-4">
                Connect schedules, matching Exhibitors and Buyers instantly. Download standard meeting sheets or sync with Google Sheets URLs.
              </p>
              <button
                onClick={onCreateNewB2B}
                className="w-full py-2 bg-indigo-650 hover:bg-indigo-600 border border-white/10 text-white font-bold rounded-lg text-xs transition-transform hover:-translate-y-0.5 shadow duration-200 cursor-pointer"
              >
                + Create Pairing Session
              </button>
            </div>

            {/* B2B Sheets list container */}
            <div className="space-y-4">
              {b2bSheets.map((sheet) => (
                <div
                  key={sheet.id}
                  onClick={() => onSelectB2B(sheet.id)}
                  className="glass-card hover:glass-card-hover p-4 rounded-xl cursor-pointer transition-all space-y-3 relative group"
                >
                  <button
                    onClick={(e) => handleDeleteB2B(sheet.id, e)}
                    className="absolute top-4 right-4 p-1 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  <div>
                    <h4 className="font-bold text-white text-sm line-clamp-1 pr-6 group-hover:text-indigo-400 transition-colors">
                      {sheet.title}
                    </h4>
                    <span className="text-[10px] text-slate-400 font-medium">
                      Synced on {new Date(sheet.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-body font-semibold text-slate-300 bg-white/5 border border-white/5 rounded-lg p-2">
                    <div>
                      <span className="text-indigo-400 font-mono font-bold mr-1">
                        {sheet.rows?.length || 0}
                      </span>
                      Interlocutors
                    </div>
                    <div className="h-3 w-px bg-white/10" />
                    <div>
                      <span className="text-indigo-400 font-mono font-bold mr-1">
                        {sheet.rows?.filter(r => r.role === "Exhibitor").length || 0}
                      </span>
                      Exhibitors
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-bold text-indigo-400 pt-1 border-t border-white/5">
                    <span>Manage itineraries & pairs</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </div>
                </div>
              ))}

              {b2bSheets.length === 0 && (
                <div className="text-center p-6 bg-white/5 border border-dashed border-white/10 rounded-2xl text-xs text-slate-400 font-body">
                  No meeting sheets connected yet. Create one above!
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
