import React, { useEffect, useState } from "react";
import { FormDocument, FormTheme, ThankYouPopupConfig } from "../types";
import {
  ArrowLeft,
  Save,
  Trash2,
  Plus,
  Upload,
  Music,
  Image as ImageIcon,
  Sparkles,
  Check,
  Info,
  Palette,
  MessageSquare,
  ExternalLink,
  Eye,
  X,
  Sliders,
  CheckCircle2
} from "lucide-react";

interface FormCreatorProps {
  formId?: string | null;
  onBack: () => void;
  onSaveCompleted: () => void;
}

const PRESET_BANNERS = [
  { name: "Luxury Awards", url: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80" },
  { name: "Modern Corporate", url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80" },
  { name: "Rustic Lounge", url: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80" }
];

export const COLOR_THEME_PRESETS = [
  {
    id: "royal-indigo",
    name: "Royal Indigo",
    primary: "#6366f1",
    secondary: "#ec4899",
    background: "#090d16",
    gradient: "from-indigo-600 to-pink-500",
  },
  {
    id: "midnight-gold",
    name: "Midnight Gold",
    primary: "#eab308",
    secondary: "#f97316",
    background: "#0c0a09",
    gradient: "from-amber-500 to-orange-500",
  },
  {
    id: "emerald-oasis",
    name: "Emerald Oasis",
    primary: "#10b981",
    secondary: "#06b6d4",
    background: "#061412",
    gradient: "from-emerald-500 to-cyan-500",
  },
  {
    id: "cyberpunk-neon",
    name: "Cyberpunk Neon",
    primary: "#06b6d4",
    secondary: "#f43f5e",
    background: "#080c14",
    gradient: "from-cyan-400 to-rose-500",
  },
  {
    id: "amethyst-luxury",
    name: "Amethyst Luxe",
    primary: "#a855f7",
    secondary: "#ec4899",
    background: "#12081f",
    gradient: "from-purple-500 to-pink-500",
  },
  {
    id: "sunset-coral",
    name: "Sunset Coral",
    primary: "#f97316",
    secondary: "#e11d48",
    background: "#140a08",
    gradient: "from-orange-500 to-rose-600",
  },
  {
    id: "ocean-sapphire",
    name: "Ocean Sapphire",
    primary: "#2563eb",
    secondary: "#38bdf8",
    background: "#07111e",
    gradient: "from-blue-600 to-sky-400",
  },
  {
    id: "monochrome-titanium",
    name: "Titanium Slate",
    primary: "#94a3b8",
    secondary: "#64748b",
    background: "#0f172a",
    gradient: "from-slate-400 to-slate-600",
  },
];

const POPULAR_COLORS = [
  "#6366f1", // Indigo
  "#3b82f6", // Blue
  "#06b6d4", // Cyan
  "#10b981", // Emerald
  "#14b8a6", // Teal
  "#84cc16", // Lime
  "#eab308", // Yellow/Gold
  "#f97316", // Orange
  "#ef4444", // Red
  "#ec4899", // Pink
  "#a855f7", // Purple
  "#8b5cf6", // Violet
  "#64748b", // Slate
  "#ffffff", // White
];

const DEFAULT_THANK_YOU_POPUP: ThankYouPopupConfig = {
  enabled: true,
  title: "🎉 Thank You For Voting!",
  message: "Your responses have been securely recorded. Thank you for participating and making your voice heard!",
  showCtaButton: true,
  ctaText: "Visit Official Event Website",
  ctaLink: "https://desireevents.in",
  openInNewTab: true,
};

export default function FormCreator({ formId, onBack, onSaveCompleted }: FormCreatorProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [backgroundMusicUrl, setBackgroundMusicUrl] = useState("");
  const [allowChangeAnswers, setAllowChangeAnswers] = useState(true);

  // Color Theme State
  const [primaryColor, setPrimaryColor] = useState("#6366f1");
  const [secondaryColor, setSecondaryColor] = useState("#ec4899");
  const [backgroundColor, setBackgroundColor] = useState("#090d16");
  const [selectedPresetId, setSelectedPresetId] = useState<string>("royal-indigo");

  // Thank You Popup State
  const [thankYouConfig, setThankYouConfig] = useState<ThankYouPopupConfig>(DEFAULT_THANK_YOU_POPUP);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Active builder tab for organizing settings cleanly
  const [activeTab, setActiveTab] = useState<"general" | "theme" | "popup" | "categories">("general");

  const [categories, setCategories] = useState<any[]>([
    {
      id: "category-1",
      title: "Category 1 title (e.g. Best Speaker)",
      description: "",
      type: "vote",
      candidates: [
        { id: "cand-1", name: "Candidate name", imageUrl: "" },
        { id: "cand-2", name: "Candidate name", imageUrl: "" }
      ]
    }
  ]);

  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingMusic, setUploadingMusic] = useState(false);

  useEffect(() => {
    if (formId) {
      setLoading(true);
      fetch(`/api/forms/${formId}`)
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error("Failed to load form config");
        })
        .then((data: FormDocument) => {
          setTitle(data.title);
          setDescription(data.description || "");
          setBannerImageUrl(data.bannerImageUrl || "");
          setBackgroundMusicUrl(data.backgroundMusicUrl || "");
          setAllowChangeAnswers(data.allowChangeAnswers ?? true);
          setCategories(data.categories || []);

          if (data.theme) {
            setPrimaryColor(data.theme.primaryColor || "#6366f1");
            setSecondaryColor(data.theme.secondaryColor || "#ec4899");
            setBackgroundColor(data.theme.backgroundColor || "#090d16");
            setSelectedPresetId(data.theme.presetId || "");
          }

          if (data.thankYouPopup) {
            setThankYouConfig({
              enabled: data.thankYouPopup.enabled ?? true,
              title: data.thankYouPopup.title || DEFAULT_THANK_YOU_POPUP.title,
              message: data.thankYouPopup.message || DEFAULT_THANK_YOU_POPUP.message,
              showCtaButton: data.thankYouPopup.showCtaButton ?? true,
              ctaText: data.thankYouPopup.ctaText || DEFAULT_THANK_YOU_POPUP.ctaText,
              ctaLink: data.thankYouPopup.ctaLink || DEFAULT_THANK_YOU_POPUP.ctaLink,
              openInNewTab: data.thankYouPopup.openInNewTab ?? true,
            });
          }
        })
        .catch((e) => {
          console.error(e);
          alert("Error rehydrating form configuration.");
        })
        .finally(() => setLoading(false));
    }
  }, [formId]);

  // Handle Preset selection
  const handleApplyPreset = (preset: typeof COLOR_THEME_PRESETS[0]) => {
    setSelectedPresetId(preset.id);
    setPrimaryColor(preset.primary);
    setSecondaryColor(preset.secondary);
    setBackgroundColor(preset.background);
  };

  // File Upload Helper (converts file to base64, uploads to Node API proxy, receives static url)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "banner" | "music") => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isMusic = type === "music";
    if (isMusic && !file.type.startsWith("audio/")) {
      alert("Invalid file format. Please select an MP3/Audio file.");
      return;
    }
    if (!isMusic && !file.type.startsWith("image/")) {
      alert("Invalid file format. Please select an Image file.");
      return;
    }

    try {
      if (isMusic) setUploadingMusic(true);
      else setUploadingBanner(true);

      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result as string;
        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: file.name,
            fileType: file.type,
            base64Data,
          }),
        });

        if (res.ok) {
          const result = await res.json();
          if (isMusic) {
            setBackgroundMusicUrl(result.url);
          } else {
            setBannerImageUrl(result.url);
          }
        } else {
          alert("Failed to upload assets to full-stack container storage.");
        }
      };
      reader.readAsDataURL(file);
    } catch (e: any) {
      console.error(e);
      alert("Upload error: " + e.message);
    } finally {
      setUploadingMusic(false);
      setUploadingBanner(false);
    }
  };

  // Add category block
  const handleAddCategory = () => {
    const newId = `cat-${Math.random().toString(36).substr(2, 5)}`;
    setCategories([
      ...categories,
      {
        id: newId,
        title: `Category ${categories.length + 1} title`,
        description: "",
        type: "vote",
        candidates: [
          { id: `cand-${Math.random().toString(36).substr(2, 5)}`, name: "", imageUrl: "" },
          { id: `cand-${Math.random().toString(36).substr(2, 5)}`, name: "", imageUrl: "" }
        ]
      }
    ]);
  };

  const handleRemoveCategory = (catIndex: number) => {
    if (categories.length === 1) {
      alert("Each form builder must hold at least one active category list.");
      return;
    }
    const filtered = [...categories];
    filtered.splice(catIndex, 1);
    setCategories(filtered);
  };

  const handleCategoryChange = (index: number, field: string, value: string) => {
    const updated = [...categories];
    updated[index][field] = value;
    setCategories(updated);
  };

  // Candidates edits inside category list 
  const handleAddCandidate = (catIndex: number) => {
    const updated = [...categories];
    const newCandId = `cand-${Math.random().toString(36).substr(2, 5)}`;
    updated[catIndex].candidates.push({ id: newCandId, name: "", imageUrl: "" });
    setCategories(updated);
  };

  const handleRemoveCandidate = (catIndex: number, candIndex: number) => {
    const updated = [...categories];
    if (updated[catIndex].candidates.length <= 1) {
      alert("At least one candidate is required for voters to vote.");
      return;
    }
    updated[catIndex].candidates.splice(candIndex, 1);
    setCategories(updated);
  };

  const handleCandidateChange = (catIndex: number, candIndex: number, field: string, value: string) => {
    const updated = [...categories];
    updated[catIndex].candidates[candIndex][field] = value;
    setCategories(updated);
  };

  // Compile full FormDocument and Save to API
  const handleSaveForm = async () => {
    if (!title.trim()) {
      alert("Please provide a Title for your Form.");
      return;
    }

    // Verify categories have valid candidate lists
    for (let i = 0; i < categories.length; i++) {
      if (!categories[i].title.trim()) {
        alert(`Kindly provide a Title for Category ${i + 1}`);
        return;
      }
      const type = categories[i].type || "vote";
      if (type === "vote" || type === "mcq" || type === "checkbox") {
        for (let j = 0; j < categories[i].candidates.length; j++) {
          if (!categories[i].candidates[j].name.trim()) {
            alert(`Please fill out naming for option/candidate ${j + 1} in Category: ${categories[i].title}`);
            return;
          }
        }
      }
    }

    const themeData: FormTheme = {
      primaryColor: primaryColor || "#6366f1",
      secondaryColor: secondaryColor || "#ec4899",
      backgroundColor: backgroundColor || "#090d16",
      presetId: selectedPresetId,
    };

    try {
      setSaving(true);
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: formId || undefined,
          creatorId: "organizer-1",
          title,
          description,
          bannerImageUrl: bannerImageUrl || "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80",
          backgroundMusicUrl,
          allowChangeAnswers,
          theme: themeData,
          thankYouPopup: thankYouConfig,
          categories
        }),
      });

      if (res.ok) {
        onSaveCompleted();
      } else {
        alert("Server failed to save configuration mapping.");
      }
    } catch (e) {
      console.error(e);
      alert("Connection failure. Check backend console logs.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="animate-spin h-10 w-10 border-4 border-indigo-500 border-t-white rounded-full mb-4" />
        <p className="text-slate-300 font-bold font-display">Rehydrating Form Configuration...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-fade-in font-body space-y-8 relative z-10 text-slate-100">
      {/* Back button & Control head */}
      <div className="flex items-center justify-between pb-4 border-b border-white/10">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white transition-colors py-1.5 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </button>
        <span className="text-xs bg-white/5 font-mono text-indigo-300 font-bold px-3 py-1.5 rounded-lg border border-white/10">
          FORM CUSTOMIZER
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white font-display">
            {formId ? "Edit Voting Form" : "Create Voting Form"}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Build responsive multi-category forms with custom color themes, thank-you popups, background tracks, and voter logic.
          </p>
        </div>
        <button
          onClick={handleSaveForm}
          disabled={saving}
          style={{
            background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
            boxShadow: `0 4px 20px ${primaryColor}40`,
          }}
          className="inline-flex items-center gap-2 px-6 py-3 text-white font-bold rounded-full transition-all duration-200 hover:opacity-95 disabled:opacity-50 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? "Storing configurations..." : formId ? "Update form" : "Create form"}
        </button>
      </div>

      {/* Navigation Tabs for Easy Section Access */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-900/80 border border-white/10 rounded-2xl">
        <button
          type="button"
          onClick={() => setActiveTab("general")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "general"
              ? "bg-white/15 text-white shadow-sm border border-white/20"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
          }`}
        >
          <Sliders className="h-4 w-4" />
          General & Media
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("theme")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "theme"
              ? "bg-white/15 text-white shadow-sm border border-white/20"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
          }`}
        >
          <Palette className="h-4 w-4 text-pink-400" />
          Color Theme & Styling
          <span
            className="w-2.5 h-2.5 rounded-full border border-white/40 shadow-sm"
            style={{ backgroundColor: primaryColor }}
          />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("popup")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "popup"
              ? "bg-white/15 text-white shadow-sm border border-white/20"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
          }`}
        >
          <MessageSquare className="h-4 w-4 text-emerald-400" />
          Thank You Pop-up & CTA
          {thankYouConfig.enabled && (
            <span className="text-[10px] px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 rounded font-mono font-bold">
              Active
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "categories"
              ? "bg-white/15 text-white shadow-sm border border-white/20"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
          }`}
        >
          <Sparkles className="h-4 w-4 text-indigo-400" />
          Categories ({categories.length})
        </button>
      </div>

      {/* SECTION 1: GENERAL & MEDIA */}
      {activeTab === "general" && (
        <div className="glass-card rounded-2xl p-6 md:p-8 space-y-6">
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-400 mb-2">Form title</label>
            <input
              type="text"
              placeholder="e.g. India Travel Awards 2026"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 glass-input rounded-xl focus:bg-white/10 text-white font-bold text-lg placeholder-slate-500 transition-all outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-400 mb-2">Description</label>
            <textarea
              placeholder="Introduce the voting form to attendees (rules, date, guidelines)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 glass-input rounded-xl focus:bg-white/10 text-sm text-slate-200 placeholder-slate-500 transition-all outline-none resize-none"
            />
          </div>

          {/* Multimedia Configurations: Banner URL & Music Uploads */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
            
            {/* Backdrop Banner setup */}
            <div className="space-y-3">
              <label className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-400">
                <ImageIcon className="h-4 w-4 text-slate-400" />
                Background Banner Image
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Paste external Unsplash image URL..."
                  value={bannerImageUrl}
                  onChange={(e) => setBannerImageUrl(e.target.value)}
                  className="flex-1 px-3 py-2 glass-input rounded-lg text-xs font-medium outline-none"
                />
                <label className="px-3.5 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 font-bold text-xs flex items-center gap-1 cursor-pointer transition-all">
                  <Upload className="h-3.5 w-3.5 text-slate-400" />
                  {uploadingBanner ? "..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, "banner")}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Banner Presets */}
              <div className="flex items-center gap-2">
                {PRESET_BANNERS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setBannerImageUrl(preset.url)}
                    className={`px-2 py-1 rounded text-[10px] font-bold border transition-all ${
                      bannerImageUrl === preset.url
                        ? "bg-indigo-500/20 border-indigo-400 text-indigo-300"
                        : "bg-white/5 hover:bg-white/10 border-white/10 text-slate-300"
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              {bannerImageUrl && (
                <div className="h-16 w-full rounded-lg overflow-hidden border border-white/10 shadow-inner relative flex items-center justify-center">
                  <img
                    src={bannerImageUrl}
                    alt="Banner preview"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 bg-black/60 text-white font-mono text-[8px] px-1 py-0.5 rounded">
                    Banner Loaded
                  </span>
                </div>
              )}
            </div>

            {/* Background Music setup */}
            <div className="space-y-3">
              <label className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-400">
                <Music className="h-4 w-4 text-slate-400" />
                Background Music Upload (MP3)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Pasted soft MP3 audio link (Optional)"
                  value={backgroundMusicUrl}
                  onChange={(e) => setBackgroundMusicUrl(e.target.value)}
                  className="flex-1 px-3 py-2 glass-input rounded-lg text-xs font-medium outline-none"
                />
                <label className="px-3.5 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 font-bold text-xs flex items-center gap-1 cursor-pointer transition-all">
                  <Upload className="h-3.5 w-3.5 text-slate-400" />
                  {uploadingMusic ? "..." : "Upload"}
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => handleFileUpload(e, "music")}
                    className="hidden"
                  />
                </label>
              </div>
              
              <p className="text-[10px] text-slate-400 font-semibold leading-relaxed flex items-center gap-1">
                <Info className="h-3 w-3 text-slate-400 shrink-0" />
                Audio streams softly while responders submit decisions. Supports base64 MP3 uploads.
              </p>

              {backgroundMusicUrl && (
                <div className="flex items-center justify-between p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-bold text-indigo-300">
                  <span className="truncate max-w-[200px]">{backgroundMusicUrl}</span>
                  <button
                    type="button"
                    onClick={() => setBackgroundMusicUrl("")}
                    className="text-indigo-400 hover:text-indigo-200 ml-2 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Change settings toggle */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-100">Allow responders to change answers</h4>
              <p className="text-xs text-slate-400 font-body mt-1">
                If enabled, voters can edit and resubmit their choices at any time inside their session.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAllowChangeAnswers(!allowChangeAnswers)}
              className={`w-12 h-6.5 rounded-full p-1 transition-colors duration-200 outline-none shrink-0 cursor-pointer ${
                allowChangeAnswers ? "bg-indigo-600" : "bg-white/10"
              }`}
            >
              <div
                className={`w-4.5 h-4.5 bg-white rounded-full shadow-md transform transition-transform duration-200 ${
                  allowChangeAnswers ? "translate-x-5.5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      )}

      {/* SECTION 2: COLOR THEME & STYLING */}
      {activeTab === "theme" && (
        <div className="glass-card rounded-2xl p-6 md:p-8 space-y-8">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <Palette className="h-5 w-5 text-pink-400" />
                  Custom Color Theme & Branding
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Customize the primary brand color, secondary accent gradient, and background styling of your voting form.
                </p>
              </div>
            </div>
          </div>

          {/* Presets Grid */}
          <div className="space-y-3">
            <label className="text-xs font-black uppercase tracking-wider text-slate-300 block">
              Curated Theme Presets
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {COLOR_THEME_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden group cursor-pointer ${
                      isSelected
                        ? "border-white bg-white/15 shadow-lg scale-102 ring-2 ring-white/20"
                        : "border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <div
                          className="w-4 h-4 rounded-full shadow-sm border border-white/20"
                          style={{ backgroundColor: preset.primary }}
                        />
                        <div
                          className="w-4 h-4 rounded-full shadow-sm border border-white/20"
                          style={{ backgroundColor: preset.secondary }}
                        />
                      </div>
                      {isSelected && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                    </div>
                    <span className="font-bold text-xs text-white block">{preset.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                      {preset.primary}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Color Pickers: Primary & Secondary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
            {/* Primary Color */}
            <div className="space-y-3 bg-white/5 p-4 rounded-xl border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-white block">
                    Primary Brand Color
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Main buttons, active choices, header accents
                  </span>
                </div>
                <div
                  className="w-8 h-8 rounded-lg border-2 border-white shadow-md cursor-pointer relative overflow-hidden"
                  style={{ backgroundColor: primaryColor }}
                >
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => {
                      setPrimaryColor(e.target.value);
                      setSelectedPresetId("custom");
                    }}
                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-2.5 text-xs font-mono text-slate-400 font-bold">#</span>
                  <input
                    type="text"
                    value={primaryColor.replace("#", "")}
                    onChange={(e) => {
                      setPrimaryColor(`#${e.target.value}`);
                      setSelectedPresetId("custom");
                    }}
                    placeholder="6366f1"
                    maxLength={6}
                    className="w-full pl-7 pr-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-xs font-mono font-bold text-white outline-none focus:border-white/40 uppercase"
                  />
                </div>
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => {
                    setPrimaryColor(e.target.value);
                    setSelectedPresetId("custom");
                  }}
                  className="h-8 w-10 bg-transparent cursor-pointer rounded border border-white/20"
                />
              </div>

              {/* Quick Swatches */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {POPULAR_COLORS.map((c) => (
                  <button
                    key={`p-${c}`}
                    type="button"
                    onClick={() => {
                      setPrimaryColor(c);
                      setSelectedPresetId("custom");
                    }}
                    className={`w-5 h-5 rounded-md border transition-transform hover:scale-120 cursor-pointer ${
                      primaryColor.toLowerCase() === c.toLowerCase()
                        ? "border-white ring-2 ring-white/50 scale-110"
                        : "border-white/20"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {/* Secondary Accent Color */}
            <div className="space-y-3 bg-white/5 p-4 rounded-xl border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-white block">
                    Secondary Accent Color
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Gradient trails, badge borders, glow highlights
                  </span>
                </div>
                <div
                  className="w-8 h-8 rounded-lg border-2 border-white shadow-md cursor-pointer relative overflow-hidden"
                  style={{ backgroundColor: secondaryColor }}
                >
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => {
                      setSecondaryColor(e.target.value);
                      setSelectedPresetId("custom");
                    }}
                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-2.5 text-xs font-mono text-slate-400 font-bold">#</span>
                  <input
                    type="text"
                    value={secondaryColor.replace("#", "")}
                    onChange={(e) => {
                      setSecondaryColor(`#${e.target.value}`);
                      setSelectedPresetId("custom");
                    }}
                    placeholder="ec4899"
                    maxLength={6}
                    className="w-full pl-7 pr-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-xs font-mono font-bold text-white outline-none focus:border-white/40 uppercase"
                  />
                </div>
                <input
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => {
                    setSecondaryColor(e.target.value);
                    setSelectedPresetId("custom");
                  }}
                  className="h-8 w-10 bg-transparent cursor-pointer rounded border border-white/20"
                />
              </div>

              {/* Quick Swatches */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {POPULAR_COLORS.map((c) => (
                  <button
                    key={`s-${c}`}
                    type="button"
                    onClick={() => {
                      setSecondaryColor(c);
                      setSelectedPresetId("custom");
                    }}
                    className={`w-5 h-5 rounded-md border transition-transform hover:scale-120 cursor-pointer ${
                      secondaryColor.toLowerCase() === c.toLowerCase()
                        ? "border-white ring-2 ring-white/50 scale-110"
                        : "border-white/20"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Live Theme Swatch Preview */}
          <div className="space-y-3 pt-4 border-t border-white/10">
            <span className="text-xs font-black uppercase tracking-wider text-slate-300 block">
              Live Color Theme Preview
            </span>
            <div
              className="p-6 rounded-2xl border border-white/15 space-y-4 shadow-xl transition-colors"
              style={{
                backgroundColor: backgroundColor || "#090d16",
                backgroundImage: `radial-gradient(circle at 10% 20%, ${primaryColor}20 0%, transparent 40%), radial-gradient(circle at 90% 80%, ${secondaryColor}20 0%, transparent 40%)`,
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-extrabold text-xs shadow-md"
                    style={{ backgroundColor: primaryColor }}
                  >
                    D
                  </div>
                  <span className="font-bold text-white text-sm">Sample Ballot Form</span>
                </div>
                <span
                  className="text-[10px] font-bold px-2.5 py-0.5 rounded-full border shadow-sm"
                  style={{
                    backgroundColor: `${primaryColor}20`,
                    borderColor: `${primaryColor}50`,
                    color: primaryColor,
                  }}
                >
                  CATEGORY 1 / 4
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Active Choice Card Sample */}
                <div
                  className="p-3.5 rounded-xl border-2 transition-all flex items-center justify-between"
                  style={{
                    borderColor: primaryColor,
                    backgroundColor: `${primaryColor}18`,
                    boxShadow: `0 0 15px ${primaryColor}25`,
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs text-white shadow-sm"
                      style={{ backgroundColor: primaryColor }}
                    >
                      A
                    </div>
                    <div>
                      <span className="text-xs font-extrabold text-white block">Selected Choice Option</span>
                      <span className="text-[10px] text-slate-300">Active highlighted selection</span>
                    </div>
                  </div>
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
                    style={{ backgroundColor: primaryColor }}
                  >
                    ✓
                  </div>
                </div>

                {/* Normal Choice Card Sample */}
                <div className="p-3.5 rounded-xl border border-white/15 bg-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center font-bold text-xs text-slate-300">
                      B
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-200 block">Alternative Option</span>
                      <span className="text-[10px] text-slate-400">Click to vote</span>
                    </div>
                  </div>
                  <div className="w-4 h-4 rounded-full border border-white/30" />
                </div>
              </div>

              {/* Sample Progress Bar & Submit Button */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                <div className="w-full sm:w-1/2 space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-slate-300">
                    <span>Progress</span>
                    <span style={{ color: primaryColor }} className="font-bold">
                      75% Completed
                    </span>
                  </div>
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: "75%",
                        background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`,
                      }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                    boxShadow: `0 4px 15px ${primaryColor}40`,
                  }}
                  className="w-full sm:w-auto px-5 py-2 rounded-xl text-white font-bold text-xs shadow-md"
                >
                  Submit Vote
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: THANK YOU POP-UP & CTA BUTTON SETTINGS */}
      {activeTab === "popup" && (
        <div className="glass-card rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-emerald-400" />
                Thank You Pop-up & Call-To-Action (CTA)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Display a celebratory completion modal when voters submit their responses, featuring an editable message and custom CTA button.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 transition-all cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 text-indigo-300" />
                Preview Modal
              </button>
            </div>
          </div>

          {/* Enable/Disable Toggle */}
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
            <div>
              <h4 className="text-sm font-bold text-white">Enable Thank You Pop-up</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Automatically opens a modal dialog after completing voting or final submission.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setThankYouConfig((prev) => ({ ...prev, enabled: !prev.enabled }))
              }
              style={{
                backgroundColor: thankYouConfig.enabled ? primaryColor : "rgba(255, 255, 255, 0.1)",
              }}
              className="w-12 h-6.5 rounded-full p-1 transition-colors duration-200 outline-none shrink-0 cursor-pointer"
            >
              <div
                className={`w-4.5 h-4.5 bg-white rounded-full shadow-md transform transition-transform duration-200 ${
                  thankYouConfig.enabled ? "translate-x-5.5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {thankYouConfig.enabled && (
            <div className="space-y-6 animate-fade-in">
              {/* Headline Title */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
                  Pop-up Headline / Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. 🎉 Thank You For Voting!"
                  value={thankYouConfig.title}
                  onChange={(e) =>
                    setThankYouConfig((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="w-full px-4 py-3 glass-input rounded-xl focus:bg-white/10 text-white font-bold text-base placeholder-slate-500 transition-all outline-none"
                />
              </div>

              {/* Message Body */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
                  Pop-up Message Body / Subtext
                </label>
                <textarea
                  rows={3}
                  placeholder="Explain next steps, event dates, or appreciation message..."
                  value={thankYouConfig.message}
                  onChange={(e) =>
                    setThankYouConfig((prev) => ({ ...prev, message: e.target.value }))
                  }
                  className="w-full px-4 py-3 glass-input rounded-xl focus:bg-white/10 text-sm text-slate-200 placeholder-slate-500 transition-all outline-none resize-none"
                />
              </div>

              {/* CTA Button Settings */}
              <div className="p-5 bg-white/5 rounded-2xl border border-white/10 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <ExternalLink className="h-4 w-4 text-indigo-400" />
                      Pop-up CTA Action Button
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Direct responders to your website, live scoreboards, registration, or social channels.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setThankYouConfig((prev) => ({
                        ...prev,
                        showCtaButton: !prev.showCtaButton,
                      }))
                    }
                    style={{
                      backgroundColor: thankYouConfig.showCtaButton ? primaryColor : "rgba(255, 255, 255, 0.1)",
                    }}
                    className="w-12 h-6.5 rounded-full p-1 transition-colors duration-200 outline-none shrink-0 cursor-pointer"
                  >
                    <div
                      className={`w-4.5 h-4.5 bg-white rounded-full shadow-md transform transition-transform duration-200 ${
                        thankYouConfig.showCtaButton ? "translate-x-5.5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {thankYouConfig.showCtaButton && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        CTA Button Label / Text
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Visit Official Event Website"
                        value={thankYouConfig.ctaText}
                        onChange={(e) =>
                          setThankYouConfig((prev) => ({ ...prev, ctaText: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm font-bold outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        CTA Destination URL (Link)
                      </label>
                      <input
                        type="url"
                        placeholder="https://desireevents.in"
                        value={thankYouConfig.ctaLink}
                        onChange={(e) =>
                          setThankYouConfig((prev) => ({ ...prev, ctaLink: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 glass-input rounded-xl text-sm font-semibold outline-none"
                      />
                    </div>

                    <div className="md:col-span-2 flex items-center justify-between pt-2">
                      <label className="text-xs text-slate-300 font-medium">
                        Open CTA link in a new browser tab
                      </label>
                      <input
                        type="checkbox"
                        checked={thankYouConfig.openInNewTab ?? true}
                        onChange={(e) =>
                          setThankYouConfig((prev) => ({
                            ...prev,
                            openInNewTab: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-indigo-600 bg-slate-900 border-white/20 focus:ring-0 cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: CATEGORIES CONFIGURATION */}
      {activeTab === "categories" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              Categories Configuration ({categories.length})
            </h2>
            <button
              type="button"
              onClick={handleAddCategory}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-white font-bold text-xs border border-white/10 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </button>
          </div>

          {categories.map((category, catIndex) => (
            <div
              key={category.id}
              className="glass-panel rounded-2xl p-6 space-y-4 relative overflow-hidden text-slate-200"
            >
              <div
                className="absolute left-0 top-0 bottom-0 w-1"
                style={{ backgroundColor: primaryColor }}
              />

              {/* Category header */}
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/5">
                <span
                  className="text-xs font-black px-2.5 py-1 rounded-full uppercase tracking-wider border shadow-sm"
                  style={{
                    backgroundColor: `${primaryColor}20`,
                    borderColor: `${primaryColor}40`,
                    color: primaryColor,
                  }}
                >
                  Category {catIndex + 1}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveCategory(catIndex)}
                  className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors cursor-pointer"
                  title="Remove Category"
                >
                  <Trash2 className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Category Title, Type, & Description */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Category/Question Title
                  </label>
                  <input
                    type="text"
                    value={category.title}
                    onChange={(e) => handleCategoryChange(catIndex, "title", e.target.value)}
                    placeholder="e.g. Best 5 star Resort"
                    className="w-full px-3 py-2 glass-input rounded-lg text-sm font-bold outline-none"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Question Type
                  </label>
                  <select
                    value={category.type || "vote"}
                    onChange={(e) => handleCategoryChange(catIndex, "type", e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-sm font-semibold outline-none text-white focus:border-indigo-500"
                  >
                    <option value="vote">Vote / Award (Single Choice)</option>
                    <option value="mcq">MCQ (Multiple Choice Single Answer)</option>
                    <option value="checkbox">Tick box (Multiple Choice Multi Answer)</option>
                    <option value="short">Short Form Answer</option>
                    <option value="long">Long Form Answer</option>
                    <option value="rating">Rating (1 to 5 Stars)</option>
                  </select>
                </div>

                <div className="md:col-span-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Optional Description
                  </label>
                  <input
                    type="text"
                    value={category.description || ""}
                    onChange={(e) => handleCategoryChange(catIndex, "description", e.target.value)}
                    placeholder="Optional context for voters"
                    className="w-full px-3 py-2 glass-input rounded-lg text-sm font-medium outline-none"
                  />
                </div>
              </div>

              {/* Candidates/Choices builder (only for choice-based types) */}
              {(category.type === "vote" || category.type === "mcq" || category.type === "checkbox" || !category.type) ? (
                <div className="space-y-3 pt-3 border-t border-white/5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Choices/Options candidates
                  </label>

                  <div className="space-y-2.5">
                    {category.candidates.map((cand: any, candIndex: number) => (
                      <div key={cand.id} className="flex flex-col sm:flex-row items-center gap-2 bg-white/5 p-2 rounded-xl border border-white/5">
                        <span
                          className="text-xs font-black font-mono w-6 text-center select-none shrink-0 sm:block hidden"
                          style={{ color: primaryColor }}
                        >
                          {String.fromCharCode(65 + candIndex)}
                        </span>
                        
                        <input
                          type="text"
                          value={cand.name}
                          onChange={(e) => handleCandidateChange(catIndex, candIndex, "name", e.target.value)}
                          placeholder="Candidate/Choice name"
                          className="flex-1 w-full px-3 py-1.5 text-sm font-semibold glass-input rounded-lg outline-none"
                        />

                        <input
                          type="text"
                          value={cand.imageUrl || ""}
                          onChange={(e) => handleCandidateChange(catIndex, candIndex, "imageUrl", e.target.value)}
                          placeholder="Image URL (Optional)"
                          className="flex-1 w-full px-2 py-1.5 text-xs glass-input rounded-lg outline-none"
                        />

                        <button
                          type="button"
                          onClick={() => handleRemoveCandidate(catIndex, candIndex)}
                          className="p-1.5 text-slate-400 hover:text-red-400 shrink-0 cursor-pointer"
                          title="Remove Choice"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddCandidate(catIndex)}
                    style={{ color: primaryColor }}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold hover:underline transition-colors py-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add candidate option
                  </button>
                </div>
              ) : (
                <div className="p-4 bg-white/5 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 font-body leading-relaxed">
                  ℹ️ Text/Rating input type selected. Candidate options are not required for freeform text or star ratings.
                </div>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={handleAddCategory}
            className="w-full py-4 rounded-xl border-2 border-dashed border-white/10 hover:border-white/30 bg-white/5 text-slate-400 hover:text-white text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="h-5 w-5" />
            Add Category
          </button>
        </div>
      )}

      {/* Persistent action save footer */}
      <div className="flex items-center justify-end gap-3 pt-6 border-t border-white/10">
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 rounded-full border border-white/10 text-slate-300 hover:bg-white/5 text-sm font-bold transition-all cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSaveForm}
          disabled={saving}
          style={{
            background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
            boxShadow: `0 4px 15px ${primaryColor}40`,
          }}
          className="inline-flex items-center gap-2 px-6 py-2.5 text-white font-bold rounded-full transition-all cursor-pointer hover:opacity-95 disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          Save Configurations
        </button>
      </div>

      {/* LIVE THANK YOU POPUP PREVIEW MODAL */}
      {showPreviewModal && (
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
              onClick={() => setShowPreviewModal(false)}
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
                  href={thankYouConfig.ctaLink || "#"}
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
                onClick={() => setShowPreviewModal(false)}
                className="text-xs text-slate-400 hover:text-slate-200 font-bold transition-colors cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
