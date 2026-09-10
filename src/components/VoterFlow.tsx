import React, { useEffect, useState } from "react";
import { FormDocument, ResponseDocument } from "../types";
import { ArrowLeft, User, Mail, Sparkles, Check, Play, ChevronRight, HelpCircle, AlertCircle, RefreshCw, Star, X, ExternalLink } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import AudioEqualizer from "./AudioEqualizer";

interface VoterFlowProps {
  formId: string;
  onBackToAdmin?: () => void; // Provided if previewing from admin
}

export default function VoterFlow({ formId, onBackToAdmin }: VoterFlowProps) {
  const [form, setForm] = useState<FormDocument | null>(null);
  const [loadingForm, setLoadingForm] = useState(true);

  // Flow states: "splash" | "identity" | "index" | "vote"
  const [flowState, setFlowState] = useState<"splash" | "identity" | "index" | "vote">("splash");

  // Responder Credentials
  const [responderName, setResponderName] = useState("");
  const [responderEmail, setResponderEmail] = useState("");
  const [submittingIdentity, setSubmittingIdentity] = useState(false);

  // Active user response state
  const [activeResponse, setActiveResponse] = useState<ResponseDocument | null>(null);

  // Selected Category (for live voting screen)
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [textValue, setTextValue] = useState("");
  const [ratingValue, setRatingValue] = useState<number>(0);

  // Loading existing responder session
  const [loadingSession, setLoadingSession] = useState(false);

  // Thank You Popup Modal State
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [hasTriggeredAutoModal, setHasTriggeredAutoModal] = useState(false);

  // Fetch target form config on boot
  useEffect(() => {
    fetch(`/api/forms/${formId}`)
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error("Form not found");
      })
      .then((data: FormDocument) => {
        setForm(data);
      })
      .catch((e) => console.error(e))
      .finally(() => setLoadingForm(false));
  }, [formId]);

  // Attempt to enter voter screen & rehydrate past state on Email ID
  const handleIdentitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!responderEmail.trim() || !responderName.trim()) {
      alert("Please specify a valid Name and Email Address.");
      return;
    }

    try {
      setSubmittingIdentity(true);
      // Query if an existing session is registered in local server DB
      const res = await fetch(`/api/responses/session/${formId}/${encodeURIComponent(responderEmail.trim())}`);
      
      if (res.ok) {
        // Rehydrate
        const sessionData = await res.json();
        setActiveResponse(sessionData);
        // Sync name if different
        setResponderName(sessionData.responderName);
      } else {
        // Create a new blank response object
        const newResponse: ResponseDocument = {
          id: `${formId}_${responderEmail.trim().toLowerCase()}`,
          formId,
          responderName: responderName.trim(),
          responderEmail: responderEmail.trim().toLowerCase(),
          completedAnswers: {},
          updatedAt: new Date().toISOString()
        };
        setActiveResponse(newResponse);
      }
      setFlowState("index");
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingIdentity(false);
    }
  };

  // Submit candidate selection
  const handleVoteSubmission = async () => {
    if (!activeCategoryId || !activeResponse || !form) return;

    const type = activeCategory?.type || "vote";
    let answerString = "";

    if (type === "checkbox") {
      answerString = selectedCandidateIds.join(",");
    } else if (type === "short" || type === "long") {
      answerString = textValue;
    } else if (type === "rating") {
      answerString = String(ratingValue);
    } else {
      if (!selectedCandidateId) return;
      answerString = selectedCandidateId;
    }

    const newAnswers = {
      ...(activeResponse.completedAnswers || {}),
      [activeCategoryId]: answerString
    };

    const updatedResponse = {
      ...activeResponse,
      completedAnswers: newAnswers,
      updatedAt: new Date().toISOString()
    };

    try {
      // Optimistic state update
      setActiveResponse(updatedResponse);

      // Check if this vote completes all categories
      const totalCategoriesCount = form.categories?.length || 0;
      const answeredCategoriesCount = Object.keys(newAnswers).length;
      const isComplete = answeredCategoriesCount === totalCategoriesCount && totalCategoriesCount > 0;

      // Post update to full-stack API
      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formId,
          responderName: activeResponse.responderName,
          responderEmail: activeResponse.responderEmail,
          completedAnswers: newAnswers
        })
      });

      if (!res.ok) {
        alert("Server failed to commit your vote. Retrying locally.");
      }

      // Close voting screen, return to index with automatic re-sorting
      setActiveCategoryId(null);
      setSelectedCandidateId(null);
      setSelectedCandidateIds([]);
      setTextValue("");
      setRatingValue(0);
      setFlowState("index");

      // Auto-trigger Thank You popup if fully completed
      if (isComplete && (form.thankYouPopup?.enabled ?? true)) {
        setTimeout(() => {
          setShowThankYouModal(true);
          setHasTriggeredAutoModal(true);
        }, 400);
      }
    } catch (e) {
      console.error("Failed to commit response", e);
    }
  };

  const handleStartVotingClick = () => {
    setFlowState("identity");
  };

  const activeCategory = form?.categories.find(c => c.id === activeCategoryId);

  // Dynamic Theme Colors
  const primaryColor = form?.theme?.primaryColor || "#6366f1";
  const secondaryColor = form?.theme?.secondaryColor || "#ec4899";
  const backgroundColor = form?.theme?.backgroundColor || "#090d16";

  const thankYouConfig = form?.thankYouPopup || {
    enabled: true,
    title: "🎉 Thank You For Voting!",
    message: "Your responses have been securely recorded. Thank you for participating and making your voice heard!",
    showCtaButton: true,
    ctaText: "Visit Official Event Website",
    ctaLink: "https://desireevents.in",
    openInNewTab: true,
  };

  const getValidUrl = (url?: string) => {
    if (!url || !url.trim() || url === "#") return "#";
    const trimmed = url.trim();
    if (/^[a-zA-Z][a-zA-Z\d+\-.]*?:/i.test(trimmed)) {
      return trimmed;
    }
    return `https://${trimmed}`;
  };

  // Auto trigger Thank You Modal if returning user already completed everything
  useEffect(() => {
    if (
      flowState === "index" &&
      activeResponse &&
      form &&
      !hasTriggeredAutoModal &&
      (form.thankYouPopup?.enabled ?? true)
    ) {
      const totalCount = form.categories?.length || 0;
      const answered = Object.keys(activeResponse.completedAnswers || {}).length;
      if (totalCount > 0 && answered === totalCount) {
        setShowThankYouModal(true);
        setHasTriggeredAutoModal(true);
      }
    }
  }, [flowState, activeResponse, form, hasTriggeredAutoModal]);

  if (loadingForm) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center text-white p-6"
        style={{ backgroundColor }}
      >
        <div
          className="h-10 w-10 border-4 border-t-transparent animate-spin rounded-full mb-4"
          style={{ borderColor: `${primaryColor} transparent ${primaryColor} ${primaryColor}` }}
        />
        <p className="font-semibold text-slate-300">Summoning interactive canvas...</p>
      </div>
    );
  }

  if (!form) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center text-white p-6 text-center"
        style={{ backgroundColor: "#0c0a09" }}
      >
        <AlertCircle className="h-12 w-12 text-rose-500 mb-4" />
        <h2 className="text-xl font-bold">Design Unavailable</h2>
        <p className="text-slate-400 mt-2 max-w-sm">
          The requested Form link is invalid or has been permanently removed by the event moderator.
        </p>
      </div>
    );
  }

  // --- SMART STATE RE-ORDERING ALGORITHM ---
  // Unattended float up to the very top, Answered slide to the bottom with green checkticks
  const sortedCategories = [...(form.categories || [])].sort((a, b) => {
    const aAnswered = activeResponse?.completedAnswers?.[a.id] ? 1 : 0;
    const bAnswered = activeResponse?.completedAnswers?.[b.id] ? 1 : 0;
    return aAnswered - bAnswered;
  });

  const totalCategories = form.categories?.length || 0;
  const answeredCount = activeResponse ? Object.keys(activeResponse.completedAnswers || {}).length : 0;
  const completionRatio = totalCategories > 0 ? (answeredCount / totalCategories) * 100 : 0;

  return (
    <div
      className="min-h-screen relative flex flex-col justify-between overflow-x-hidden text-slate-100"
      style={{
        backgroundColor,
        backgroundImage: form.bannerImageUrl
          ? `linear-gradient(to bottom, ${backgroundColor}aa, ${backgroundColor}f5), url(${form.bannerImageUrl})`
          : `radial-gradient(circle at 50% 0%, ${primaryColor}25 0%, transparent 65%), radial-gradient(circle at 50% 100%, ${secondaryColor}15 0%, transparent 70%)`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      {/* Floating navigation header / Music Player */}
      <header className="z-10 backdrop-blur-md bg-black/40 border-b border-white/10 px-4 sm:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="h-8 w-8 rounded-lg flex items-center justify-center text-white font-extrabold shadow"
            style={{
              background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
              boxShadow: `0 2px 10px ${primaryColor}50`,
            }}
          >
            D
          </div>
          <span className="font-bold text-white text-sm sm:text-base font-display">Desire Events</span>
        </div>

        {/* Ambient music control wrapper */}
        <div className="flex items-center gap-3">
          {flowState !== "splash" && flowState !== "identity" && (
            <AudioEqualizer musicUrl={form.backgroundMusicUrl || undefined} />
          )}

          {onBackToAdmin && (
            <button
              onClick={onBackToAdmin}
              className="text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/10 px-3 py-1.5 rounded-full transition-all cursor-pointer"
            >
              Back to Creator Portal
            </button>
          )}
        </div>
      </header>

      {/* Main interactive area wrapper dynamic transition */}
      <main className="z-10 flex-1 flex items-center justify-center py-12 px-4 sm:px-6">
        <AnimatePresence mode="wait">
          
          {/* SCREEN 1: SPLASH GATES SCREEN PAGE */}
          {flowState === "splash" && (
            <motion.div
              key="splash"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
              className="w-full max-w-xl bg-slate-950/90 border border-white/15 rounded-3xl p-8 text-center space-y-6 shadow-2xl backdrop-blur-xl"
              style={{
                boxShadow: `0 20px 50px -10px ${primaryColor}30`,
              }}
            >
              <div
                className="h-16 w-16 rounded-2xl flex items-center justify-center mx-auto border"
                style={{
                  backgroundColor: `${primaryColor}20`,
                  borderColor: `${primaryColor}40`,
                  color: primaryColor,
                }}
              >
                <Sparkles className="h-8 w-8" style={{ color: primaryColor }} />
              </div>

              <div className="space-y-2">
                <h2 className="text-3xl font-black text-white font-display tracking-tight">
                  {form.title}
                </h2>
                {form.description && (
                  <p className="text-sm text-slate-200 font-body max-w-md mx-auto leading-relaxed">
                    {form.description}
                  </p>
                )}
              </div>

              <div
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-widest border"
                style={{
                  backgroundColor: `${primaryColor}15`,
                  borderColor: `${primaryColor}35`,
                  color: primaryColor,
                }}
              >
                <Check className="h-3.5 w-3.5 animate-pulse" /> Secret ballot — results are hidden
              </div>

              <div className="pt-4">
                <button
                  onClick={handleStartVotingClick}
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                    boxShadow: `0 4px 20px ${primaryColor}50`,
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 text-white font-bold text-base rounded-full transition-all duration-200 hover:scale-102 group cursor-pointer shadow-lg"
                >
                  Start voting
                  <ChevronRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </motion.div>
          )}

          {/* SCREEN 2: EMAIL VALIDATION CONSENT LOGIN PORTAL */}
          {flowState === "identity" && (
            <motion.div
              key="identity"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="w-full max-w-md bg-slate-950/90 border border-white/15 rounded-3xl p-8 space-y-6 shadow-2xl backdrop-blur-xl"
              style={{
                boxShadow: `0 20px 50px -10px ${primaryColor}30`,
              }}
            >
              <div className="space-y-1">
                <h3 className="font-black text-white text-2xl font-display">
                  Who is voting?
                </h3>
                <p className="text-xs text-slate-300">
                  Provide your email address to authenticate your session and securely synchronize your progress.
                </p>
              </div>

              <form onSubmit={handleIdentitySubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black tracking-wider uppercase text-slate-300 block">Your Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="Full name"
                      value={responderName}
                      onChange={(e) => setResponderName(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 bg-white/10 border border-white/15 rounded-xl focus:bg-white/15 text-white font-semibold text-sm transition-all outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black tracking-wider uppercase text-slate-300 block">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="abc@gmail.com"
                      value={responderEmail}
                      onChange={(e) => setResponderEmail(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 bg-white/10 border border-white/15 rounded-xl focus:bg-white/15 text-white font-semibold text-sm transition-all outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFlowState("splash")}
                    className="flex-1 py-3 text-center border border-white/10 text-slate-300 font-bold rounded-xl text-xs hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingIdentity}
                    style={{
                      background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                    }}
                    className="flex-1 py-3 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-all cursor-pointer shadow"
                  >
                    {submittingIdentity ? "Syncing..." : "Enter Ballot"}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* SCREEN 3: CATEGORIES ORDERED BOARD (THE HEART OF THE ENGINE) */}
          {flowState === "index" && activeResponse && (
            <motion.div
              key="index"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full max-w-2xl bg-slate-950/90 border border-white/15 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl backdrop-blur-xl"
              style={{
                boxShadow: `0 20px 50px -10px ${primaryColor}25`,
              }}
            >
              {/* Voter ID bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-white/10 gap-2">
                <div>
                  <h3 className="font-extrabold text-white text-xl font-display">{form.title}</h3>
                  <p className="text-xs text-slate-300 font-semibold mt-1">
                    Voting as <span className="font-bold" style={{ color: primaryColor }}>{activeResponse.responderEmail}</span>
                  </p>
                </div>
                
                {/* Progress Circle bar */}
                <div className="text-right shrink-0">
                  <span className="text-xs font-mono font-black" style={{ color: primaryColor }}>
                    {answeredCount} / {totalCategories} completed
                  </span>
                  <div className="w-40 h-2 bg-white/10 rounded-full mt-1.5 overflow-hidden border border-white/5">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${completionRatio}%`,
                        background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`,
                        boxShadow: `0 0 10px ${primaryColor}80`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Staggered transition of categories with Framer Motion Layout sorting */}
              <div className="space-y-4">
                {sortedCategories.map((category) => {
                  const savedAnswerId = activeResponse.completedAnswers?.[category.id];
                  const hasVoted = !!savedAnswerId;
                  const type = category.type || "vote";

                  // Display label helper
                  const getAnswerDisplay = () => {
                    if (!savedAnswerId) return "";
                    if (type === "short" || type === "long") {
                      return savedAnswerId;
                    }
                    if (type === "rating") {
                      return `${savedAnswerId} / 5 Stars`;
                    }
                    if (type === "checkbox") {
                      const ids = savedAnswerId.split(",");
                      const names = ids.map(id => category.candidates?.find((c: any) => c.id === id)?.name || id);
                      return names.join(", ");
                    }
                    return category.candidates?.find((c: any) => c.id === savedAnswerId)?.name || savedAnswerId;
                  };

                  return (
                    <motion.div
                      key={category.id}
                      layout
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      className={`p-5 rounded-2xl border transition-all flex flex-col sm:flex-row items-center sm:items-center justify-between gap-4 relative overflow-hidden ${
                        hasVoted
                          ? "bg-emerald-500/10 border-emerald-500/30"
                          : "bg-white/10 border-white/15 hover:border-white/30 hover:bg-white/15"
                      }`}
                    >
                      {/* Left category details */}
                      <div className="space-y-1.5 flex-1 select-none">
                        <div className="flex items-center gap-2">
                          <h4 className={`font-bold text-base ${hasVoted ? "text-slate-300" : "text-white"}`}>
                            {category.title}
                          </h4>
                          {hasVoted && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[9px] font-black uppercase text-emerald-300 tracking-wider">
                              <Check className="h-3 w-3" /> Answered
                            </span>
                          )}
                        </div>
                        {category.description && (
                          <p className={`text-xs font-body leading-relaxed max-w-md ${hasVoted ? "text-slate-400" : "text-slate-300"}`}>
                            {category.description}
                          </p>
                        )}
                        {hasVoted && (
                          <div className="text-xs text-emerald-300 font-semibold font-body">
                            Your response: <span className="text-emerald-400 font-bold">{getAnswerDisplay()}</span>
                          </div>
                        )}
                      </div>

                      {/* Side Actions based on status */}
                      <div className="shrink-0 w-full sm:w-auto">
                        {hasVoted ? (
                          form.allowChangeAnswers ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveCategoryId(category.id);
                                if (type === "checkbox") {
                                  setSelectedCandidateIds(savedAnswerId ? savedAnswerId.split(",") : []);
                                } else if (type === "short" || type === "long") {
                                  setTextValue(savedAnswerId || "");
                                } else if (type === "rating") {
                                  setRatingValue(savedAnswerId ? parseInt(savedAnswerId) : 0);
                                } else {
                                  setSelectedCandidateId(savedAnswerId || null);
                                }
                                setFlowState("vote");
                              }}
                              className="w-full sm:w-auto px-4 py-2 border border-white/10 hover:bg-white/10 text-slate-300 hover:text-white font-semibold text-xs rounded-xl transition-all cursor-pointer"
                            >
                              Change Answer
                            </button>
                          ) : (
                            <div className="text-center text-xs text-slate-500 font-bold py-2 select-none">
                              Completed Block
                            </div>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCategoryId(category.id);
                              setSelectedCandidateId(null);
                              setSelectedCandidateIds([]);
                              setTextValue("");
                              setRatingValue(0);
                              setFlowState("vote");
                            }}
                            style={{
                              background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                            }}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-white font-bold text-xs rounded-xl transition-all hover:scale-103 cursor-pointer shadow"
                          >
                            Answer now
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Success gate display */}
              {answeredCount === totalCategories && totalCategories > 0 && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-5 text-center flex flex-col items-center gap-3">
                  <div className="h-10 w-10 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow">
                    <Check className="h-4 w-4" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-emerald-300 text-sm">Perfect Completion!</h4>
                    <p className="text-xs text-emerald-400/90 font-body max-w-sm leading-relaxed">
                      You have successfully completed all category polls. Your answers are registered and locked securely.
                    </p>
                  </div>

                  {(thankYouConfig.enabled ?? true) && (
                    <button
                      type="button"
                      onClick={() => setShowThankYouModal(true)}
                      style={{
                        background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                      }}
                      className="mt-1 px-5 py-2 rounded-full text-white text-xs font-bold shadow-md hover:scale-102 transition-all cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      View Thank You Details
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* SCREEN 4: DETAILED CATEGORY VOTING SHEET SCREEN */}
          {flowState === "vote" && activeCategory && activeResponse && (
            <motion.div
              key="vote"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -25 }}
              className="w-full max-w-2xl bg-slate-950/90 border border-white/15 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl backdrop-blur-xl"
              style={{
                boxShadow: `0 20px 50px -10px ${primaryColor}25`,
              }}
            >
              {/* Back navigation */}
              <button
                type="button"
                onClick={() => {
                  setActiveCategoryId(null);
                  setSelectedCandidateId(null);
                  setFlowState("index");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors py-1 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to categories
              </button>

              <div className="space-y-1">
                <h3 className="font-black text-white text-2xl font-display">
                  {activeCategory.title}
                </h3>
                {activeCategory.description && (
                  <p className="text-sm text-slate-300 font-body">
                    {activeCategory.description}
                  </p>
                )}
              </div>

              {/* Dynamic candidates selection based on question type */}
              {(() => {
                const type = activeCategory.type || "vote";

                if (type === "short") {
                  return (
                    <div className="space-y-2">
                      <label className="text-xs text-slate-300 font-bold block font-mono uppercase tracking-wider">Your Response (Short Answer):</label>
                      <input
                        type="text"
                        value={textValue}
                        onChange={(e) => setTextValue(e.target.value)}
                        className="w-full px-4 py-3 bg-white/10 border border-white/15 rounded-xl font-bold text-white outline-none text-sm transition-all focus:bg-white/15"
                        style={{ borderColor: textValue ? primaryColor : undefined }}
                        placeholder="Type your brief response here..."
                      />
                    </div>
                  );
                }

                if (type === "long") {
                  return (
                    <div className="space-y-2">
                      <label className="text-xs text-slate-300 font-bold block font-mono uppercase tracking-wider">Your Response (Long Answer):</label>
                      <textarea
                        rows={4}
                        value={textValue}
                        onChange={(e) => setTextValue(e.target.value)}
                        className="w-full px-4 py-3 bg-white/10 border border-white/15 rounded-xl font-medium text-white outline-none text-sm resize-none transition-all focus:bg-white/15"
                        style={{ borderColor: textValue ? primaryColor : undefined }}
                        placeholder="Type your detailed answer or feedback here..."
                      />
                    </div>
                  );
                }

                if (type === "rating") {
                  return (
                    <div className="flex flex-col items-center justify-center p-8 bg-white/10 border border-white/15 rounded-3xl space-y-4">
                      <span className="text-xs text-slate-300 font-bold font-mono uppercase tracking-wider">Tap to Cast Stars Rating</span>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((stars) => {
                          const isLit = stars <= ratingValue;
                          return (
                            <button
                              key={stars}
                              type="button"
                              onClick={() => setRatingValue(stars)}
                              className="p-1 hover:scale-115 transition-transform cursor-pointer"
                            >
                              <Star
                                className={`h-10 w-10 transition-colors ${
                                  isLit ? "text-amber-400 fill-amber-400" : "text-white/20 hover:text-amber-300"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      {ratingValue > 0 ? (
                        <span className="text-xs font-bold text-amber-400 font-mono tracking-wider uppercase bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/20">
                          {ratingValue === 5
                            ? "⭐ Excellent (5/5)"
                            : ratingValue === 4
                            ? "⭐ Very Good (4/5)"
                            : ratingValue === 3
                            ? "⭐ Satisfactory (3/5)"
                            : ratingValue === 2
                            ? "⭐ Needs Work (2/5)"
                            : "⭐ Poor (1/5)"}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 font-bold font-mono">No stars assigned yet</span>
                      )}
                    </div>
                  );
                }

                const isMultiSelect = type === "checkbox";

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {activeCategory.candidates.map((cand, idx) => {
                      const isSelected = isMultiSelect 
                        ? selectedCandidateIds.includes(cand.id)
                        : selectedCandidateId === cand.id;
                      const letterPrefix = String.fromCharCode(65 + idx);

                      const handleOptionClick = () => {
                        if (isMultiSelect) {
                          setSelectedCandidateIds(prev => 
                            prev.includes(cand.id)
                              ? prev.filter(x => x !== cand.id)
                              : [...prev, cand.id]
                          );
                        } else {
                          setSelectedCandidateId(cand.id);
                        }
                      };

                      return (
                        <div
                          key={cand.id}
                          onClick={handleOptionClick}
                          style={{
                            borderColor: isSelected ? primaryColor : undefined,
                            backgroundColor: isSelected ? `${primaryColor}20` : undefined,
                          }}
                          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3 relative group ${
                            isSelected
                              ? "border-indigo-500 bg-indigo-500/20"
                              : "border-white/15 hover:border-white/35 bg-white/10 hover:bg-white/15"
                          }`}
                        >
                          {/* Circle Letter Thumbnail representation */}
                          <div
                            style={{
                              backgroundColor: isSelected ? primaryColor : undefined,
                              color: isSelected ? "#ffffff" : primaryColor,
                            }}
                            className={`h-11 w-11 rounded-xl flex items-center justify-center font-bold font-mono transition-colors text-sm ${
                              isSelected
                                ? "bg-indigo-600 text-white"
                                : "bg-white/5 group-hover:bg-white/10"
                            }`}
                          >
                            {letterPrefix}
                          </div>

                          {/* Display title and thumbnail if loaded */}
                          <div className="flex-1 min-w-0">
                            <span className="font-extrabold text-white block text-sm truncate">
                              {cand.name}
                            </span>
                            {cand.imageUrl && (
                              <span className="text-[9px] text-slate-400 font-semibold block">Preview attached</span>
                            )}
                          </div>

                          {/* Radio/Checkbox visual indicator */}
                          <div
                            style={{
                              borderColor: isSelected ? primaryColor : undefined,
                              backgroundColor: isSelected ? primaryColor : undefined,
                            }}
                            className={`h-5 w-5 border flex items-center justify-center transition-all ${
                              isMultiSelect ? "rounded-md" : "rounded-full"
                            } ${
                              isSelected
                                ? "border-indigo-600 bg-indigo-600"
                                : "border-white/25 bg-black/20"
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3 text-white stroke-[3px]" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Bottom persistent submit bar */}
              <div className="pt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategoryId(null);
                    setSelectedCandidateId(null);
                    setSelectedCandidateIds([]);
                    setTextValue("");
                    setRatingValue(0);
                    setFlowState("index");
                  }}
                  className="flex-1 py-3 text-slate-300 hover:bg-white/5 border border-white/10 font-bold text-xs rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleVoteSubmission}
                  disabled={(() => {
                    const type = activeCategory.type || "vote";
                    if (type === "checkbox") return selectedCandidateIds.length === 0;
                    if (type === "short" || type === "long") return !textValue.trim();
                    if (type === "rating") return ratingValue === 0;
                    return !selectedCandidateId;
                  })()}
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                  }}
                  className="flex-1 py-3 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow transition-all cursor-pointer"
                >
                  Submit Answer
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* THANK YOU POPUP MODAL */}
      {showThankYouModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div
            className="w-full max-w-md rounded-3xl p-8 text-center space-y-6 shadow-2xl relative border border-white/20 animate-scale-up"
            style={{
              backgroundColor: backgroundColor || "#090d16",
              backgroundImage: `radial-gradient(circle at 50% 0%, ${primaryColor}30 0%, transparent 60%), radial-gradient(circle at 50% 100%, ${secondaryColor}20 0%, transparent 60%)`,
            }}
          >
            {/* Close modal button */}
            <button
              type="button"
              onClick={() => setShowThankYouModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-all cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Celebratory Icon */}
            <div
              className="h-16 w-16 rounded-2xl flex items-center justify-center mx-auto shadow-xl border-2"
              style={{
                backgroundColor: `${primaryColor}25`,
                borderColor: primaryColor,
                color: primaryColor,
                boxShadow: `0 0 25px ${primaryColor}40`,
              }}
            >
              <Sparkles className="h-8 w-8 animate-pulse" />
            </div>

            {/* Custom Editable Headline & Description */}
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-white font-display">
                {thankYouConfig.title || "🎉 Thank You For Voting!"}
              </h3>
              <p className="text-sm text-slate-200 leading-relaxed max-w-xs mx-auto">
                {thankYouConfig.message || "Your ballot has been securely counted."}
              </p>
            </div>

            {/* Custom CTA Button */}
            {thankYouConfig.showCtaButton && (
              <div className="pt-2 space-y-3">
                <a
                  href={getValidUrl(thankYouConfig.ctaLink)}
                  target={thankYouConfig.openInNewTab ? "_blank" : "_self"}
                  rel="noopener noreferrer"
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                    boxShadow: `0 4px 20px ${primaryColor}50`,
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-white font-black text-sm rounded-full transition-all duration-200 hover:scale-102 cursor-pointer shadow-lg"
                >
                  {thankYouConfig.ctaText || "Visit Event Website"}
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowThankYouModal(false)}
                className="text-xs text-slate-400 hover:text-slate-200 font-bold transition-colors cursor-pointer"
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Visual footer attribution */}
      <footer className="z-10 py-4 text-center text-white/50 text-[10px] font-mono select-none">
        Desire Events — B2B Connected Ledger Platform
      </footer>
    </div>
  );
}

