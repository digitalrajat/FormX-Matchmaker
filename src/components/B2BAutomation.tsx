import React, { useEffect, useState } from "react";
import { B2BMeetingSheetDocument, B2BMeetingRow } from "../types";
import { 
  ArrowLeft, 
  Save, 
  Search, 
  Download, 
  RefreshCw, 
  Layers, 
  Check, 
  Calendar, 
  MapPin, 
  Grid, 
  HelpCircle, 
  BadgeCheck, 
  Trash2, 
  FileUp, 
  PlusCircle,
  Printer,
  FileText
} from "lucide-react";

interface B2BAutomationProps {
  sheetId?: string | null;
  onBack: () => void;
  onSaveCompleted: () => void;
}

// Pre-cooked standard mockup CSV text templates
const DEFAULT_EXHIBITORS_CSV = `Company Name,Table Number,Representative Name,City
Elite Escapes Rajasthan,Table E-1,Raj Sharma,Jaipur
Royal Heritage Cruises,Table E-2,Samit Sen,Cochin
Spices & Sand Journeys,Table E-3,Amit Mishra,Jaisalmer
Luxury Goa Retreats,Table E-4,Clara D'Souza,Goa
Kingdom Voyage Logistics,Table E-5,Vikram Singh,Delhi`;

const DEFAULT_BUYERS_CSV = `Company Name,Buyer Code,Country,Lead Traveler
Alps Traveler GmbH (DE),ALPS-99,Germany,Hans Gruber
Peak Voyages Ltd (UK),PEAK-45,United Kingdom,Jack Vance
Nippon Holiday Planner (JP),NIPP-12,Japan,Yoshi Sato
Sahara Safari Inc (US),SAHA-01,United States,Clara Boyd
Maple Leaf Expeditions (CA),MAPL-77,Canada,Sarah Connor`;

export default function B2BAutomation({ sheetId, onBack, onSaveCompleted }: B2BAutomationProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Configuration strings & values
  const [title, setTitle] = useState("Global Travel Fair 2026");
  
  // RAW CSV Texts
  const [exhibitorsCSVText, setExhibitorsCSVText] = useState(DEFAULT_EXHIBITORS_CSV);
  const [buyersCSVText, setBuyersCSVText] = useState(DEFAULT_BUYERS_CSV);

  // Parsed elements arrays
  const [exhibitorRows, setExhibitorRows] = useState<Record<string, string>[]>([]);
  const [buyerRows, setBuyerRows] = useState<Record<string, string>[]>([]);

  // Generated pairings matrix representation (saved as standard B2BMeetingRow)
  const [rows, setRows] = useState<B2BMeetingRow[]>([]);
  
  // Master lists of detected headers from files
  const [discoveredHeaders, setDiscoveredHeaders] = useState<string[]>([]);
  const [activeColumns, setActiveColumns] = useState<string[]>([]);

  // Matching configuration controllers
  const [numMeetings, setNumMeetings] = useState<number>(6);
  const [slotDuration, setSlotDuration] = useState<number>(20); // mins
  const [includeBreaks, setIncludeBreaks] = useState<boolean>(true);
  const [breakDuration, setBreakDuration] = useState<number>(10); // mins
  const [dayStartTime, setDayStartTime] = useState<string>("10:00 AM");
  const [showTiming, setShowTiming] = useState<boolean>(true);
  const [includeSignature, setIncludeSignature] = useState<boolean>(false);

  // Directories filters states
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);

  // Booklet printing job indicator
  const [isPrinting, setIsPrinting] = useState<"Exhibitor" | "Buyer" | null>(null);

  // Helper: Client-side robust CSV format parser
  const parseCSVText = (text: string): Record<string, string>[] => {
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);
    if (lines.length === 0) return [];

    const parseRow = (rowText: string): string[] => {
      const result: string[] = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < rowText.length; i++) {
        const char = rowText[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim());
          current = "";
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };

    const headers = parseRow(lines[0]).map(h => h.replace(/^["']|["']$/g, "").trim());
    const dataRows: Record<string, string>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cells = parseRow(lines[i]).map(c => c.replace(/^["']|["']$/g, "").trim());
      const row: Record<string, string> = {};
      headers.forEach((header, index) => {
        if (header) {
          row[header] = cells[index] !== undefined ? cells[index] : "";
        }
      });
      dataRows.push(row);
    }

    return dataRows;
  };

  // Extract company name dynamically from record
  const getCompanyName = (row: Record<string, string>): string => {
    const keys = Object.keys(row);
    const foundKey = keys.find(k => k.toLowerCase() === "company name" || k.toLowerCase() === "company" || k.toLowerCase() === "name");
    if (foundKey) return row[foundKey];
    return row[keys[0]] || "Unknown Name";
  };

  // Setup standard mock data on launch or load config
  useEffect(() => {
    if (sheetId) {
      setLoading(true);
      fetch(`/api/b2b-sheets/${sheetId}`)
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error("Unable to load sheet database");
        })
        .then((data: B2BMeetingSheetDocument) => {
          setTitle(data.title);
          if (data.rows && data.rows.length > 0) {
            setRows(data.rows);
            // Deduce dynamic headers and values from saved rows JSON
            const columnsSet = new Set<string>();
            data.rows.forEach(r => {
              if (r.notes) {
                try {
                  const decoded = JSON.parse(r.notes);
                  Object.keys(decoded).forEach(k => columnsSet.add(k));
                } catch(e){}
              }
            });
            const loadedHeaders = Array.from(columnsSet);
            setDiscoveredHeaders(loadedHeaders);
            setActiveColumns(loadedHeaders);
            
            // Default selected company
            setSelectedCompany(data.rows[0].companyName);
          } else {
            resetToPrepopulatedTemplates();
          }
        })
        .catch((e) => {
          console.error(e);
          resetToPrepopulatedTemplates();
        })
        .finally(() => setLoading(false));
    } else {
      resetToPrepopulatedTemplates();
    }
  }, [sheetId]);

  // Fallback populating
  const resetToPrepopulatedTemplates = () => {
    const eParsed = parseCSVText(DEFAULT_EXHIBITORS_CSV);
    const bParsed = parseCSVText(DEFAULT_BUYERS_CSV);
    setExhibitorRows(eParsed);
    setBuyerRows(bParsed);

    // Compute original merged headers list
    const mergeSet = new Set<string>();
    
    // Exhibitor column mappings
    if (eParsed.length > 0) {
      Object.keys(eParsed[0]).forEach(k => {
        if (k.toLowerCase() !== "company name" && k.toLowerCase() !== "company" && k.toLowerCase() !== "name") {
          mergeSet.add(k);
        }
      });
    }
    // Buyer column mappings
    if (bParsed.length > 0) {
      Object.keys(bParsed[0]).forEach(k => {
        if (k.toLowerCase() !== "company name" && k.toLowerCase() !== "company" && k.toLowerCase() !== "name") {
          mergeSet.add(k);
        }
      });
    }

    const headersList = Array.from(mergeSet);
    setDiscoveredHeaders(headersList);
    setActiveColumns(headersList);

    // Auto calculate initial matchmaking pairings!
    triggerMatchmakingGeneration(eParsed, bParsed, headersList);
  };

  // File loading triggered handlers
  const handleExhibitorFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        setExhibitorsCSVText(text);
        const parsed = parseCSVText(text);
        setExhibitorRows(parsed);
        alert(`Successfully imported ${parsed.length} Exhibitors from CSV File!`);
        updateHeadersRegistry(parsed, buyerRows);
      }
    };
    reader.readAsText(file);
  };

  const handleBuyerFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        setBuyersCSVText(text);
        const parsed = parseCSVText(text);
        setBuyerRows(parsed);
        alert(`Successfully imported ${parsed.length} Buyers from CSV File!`);
        updateHeadersRegistry(exhibitorRows, parsed);
      }
    };
    reader.readAsText(file);
  };

  // Rebuild the master discovered headers array from current rows
  const updateHeadersRegistry = (eRows: Record<string, string>[], bRows: Record<string, string>[]) => {
    const mergeSet = new Set<string>();
    if (eRows.length > 0) {
      Object.keys(eRows[0]).forEach(k => {
        if (k.toLowerCase() !== "company name" && k.toLowerCase() !== "company" && k.toLowerCase() !== "name") {
          mergeSet.add(k);
        }
      });
    }
    if (bRows.length > 0) {
      Object.keys(bRows[0]).forEach(k => {
        if (k.toLowerCase() !== "company name" && k.toLowerCase() !== "company" && k.toLowerCase() !== "name") {
          mergeSet.add(k);
        }
      });
    }
    const headersList = Array.from(mergeSet);
    setDiscoveredHeaders(headersList);
    setActiveColumns(headersList);
  };

  // Generate sequence of standard time slot strings
  const generateTimeSlots = (count: number) => {
    const slots: string[] = [];
    let startHour = 10;
    let startMin = 0;
    
    const timeMatch = dayStartTime.match(/(\d+):(\d+)\s*(AM|PM)?/i);
    if (timeMatch) {
      startHour = parseInt(timeMatch[1]);
      startMin = parseInt(timeMatch[2]);
      const ampm = timeMatch[3];
      if (ampm && ampm.toUpperCase() === "PM" && startHour < 12) {
        startHour += 12;
      } else if (ampm && ampm.toUpperCase() === "AM" && startHour === 12) {
        startHour = 0;
      }
    }

    let minOffset = 0;
    for (let i = 0; i < count; i++) {
      const slotStart = new Date();
      slotStart.setHours(startHour, startMin, 0, 0);
      slotStart.setMinutes(slotStart.getMinutes() + minOffset);

      const slotEnd = new Date(slotStart);
      slotEnd.setMinutes(slotEnd.getMinutes() + slotDuration);

      const formatTime = (d: Date) => {
        let hrs = d.getHours();
        const mins = String(d.getMinutes()).padStart(2, "0");
        const ap = hrs >= 12 ? "PM" : "AM";
        hrs = hrs % 12;
        hrs = hrs ? hrs : 12;
        return `${hrs}:${mins} ${ap}`;
      };

      slots.push(`${formatTime(slotStart)} - ${formatTime(slotEnd)}`);
      minOffset += slotDuration;
      if (includeBreaks) {
        minOffset += breakDuration;
      }
    }
    return slots;
  };

  // Concrete matchmaking calculation execution
  const triggerMatchmakingGeneration = (
    eList: Record<string, string>[], 
    bList: Record<string, string>[],
    headersToUse = discoveredHeaders
  ) => {
    if (eList.length === 0 || bList.length === 0) {
      return;
    }

    const nE = eList.length;
    const nB = bList.length;
    const timeSlots = generateTimeSlots(numMeetings);
    const pairingRows: B2BMeetingRow[] = [];

    for (let t = 0; t < numMeetings; t++) {
      const timeSlotStr = timeSlots[t];
      const busyBuyersInSlot = new Set<number>();

      for (let i = 0; i < nE; i++) {
        // Preferred Buyer target formula
        const preferredJ = (t - i + 100 * nB) % nB;
        let assignedJ = -1;

        if (!busyBuyersInSlot.has(preferredJ)) {
          assignedJ = preferredJ;
        } else {
          // Resolve overlap collision cleanly
          for (let offset = 0; offset < nB; offset++) {
            const candidateJ = (preferredJ + offset) % nB;
            if (!busyBuyersInSlot.has(candidateJ)) {
              assignedJ = candidateJ;
              break;
            }
          }
        }

        const exhibitorRow = eList[i];
        const exhibitorName = getCompanyName(exhibitorRow);

        if (assignedJ !== -1) {
          busyBuyersInSlot.add(assignedJ);
          const buyerRow = bList[assignedJ];
          const buyerName = getCompanyName(buyerRow);

          const tableLocation = exhibitorRow["Table Number"] || exhibitorRow["Table"] || `Table E-${i + 1}`;

          // Create Exhibitor's view notes (containing ONLY the target Buyer's custom attributes)
          const exhibitorNotes: Record<string, string> = {};
          headersToUse.forEach(h => {
            const val = buyerRow[h] || "";
            if (val) exhibitorNotes[h] = val;
          });
          const exhibitorNotesJSON = JSON.stringify(exhibitorNotes);

          // Create Buyer's view notes (containing ONLY the target Exhibitor's custom attributes)
          const buyerNotes: Record<string, string> = {};
          headersToUse.forEach(h => {
            const val = exhibitorRow[h] || "";
            if (val) buyerNotes[h] = val;
          });
          const buyerNotesJSON = JSON.stringify(buyerNotes);

          // Exhibitor schedule listing row
          pairingRows.push({
            companyName: exhibitorName,
            meetingNumber: `Meeting ${t + 1}`,
            targetPartner: buyerName,
            timeSlot: timeSlotStr,
            tableLocation,
            role: "Exhibitor",
            notes: exhibitorNotesJSON
          });

          // Buyer schedule listing row
          pairingRows.push({
            companyName: buyerName,
            meetingNumber: `Meeting ${t + 1}`,
            targetPartner: exhibitorName,
            timeSlot: timeSlotStr,
            tableLocation,
            role: "Buyer",
            notes: buyerNotesJSON
          });
        } else {
          // Place free rest break
          pairingRows.push({
            companyName: exhibitorName,
            meetingNumber: `Meeting ${t + 1}`,
            targetPartner: "Free Slot / Break",
            timeSlot: timeSlotStr,
            tableLocation: "-",
            role: "Exhibitor",
            notes: JSON.stringify({})
          });
        }
      }

      // Add Break rows for any Buyer left unscheduled in this slot
      for (let j = 0; j < nB; j++) {
        if (!busyBuyersInSlot.has(j)) {
          const buyerRow = bList[j];
          const buyerName = getCompanyName(buyerRow);
          pairingRows.push({
            companyName: buyerName,
            meetingNumber: `Meeting ${t + 1}`,
            targetPartner: "Free Slot / Break",
            timeSlot: timeSlotStr,
            tableLocation: "-",
            role: "Buyer",
            notes: JSON.stringify({})
          });
        }
      }
    }

    setRows(pairingRows);
    
    // Reset selected client company to first available
    if (pairingRows.length > 0) {
      setSelectedCompany(pairingRows[0].companyName);
    }
  };

  const handleGenerateClick = () => {
    const parsedE = parseCSVText(exhibitorsCSVText);
    const parsedB = parseCSVText(buyersCSVText);

    if (parsedE.length === 0) {
      alert("Please specify or upload a valid Exhibitors list CSV.");
      return;
    }
    if (parsedB.length === 0) {
      alert("Please specify or upload a valid Buyers list CSV.");
      return;
    }

    setExhibitorRows(parsedE);
    setBuyerRows(parsedB);
    updateHeadersRegistry(parsedE, parsedB);
    
    // Determine combined headers Set
    const mergeSet = new Set<string>();
    Object.keys(parsedE[0]).forEach(k => {
      if (k.toLowerCase() !== "company name" && k.toLowerCase() !== "company" && k.toLowerCase() !== "name") {
        mergeSet.add(k);
      }
    });
    Object.keys(parsedB[0]).forEach(k => {
      if (k.toLowerCase() !== "company name" && k.toLowerCase() !== "company" && k.toLowerCase() !== "name") {
        mergeSet.add(k);
      }
    });
    
    const headersList = Array.from(mergeSet);
    triggerMatchmakingGeneration(parsedE, parsedB, headersList);
    alert(`Conflict-free matchmaking roster created successfully! ${parsedE.length} exhibitors and ${parsedB.length} buyers scheduled.`);
  };

  // Remove column registry
  const deleteColumn = (colName: string) => {
    setActiveColumns(prev => prev.filter(c => c !== colName));
  };

  // Add back custom mapping column
  const restoreColumn = (colName: string) => {
    if (!activeColumns.includes(colName)) {
      setActiveColumns(prev => [...prev, colName]);
    }
  };

  // Compile document database schema and submit
  const handleSaveConfiguration = async () => {
    if (!title.trim()) {
      alert("Specify meeting label title name.");
      return;
    }

    try {
      setSaving(true);
      const configDoc = {
        id: sheetId || undefined,
        userId: "organizer-1",
        spreadsheetId: "B2B_Uploaded_Data",
        title,
        sheetUrl: "https://docs.google.com/spreadsheets/d/uploaded-roster/edit",
        customColumns: activeColumns,
        mappings: {
          companyName: "Company Name",
          meetingNumber: "Meeting Number",
          targetPartner: "Company Name",
          timeSlot: "Time Slot",
          tableLocation: "Location",
          role: "Role"
        },
        rows: rows
      };

      const res = await fetch("/api/b2b-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(configDoc)
      });

      if (res.ok) {
        alert("B2B matchmaking pairings successfully saved to database!");
        onSaveCompleted();
      } else {
        alert("Server storage failed to accept pairing data.");
      }
    } catch (e: any) {
      console.error(e);
      alert("Error saving: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  // Downloads sample template CSV files for exhibitors
  const downloadExhibitorsTemplate = () => {
    const blob = new Blob([DEFAULT_EXHIBITORS_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "Exhibitors_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Downloads sample template CSV files for buyers
  const downloadBuyersTemplate = () => {
    const blob = new Blob([DEFAULT_BUYERS_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "Buyers_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Compile unique company list
  const uniqueCompaniesMap = new Map<string, { companyName: string; role: string; meetingCount: number }>();
  rows.forEach(r => {
    if (!r.companyName) return;
    const existing = uniqueCompaniesMap.get(r.companyName);
    if (existing) {
      existing.meetingCount++;
    } else {
      uniqueCompaniesMap.set(r.companyName, {
        companyName: r.companyName,
        role: r.role || "Attendee",
        meetingCount: 1
      });
    }
  });

  const companiesList = Array.from(uniqueCompaniesMap.values());
  const filteredCompanies = companiesList.filter(c => {
    const mSearch = c.companyName.toLowerCase().includes(searchQuery.toLowerCase());
    const mRole = roleFilter === "All" || c.role.toLowerCase() === roleFilter.toLowerCase();
    return mSearch && mRole;
  });

  const selectedCompanyMeetings = rows.filter(r => r.companyName === selectedCompany);

  // Helper function to decode extra properties from notes
  const getDecodedNotes = (notesStr?: string): Record<string, string> => {
    if (!notesStr) return {};
    try {
      return JSON.parse(notesStr);
    } catch(e) {
      return {};
    }
  };

  // Dynamic header filter that keeps only columns containing non-empty data for meetings of the specified company
  const getCompanyActiveColumns = (meetings: B2BMeetingRow[]) => {
    return activeColumns.filter(col => {
      // 1. Hide "Table Number" or any "Table" column, because we render the location column explicitly!
      if (col.toLowerCase() === "table number" || col.toLowerCase() === "table") {
        return false;
      }
      // 2. Check if at least one meeting has non-empty decoded note data for this column
      return meetings.some(meet => {
        const decoded = getDecodedNotes(meet.notes);
        const val = decoded[col];
        return val && val.trim() !== "" && val.trim() !== "-";
      });
    });
  };

  const downloadStandalonePrintHTML = (role: "Exhibitor" | "Buyer") => {
    const listToPrint = Array.from(uniqueCompaniesMap.values()).filter(c => c.role === role);
    if (listToPrint.length === 0) {
      alert(`No companies found with role ${role} to compile into booklet.`);
      return;
    }
    
    let pagesHtml = "";
    
    listToPrint.forEach((company) => {
      const compMeetings = rows.filter(r => r.companyName === company.companyName);
      const isExhibitor = company.role === "Exhibitor";
      const fixedTable = isExhibitor 
        ? (compMeetings.find(m => m.tableLocation && m.tableLocation !== "-")?.tableLocation || "")
        : "";
      const companyActiveColumns = getCompanyActiveColumns(compMeetings);
      
      // Compute dynamic layouts for A4 single-page reliability based on meeting density and column density
      const mCount = compMeetings.length;
      let paddingMm = 15;
      let headerPaddingBottom = "12px";
      let headerMarginBottom = "18px";
      let titleFontSize = "26px";
      let badgeFontSize = "12px";
      let infoPadding = "12px";
      let infoMarginBottom = "16px";
      let infoTitleSize = "9px";
      let infoTextSize = "18px";
      let tableCellPadding = "10px 12px";
      let tableFontSize = "12.5px";
      let targetPartnerFont = "14px";
      let timeSlotFont = "11px";
      
      if (mCount > 18) {
        paddingMm = 8;
        headerPaddingBottom = "6px";
        headerMarginBottom = "8px";
        titleFontSize = "16px";
        badgeFontSize = "9px";
        infoPadding = "6px";
        infoMarginBottom = "8px";
        infoTitleSize = "8px";
        infoTextSize = "13px";
        tableCellPadding = "3px 5px";
        tableFontSize = "8.5px";
        targetPartnerFont = "10px";
        timeSlotFont = "7.5px";
      } else if (mCount > 13) {
        paddingMm = 10;
        headerPaddingBottom = "8px";
        headerMarginBottom = "12px";
        titleFontSize = "18px";
        badgeFontSize = "9.5px";
        infoPadding = "8px";
        infoMarginBottom = "10px";
        infoTitleSize = "8px";
        infoTextSize = "14px";
        tableCellPadding = "4px 6px";
        tableFontSize = "9.5px";
        targetPartnerFont = "11px";
        timeSlotFont = "8px";
      } else if (mCount > 9) {
        paddingMm = 12;
        headerPaddingBottom = "10px";
        headerMarginBottom = "14px";
        titleFontSize = "21px";
        badgeFontSize = "10.5px";
        infoPadding = "10px";
        infoMarginBottom = "12px";
        infoTitleSize = "8.5px";
        infoTextSize = "16px";
        tableCellPadding = "6px 8px";
        tableFontSize = "11px";
        targetPartnerFont = "12.5px";
        timeSlotFont = "9.5px";
      } else if (mCount > 5) {
        paddingMm = 15;
        headerPaddingBottom = "12px";
        headerMarginBottom = "16px";
        titleFontSize = "24px";
        badgeFontSize = "11px";
        infoPadding = "12px";
        infoMarginBottom = "14px";
        infoTitleSize = "9px";
        infoTextSize = "17px";
        tableCellPadding = "8px 10px";
        tableFontSize = "12px";
        targetPartnerFont = "13.5px";
        timeSlotFont = "10.5px";
      }
      
      let rowsHtml = "";
      compMeetings.forEach((meet) => {
        const decodeAttribs = getDecodedNotes(meet.notes);
        
        let colsHtml = "";
        companyActiveColumns.forEach(col => {
          const val = decodeAttribs[col] || meet[col as keyof B2BMeetingRow] || "-";
          colsHtml += `<td style="border: 1px solid #cbd5e1; padding: ${tableCellPadding}; font-family: 'JetBrains Mono', monospace; color: #334155;">${val}</td>`;
        });
        if (includeSignature) {
          colsHtml += `<td style="border: 1px solid #cbd5e1; padding: ${tableCellPadding}; vertical-align: middle; width: 140px;"><div style="border-bottom: 1px dashed #94a3b8; height: 16px; margin: 4px 0; width: 100%;"></div></td>`;
        }
        
        rowsHtml += `
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="border: 1px solid #cbd5e1; padding: ${tableCellPadding}; font-weight: bold; font-family: 'JetBrains Mono', monospace; color: #1e293b;">${meet.meetingNumber}</td>
            <td style="border: 1px solid #cbd5e1; padding: ${tableCellPadding}; font-weight: 800; color: #0f172a;">
              <div style="font-size: ${targetPartnerFont};">${meet.targetPartner}</div>
              ${showTiming ? `<div style="font-size: ${timeSlotFont}; font-weight: bold; color: #64748b; font-family: 'JetBrains Mono', monospace; margin-top: 1px;">${meet.timeSlot}</div>` : ''}
            </td>
            ${!isExhibitor ? `<td style="border: 1px solid #cbd5e1; padding: ${tableCellPadding}; font-weight: bold; color: #020617; font-family: 'JetBrains Mono', monospace;">${meet.tableLocation && meet.tableLocation !== "-" ? meet.tableLocation : "-"}</td>` : ''}
            ${colsHtml}
          </tr>
        `;
      });
      
      let headerColsHtml = "";
      companyActiveColumns.forEach(col => {
        const headerFont = mCount > 15 ? "8px" : mCount > 10 ? "9px" : "10.0px";
        headerColsHtml += `<th style="border: 1px solid #cbd5e1; padding: ${tableCellPadding}; background-color: #f1f5f9; font-weight: 800; text-transform: uppercase; font-size: ${headerFont}; color: #475569;">${col}</th>`;
      });
      if (includeSignature) {
        const headerFont = mCount > 15 ? "8px" : mCount > 10 ? "9px" : "10.0px";
        headerColsHtml += `<th style="border: 1px solid #cbd5e1; padding: ${tableCellPadding}; background-color: #f1f5f9; font-weight: 800; text-transform: uppercase; font-size: ${headerFont}; color: #475569; width: 140px;">Signature</th>`;
      }
      
      pagesHtml += `
        <div class="page-break" style="page-break-after: always; break-after: page; display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; width: 100%; max-width: 210mm; margin: 0 auto; padding: ${paddingMm}mm; min-height: 297mm; background: white; margin-bottom: 20px;">
          <div>
            <div style="border-bottom: 4px solid #0f172a; padding-bottom: ${headerPaddingBottom}; margin-bottom: ${headerMarginBottom}; display: flex; justify-content: space-between; align-items: flex-start;">
              <div>
                <span style="font-size: ${parseFloat(tableFontSize) - 1}px; font-weight: 900; -webkit-text-stroke: 0px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; font-family: 'JetBrains Mono', monospace;">${company.role} Meeting Schedule</span>
                <h2 style="font-size: ${titleFontSize}; font-weight: 950; color: #020617; text-transform: uppercase; letter-spacing: -0.025em; margin: 4px 0 0 0; padding: 0;">${title}</h2>
              </div>
            </div>
            
            <div style="background-color: #f8fafc; padding: ${infoPadding}; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: ${infoMarginBottom}; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
              <div style="font-size: ${parseFloat(infoTextSize) * 1.3}px; font-weight: 900; color: #0f172a; text-transform: uppercase; text-align: center;">${company.companyName}</div>
              ${isExhibitor && fixedTable ? `
                <div style="margin-top: 4px;">
                  <span style="font-size: ${parseFloat(infoTextSize) * 0.9}px; font-weight: bold; color: #4338ca; text-transform: uppercase; font-family: 'JetBrains Mono', monospace;">Table number: ${fixedTable}</span>
                </div>
              ` : `
                <div style="margin-top: 4px;">
                  <span style="font-size: ${parseFloat(infoTextSize) * 0.8}px; font-weight: bold; color: #b45309; text-transform: uppercase;">Meeting Locations: Mobile (Moves per meeting)</span>
                </div>
              `}
            </div>
            
            <table style="width: 100%; border-collapse: collapse; margin-top: 10px; text-align: left; font-size: ${tableFontSize};">
              <thead>
                <tr style="background-color: #e2e8f0; color: #0f172a; font-weight: 900; border-bottom: 2px solid #0f172a;">
                  <th style="border: 1px solid #cbd5e1; padding: ${tableCellPadding}; background-color: #f1f5f9; font-weight: 800; text-transform: uppercase; font-size: ${parseFloat(tableFontSize) - 1}px; color: #475569;">Meetings</th>
                  <th style="border: 1px solid #cbd5e1; padding: ${tableCellPadding}; background-color: #f1f5f9; font-weight: 800; text-transform: uppercase; font-size: ${parseFloat(tableFontSize) - 1}px; color: #475569;">Company name</th>
                  ${!isExhibitor ? `<th style="border: 1px solid #cbd5e1; padding: ${tableCellPadding}; background-color: #f1f5f9; font-weight: 800; text-transform: uppercase; font-size: ${parseFloat(tableFontSize) - 1}px; color: #b45309;">Location / Table</th>` : ''}
                  ${headerColsHtml}
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      `;
    });

    const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${role}s Booklet PDF Export - ${title}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    html, body {
      background: #f1f5f9 !important;
      color: #0f172a !important;
      margin: 0 !important;
      padding: 0 !important;
      font-family: 'Inter', sans-serif;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    
    .page-break {
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      box-sizing: border-box !important;
    }
    
    @media print {
      html, body {
        background: white !important;
        margin: 0 !important;
        padding: 0 !important;
        width: 210mm !important;
        height: 297mm !important;
      }
      .page-break {
        box-shadow: none !important;
        border: none !important;
        border-radius: 0 !important;
        width: 210mm !important;
        height: 297mm !important;
        box-sizing: border-box !important;
        page-break-after: always !important;
        break-after: page !important;
        margin: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        overflow: hidden !important;
      }
    }
  </style>
</head>
<body>
  <div style="padding: 20px 0;">
    ${pagesHtml}
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 500);
    };
  <\/script>
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${role.toLowerCase()}s_booklet_${title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="no-print max-w-7xl mx-auto px-4 py-8 animate-fade-in font-body space-y-8 relative z-10 text-slate-100">
      
      {/* Stylesheet injector for print visibility bypass of non-print container elements */}
      <style>{`
        @media print {
          /* Hide standard non-print elements */
          .no-print, header, footer, [role="banner"], .ambient-blur {
            display: none !important;
          }

          /* Ensure background and colors are clean for printing */
          html, body {
            background: white !important;
            color: black !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            height: auto !important;
          }

          /* Force ancestors to reset styles so they don't clip, hide or restrict page heights */
          #root, .min-h-screen, .flex-1, .flex, .grid, .glass-card {
            display: block !important;
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            background: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            transform: none !important;
            position: static !important;
          }

          /* Instruct browser to show the print-area properly */
          #print-area {
            display: block !important;
            visibility: visible !important;
            position: relative !important;
            width: 100% !important;
            background: white !important;
            color: black !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          #print-area * {
            visibility: visible !important;
          }

          .page-break {
            page-break-after: always !important;
            break-after: page !important;
            display: block !important;
            background: white !important;
          }
        }
      `}</style>

      {/* Back navigation header line */}
      <div className="flex items-center justify-between pb-4 border-b border-white/10 no-print">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white transition-colors py-1.5 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </button>
        <span className="text-xs bg-white/5 text-indigo-300 font-mono font-bold px-3 py-1 bg-gradient-to-r from-indigo-850 to-indigo-950 rounded-lg border border-white/10">
          CSV ROSTER ENG
        </span>
      </div>

      {/* Main Top Intro Title Block */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 no-print">
        <div>
          <h1 className="text-3xl font-black text-white font-display uppercase tracking-tight">
            B2B Matchmaking Engine
          </h1>
          <p className="text-slate-400 text-sm mt-1 max-w-2xl font-body">
            Upload Exhibitor and Buyer spreadsheets separately to auto-generate a conflict-free chronological schedule roster.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={downloadExhibitorsTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-bold rounded-lg transition-transform active:scale-95 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Exhibitor Template
          </button>
          
          <button
            onClick={downloadBuyersTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-bold rounded-lg transition-transform active:scale-95 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Buyer Template
          </button>

          <button
            onClick={handleSaveConfiguration}
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs rounded-lg transition-transform active:scale-95 cursor-pointer shadow-md shadow-indigo-650/40"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save pairing"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 no-print">
        
        {/* Left Side: Parameters, Upload Panel & Configuration controls */}
        <div className="space-y-6 lg:col-span-1">
          
          {/* Main Title Configuration Title */}
          <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4 shadow-xl">
            <h3 className="font-extrabold text-white text-sm flex items-center gap-2 uppercase tracking-wider text-indigo-300">
              <Calendar className="h-4.5 w-4.5" />
              Event Info & Settings
            </h3>
            
            <div className="space-y-3.5">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-405 block mb-1">Event Name Header</label>
                <input
                  type="text"
                  placeholder="e.g. Global Travel Fair 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs font-bold text-white outline-none focus:border-indigo-505"
                />
              </div>

              {showTiming ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-405 block mb-1">Total Meetings</label>
                    <input
                      type="number"
                      value={numMeetings}
                      onChange={(e) => setNumMeetings(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full px-3 py-1.5 bg-slate-900 border border-white/10 rounded-lg text-xs font-extrabold text-white text-center outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-405 block mb-1">Duration (Min)</label>
                    <input
                      type="number"
                      value={slotDuration}
                      onChange={(e) => setSlotDuration(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full px-3 py-1.5 bg-slate-900 border border-white/10 rounded-lg text-xs font-extrabold text-white text-center"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-405 block mb-1">Total Meetings</label>
                  <input
                    type="number"
                    value={numMeetings}
                    onChange={(e) => setNumMeetings(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-white/10 rounded-lg text-xs font-extrabold text-white outline-none"
                  />
                </div>
              )}

              {showTiming && (
                <div>
                  <div className="flex items-center justify-between bg-slate-900/65 py-2 px-3 rounded-lg border border-white/5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">Exclude Breaks?</span>
                    <button
                      type="button"
                      onClick={() => setIncludeBreaks(!includeBreaks)}
                      className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-wider transition-colors ${
                        includeBreaks ? "bg-amber-600/25 border border-amber-500/30 text-amber-300" : "bg-white/5 border border-white/10 text-slate-400"
                      }`}
                    >
                      {includeBreaks ? "Breaks On" : "No Breaks"}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between bg-slate-900/65 py-2 px-3 rounded-lg border border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">Show Time & Duration?</span>
                  <button
                    type="button"
                    onClick={() => setShowTiming(!showTiming)}
                    className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-wider transition-colors ${
                      showTiming ? "bg-indigo-600/25 border border-indigo-500/30 text-indigo-300" : "bg-white/5 border border-white/10 text-slate-400"
                    }`}
                  >
                    {showTiming ? "Timing On" : "No Timing"}
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between bg-slate-900/65 py-2 px-3 rounded-lg border border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">Signature Column?</span>
                  <button
                    type="button"
                    onClick={() => setIncludeSignature(!includeSignature)}
                    className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-wider transition-colors ${
                      includeSignature ? "bg-indigo-600/25 border border-indigo-500/30 text-indigo-300" : "bg-white/5 border border-white/10 text-slate-400"
                    }`}
                  >
                    {includeSignature ? "Signature On" : "No Signature"}
                  </button>
                </div>
              </div>

              {showTiming && includeBreaks && (
                <div className="animate-fade-in">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-450 block mb-1">Break Duration (Minutes)</label>
                  <input
                    type="number"
                    value={breakDuration}
                    onChange={(e) => setBreakDuration(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-white/10 rounded-lg text-xs font-extrabold text-white outline-none"
                  />
                </div>
              )}

              {showTiming && (
                <div className="animate-fade-in">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-405 block mb-1">Roster Start Time</label>
                  <input
                    type="text"
                    placeholder="e.g. 10:00 AM"
                    value={dayStartTime}
                    onChange={(e) => setDayStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs font-bold text-white outline-none"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Separated CSV file loaders panel */}
          <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
            <h3 className="font-extrabold text-white text-sm flex items-center gap-2 uppercase tracking-wider text-indigo-300">
              <Layers className="h-4.5 w-4.5" />
              Upload Source Sheets
            </h3>

            <div className="space-y-4">
              
              {/* Exhibitor loader box */}
              <div className="bg-slate-900/65 rounded-xl p-4 border border-white/5 space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">Exhibitors CSV list</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                    {parseCSVText(exhibitorsCSVText).length} Parsed Rows
                  </span>
                </div>
                
                <textarea
                  rows={3}
                  value={exhibitorsCSVText}
                  onChange={(e) => setExhibitorsCSVText(e.target.value)}
                  className="w-full px-2 py-1.5 bg-black/45 border border-white/10 rounded-md text-[10px] text-slate-300 font-mono resize-y"
                  placeholder="Paste CSV rows with headers..."
                />

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
                  <span className="text-[9px] text-slate-450 font-semibold">Or upload .csv file:</span>
                  <label className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-[9px] font-black uppercase tracking-wider rounded cursor-pointer transition-colors">
                    <FileUp className="h-3 w-3" /> Select file
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleExhibitorFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Buyer loader box */}
              <div className="bg-slate-900/65 rounded-xl p-4 border border-white/5 space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">Buyers CSV list</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold">
                    {parseCSVText(buyersCSVText).length} Parsed Rows
                  </span>
                </div>
                
                <textarea
                  rows={3}
                  value={buyersCSVText}
                  onChange={(e) => setBuyersCSVText(e.target.value)}
                  className="w-full px-2 py-1.5 bg-black/45 border border-white/10 rounded-md text-[10px] text-slate-300 font-mono resize-y"
                  placeholder="Paste CSV rows with headers..."
                />

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
                  <span className="text-[9px] text-slate-450 font-semibold">Or upload .csv file:</span>
                  <label className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-[9px] font-black uppercase tracking-wider rounded cursor-pointer transition-colors">
                    <FileUp className="h-3 w-3" /> Select file
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleBuyerFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Core calculation button trigger */}
              <button
                type="button"
                onClick={handleGenerateClick}
                className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-650 hover:bg-indigo-600 text-white font-extrabold text-xs rounded-xl shadow-lg border border-indigo-500/20 transition-all active:scale-97 cursor-pointer uppercase tracking-wider"
              >
                <RefreshCw className="h-4 w-4" />
                Generate Matchmaking
              </button>
            </div>
          </div>

          {/* Columns Dynamic Selector with Delete controller */}
          <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
            <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
              <h3 className="font-extrabold text-white text-xs uppercase tracking-wider text-indigo-300">
                Active Itinerary Columns
              </h3>
              <span className="text-[9px] font-black font-mono text-slate-500 uppercase">
                {activeColumns.length} Active / {discoveredHeaders.length} Discovered
              </span>
            </div>
            
            <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">
              These columns are dynamically parsed columns from your sheets. **Delete** standard column badges below to omit them from client rosters and PDF downloads.
            </p>

            {discoveredHeaders.length === 0 ? (
              <span className="block text-[11px] text-slate-500 italic text-center py-4">No columns discovered yet. Use mock dataset or load files!</span>
            ) : (
              <div className="space-y-4">
                {/* Active Columns List */}
                <div className="flex flex-wrap gap-1.5">
                  {discoveredHeaders.map((col) => {
                    const isActive = activeColumns.includes(col);
                    if (!isActive) return null;
                    return (
                      <span
                        key={col}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-550/20 text-[10px] font-semibold transition-all"
                      >
                        {col}
                        <button
                          type="button"
                          onClick={() => deleteColumn(col)}
                          className="hover:text-red-400 p-0.5 rounded bg-black/10 transition-colors"
                          title="Delete / Omit this column from schedules"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>

                {/* Restorable Omitted Columns */}
                {activeColumns.length < discoveredHeaders.length && (
                  <div className="pt-3 border-t border-white/5 space-y-1.5">
                    <span className="text-[9px] font-black uppercase tracking-wider text-slate-450 block">Omitted / Hidden Columns (Click to restore):</span>
                    <div className="flex flex-wrap gap-1.5">
                      {discoveredHeaders.map((col) => {
                        const isHidden = !activeColumns.includes(col);
                        if (!isHidden) return null;
                        return (
                          <button
                            key={col}
                            type="button"
                            onClick={() => restoreColumn(col)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900 border border-white/10 hover:border-indigo-500/30 text-slate-400 hover:text-white text-[10px] font-bold"
                          >
                            <PlusCircle className="h-3 w-3 text-slate-450" />
                            {col}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Searchable, Filterable Interactive Layout Grid View */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-2xl p-6 border border-white/10 shadow-xl space-y-6">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-4 gap-4">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-1.5 uppercase font-display tracking-tight">
                  <Grid className="h-5 w-5 text-indigo-400" />
                  Roster Directory Preview
                </h3>
                <p className="text-xs text-slate-400 font-body mt-0.5">Preview generated schedules before printing.</p>
              </div>

              {/* PDF Document Booklets generation panel triggers */}
              {rows.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPrinting("Exhibitor")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider rounded-lg transition-transform active:scale-95 cursor-pointer shadow-md"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Exhibitors Booklet PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPrinting("Buyer")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider rounded-lg transition-transform active:scale-95 cursor-pointer shadow-md"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Buyers Booklet PDF
                  </button>
                </div>
              )}
            </div>

            {/* In-app Search Parameters Filter bar panel */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search company schedules..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-xs font-semibold text-white outline-none placeholder:text-slate-500"
                />
              </div>

              <div className="flex items-center gap-1 shrink-0 w-full sm:w-auto overflow-x-auto self-start">
                {["All", "Exhibitor", "Buyer"].map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setRoleFilter(role)}
                    className={`px-3.5 py-1.5 rounded-full border text-xs font-bold transition-all shrink-0 cursor-pointer ${
                      roleFilter === role
                        ? "bg-indigo-600 border-indigo-600 text-white"
                        : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {role}s
                  </button>
                ))}
              </div>
            </div>

            {rows.length === 0 ? (
              <div className="p-16 border border-dashed border-white/10 rounded-xl text-center bg-slate-900/40">
                <Calendar className="h-10 w-10 text-slate-600 mx-auto mb-3" />
                <h4 className="font-extrabold text-slate-300 text-sm uppercase">No Schedules Found</h4>
                <p className="text-slate-400 text-xs mt-1 max-w-xs mx-auto font-body leading-relaxed">
                  Upload Exhibitor and Buyer lists inside the left-hand console panel and apply pairing logic!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Scrollable list of companies with meeting counts */}
                <div className="md:col-span-1 border border-white/10 rounded-xl max-h-96 overflow-y-auto divide-y divide-white/5 bg-slate-900/50">
                  {filteredCompanies.map((comp) => {
                    const isSelected = selectedCompany === comp.companyName;
                    const isExh = comp.role.toLowerCase() === "exhibitor";
                    return (
                      <div
                        key={comp.companyName}
                        onClick={() => setSelectedCompany(comp.companyName)}
                        className={`p-3 cursor-pointer transition-all ${
                          isSelected
                            ? "bg-indigo-950/45 border-l-4 border-indigo-505"
                            : "hover:bg-white/5"
                        }`}
                      >
                        <span className="font-extrabold text-slate-200 block text-xs truncate">
                          {comp.companyName}
                        </span>
                        
                        <div className="flex justify-between items-center mt-1.5 text-[9px] font-bold">
                          <span className={`px-1.5 py-0.5 rounded font-mono ${
                            isExh 
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                          }`}>
                            {comp.role}
                          </span>
                          <span className="text-slate-500">
                            {comp.meetingCount} meetings
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {filteredCompanies.length === 0 && (
                    <div className="p-8 text-center text-xs text-slate-500">
                      No matching records found.
                    </div>
                  )}
                </div>

                {/* Individual meetings list table */}
                <div className="md:col-span-2 space-y-4">
                  {selectedCompany ? (
                    <div className="space-y-4">
                      
                      {/* Company banner details header */}
                      <div className="bg-gradient-to-r from-indigo-950 to-slate-900 p-4 rounded-xl border border-white/10 flex justify-between items-center gap-4">
                        <div className="space-y-1">
                          <span className="text-[9px] font-black tracking-wider text-indigo-400 uppercase font-mono block">
                            Current Preview
                          </span>
                          <h4 className="font-extrabold text-white text-base truncate">
                            {selectedCompany}
                          </h4>
                          <div className="flex items-center gap-4 text-[10px] font-semibold text-slate-400">
                            <span>
                              Role: <strong className="text-white capitalize">{selectedCompanyMeetings[0]?.role || "Participant"}</strong>
                            </span>
                            <span>
                              {selectedCompanyMeetings.length} Target Slots
                            </span>
                          </div>
                        </div>
                        {selectedCompanyMeetings[0]?.role === "Exhibitor" && (
                          <div className="text-right shrink-0 bg-indigo-500/10 border border-indigo-500/20 px-3.5 py-2 rounded-lg">
                            <span className="text-[10px] font-semibold text-indigo-300 block">FIXED STATION</span>
                            <span className="text-sm font-black text-white font-mono">
                              {selectedCompanyMeetings.find(m => m.tableLocation && m.tableLocation !== "-")?.tableLocation || "N/A"}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Display table of meetings */}
                      <div className="border border-white/10 rounded-xl overflow-hidden bg-slate-900/35 overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[500px]">
                          <thead>
                            <tr className="bg-white/5 text-slate-300 font-bold border-b border-white/10">
                              <th className="px-3.5 py-2.5 font-bold">Meetings</th>
                              <th className="px-3.5 py-2.5 font-bold">Company Name</th>
                              {selectedCompanyMeetings[0]?.role !== "Exhibitor" && (
                                <th className="px-3.5 py-2.5 font-bold text-amber-400">Location / Table</th>
                              )}
                              {/* Custom dynamic columns */}
                              {getCompanyActiveColumns(selectedCompanyMeetings).map(col => (
                                <th key={col} className="px-3.5 py-2.5 font-bold text-indigo-300">
                                  {col}
                                </th>
                              ))}
                              {includeSignature && (
                                <th className="px-3.5 py-2.5 font-bold text-slate-300 w-[140px]">
                                  Signature
                                </th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5 text-slate-200">
                            {selectedCompanyMeetings.map((meet, rIdx) => {
                              const decodeAttribs = getDecodedNotes(meet.notes);
                              return (
                                <tr key={rIdx} className="hover:bg-white/5 transition-colors">
                                  <td className="px-3.5 py-3 font-semibold font-mono text-slate-400 shrink-0">
                                    {meet.meetingNumber}
                                  </td>
                                  
                                  <td className="px-3.5 py-3 font-extrabold text-white">
                                    <div className="space-y-0.5">
                                      <span>{meet.targetPartner}</span>
                                      {showTiming && (
                                        <span className="block text-[10px] text-indigo-400 font-medium font-sans">
                                          {meet.timeSlot}
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  {meet.role !== "Exhibitor" && (
                                    <td className="px-3.5 py-3 font-extrabold font-mono text-amber-300">
                                      {meet.tableLocation && meet.tableLocation !== "-" ? (
                                        <span className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-[10px]">
                                          📍 {meet.tableLocation}
                                        </span>
                                      ) : (
                                        <span className="text-slate-500">-</span>
                                      )}
                                    </td>
                                  )}

                                  {/* Dynamic attribute columns */}
                                  {getCompanyActiveColumns(selectedCompanyMeetings).map(col => (
                                    <td key={col} className="px-3.5 py-3 font-mono text-slate-300">
                                      {decodeAttribs[col] || meet[col as keyof B2BMeetingRow] || "-"}
                                    </td>
                                  ))}

                                  {includeSignature && (
                                    <td className="px-3.5 py-3 w-[140px] vertical-middle">
                                      <div className="border-b border-dashed border-slate-600 h-4 w-full opacity-60"></div>
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                    </div>
                  ) : (
                    <div className="h-60 border border-dashed border-white/10 rounded-xl flex flex-col items-center justify-center p-6 bg-slate-900/40 text-center text-slate-500">
                      <HelpCircle className="h-8 w-8 text-slate-600 mb-2" />
                      <span className="text-xs font-bold uppercase tracking-wider block">
                        Select a Participant Company
                      </span>
                      <p className="text-[10px] text-slate-450 mt-1 max-w-xs font-body">
                        Choose any attendee on the left list panel to reveal their chronological schedule.
                      </p>
                    </div>
                  )}
                </div>

              </div>
            )}

          </div>
        </div>

      </div>

      {/* --- FLOATING PRINT MODAL / PDF BUILD PANEL --- */}
      {isPrinting && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 overflow-y-auto flex items-center justify-center p-4 no-print border border-indigo-500/10">
          <div className="bg-slate-900 border border-white/15 p-6 rounded-2xl max-w-xl w-full shadow-2xl relative space-y-6">
            
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 font-mono">
                Desire Events PDF Export Service
              </span>
              <h3 className="text-xl font-black text-white uppercase tracking-tight">
                Combined {isPrinting}s Booklet
              </h3>
              <p className="text-xs text-slate-400 font-body">
                The booklet converts dynamic pairings into vector printable pages: **exactly 1 page per company schedule**, perfect for printing or offline PDF distribution.
              </p>
            </div>

            {/* Instruction Guide List */}
            <div className="bg-indigo-950/25 border border-indigo-500/20 rounded-xl p-4 space-y-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300 font-sans block">
                How to Export Booklet PDF:
              </span>
              
              <div className="text-[11px] text-indigo-200 bg-indigo-500/10 border border-indigo-500/20 p-3 rounded-lg mb-2 font-semibold font-body leading-relaxed">
                ⚠️ <strong>Note on browser sandbox:</strong> Standard print dialog flows are blocked by Chrome/Safari inside the editor's live preview iframe. 
                For a 100% reliable print, we highly recommend <strong>Option 1 (Download Standalone File)</strong>.
              </div>

              <div className="space-y-3 text-xs text-slate-300 font-body">
                <div>
                  <strong className="text-indigo-300 block mb-0.5">Option 1: Download Standalone HTML File (Recommended & Failsafe)</strong>
                  <ul className="list-disc list-inside space-y-1 text-slate-400 pl-1">
                    <li>Click <strong>"Download Standalone Print File"</strong> below.</li>
                    <li>Double-click the downloaded file to open in a new browser tab.</li>
                    <li>The print dialog runs automatically with pristine spacing and typography!</li>
                    <li>Toggle **"Background graphics"** ON in your Print parameters to keep the custom colors and badges.</li>
                  </ul>
                </div>

                <div className="pt-2 border-t border-white/5">
                  <strong className="text-indigo-300 block mb-0.5">Option 2: Direct browser print (For full tab/deployed pages)</strong>
                  <ul className="list-disc list-inside space-y-1 text-slate-400 pl-1">
                    <li>Open this B2B automation app in a new tab first using the url at the top.</li>
                    <li>Then open this print modal and click <strong>"Direct Print"</strong>.</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Print Action Triggers */}
            <div className="flex flex-col gap-2.5 pt-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => downloadStandalonePrintHTML(isPrinting)}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl cursor-pointer hover:scale-101 transition-transform active:scale-97 shadow-lg shadow-indigo-950/50"
                >
                  <Download className="h-4.5 w-4.5" />
                  Download Standalone Print File (Recommended)
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl cursor-pointer hover:scale-101 transition-transform active:scale-97 border border-white/10"
                >
                  <Printer className="h-4 w-4" />
                  Direct Print (Full-Tab / Deployed)
                </button>
                
                <button
                  type="button"
                  onClick={() => setIsPrinting(null)}
                  className="px-6 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* In-Modal preview count indicator */}
            <div className="text-center text-[10px] text-slate-500 font-semibold font-mono">
              Prepared Booklet includes {Array.from(uniqueCompaniesMap.values()).filter(c => c.role === isPrinting).length} individual {isPrinting} PDF pages
            </div>
          </div>
        </div>
      )}

      </div>

      {/* --- STANDALONE printable PDF export wrapper (Omitted completely from the screen view, but parsed by Printer window) --- */}
      {rows.length > 0 && (
        <div id="print-area" className="hidden print:block bg-white text-slate-900 p-0 m-0">
          {Array.from(uniqueCompaniesMap.values())
            .filter(c => !isPrinting || c.role === isPrinting)
            .map((company) => {
              const compMeetings = rows.filter(r => r.companyName === company.companyName);
              const isExhibitor = company.role === "Exhibitor";
              const fixedTable = isExhibitor 
                ? (compMeetings.find(m => m.tableLocation && m.tableLocation !== "-")?.tableLocation || "")
                : "";
              const companyActiveColumns = getCompanyActiveColumns(compMeetings);
              
              // Dynamic sizes calculation within map() to ensure single A4 page fit and optimize the whole space
              const mCount = compMeetings.length;
              let paddingClass = "p-[15mm]";
              let headerBorderClass = "border-b-4 border-slate-950 pb-3 mb-6";
              let mainTitleSizeClass = "text-3xl font-black";
              let badgePaddingClass = "px-3.5 py-1.5 text-xs font-black";
              let infoWrapperClass = "p-4.5 mb-6 border border-slate-200 bg-slate-50";
              let infoTitleClass = "text-[10px]";
              let companyNameTextClass = "text-2xl font-black";
              
              let tablePaddingClass = "px-4.5 py-3.5";
              let tableHeaderClass = "bg-slate-200 text-slate-900 font-extrabold border-b-2 border-slate-950";
              let tableFontSizeClass = "text-sm";
              let targetPartnerSizeClass = "text-[15px] font-extrabold";
              let timeSlotSizeClass = "text-xs font-bold";

              if (mCount > 18) {
                paddingClass = "p-[8mm]";
                headerBorderClass = "border-b-2 border-slate-950 pb-1.5 mb-2";
                mainTitleSizeClass = "text-base font-extrabold";
                badgePaddingClass = "px-2 py-0.5 text-[9px] font-bold";
                infoWrapperClass = "p-2 mb-2.5 border border-slate-200 bg-slate-50";
                infoTitleClass = "text-[8px]";
                companyNameTextClass = "text-sm font-extrabold";
                
                tablePaddingClass = "px-2.5 py-1.5";
                tableHeaderClass = "bg-slate-100 text-slate-900 font-bold border-b border-slate-800";
                tableFontSizeClass = "text-[9.5px]";
                targetPartnerSizeClass = "text-[11px] font-bold";
                timeSlotSizeClass = "text-[8px] font-medium";
              } else if (mCount > 13) {
                paddingClass = "p-[10mm]";
                headerBorderClass = "border-b-2 border-slate-950 pb-2 mb-3";
                mainTitleSizeClass = "text-lg font-black";
                badgePaddingClass = "px-2.5 py-1 text-[10px] font-black";
                infoWrapperClass = "p-3 mb-3 border border-slate-200 bg-slate-50";
                infoTitleClass = "text-[8.5px]";
                companyNameTextClass = "text-base font-black";
                
                tablePaddingClass = "px-3 py-2";
                tableHeaderClass = "bg-slate-100 text-slate-900 font-black border-b border-slate-900";
                tableFontSizeClass = "text-[10.5px]";
                targetPartnerSizeClass = "text-[12.5px] font-extrabold";
                timeSlotSizeClass = "text-[9px] font-bold";
              } else if (mCount > 9) {
                paddingClass = "p-[12mm]";
                headerBorderClass = "border-b-2 border-slate-950 pb-2.5 mb-4";
                mainTitleSizeClass = "text-xl font-black";
                badgePaddingClass = "px-3 py-1 text-[11px] font-black";
                infoWrapperClass = "p-3.5 mb-4 border border-slate-200 bg-slate-50";
                infoTitleClass = "text-[9px]";
                companyNameTextClass = "text-lg font-black";
                
                tablePaddingClass = "px-3.5 py-2.5";
                tableHeaderClass = "bg-slate-150 text-slate-900 font-black border-b border-slate-900";
                tableFontSizeClass = "text-[11.5px]";
                targetPartnerSizeClass = "text-[13.5px] font-extrabold";
                timeSlotSizeClass = "text-[10px] font-bold";
              } else if (mCount > 5) {
                paddingClass = "p-[14mm]";
                headerBorderClass = "border-b-2 border-slate-950 pb-3 mb-5";
                mainTitleSizeClass = "text-2xl font-black";
                badgePaddingClass = "px-3.5 py-1 text-[11.5px] font-black";
                infoWrapperClass = "p-4 mb-5 border border-slate-200 bg-slate-50";
                infoTitleClass = "text-[9.5px]";
                companyNameTextClass = "text-xl font-black";
                
                tablePaddingClass = "px-4 py-3";
                tableHeaderClass = "bg-slate-200 text-slate-900 font-black border-b border-slate-950";
                tableFontSizeClass = "text-[12.5px]";
                targetPartnerSizeClass = "text-[14px] font-extrabold";
                timeSlotSizeClass = "text-[11px] font-bold";
              }
              
              return (
                <div 
                  key={company.companyName} 
                  className={`page-break bg-white text-slate-900 ${paddingClass} min-h-[297mm] flex flex-col justify-between border-b border-gray-100 print:border-0`}
                  style={{ minHeight: "297mm", contentVisibility: "auto" }}
                >
                  
                  {/* Page Top Header Section */}
                  <div>
                    <div className={`${headerBorderClass} flex justify-between items-start`}>
                      <div>
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 font-mono">
                          {company.role} Meeting Schedule
                        </span>
                        <h2 className={`${mainTitleSizeClass} font-black text-slate-950 uppercase tracking-tight mt-1`}>
                          {title}
                        </h2>
                      </div>
                    </div>

                    {/* Participant Details Row */}
                    <div className={`${infoWrapperClass} rounded-lg flex flex-col items-center justify-center text-center`}>
                      <div className={`${companyNameTextClass} font-black text-slate-900 uppercase tracking-tight`}>
                        {company.companyName}
                      </div>
                      {isExhibitor && fixedTable ? (
                        <div className="mt-1">
                          <span className="text-xs sm:text-sm font-black text-indigo-700 uppercase font-mono">
                            Table number: {fixedTable}
                          </span>
                        </div>
                      ) : (
                        <div className="mt-1">
                          <span className="text-[10px] sm:text-xs font-bold text-amber-700 uppercase font-mono">
                            Meeting Locations: Mobile (Moves per meeting)
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Main schedules roster table representation */}
                    <table className={`w-full border-collapse border border-slate-300 ${tableFontSizeClass} text-left mb-8`}>
                      <thead>
                        <tr className={tableHeaderClass}>
                          <th className={`border border-slate-300 ${tablePaddingClass} font-extrabold uppercase`}>Meetings</th>
                          <th className={`border border-slate-300 ${tablePaddingClass} font-extrabold uppercase`}>Company name</th>
                          {!isExhibitor && (
                            <th className={`border border-slate-300 ${tablePaddingClass} font-extrabold uppercase text-amber-700 font-sans`}>Location / Table</th>
                          )}
                          {/* Any toggled active dynamic headers */}
                          {companyActiveColumns.map(col => (
                            <th key={col} className={`border border-slate-300 ${tablePaddingClass} font-extrabold text-slate-700 uppercase`}>
                              {col}
                            </th>
                          ))}
                          {includeSignature && (
                            <th className={`border border-slate-300 ${tablePaddingClass} font-extrabold text-slate-700 uppercase w-[140px]`}>
                              Signature
                            </th>
                          )}
                        </tr>
                      </thead>
                      
                      <tbody className="divide-y divide-slate-200">
                        {compMeetings.map((meet, meetIdx) => {
                          const decodeAttribs = getDecodedNotes(meet.notes);
                          return (
                            <tr key={meetIdx} className="hover:bg-slate-50">
                              <td className={`border border-slate-300 ${tablePaddingClass} font-black font-mono text-slate-800`}>
                                {meet.meetingNumber}
                              </td>
                              
                              <td className={`border border-slate-300 ${tablePaddingClass} font-extrabold text-slate-950`}>
                                <div className="space-y-0.5">
                                  <span className={targetPartnerSizeClass}>{meet.targetPartner}</span>
                                  {showTiming && (
                                    <span className={`block ${timeSlotSizeClass} font-bold text-slate-500 font-mono`}>
                                      {meet.timeSlot}
                                    </span>
                                  )}
                                </div>
                              </td>

                              {!isExhibitor && (
                                <td className={`border border-slate-300 ${tablePaddingClass} font-bold text-slate-900 font-mono`}>
                                  {meet.tableLocation && meet.tableLocation !== "-" ? meet.tableLocation : "-"}
                                </td>
                              )}

                              {/* Dynamic custom cell values */}
                              {companyActiveColumns.map(col => (
                                <td key={col} className={`border border-slate-300 ${tablePaddingClass} font-mono text-slate-700`}>
                                  {decodeAttribs[col] || meet[col as keyof B2BMeetingRow] || "-"}
                                </td>
                              ))}
                              
                              {includeSignature && (
                                <td className={`border border-slate-300 ${tablePaddingClass} vertical-middle w-[140px]`}>
                                  <div className="border-b border-dashed border-slate-400 h-5 w-full opacity-60"></div>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
        </div>
      )}

    </>
  );
}
