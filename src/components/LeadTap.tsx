import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Zap, User, Mail, Building2, Briefcase, Clock, Sparkles, Filter, 
  CheckCircle2, RefreshCw, SlidersHorizontal, X, ArrowLeft, 
  ChevronRight, AlertCircle, Send, Check, PhoneCall, HelpCircle, Laptop,
  Camera, Smartphone, Upload, Download
} from "lucide-react";
import { LeadDocument, TemperatureRating } from "../types";
import { getAllLeads, saveLead, deleteLead, clearAllLeads } from "../utils/indexedDb";

// Simulated attendee cards ready for LeadTap badge scans
const SIMULATED_ATTENDEES = [
  { name: "Devin AI", email: "devin@cognition.labs", company: "Cognition Labs", role: "Founding Engineer" },
  { name: "Sarah Connor", email: "sconnor@cyberdyne.sys", company: "Cyberdyne Systems", role: "Security Architect" },
  { name: "Tony Stark", email: "tony@starkindustries.com", company: "Stark Industries", role: "Chief Innovation Officer" },
  { name: "Linus Torvalds", email: "torvalds@linuxfoundation.org", company: "Linux Foundation", role: "Kernel Lead" },
  { name: "Bruce Wayne", email: "bwayne@wayneenterprises.com", company: "Wayne Enterprises", role: "Managing Director" },
  { name: "Sheryl Sandberg", email: "sheryl@leanin.org", company: "Lean In Foundation", role: "Executive Chair" },
  { name: "Hideo Kojima", email: "kojima@kojimaproductions.co.jp", company: "Kojima Productions", role: "Creative Director" },
];

interface LeadTapProps {
  onBack: () => void;
  currentStaffUser: string;
}

export default function LeadTap({ onBack, currentStaffUser }: LeadTapProps) {
  // Navigation / View modes: "staff-capture" vs "manager-dashboard"
  const [activeTab, setActiveTab] = useState<"staff-capture" | "manager-dashboard">("staff-capture");
  
  // Leads & analytics state
  const [leads, setLeads] = useState<LeadDocument[]>([]);
  const [analytics, setAnalytics] = useState({
    totalCount: 0,
    hotCount: 0,
    warmCount: 0,
    coldCount: 0,
  });
  const [loading, setLoading] = useState(false);
  const [crmSyncing, setCrmSyncing] = useState(false);
  const [filterStaff, setFilterStaff] = useState<string>("all");
  const [staffMembers, setStaffMembers] = useState<string[]>([]);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Offline & Sync States
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [syncingOffline, setSyncingOffline] = useState(false);

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => {
      if (!simulateOffline) {
        setIsOffline(false);
      }
    };
    const handleOffline = () => {
      setIsOffline(true);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [simulateOffline]);

  // Handle simulated offline changes
  useEffect(() => {
    if (simulateOffline) {
      setIsOffline(true);
    } else {
      setIsOffline(!navigator.onLine);
    }
  }, [simulateOffline]);

  // Sync offline leads function
  const syncOfflineLeads = async () => {
    if (syncingOffline) return;
    try {
      const allCached = await getAllLeads();
      const pendingLeads = allCached.filter(l => (l as any).offline_pending_sync === true);
      
      if (pendingLeads.length === 0) return;
      
      setSyncingOffline(true);
      setMessage({ text: `Syncing ${pendingLeads.length} offline lead(s) with the cloud database...`, type: "success" });
      
      let successCount = 0;
      
      for (const lead of pendingLeads) {
        try {
          const res = await fetch("/api/leads/capture", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: lead.id,
              name: lead.name,
              email: lead.email,
              company: lead.company,
              role: lead.role,
              scanned_by: lead.scanned_by,
              scanned_at: lead.scanned_at,
              temperature_rating: lead.temperature_rating,
              interaction_notes: lead.interaction_notes,
              assigned_sales_agent: lead.assigned_sales_agent,
            })
          });
          
          if (res.ok) {
            // Update in IndexedDB to mark as synced (remove the offline_pending_sync flag)
            await saveLead({ ...lead, offline_pending_sync: false } as any);
            successCount++;
          }
        } catch (err) {
          console.error(`Failed to sync offline lead ${lead.id} due to network error:`, err);
        }
      }
      
      setSyncingOffline(false);
      if (successCount > 0) {
        setMessage({
          text: `Successfully synchronized ${successCount} offline captured lead(s) to the cloud!`,
          type: "success"
        });
        fetchLeadsAndAnalytics();
      }
    } catch (e: any) {
      setSyncingOffline(false);
      console.error("Offline sync error:", e);
      setMessage({ text: `Sync failed: ${e.message || e}`, type: "error" });
    }
  };

  // Auto-sync when transitioning back online
  useEffect(() => {
    if (!isOffline) {
      syncOfflineLeads();
    }
  }, [isOffline]);

  // Staff Screen Capture State
  const [scanMode, setScanMode] = useState<"nfc" | "camera">("camera");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isAnalyzingFrame, setIsAnalyzingFrame] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [activeLead, setActiveLead] = useState<LeadDocument | null>(null);
  const [isQualifying, setIsQualifying] = useState(false);
  
  // Qualification Modal Form State
  const [tempRating, setTempRating] = useState<TemperatureRating>("HOT");
  const [notes, setNotes] = useState("");
  const [assignedAgent, setAssignedAgent] = useState("");

  // Start / Stop camera stream depending on scanMode and activeTab
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    
    const startCamera = async () => {
      try {
        setCameraError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" }
        });
        activeStream = stream;
        setCameraStream(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err: any) {
        console.error("Camera access error:", err);
        setCameraError(err.message || "Camera access was blocked or is not supported in this iframe environment.");
      }
    };

    if (scanMode === "camera" && activeTab === "staff-capture") {
      startCamera();
    } else {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        setCameraStream(null);
      }
    }

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [scanMode, activeTab]);

  // Secondary lock to ensure the video ref is ALWAYS bound to the cameraStream whenever it changes
  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  // Load leads and metrics from server or local IndexedDB cache
  const fetchLeadsAndAnalytics = async () => {
    try {
      setLoading(true);
      
      // Retrieve cached leads from IndexedDB
      const cachedLeads = await getAllLeads();
      
      // Sort cached leads by scanned_at descending
      const sortedLeads = cachedLeads.sort((a, b) => new Date(b.scanned_at).getTime() - new Date(a.scanned_at).getTime());
      
      // Filter by staff if specified
      const filteredLeads = filterStaff && filterStaff !== "all"
        ? sortedLeads.filter(lead => String(lead.scanned_by).toLowerCase() === String(filterStaff).toLowerCase())
        : sortedLeads;
        
      setLeads(filteredLeads);
      
      // Calculate metrics locally
      const totalCount = filteredLeads.length;
      const hotCount = filteredLeads.filter(lead => lead.temperature_rating === "HOT").length;
      const warmCount = filteredLeads.filter(lead => lead.temperature_rating === "WARM").length;
      const coldCount = filteredLeads.filter(lead => lead.temperature_rating === "COLD").length;
      
      setAnalytics({
        totalCount,
        hotCount,
        warmCount,
        coldCount,
      });
      
      const uniqueStaff: string[] = Array.from(new Set(sortedLeads.map(l => l.scanned_by)));
      setStaffMembers(uniqueStaff);
    } catch (e) {
      console.error("Failed to load LeadTap analytics from IndexedDB:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeadsAndAnalytics();
  }, [filterStaff, activeTab, isOffline]);

  // Process a business card image file
  const processBusinessCardFile = async (file: File) => {
    setIsAnalyzingFrame(true);
    setMessage(null);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        await sendOcrRequest(base64String);
      };
      reader.onerror = () => {
        setMessage({ text: "Failed to read the business card image file.", type: "error" });
        setIsAnalyzingFrame(false);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setMessage({ text: `File processing error: ${err.message || err}`, type: "error" });
      setIsAnalyzingFrame(false);
    }
  };

  // Submit base64 encoded business card to backend OCR or handle offline fallback
  const sendOcrRequest = async (base64Image: string) => {
    try {
      if (isOffline) {
        // Fallback simulation when device is offline
        const attendee = SIMULATED_ATTENDEES[Math.floor(Math.random() * SIMULATED_ATTENDEES.length)];
        const offlineId = "lead_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);
        const offlineLead: LeadDocument = {
          id: offlineId,
          name: attendee.name,
          email: attendee.email,
          company: attendee.company,
          role: attendee.role,
          scanned_by: currentStaffUser || "Rajat",
          scanned_at: new Date().toISOString(),
          crm_sync_status: "pending",
        };
        
        await saveLead(offlineLead);
        setActiveLead(offlineLead);
        setTempRating("HOT");
        setNotes("");
        setAssignedAgent("");
        setIsQualifying(true);
        setMessage({ text: "Device is offline. Saved a simulated scan to local IndexedDB storage.", type: "success" });
        fetchLeadsAndAnalytics();
        return;
      }

      // Online: Run real multimodal vision OCR extraction via Gemini Flash
      const ocrRes = await fetch("/api/leads/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64Image }),
      });

      if (!ocrRes.ok) {
        const errData = await ocrRes.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to extract card details.");
      }

      const extractedInfo = await ocrRes.json();

      // Register the extracted details directly in browser-only local storage (IndexedDB)
      const finalId = "lead_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);
      const leadDoc: LeadDocument = {
        id: finalId,
        name: extractedInfo.name || "Unknown Attendee",
        email: extractedInfo.email || "no-email@example.com",
        company: extractedInfo.company || "Unknown Company",
        role: extractedInfo.role || "Visitor",
        scanned_by: currentStaffUser || "Rajat",
        scanned_at: new Date().toISOString(),
        crm_sync_status: "pending",
      };

      await saveLead(leadDoc);
      setActiveLead(leadDoc);
      setTempRating("HOT");
      setNotes("");
      setAssignedAgent("");
      setIsQualifying(true);
      setMessage({ text: `Successfully extracted card details for ${extractedInfo.name || "Attendee"}!`, type: "success" });
      fetchLeadsAndAnalytics();

    } catch (err: any) {
      console.error("OCR extraction failed:", err);
      setMessage({ 
        text: `OCR Parsing failed: ${err.message || err}. Please try an image with clearer lighting, or enter manually.`, 
        type: "error" 
      });
    } finally {
      setIsAnalyzingFrame(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processBusinessCardFile(file);
    }
  };

  // Real OCR webcam capture frame scan
  const handleCameraScan = async () => {
    if (isAnalyzingFrame || isQualifying) return;
    setIsAnalyzingFrame(true);
    setMessage(null);

    try {
      let base64Image = "";

      // Capture a frame from the live video stream if available
      if (videoRef.current && cameraStream) {
        const video = videoRef.current;
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          base64Image = canvas.toDataURL("image/jpeg", 0.85);
        }
      }

      if (!base64Image) {
        // Fallback if camera stream is inactive or blocked
        setMessage({ text: "Camera stream is inactive or blocked. Please select or drag & drop a business card image file instead.", type: "error" });
        setIsAnalyzingFrame(false);
        return;
      }

      await sendOcrRequest(base64Image);
    } catch (e: any) {
      setMessage({ text: `Camera capture error: ${e.message || e}`, type: "error" });
      setIsAnalyzingFrame(false);
    }
  };

  // Simulate an NFC tap scan
  const handleNfcScan = async () => {
    if (isScanning || isQualifying) return;
    setIsScanning(true);
    setMessage(null);

    // Dynamic delay to simulate physical tap handshakes
    setTimeout(async () => {
      try {
        // Grab a random simulated attendee
        const attendee = SIMULATED_ATTENDEES[Math.floor(Math.random() * SIMULATED_ATTENDEES.length)];
        
        if (isOffline) {
          const offlineId = "lead_off_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);
          const offlineLead: LeadDocument = {
            id: offlineId,
            name: attendee.name,
            email: attendee.email,
            company: attendee.company,
            role: attendee.role,
            scanned_by: currentStaffUser || "Rajat",
            scanned_at: new Date().toISOString(),
            crm_sync_status: "pending",
          };
          
          await saveLead({ ...offlineLead, offline_pending_sync: true } as any);
          setActiveLead(offlineLead);
          setTempRating("HOT");
          setNotes("");
          setAssignedAgent("");
          setIsQualifying(true);
          setMessage({ text: "Device is offline. Saved NFC handshake to local IndexedDB storage.", type: "success" });
          fetchLeadsAndAnalytics();
        } else {
          // POST to register the initial scan capture
          const res = await fetch("/api/leads/capture", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: attendee.name,
              email: attendee.email,
              company: attendee.company,
              role: attendee.role,
              scanned_by: currentStaffUser || "Rajat",
            })
          });

          if (res.ok) {
            const savedLead = await res.json();
            setActiveLead(savedLead);
            
            // Reset qualification form fields to beautiful defaults
            setTempRating("HOT");
            setNotes("");
            setAssignedAgent("");
            setIsQualifying(true);
          } else {
            setMessage({ text: "Failed to process card scan handshake.", type: "error" });
          }
        }
      } catch (e: any) {
        setMessage({ text: `NFC controller offline or network sandbox error: ${e.message || e}`, type: "error" });
      } finally {
        setIsScanning(false);
      }
    }, 1500);
  };

  // Save the Lead Qualification (Temperature, Notes, Sales Agent Assignment)
  const handleSaveQualification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead) return;

    try {
      const updatedLead: LeadDocument = {
        ...activeLead,
        temperature_rating: tempRating,
        interaction_notes: notes,
        assigned_sales_agent: assignedAgent || "Alexander (VP Sales)",
      };
      
      // Save the qualified lead strictly to IndexedDB
      await saveLead(updatedLead);
      
      setMessage({ text: `Success! Qualified ${activeLead.name} as ${tempRating}.`, type: "success" });
      setIsQualifying(false);
      setActiveLead(null);
      fetchLeadsAndAnalytics();
    } catch (err: any) {
      setMessage({ text: `Failed to save qualification locally: ${err.message || err}`, type: "error" });
    }
  };

  // Export leads as CSV to browser
  const handleExportCSV = () => {
    if (leads.length === 0) {
      setMessage({ text: "No leads available to export.", type: "error" });
      return;
    }

    try {
      // Define CSV headers
      const headers = [
        "Lead ID",
        "Name",
        "Email",
        "Company",
        "Role",
        "Scanned By",
        "Scanned At",
        "Temperature Rating",
        "Interaction Notes",
        "Assigned Sales Agent"
      ];

      // Format rows
      const csvRows = [
        headers.join(","), // Headers line
        ...leads.map(lead => {
          return [
            lead.id,
            `"${(lead.name || "").replace(/"/g, '""')}"`,
            `"${(lead.email || "").replace(/"/g, '""')}"`,
            `"${(lead.company || "").replace(/"/g, '""')}"`,
            `"${(lead.role || "").replace(/"/g, '""')}"`,
            `"${(lead.scanned_by || "").replace(/"/g, '""')}"`,
            lead.scanned_at,
            lead.temperature_rating || "UNRATED",
            `"${(lead.interaction_notes || "").replace(/"/g, '""')}"`,
            `"${(lead.assigned_sales_agent || "").replace(/"/g, '""')}"`
          ].join(",");
        })
      ];

      // Create blob and download trigger
      const csvContent = "\uFEFF" + csvRows.join("\n"); // prepending BOM for proper Excel encoding
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `LeadTap_Export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setMessage({ text: "Successfully exported all current leads to CSV format!", type: "success" });
    } catch (err: any) {
      console.error("CSV Export failed:", err);
      setMessage({ text: `Failed to export CSV: ${err.message || err}`, type: "error" });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in font-sans">
      
      {/* Title & Navigation Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-8 border-b border-white/10 gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2.5 rounded-full hover:bg-white/10 border border-white/5 text-slate-400 hover:text-white transition-all"
            title="Back to Admin Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-gradient-to-br from-rose-500 to-indigo-600 text-white rounded-lg inline-flex shadow-lg shadow-rose-500/10">
                <Zap className="h-5 w-5 animate-pulse" />
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-white font-display">
                LeadTap
              </h1>
            </div>
            <p className="mt-1 text-slate-400 font-body text-xs">
              Physical attendee badge scanner, qualification grid, and instant CRM integration.
            </p>
          </div>
        </div>

        {/* Dynamic Navigation Tabs */}
        <div className="flex bg-slate-900/60 p-1 rounded-xl border border-white/10 self-start md:self-center">
          <button
            onClick={() => { setActiveTab("staff-capture"); setMessage(null); }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "staff-capture" 
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-650/10" 
                : "text-slate-400 hover:text-slate-250"
            }`}
          >
            <Laptop className="h-3.5 w-3.5" />
            Booth Staff Capture
          </button>
          <button
            onClick={() => { setActiveTab("manager-dashboard"); setMessage(null); }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "manager-dashboard" 
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-650/10" 
                : "text-slate-400 hover:text-slate-250"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Central Manager View
          </button>
        </div>
      </div>

      {/* Secure Browser Storage Indicator Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 mb-6 rounded-2xl border bg-slate-900/40 border-white/5 text-slate-300">
        <div className="flex items-center gap-3">
          <div className="relative flex h-3 w-3 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-emerald-400"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </div>
          <div>
            <span className="text-xs font-bold text-white flex items-center gap-1">
              Secure Browser Database Active (IndexedDB)
            </span>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Scanned leads are persisted on this browser only and will NOT be deleted after refreshing. Export to CSV is available in Central Manager.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-450 bg-slate-950/40 px-3 py-1.5 rounded-xl border border-white/5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          GEMINI OCR SERVICE: {isOffline ? "OFFLINE (SIMULATION MODE)" : "ONLINE (READY)"}
        </div>
      </div>

      {/* Notifications / Feedback messages */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-4 rounded-xl mb-6 flex items-start gap-3 border ${
              message.type === "success" 
                ? "bg-emerald-950/40 border-emerald-550/20 text-emerald-350" 
                : "bg-rose-950/40 border-rose-550/20 text-rose-350"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 text-sm font-medium">{message.text}</div>
            <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-white transition-colors">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BLOCK 3: FRONTEND UI - STAFF CAPTURE SCREEN */}
      {activeTab === "staff-capture" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Main Tap controller column */}
          <div className="lg:col-span-7 space-y-6">
            
            <div className="glass-panel border border-white/10 rounded-2xl p-6 relative overflow-hidden flex flex-col min-h-[380px] bg-slate-950 animate-fade-in">
              
              {/* Hidden File Input for manual selection */}
              <input 
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
                id="business-card-file-input"
              />

              {/* Viewfinder block - Supports drag-and-drop & click-to-upload */}
              <div 
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onDrop={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    await processBusinessCardFile(file);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className="relative flex-1 w-full rounded-xl overflow-hidden border border-white/10 bg-slate-900 flex flex-col items-center justify-center min-h-[260px] cursor-pointer hover:border-rose-500/30 hover:bg-slate-900/80 transition-all duration-200 group"
                title="Click to upload card photo or drag and drop image here"
              >
                {/* Laser Sweeper animation */}
                {isAnalyzingFrame && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-rose-500 to-transparent z-20 animate-bounce" style={{ animationDuration: '2s' }} />
                )}

                 <video
                   ref={videoRef}
                   autoPlay
                   playsInline
                   muted
                   className={`absolute inset-0 w-full h-full object-cover z-0 ${cameraStream ? "block" : "hidden"}`}
                 />
                 
                 {!cameraStream ? (
                   <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-10 bg-gradient-to-b from-rose-950/10 to-slate-950/40">
                     <Upload className="h-10 w-10 text-rose-500 mb-3 animate-pulse group-hover:scale-110 transition-transform" />
                     <p className="text-sm font-bold text-slate-200 group-hover:text-rose-455 transition-colors">Drag & Drop or Click to Upload Card</p>
                     <p className="text-[11px] text-slate-400 mt-2 max-w-xs leading-relaxed">
                       {cameraError ? `${cameraError}.` : "Webcam is inactive."} Drop a business card image here or click to select file.
                     </p>
                     
                     {/* Manual permission request button */}
                     <button
                       type="button"
                       onClick={async (e) => {
                         e.stopPropagation(); // Stop clicking card upload
                         try {
                           setCameraError(null);
                           const stream = await navigator.mediaDevices.getUserMedia({
                             video: { facingMode: "environment" }
                           });
                           setCameraStream(stream);
                           if (videoRef.current) {
                             videoRef.current.srcObject = stream;
                           }
                         } catch (err: any) {
                           console.error("Camera access error:", err);
                           setCameraError(err.message || "Camera permission was denied.");
                         }
                       }}
                       className="mt-4 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-550 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg active:scale-97 cursor-pointer z-20"
                     >
                       Grant Camera Permission
                     </button>
                   </div>
                 ) : (
                   <div className="absolute bottom-3 left-3 right-3 bg-slate-950/80 backdrop-blur-xs py-1.5 px-2.5 rounded-lg text-center z-10 text-[10px] text-slate-400 border border-white/5 group-hover:text-white transition-colors">
                     Drag & drop image file here or click to upload alternative card photo
                   </div>
                 )}

                {/* Viewfinder corner targets */}
                <div className="absolute inset-6 border border-white/10 rounded-lg pointer-events-none z-10 flex items-center justify-center">
                  <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-rose-500/40 group-hover:border-rose-500 transition-colors" />
                  <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-rose-500/40 group-hover:border-rose-500 transition-colors" />
                  <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-rose-500/40 group-hover:border-rose-500 transition-colors" />
                  <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-rose-500/40 group-hover:border-rose-500 transition-colors" />
                  
                  {/* Centered target */}
                  <div className="w-4 h-4 border border-dashed border-rose-500/20 rounded-full animate-ping" />
                </div>

                {/* Analyzer HUD overlay */}
                {isAnalyzingFrame && (
                  <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center z-35 space-y-4">
                    <RefreshCw className="h-8 w-8 text-rose-500 animate-spin" />
                    <div className="text-center">
                      <span className="text-[10px] font-mono text-rose-450 uppercase tracking-widest block font-black">AI OCR active</span>
                      <span className="text-white font-bold text-xs mt-1 block px-4">Gemini extracting contact details...</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Camera control buttons */}
              <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div className="text-left">
                  <span className="text-[10px] text-slate-500 font-mono block">SCAN SOURCE MODE</span>
                  <span className="text-slate-350 font-bold text-xs">Visual OCR (Gemini 3.5 Flash)</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 items-stretch">
                  {/* Upload button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isAnalyzingFrame || isQualifying}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all bg-slate-900 border border-white/10 hover:border-white/20 text-slate-200 hover:text-white cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Photo
                  </button>

                  {/* Camera Capture button (only shown when stream is active) */}
                  {cameraStream && (
                    <button
                      type="button"
                      onClick={handleCameraScan}
                      disabled={isAnalyzingFrame || isQualifying}
                      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider font-extrabold transition-all duration-300 shadow-md cursor-pointer ${
                        isAnalyzingFrame || isQualifying
                          ? "bg-slate-900 border border-white/5 text-slate-500 cursor-not-allowed"
                          : "bg-rose-600 hover:bg-rose-500 hover:shadow-rose-600/25 text-white active:scale-97"
                      }`}
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Capture Frame
                    </button>
                  )}
                </div>
              </div>

              {/* Status Indicator Footer */}
              <div className="absolute bottom-3 left-6 right-6 flex items-center justify-between text-[9px] text-slate-650 font-mono pt-2 border-t border-white/5">
                <span className="flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${cameraStream ? "bg-emerald-500 animate-pulse" : "bg-blue-500 animate-pulse"}`} />
                  {cameraStream ? "LIVE WEBCAM STREAM ACTIVE" : "GEMINI FILE SYSTEM INTERFACES READY"}
                </span>
                <span>ENGINE: GEMINI MULTIMODAL</span>
              </div>
            </div>

          </div>

          {/* Quick Stats sidebar column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="glass-panel border border-white/10 rounded-2xl p-6">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono mb-4 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                Staff Session Info
              </h4>
              <div className="bg-white/5 rounded-xl p-4 space-y-3.5">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-slate-400">Staff Account:</span>
                  <span className="text-indigo-300 font-bold">{currentStaffUser}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-slate-400">Assigned Booth:</span>
                  <span className="text-white">Central Exhibition Hall</span>
                </div>
                <div className="flex justify-between items-center text-xs font-mono border-t border-white/5 pt-3.5">
                  <span className="text-slate-400">Total Scanned today:</span>
                  <span className="text-emerald-400 font-bold font-sans">
                    {leads.filter(l => l.scanned_by === currentStaffUser).length} Leads
                  </span>
                </div>
              </div>
            </div>

            <div className="glass-panel border border-white/10 rounded-2xl p-6">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4 text-indigo-400" />
                Your Recent Scans
              </h4>
              
              <div className="space-y-3 max-h-[190px] overflow-y-auto pr-1">
                {leads.filter(l => l.scanned_by === currentStaffUser).slice(0, 3).map((lead) => (
                  <div key={lead.id} className="p-3 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between text-xs hover:bg-white/10 transition-colors">
                    <div>
                      <span className="font-bold text-white block">{lead.name}</span>
                      <span className="text-[10px] text-slate-400 block">{lead.company}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide ${
                      lead.temperature_rating === "HOT" 
                        ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                        : lead.temperature_rating === "WARM"
                        ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        : "bg-sky-500/10 text-sky-400 border border-sky-500/20"
                    }`}>
                      {lead.temperature_rating || "PENDING"}
                    </span>
                  </div>
                ))}

                {leads.filter(l => l.scanned_by === currentStaffUser).length === 0 && (
                  <div className="text-center py-6 text-slate-500 text-xs">
                    No badges scanned yet in this session.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* POST-CAPTURE MODAL OVERLAY */}
          <AnimatePresence>
            {isQualifying && activeLead && (
              <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 15 }}
                  className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-rose-500 via-amber-500 to-indigo-500" />
                  
                  {/* Modal Header */}
                  <div className="p-6 pb-4 border-b border-white/5 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-black block">✓ Badge Handshake success</span>
                      <h4 className="text-xl font-extrabold text-white font-display tracking-tight mt-0.5">Qualify & Save Lead</h4>
                    </div>
                    <button 
                      onClick={() => { setIsQualifying(false); setActiveLead(null); }}
                      className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                  </div>

                  {/* Modal Body / Lead Info Panel */}
                  <form onSubmit={handleSaveQualification}>
                    <div className="p-6 space-y-6">
                      
                      {/* Attendee Card */}
                      <div className="bg-white/5 border border-white/5 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="flex items-center gap-2.5">
                          <User className="h-4 w-4 text-indigo-400 shrink-0" />
                          <div>
                            <span className="text-[10px] text-slate-400 block font-mono">Full Name</span>
                            <span className="font-bold text-white text-sm">{activeLead.name}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Mail className="h-4 w-4 text-indigo-400 shrink-0" />
                          <div>
                            <span className="text-[10px] text-slate-400 block font-mono">Email Address</span>
                            <span className="font-bold text-white text-sm line-clamp-1">{activeLead.email}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Building2 className="h-4 w-4 text-indigo-400 shrink-0" />
                          <div>
                            <span className="text-[10px] text-slate-400 block font-mono">Company</span>
                            <span className="font-bold text-white text-sm">{activeLead.company}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Briefcase className="h-4 w-4 text-indigo-400 shrink-0" />
                          <div>
                            <span className="text-[10px] text-slate-400 block font-mono">Role/Position</span>
                            <span className="font-bold text-white text-sm">{activeLead.role}</span>
                          </div>
                        </div>
                      </div>

                      {/* Temperature Rating buttons */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-300 uppercase tracking-wide font-mono block">
                          Lead Temperature Rating
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                          <button
                            type="button"
                            onClick={() => setTempRating("HOT")}
                            className={`py-3.5 rounded-xl border text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex flex-col items-center justify-center gap-1 ${
                              tempRating === "HOT"
                                ? "bg-rose-500/10 border-rose-500 text-rose-400 shadow-md shadow-rose-550/5 ring-1 ring-rose-500"
                                : "bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                            }`}
                          >
                            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                            Hot
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => setTempRating("WARM")}
                            className={`py-3.5 rounded-xl border text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex flex-col items-center justify-center gap-1 ${
                              tempRating === "WARM"
                                ? "bg-amber-500/10 border-amber-500 text-amber-400 shadow-md shadow-amber-550/5 ring-1 ring-amber-500"
                                : "bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                            }`}
                          >
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            Warm
                          </button>

                          <button
                            type="button"
                            onClick={() => setTempRating("COLD")}
                            className={`py-3.5 rounded-xl border text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex flex-col items-center justify-center gap-1 ${
                              tempRating === "COLD"
                                ? "bg-sky-500/10 border-sky-500 text-sky-400 shadow-md shadow-sky-550/5 ring-1 ring-sky-500"
                                : "bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                            }`}
                          >
                            <span className="h-2 w-2 rounded-full bg-sky-500" />
                            Cold
                          </button>
                        </div>
                      </div>

                      {/* Interaction Notes */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-300 uppercase tracking-wide font-mono flex items-center justify-between">
                          <span>Interaction Notes</span>
                          <span className="text-[10px] text-slate-400 lowercase">max 300 characters</span>
                        </label>
                        <textarea
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          maxLength={300}
                          rows={3}
                          required
                          placeholder={
                            tempRating === "HOT"
                              ? "E.g. Wants a price quote sent by end-of-day. Schedule demo call."
                              : tempRating === "WARM"
                              ? "E.g. Met briefly. Shared travel awards brochure, standard follow-up next week."
                              : "E.g. General check-in, just browsing. Add to marketing newsletter pipeline."
                          }
                          className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-550 focus:ring-1 focus:ring-indigo-550 placeholder-slate-600 transition-colors"
                        />
                      </div>

                      {/* Sales agent assignment */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-300 uppercase tracking-wide font-mono block">
                          Assign Sales Representative
                        </label>
                        <select
                          value={assignedAgent}
                          onChange={(e) => setAssignedAgent(e.target.value)}
                          className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-550 focus:ring-1 focus:ring-indigo-550 transition-colors"
                        >
                          <option value="">Auto-Assign agent based on temperature rating</option>
                          <option value="Alexander (VP Sales)">Alexander (VP Sales)</option>
                          <option value="Sarah (Enterprise Representative)">Sarah (Enterprise Representative)</option>
                          <option value="Marcus (Senior Account Executive)">Marcus (Senior Account Executive)</option>
                          <option value="Elena (Customer Success Specialist)">Elena (Customer Success Specialist)</option>
                          <option value="AutoBot (Lead Nurturing Coordinator)">AutoBot (Lead Nurturing Coordinator)</option>
                        </select>
                      </div>

                    </div>

                    {/* Modal Footer */}
                    <div className="p-6 bg-white/5 border-t border-white/5 flex items-center justify-end gap-3.5">
                      <button
                        type="button"
                        onClick={() => { setIsQualifying(false); setActiveLead(null); }}
                        className="px-5 py-2.5 rounded-xl border border-white/5 text-slate-300 text-xs font-bold hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-indigo-650/10"
                      >
                        <Send className="h-3 w-3" />
                        Save & Qualify Lead
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

        </div>
      )}

      {/* BLOCK 4: CENTRAL MANAGER DASHBOARD */}
      {activeTab === "manager-dashboard" && (
        <div className="space-y-8">
          
          {/* High-Level Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="glass-panel border border-white/10 rounded-2xl p-5 relative overflow-hidden bg-gradient-to-br from-indigo-950/20 to-slate-950/40">
              <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-5">
                <Zap className="h-24 w-24 text-white" />
              </div>
              <span className="text-[10px] text-slate-450 uppercase tracking-widest font-black font-mono block">Total Leads Captured</span>
              <span className="text-4xl font-extrabold text-white font-mono mt-2 block">{analytics.totalCount}</span>
              <span className="text-[10px] text-slate-400 mt-1 block">Accumulated badge scans</span>
            </div>

            <div className="glass-panel border border-white/10 rounded-2xl p-5 relative overflow-hidden bg-gradient-to-br from-rose-950/10 to-slate-950/40">
              <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-5">
                <Check className="h-24 w-24 text-white" />
              </div>
              <span className="text-[10px] text-rose-400 uppercase tracking-widest font-black font-mono block">🔥 Hot Leads</span>
              <span className="text-4xl font-extrabold text-rose-450 font-mono mt-2 block">{analytics.hotCount}</span>
              <span className="text-[10px] text-slate-400 mt-1 block">Immediate follow-ups requested</span>
            </div>

            <div className="glass-panel border border-white/10 rounded-2xl p-5 relative overflow-hidden bg-gradient-to-br from-amber-950/10 to-slate-950/40">
              <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-5">
                <RefreshCw className="h-24 w-24 text-white" />
              </div>
              <span className="text-[10px] text-amber-400 uppercase tracking-widest font-black font-mono block">☀️ Warm Leads</span>
              <span className="text-4xl font-extrabold text-amber-450 font-mono mt-2 block">{analytics.warmCount}</span>
              <span className="text-[10px] text-slate-400 mt-1 block">Expressed solid evaluation interest</span>
            </div>

            <div className="glass-panel border border-white/10 rounded-2xl p-5 relative overflow-hidden bg-gradient-to-br from-sky-950/10 to-slate-950/40">
              <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-5">
                <User className="h-24 w-24 text-white" />
              </div>
              <span className="text-[10px] text-sky-400 uppercase tracking-widest font-black font-mono block">❄️ Cold Leads</span>
              <span className="text-4xl font-extrabold text-sky-450 font-mono mt-2 block">{analytics.coldCount}</span>
              <span className="text-[10px] text-slate-400 mt-1 block">General check-in & event browsing</span>
            </div>
          </div>

          {/* Table Controls (Dropdown & Export button) */}
          <div className="glass-panel border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            
            {/* Filter by Staff */}
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/5 border border-white/5 rounded-xl text-indigo-400 shrink-0">
                <Filter className="h-4 w-4" />
              </div>
              <div>
                <span className="text-[10px] text-slate-450 uppercase font-black font-mono block mb-1">Filter Leads Scanned By</span>
                <select
                  value={filterStaff}
                  onChange={(e) => setFilterStaff(e.target.value)}
                  className="bg-slate-950 border border-white/10 rounded-xl px-4 py-2 text-slate-250 text-xs font-bold focus:outline-none focus:border-indigo-500/55 transition-colors"
                >
                  <option value="all">All Booth Staff Members ({staffMembers.length})</option>
                  <option value={currentStaffUser}>{currentStaffUser} (You)</option>
                  {staffMembers.filter(m => m !== currentStaffUser).map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Export Leads (CSV) Button */}
            <button
              onClick={handleExportCSV}
              disabled={leads.length === 0}
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs uppercase tracking-wider font-extrabold transition-all duration-300 shadow shadow-rose-650/10 cursor-pointer ${
                leads.length === 0
                  ? "bg-slate-900 border border-white/5 text-slate-500 cursor-not-allowed"
                  : "bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 hover:shadow-rose-600/20 text-white active:scale-97 hover:-translate-y-0.5"
              }`}
            >
              <Download className="h-4 w-4" />
              Export Leads (CSV)
            </button>
          </div>

          {/* Active Leads Data Table */}
          <div className="glass-panel border border-white/10 rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center justify-between flex-wrap gap-4">
              <h3 className="font-bold text-white text-base">Active Lead Records Table</h3>
              <span className="text-[10px] font-mono text-slate-400">Showing {leads.length} leads in database</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/5 bg-white/2 text-slate-400 font-mono uppercase tracking-wider text-[10px] font-bold">
                    <th className="p-4 pl-6">Contact Info</th>
                    <th className="p-4">Company & Role</th>
                    <th className="p-4">Scanned By</th>
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">Rating</th>
                    <th className="p-4">Assigned Agent</th>
                    <th className="p-4 pr-6">CRM Sync</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-white/2 transition-colors">
                      {/* Name & Email */}
                      <td className="p-4 pl-6 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white block text-sm">{lead.name}</span>
                          {(lead as any).offline_pending_sync && (
                            <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] px-1.5 py-0.5 rounded font-black font-mono uppercase tracking-wider animate-pulse flex items-center gap-1">
                              Offline Cache
                            </span>
                          )}
                        </div>
                        <span className="text-slate-400 font-mono text-[10px] block">{lead.email}</span>
                      </td>
                      
                      {/* Company & Role */}
                      <td className="p-4 space-y-0.5">
                        <span className="font-semibold text-slate-250 block">{lead.company}</span>
                        <span className="text-slate-450 block">{lead.role}</span>
                      </td>

                      {/* Scanned By */}
                      <td className="p-4 font-mono text-slate-350">{lead.scanned_by}</td>

                      {/* Scan Timestamp */}
                      <td className="p-4 text-slate-400 font-mono">
                        {new Date(lead.scanned_at).toLocaleDateString()} <br />
                        <span className="text-[10px] text-slate-500">
                          {new Date(lead.scanned_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>

                      {/* Temperature Rating */}
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide inline-flex ${
                          lead.temperature_rating === "HOT"
                            ? "bg-rose-500/10 text-rose-450 border border-rose-500/20"
                            : lead.temperature_rating === "WARM"
                            ? "bg-amber-500/10 text-amber-455 border border-amber-500/20"
                            : lead.temperature_rating === "COLD"
                            ? "bg-sky-500/10 text-sky-450 border border-sky-500/20"
                            : "bg-slate-800 text-slate-400"
                        }`}>
                          {lead.temperature_rating || "UNRATED"}
                        </span>
                      </td>

                      {/* Assigned Representative */}
                      <td className="p-4 font-bold text-indigo-300">
                        {lead.assigned_sales_agent || "Unassigned"}
                      </td>

                      {/* CRM Status */}
                      <td className="p-4 pr-6">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold ${
                          lead.crm_sync_status === "synced"
                            ? "text-emerald-450"
                            : lead.crm_sync_status === "failed"
                            ? "text-rose-450"
                            : "text-amber-450 animate-pulse"
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${
                            lead.crm_sync_status === "synced"
                              ? "bg-emerald-500"
                              : lead.crm_sync_status === "failed"
                              ? "bg-rose-500"
                              : "bg-amber-500 animate-pulse"
                          }`} />
                          {lead.crm_sync_status === "synced" ? "Synced" : lead.crm_sync_status === "failed" ? "Failed" : "Pending"}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {leads.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center p-12 text-slate-500 text-xs">
                        <HelpCircle className="h-10 w-10 text-slate-650 mx-auto mb-3" />
                        No lead records currently match your active filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
