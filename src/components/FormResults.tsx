import React, { useEffect, useState } from "react";
import { FormDocument, ResponseDocument } from "../types";
import { ArrowLeft, Download, RefreshCw, BarChart2, Users, PieChart as PieIcon, Award, FileSpreadsheet, CheckCircle2 } from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from "recharts";

interface FormResultsProps {
  formId: string;
  onBack: () => void;
}

const COLORS = ["#4F46E5", "#38BDF8", "#34D399", "#FB7185", "#FBBF24"];

export default function FormResults({ formId, onBack }: FormResultsProps) {
  const [form, setForm] = useState<FormDocument | null>(null);
  const [responses, setResponses] = useState<ResponseDocument[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchResults = async () => {
    try {
      setLoading(true);
      const [formRes, respRes] = await Promise.all([
        fetch(`/api/forms/${formId}`),
        fetch(`/api/responses/${formId}`),
      ]);

      if (formRes.ok) {
        setForm(await formRes.json());
      }
      if (respRes.ok) {
        setResponses(await respRes.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, [formId]);

  // Export results matrix to CSV file
  const handleExportCSV = () => {
    if (!form || responses.length === 0) {
      alert("No voter submissions available to export.");
      return;
    }

    // Build headers: Responder Name, Responder Email, Submitted Date, Then all categories
    const categoriesHeaders = form.categories.map(c => `"${c.title.replace(/"/g, '""')}"`);
    const csvHeaders = ["\"Responder Name\"", "\"Responder Email\"", "\"Submitted Date\"", ...categoriesHeaders];

    const csvRows = [csvHeaders.join(",")];

    responses.forEach(r => {
      const rowData = [
        `"${r.responderName.replace(/"/g, '""')}"`,
        `"${r.responderEmail.replace(/"/g, '""')}"`,
        `"${new Date(r.updatedAt).toLocaleString()}"`
      ];

      // Add choice names for each category
      form.categories.forEach(cat => {
        const valueId = r.completedAnswers?.[cat.id] || "";
        const type = cat.type || "vote";

        if (type === "short" || type === "long" || type === "rating") {
          rowData.push(`"${valueId.replace(/"/g, '""')}"`);
        } else if (type === "checkbox") {
          const ids = valueId.split(",");
          const names = ids.map(id => cat.candidates?.find((cand: any) => cand.id === id)?.name || id);
          rowData.push(`"${names.join(", ").replace(/"/g, '""')}"`);
        } else {
          const candidate = cat.candidates.find(cand => cand.id === valueId);
          const choiceName = candidate ? candidate.name : "Unvoted";
          rowData.push(`"${choiceName.replace(/"/g, '""')}"`);
        }
      });

      csvRows.push(rowData.join(","));
    });

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${form.title.replace(/\s+/g, "_")}_Results.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24">
        <div className="h-10 w-10 border-4 border-indigo-500 border-t-white animate-spin rounded-full mb-4" />
        <p className="text-slate-300 font-bold font-display">Computing vote metrics analytics...</p>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-slate-400 font-bold font-display">
        Target form has been deleted or is unavailable.
      </div>
    );
  }

  // --- ANALYTICAL CALCULATIONS ---
  const totalResponders = responses.length;
  const numCategories = form.categories?.length || 0;

  // Calculate completion matrix
  // Fully completed = voted in all categories
  // Partially completed = voted in some categories
  // Not started = defined locally or empty
  let fullyCompleted = 0;
  let partiallyCompleted = 0;

  responses.forEach(r => {
    const answeredCount = Object.keys(r.completedAnswers || {}).length;
    if (answeredCount === numCategories) {
      fullyCompleted++;
    } else if (answeredCount > 0) {
      partiallyCompleted++;
    }
  });

  // Calculate total votes across all options
  let totalVotesCount = 0;
  responses.forEach(r => {
    totalVotesCount += Object.keys(r.completedAnswers || {}).length;
  });

  // Donut completion data
  const completionData = [
    { name: "Fully completed", value: fullyCompleted, color: "#10B981" },
    { name: "Partially completed", value: partiallyCompleted, color: "#F59E0B" },
    { name: "Not started", value: totalResponders === 0 ? 1 : 0, color: "#64748B" }
  ].filter(d => d.value > 0 || (totalResponders === 0 && d.name === "Not started"));

  // Bar Graph category participation: how many votes did each category receive?
  const participationData = form.categories.map(cat => {
    const votes = responses.filter(r => r.completedAnswers?.[cat.id]).length;
    return {
      name: cat.title.length > 25 ? cat.title.substring(0, 25) + "..." : cat.title,
      "Voters Voted": votes
    };
  });

  // Calculate specific candidate tallies for each category
  const renderCategoryCharts = () => {
    return form.categories.map((cat) => {
      const type = cat.type || "vote";
      const totalCategoryVotes = responses.filter(r => r.completedAnswers?.[cat.id]).length;

      if (type === "short" || type === "long") {
        const textResponses = responses.map((r) => ({
          responderName: r.responderName,
          responderEmail: r.responderEmail,
          answer: r.completedAnswers?.[cat.id] || ""
        })).filter((item) => item.answer.trim() !== "");

        return (
          <div key={cat.id} className="glass-card p-6 rounded-2xl hover:glass-card-hover space-y-4 col-span-1 md:col-span-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white text-base">
                {cat.title} <span className="text-[10px] bg-indigo-500/10 text-indigo-300 font-mono font-bold px-2 py-0.5 rounded ml-2 border border-indigo-500/20 capitalize font-mono">Feedback</span>
              </h4>
              <span className="text-xs bg-white/5 font-mono text-slate-300 font-bold px-2 py-1 rounded border border-white/5">
                {textResponses.length} response{textResponses.length === 1 ? "" : "s"}
              </span>
            </div>
            {cat.description && (
              <p className="text-xs text-slate-400 font-body">{cat.description}</p>
            )}

            <div className="max-h-60 overflow-y-auto space-y-2 pt-2 pr-1">
              {textResponses.length === 0 ? (
                <div className="h-28 flex items-center justify-center bg-white/5 rounded-xl border border-dashed border-white/10 text-xs text-slate-400 font-body text-center p-6">
                  No text response has been submitted yet.
                </div>
              ) : (
                textResponses.map((tr, index) => (
                  <div key={index} className="bg-white/5 border border-white/5 p-3 rounded-xl space-y-1">
                    <div className="flex justify-between items-center text-[10px] font-mono text-indigo-300">
                      <span className="font-bold">{tr.responderName}</span>
                      <span>{tr.responderEmail}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-200 leading-relaxed break-words whitespace-pre-wrap">{tr.answer}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      }

      if (type === "rating") {
        const ratingValues = responses.map((r) => {
          const v = r.completedAnswers?.[cat.id];
          return v ? parseInt(v) : null;
        }).filter(v => v !== null) as number[];
        
        const avgRating = ratingValues.length > 0 
          ? (ratingValues.reduce((sum, v) => sum + v, 0) / ratingValues.length).toFixed(1) 
          : "0.0";
        
        const distroDataset = [1, 2, 3, 4, 5].map((stars) => {
          const count = ratingValues.filter((v) => v === stars).length;
          return {
            name: `${stars} Star${stars > 1 ? 's' : ''}`,
            "Count": count
          };
        });

        return (
          <div key={cat.id} className="glass-card p-6 rounded-2xl hover:glass-card-hover space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white text-base">
                {cat.title} <span className="text-[10px] bg-amber-500/10 text-amber-300 font-mono font-bold px-2 py-0.5 rounded ml-2 border border-amber-500/20">Rating</span>
              </h4>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-amber-500/25 text-amber-300 font-black px-2 py-1 rounded border border-amber-500/35">
                  Avg: {avgRating} ★
                </span>
                <span className="text-xs bg-white/5 font-mono text-slate-300 font-bold px-2 py-1 rounded border border-white/5">
                  {ratingValues.length} feedback{ratingValues.length === 1 ? "" : "s"}
                </span>
              </div>
            </div>
            {cat.description && (
              <p className="text-xs text-slate-400 font-body">{cat.description}</p>
            )}

            <div className="h-60 w-full pt-2">
              {ratingValues.length === 0 ? (
                <div className="h-full flex items-center justify-center bg-white/5 rounded-xl border border-dashed border-white/10 text-xs text-slate-400 font-body text-center p-6">
                  No ratings cast for this question yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distroDataset} margin={{ left: 10, right: 10, top: 10, bottom: 10 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} stroke="rgba(255, 255, 255, 0.1)" tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: "#94a3b8" }} stroke="rgba(255, 255, 255, 0.1)" tickLine={false} />
                    <Tooltip cursor={{ fill: "rgba(255, 255, 255, 0.05)" }} wrapperStyle={{ fontSize: 12, fontFamily: "Figtree", color: "#000" }} />
                    <Bar dataKey="Count" fill="#F59E0B" radius={[4, 4, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        );
      }

      // Default Single-choice or Multi-choice (MCQ / Checkbox / Vote)
      const dataset = (cat.candidates || []).map((cand) => {
        let votes = 0;
        if (type === "checkbox") {
          votes = responses.filter((r) => {
            const ans = r.completedAnswers?.[cat.id];
            if (!ans) return false;
            return ans.split(",").includes(cand.id);
          }).length;
        } else {
          votes = responses.filter((r) => r.completedAnswers?.[cat.id] === cand.id).length;
        }
        return {
          name: cand.name,
          "Votes Tally": votes
        };
      });

      return (
        <div key={cat.id} className="glass-card p-6 rounded-2xl hover:glass-card-hover space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-white text-base">
              {cat.title} <span className="text-[10px] bg-indigo-500/15 text-indigo-300 font-mono font-bold px-2 py-0.5 rounded ml-2 border border-indigo-500/20 uppercase font-mono">{type}</span>
            </h4>
            <span className="text-xs bg-white/5 font-mono text-slate-300 font-bold px-2 py-1 rounded border border-white/5">
              {totalCategoryVotes} choice{totalCategoryVotes === 1 ? "" : "s"} submitted
            </span>
          </div>
          {cat.description && (
            <p className="text-xs text-slate-400 font-body">{cat.description}</p>
          )}

          <div className="h-60 w-full pt-2">
            {totalCategoryVotes === 0 ? (
              <div className="h-full flex items-center justify-center bg-white/5 rounded-xl border border-dashed border-white/10 text-xs text-slate-400 font-body text-center p-6">
                No decisions cast for this category yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataset} layout="vertical" margin={{ left: 50, right: 30, top: 10, bottom: 10 }}>
                  <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={true} tick={{ fill: "#94a3b8" }} stroke="rgba(255, 255, 255, 0.1)" />
                  <YAxis dataKey="name" type="category" width={100} tickLine={false} axisLine={true} style={{ fontSize: 11, fontFamily: "Figtree" }} tick={{ fill: "#94a3b8" }} stroke="rgba(255, 255, 255, 0.1)" />
                  <Tooltip cursor={{ fill: "rgba(255, 255, 255, 0.05)" }} wrapperStyle={{ fontSize: 12, fontFamily: "Figtree", color: "#000" }} />
                  <Bar dataKey="Votes Tally" fill="#6366F1" radius={[0, 4, 4, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      );
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 animate-fade-in font-body space-y-8 relative z-10 text-slate-100">
      {/* Navigation Headers and Export */}
      <div className="flex flex-col sm:flex-row items-center justify-between pb-6 border-b border-white/10 gap-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white transition-colors self-start"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </button>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <button
            onClick={fetchResults}
            className="p-2.5 hover:bg-white/10 text-slate-400 rounded-full border border-white/10"
            title="Refresh statistics"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm rounded-full transition-all focus:ring-2 focus:ring-indigo-500 shadow-sm"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="space-y-1">
        <h1 className="text-3xl font-black text-white font-display">
          {form.title}
        </h1>
        <p className="text-slate-400 text-sm font-body">
          Aggregated results — voters never see these.
        </p>
      </div>

      {/* Numerical Metrics Summary Block */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-white/5 text-indigo-400 rounded-xl border border-white/5">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block">Responders</span>
            <span className="text-3xl font-black text-white block">{totalResponders}</span>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-white/5 text-indigo-400 rounded-xl border border-white/5">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block">Total Votes</span>
            <span className="text-3xl font-black text-indigo-400 block">{totalVotesCount}</span>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-white/5 text-indigo-400 rounded-xl border border-white/5">
            <BarChart2 className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-black tracking-wider text-slate-450 block">Categories</span>
            <span className="text-3xl font-black text-white block">{numCategories}</span>
          </div>
        </div>
      </div>

      {/* Main Charts area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Voter Completion Donut chart */}
        <div className="glass-card p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-white text-lg flex items-center gap-2 mb-1">
              <PieIcon className="h-5 w-5 text-indigo-400" />
              Voter completion
            </h3>
            <p className="text-xs text-slate-400 font-body mb-6">Proportion of responders who voted completely or partially.</p>
          </div>

          <div className="h-64 relative flex items-center justify-center">
            {totalResponders === 0 ? (
              <div className="text-center text-xs text-slate-400">
                Awaiting submissions to outline completion metrics.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={completionData}
                    cx="50%"
                    cy="45%"
                    innerRadius={70}
                    outerRadius={95}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {completionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip wrapperStyle={{ fontSize: 12, fontFamily: "Figtree", color: "#000" }} />
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: 11, fontFamily: "Figtree", color: "#f8fafc" }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Global Category Participation card */}
        <div className="glass-card p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-white text-lg flex items-center gap-2 mb-1">
              <BarChart2 className="h-5 w-5 text-indigo-400" />
              Category participation
            </h3>
            <p className="text-xs text-slate-400 font-body mb-6">Total voters who cast selections within each category.</p>
          </div>

          <div className="h-64">
            {totalResponders === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Awaiting voters to plot participation histograms.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={participationData} margin={{ bottom: 20 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} stroke="rgba(255, 255, 255, 0.1)" angle={-15} textAnchor="end" interval={0} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: "#94a3b8" }} stroke="rgba(255, 255, 255, 0.1)" tickLine={false} />
                  <Tooltip wrapperStyle={{ fontSize: 12, fontFamily: "Figtree", color: "#000" }} cursor={{ fill: "rgba(255, 255, 255, 0.05)" }} />
                  <Bar dataKey="Voters Voted" fill="#9333EA" radius={[4, 4, 0, 0]} barSize={34} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Per Category breakdowns display */}
      <div className="space-y-6 pt-6 border-t border-white/10">
        <h3 className="text-xl font-bold text-white flex items-center gap-1.5 font-display">
          <CheckCircle2 className="h-5.5 w-5.5 text-indigo-400" />
          Per-category results
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {renderCategoryCharts()}
        </div>
      </div>
    </div>
  );
}
