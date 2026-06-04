import React, { useEffect, useState } from "react";
import { FormDocument } from "../types";
import { ArrowLeft, Save, Trash2, Plus, Upload, Music, Image as ImageIcon, Sparkles, Check, Info } from "lucide-react";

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

export default function FormCreator({ formId, onBack, onSaveCompleted }: FormCreatorProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [backgroundMusicUrl, setBackgroundMusicUrl] = useState("");
  const [allowChangeAnswers, setAllowChangeAnswers] = useState(true);
  const [categories, setCategories] = useState<any[]>([
    {
      id: "category-1",
      title: "Category 1 title (e.g. Best Speaker)",
      description: "",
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
        })
        .catch((e) => {
          console.error(e);
          alert("Error rehydrating form configuration.");
        })
        .finally(() => setLoading(false));
    }
  }, [formId]);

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
          className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white transition-colors py-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </button>
        <span className="text-xs bg-white/5 font-mono text-indigo-300 font-bold px-3 py-1.5 rounded-lg border border-white/10">
          DESIGN MODE
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white font-display">
            {formId ? "Edit Voting Form" : "Create Voting Form"}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Build responsive multi-category forms with background tracks, ambient backdrops and dynamic voter logic.
          </p>
        </div>
        <button
          onClick={handleSaveForm}
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 text-white font-bold rounded-full transition-all duration-200 shadow-md shadow-indigo-650/20"
        >
          <Save className="h-4 w-4" />
          {saving ? "Storing configurations..." : formId ? "Update form" : "Create form"}
        </button>
      </div>

      {/* Main Builder Form Fields */}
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
              <Music className="h-4 w-4 text-slate-450" />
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
              <Info className="h-3 w-3 text-slate-450 shrink-0" />
              Audio streams softly while responders submit decisions. Supports base64 MP3 uploads.
            </p>

            {backgroundMusicUrl && (
              <div className="flex items-center justify-between p-2 rounded-lg bg-indigo-550/10 border border-indigo-500/20 text-[10px] font-bold text-indigo-300">
                <span className="truncate max-w-[200px]">{backgroundMusicUrl}</span>
                <button
                  type="button"
                  onClick={() => setBackgroundMusicUrl("")}
                  className="text-indigo-400 hover:text-indigo-200 ml-2"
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
            <h4 className="text-sm font-bold text-slate-150">Allow responders to change answers</h4>
            <p className="text-xs text-slate-450 font-body mt-1">
              If enabled, voters can edit and resubmit their choices at any time inside their session.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAllowChangeAnswers(!allowChangeAnswers)}
            className={`w-12 h-6.5 rounded-full p-1 transition-colors duration-200 outline-none shrink-0 ${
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

      {/* Dynamic Question List categories */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-400" />
          Categories Configuration ({categories.length})
        </h2>

        {categories.map((category, catIndex) => (
          <div
            key={category.id}
            className="glass-panel rounded-2xl p-6 space-y-4 relative overflow-hidden text-slate-200"
          >
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500" />

            {/* Category header */}
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/5">
              <span className="text-xs bg-indigo-500/10 text-indigo-300 font-black px-2.5 py-1 rounded-full uppercase tracking-wider border border-indigo-500/20">
                Category {catIndex + 1}
              </span>
              <button
                type="button"
                onClick={() => handleRemoveCategory(catIndex)}
                className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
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
                      <span className="text-xs font-black text-indigo-400 font-mono w-6 text-center select-none shrink-0 sm:block hidden">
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
                        className="p-1.5 text-slate-400 hover:text-red-400 shrink-0"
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
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-indigo-400 hover:text-indigo-305 transition-colors py-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add candidate option
                </button>
              </div>
            ) : (
              <div className="p-4 bg-indigo-950/20 rounded-xl border border-indigo-500/10 text-xs font-semibold text-indigo-300 font-body leading-relaxed">
                ℹ️ Text/Rating input type selected. Choice candidates list is not required or applicable for text entry or stars rating.
              </div>
            )}
          </div>
        ))}

        <button
          type="button"
          onClick={handleAddCategory}
          className="w-full py-4 rounded-xl border-2 border-dashed border-white/10 hover:border-indigo-500/30 bg-white/5 text-slate-400 hover:text-white text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Plus className="h-5 w-5" />
          Add Category
        </button>
      </div>

      {/* Persistent action save */}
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
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 text-white font-bold rounded-full transition-all cursor-pointer"
        >
          <Check className="h-4 w-4" />
          Save Configurations
        </button>
      </div>
    </div>
  );
}
