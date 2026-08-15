"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { Plus, Trash2, Download, Printer, FileText } from "lucide-react";

interface Entry {
  id: number;
  name: string;
  address: string;
  district: string;
  state: string;
  pincode: string;
  mobile1: string;
  mobile2: string;
  trackingId: string;
  weight: string;
  codAmount: string;
  length: string;
  breadth: string;
  height: string;
}

type EntryFields = Omit<Entry, "id">;

const BLANK: EntryFields = {
  name: "", address: "", district: "", state: "", pincode: "",
  mobile1: "", mobile2: "", trackingId: "", weight: "",
  codAmount: "0", length: "14", breadth: "9", height: "3",
};

const SENDER_NAME = "TOYISTRY";
const SENDER_MOBILE = "9148628774";
const SENDER_CITY = "MALAPPURAM";
const SENDER_STATE = "KERALA";
const SENDER_PINCODE = "676551";
const SENDER_EMAIL = "";
const SENDER_ADD1 = "KURUKKOL";
const SENDER_ADD2 = "VALAVANNUR";
const SENDER_ADD3 = "MALAPPURAM - 676551";

const STORE_FROM = `TOYISTRY\nKURUKKOL\nVALAVANNUR PO\n676551\nMALAPPURAM\nKERALA\n9148628774`;

// Known Indian states sorted longest-first so multi-word states match before substrings
const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Himachal Pradesh", "Madhya Pradesh",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Tamil Nadu", "Jammu and Kashmir",
  "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Jharkhand",
  "Karnataka", "Kerala", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
  "Punjab", "Rajasthan", "Sikkim", "Telangana", "Tripura", "Maharashtra",
  "Delhi", "Ladakh", "Chandigarh", "Puducherry",
].sort((a, b) => b.length - a.length);

function normalisePhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.startsWith("91") && d.length === 12) return d.slice(2);
  if (d.startsWith("0") && d.length === 11) return d.slice(1);
  return d || raw.trim();
}

function extractStateDistrict(address: string): { state: string; district: string; cleanAddress: string } {
  const clean = address.replace(/\.$/, "").trim();
  for (const state of INDIAN_STATES) {
    const re = new RegExp(state + "\\.?$", "i");
    const match = clean.match(re);
    if (match) {
      const before = clean.slice(0, match.index!).trim().replace(/,\s*$/, "");
      const parts = before.split(",").map((s) => s.trim()).filter(Boolean);
      const district = parts.length > 0 ? parts[parts.length - 1] : "";
      const cleanAddress = parts.slice(0, -1).join(", ");
      return { state, district, cleanAddress };
    }
  }
  return { state: "", district: "", cleanAddress: clean };
}

function parseAddress(text: string): Partial<EntryFields> {
  const result: Partial<EntryFields> = {};
  for (const line of text.split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase().replace(/\s+/g, " ");
    // Strip leading "- " that comes from the ":-" separator style
    const value = line.slice(idx + 1).trim().replace(/^-+\s*/, "").trim();
    if (!value) continue;

    if (key === "name" || key === "full name") result.name = value;
    else if (key === "address") result.address = value;
    else if (key === "district") result.district = value;
    else if (key === "state") result.state = value;
    else if (key === "pincode" || key === "pin" || key === "pin code") result.pincode = value;
    else if (/mobile.*1|phone.*1|primary/.test(key)) result.mobile1 = normalisePhone(value);
    else if (/mobile.*2|phone.*2|external|alternate|alt/.test(key)) result.mobile2 = normalisePhone(value);
    else if (/mobile|phone/.test(key) && !result.mobile1) result.mobile1 = normalisePhone(value);
  }

  // If address has no separate district/state, try to extract from the address line
  if (result.address && !result.district && !result.state) {
    const extracted = extractStateDistrict(result.address);
    if (extracted.state) {
      result.state = extracted.state;
      result.district = extracted.district;
      result.address = extracted.cleanAddress || result.address;
    }
  }

  return result;
}

function esc(str: string) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildLabelHtml(items: Entry[]): string {
  const labelDate = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
  const pages = items.map((e) => {
    const cod = parseFloat(e.codAmount || "0");
    const isCod = cod > 0;
    const payMode = isCod ? "COD" : "PREPAID";

    return `
      <div class="page">
        <h2 class="store-title">toyistry</h2>
        <table class="label-table">
          <tr class="header-row">
            <td><span class="small-label">Customer ID:</span>1367201383</td>
            <td><span class="small-label">Date</span>${labelDate}</td>
            <td><span class="small-label">Mode Of Payment:</span>${payMode}</td>
          </tr>
          <tr>
            <td colspan="3" class="to-section">
              <b>TO</b><br/>
              <b>Name :</b> &nbsp;${esc(e.name)}<br/>
              <b>Address :</b> &nbsp;${esc(e.address)}<br/>
              <b>District :</b>${esc(e.district)}<br/>
              <b>State :</b> ${esc(e.state)}<br/>
              <b>Pincode :</b>${esc(e.pincode)}<br/>
              <b>Mobile number 1 :</b>${esc(e.mobile1)}<br/>
              ${e.mobile2 ? `<b>Mobile Number 2 :</b> ${esc(e.mobile2)}<br/>` : ""}
              ${e.trackingId ? `<br/><span class="variant-info">Tracking: ${esc(e.trackingId)}</span>` : ""}
            </td>
          </tr>
          <tr class="bottom-row">
            <td colspan="2" class="from-section">
              <b>FROM:</b><br/>
              <pre class="from-text">${esc(STORE_FROM)}</pre>
            </td>
            <td class="amount-section">
              ${isCod
                ? `<span class="amount-label">Amount To Be<br/>Collected</span><span class="amount-value">${cod}</span>`
                : `<span class="amount-value prepaid-label">PREPAID</span>`}
            </td>
          </tr>
        </table>
      </div>`;
  }).join("");

  return `<!doctype html><html><head><meta charset="utf-8"/><title>shipping-labels-${new Date().toISOString().slice(0, 10)}</title>
<style>
  @page { size: A4; margin: 8mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; color: #000; }
  .page { page-break-after: always; width: 100%; height: 100vh; display: flex; flex-direction: column; padding: 4mm; }
  .page:last-child { page-break-after: auto; }
  .store-title { text-align: center; font-size: 34px; font-style: italic; font-weight: bold; padding: 6px 0; flex-shrink: 0; }
  .label-table { width: 100%; border-collapse: collapse; border: 2px solid #000; flex: 1; display: table; font-weight: bold; }
  .label-table td { border: 1px solid #000; vertical-align: top; }
  .header-row td { padding: 8px 14px; font-size: 28px; width: 33.33%; }
  .small-label { font-size: 14px; font-weight: normal; color: #333; display: block; }
  .to-section { font-size: 30px; line-height: 1.5; padding: 16px 20px; height: 100%; }
  .variant-info { font-size: 22px; font-weight: normal; }
  .bottom-row td { vertical-align: top; }
  .from-section { font-size: 22px; line-height: 1.6; padding: 14px 20px; }
  .from-text { font-family: Arial, sans-serif; font-size: 22px; font-weight: bold; margin: 6px 0 0 0; white-space: pre-line; }
  .amount-section { text-align: center; vertical-align: middle !important; padding: 14px; }
  .amount-label { font-size: 20px; display: block; margin-bottom: 8px; }
  .amount-value { font-size: 110px; font-weight: 900; line-height: 1; display: block; }
  .prepaid-label { font-size: 48px; }
</style></head><body>${pages}</body></html>`;
}

function printLabels(items: Entry[]) {
  if (items.length === 0) return;
  const html = buildLabelHtml(items);
  const w = window.open("", "_blank");
  if (!w) { alert("Please allow pop-ups to print labels."); return; }
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}

function exportLabelsDOC(items: Entry[]) {
  if (items.length === 0) return;
  const html = buildLabelHtml(items);
  const blob = new Blob([
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">\n<head><meta charset="utf-8"/><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml></head>\n<body>${html}</body></html>`,
  ], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `whatsapp-labels-${new Date().toISOString().slice(0, 10)}.doc`;
  a.click();
  URL.revokeObjectURL(url);
}

const INPUT =
  "w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900";

export default function WhatsAppExportPage() {
  const [pasteText, setPasteText] = useState("");
  const [form, setForm] = useState<EntryFields>({ ...BLANK });
  const [entries, setEntries] = useState<Entry[]>([]);
  const [nextId, setNextId] = useState(1);

  const handlePaste = (text: string) => {
    setPasteText(text);
    const parsed = parseAddress(text);
    setForm((prev) => ({ ...prev, ...parsed }));
  };

  const setField = (field: keyof EntryFields) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleAdd = () => {
    if (!form.name && !form.mobile1) return;
    setEntries((prev) => [...prev, { ...form, id: nextId }]);
    setNextId((n) => n + 1);
    setPasteText("");
    setForm({ ...BLANK });
  };

  const handleRemove = (id: number) => setEntries((prev) => prev.filter((e) => e.id !== id));

  const handleExport = async () => {
    if (entries.length === 0) return;

    // Fetch official India Post post office names — DB-cached, falls back to postal API for new pincodes
    const uniquePincodes = [...new Set(entries.map((e) => e.pincode).filter(Boolean))];
    const pincodeToCity: Record<string, string> = {};
    try {
      const res = await fetch("/api/postal-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincodes: uniquePincodes }),
      });
      if (res.ok) {
        const data = await res.json();
        Object.assign(pincodeToCity, data.receiverCities);
      }
    } catch {}

    const rows = entries.map((e, idx) => {
      const cod = parseFloat(e.codAmount || "0");
      const isCod = cod > 0;
      const city = pincodeToCity[e.pincode] || e.district.toUpperCase();
      const weight = parseFloat(e.weight || "0");
      return {
        "SERIAL NUMBER": idx + 1,
        "BARCODE NO": e.trackingId || "",
        "PHYSICAL WEIGHT": weight > 0 ? weight : 100,
        "SHAPE OF ARTICLE": "NROL",
        "LENGTH": e.length || "",
        "BREADTH/DIAMETER": e.breadth || "",
        "HEIGHT": e.height || "",
        "PRIORITY FLAG": false,
        "DELIVERY INSTRUCTION": "",
        "INSTRUCTION RTS": "",
        "SENDER NAME": SENDER_NAME,
        "SENDER COMPANY": "",
        "SENDER ADD LINE 1": SENDER_ADD1,
        "SENDER ADD LINE 2": SENDER_ADD2,
        "SENDER CITY": SENDER_CITY,
        "SENDER STATE": SENDER_STATE,
        "SENDER PINCODE": SENDER_PINCODE,
        "SENDER EMAILID": SENDER_EMAIL,
        "SENDER ALT CONTACT": "",
        "SENDER KYC": "",
        "SENDER TAX REFERENCE": "",
        "RECEIVER NAME": e.name.slice(0, 50),
        "RECEIVER COMPANY": "",
        "RECEIVER ADD LINE 1": e.address.slice(0, 50),
        "RECEIVER ADD LINE 2": e.address.slice(0, 50),
        "RECEIVER CITY": city,
        "RECEIVER STATE": e.state.toUpperCase(),
        "RECEIVER PINCODE": e.pincode,
        "RECEIVER EMAILID": "",
        "RECEIVER ALT CONTACT": e.mobile2 || "",
        "RECEIVER KYC": "",
        "RECEIVER TAX REFERENCE": "",
        "ALT ADDRESS FLAG": false,
        "PICKUP ADDRESS FLAG": false,
        "DROP OFF PINCODE": "",
        "SENDER MOBILE NO": SENDER_MOBILE,
        "RECEIVER MOBILE NO": e.mobile1,
        "PREPAYMENT CODE": "",
        "VALUE OF PREPAYMENT": "",
        "CODR/COD": isCod ? "cod" : "",
        "VALUE FOR CODR/COD": isCod ? cod : "",
        "INSURANCE TYPE": "",
        "VALUE OF INSURANCE": "",
        "ACK": false,
        "REGISTRATION": false,
        "OTP BASED DELIVERY": false,
        "BULK REFERENCE": "",
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "India Post");
    XLSX.writeFile(wb, `whatsapp-export-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const canAdd = !!(form.name || form.mobile1);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Input card */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-5">
        <h2 className="text-base font-semibold text-zinc-900">Add WhatsApp Order</h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Paste area */}
          <div>
            <label className="text-xs font-medium text-zinc-500 block mb-1.5">
              Paste WhatsApp address here
            </label>
            <textarea
              className="w-full h-52 px-3 py-2.5 border border-zinc-300 rounded-lg text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-zinc-900"
              placeholder={
                "Name :  Shaniba pm\nAddress :  Apple one bhk mattoor\nDistrict : ernakulam\nState : Kerala\nPincode :683574\nMobile number 1 :7356055104\nMobile Number 2 :8714056593"
              }
              value={pasteText}
              onChange={(e) => handlePaste(e.target.value)}
            />
            <p className="text-xs text-zinc-400 mt-1">Fields are auto-filled from the pasted text. Edit below if needed.</p>
          </div>

          {/* Parsed fields */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs text-zinc-500 block mb-1">Name</label>
              <input className={INPUT} value={form.name} onChange={setField("name")} />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">Mobile 1</label>
              <input className={INPUT} value={form.mobile1} onChange={setField("mobile1")} />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">Mobile 2</label>
              <input className={INPUT} value={form.mobile2} onChange={setField("mobile2")} />
            </div>
            <div className="col-span-2">
              <label className="text-xs text-zinc-500 block mb-1">Address</label>
              <input className={INPUT} value={form.address} onChange={setField("address")} />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">District / City</label>
              <input className={INPUT} value={form.district} onChange={setField("district")} />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">State</label>
              <input className={INPUT} value={form.state} onChange={setField("state")} />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">Pincode</label>
              <input className={INPUT} value={form.pincode} onChange={setField("pincode")} />
            </div>
          </div>
        </div>

        {/* Shipping fields */}
        <div className="border-t border-zinc-100 pt-4">
          <p className="text-xs font-medium text-zinc-500 mb-3">Shipping Details</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
            <div className="col-span-2">
              <label className="text-xs text-zinc-500 block mb-1">Tracking ID</label>
              <input
                className={INPUT}
                value={form.trackingId}
                onChange={setField("trackingId")}
                placeholder="EP123456789IN"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">Weight (g)</label>
              <input
                className={INPUT}
                type="number"
                min="0"
                value={form.weight}
                onChange={setField("weight")}
                placeholder="500"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">COD Amount (₹)</label>
              <input
                className={INPUT}
                type="number"
                min="0"
                value={form.codAmount}
                onChange={setField("codAmount")}
                placeholder="0"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">L (cm)</label>
              <input
                className={INPUT}
                type="number"
                min="0"
                value={form.length}
                onChange={setField("length")}
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">B (cm)</label>
              <input
                className={INPUT}
                type="number"
                min="0"
                value={form.breadth}
                onChange={setField("breadth")}
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">H (cm)</label>
              <input
                className={INPUT}
                type="number"
                min="0"
                value={form.height}
                onChange={setField("height")}
              />
            </div>
          </div>
          <p className="text-xs text-zinc-400 mt-2">COD = 0 means prepaid. Dimensions default to 14×9×3 cm (watch).</p>
        </div>

        <button
          onClick={handleAdd}
          disabled={!canAdd}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <Plus size={15} />
          Add to List
        </button>
      </div>

      {/* Export list */}
      {entries.length > 0 && (
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-semibold text-zinc-900">
              {entries.length} {entries.length === 1 ? "entry" : "entries"} ready
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => printLabels(entries)}
                className="flex items-center gap-2 px-3 py-2 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-700 transition-colors"
              >
                <Printer size={14} />
                Print Labels (PDF)
              </button>
              <button
                onClick={() => exportLabelsDOC(entries)}
                className="flex items-center gap-2 px-3 py-2 border border-zinc-300 text-zinc-700 text-sm font-medium rounded-lg hover:bg-zinc-50 transition-colors"
              >
                <FileText size={14} />
                Labels (DOC)
              </button>
              <button
                onClick={handleExport}
                className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
              >
                <Download size={14} />
                India Post Excel
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-left">
                  <th className="pb-2 pr-3 text-xs font-medium text-zinc-500">#</th>
                  <th className="pb-2 pr-3 text-xs font-medium text-zinc-500">Name</th>
                  <th className="pb-2 pr-3 text-xs font-medium text-zinc-500">Mobile</th>
                  <th className="pb-2 pr-3 text-xs font-medium text-zinc-500">District / Pincode</th>
                  <th className="pb-2 pr-3 text-xs font-medium text-zinc-500">Tracking</th>
                  <th className="pb-2 pr-3 text-xs font-medium text-zinc-500">Wt</th>
                  <th className="pb-2 pr-3 text-xs font-medium text-zinc-500">COD</th>
                  <th className="pb-2 pr-3 text-xs font-medium text-zinc-500">Label</th>
                  <th className="pb-2"></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={e.id} className="border-b border-zinc-100 last:border-0">
                    <td className="py-2.5 pr-3 text-zinc-400">{i + 1}</td>
                    <td className="py-2.5 pr-3 font-medium text-zinc-900">{e.name}</td>
                    <td className="py-2.5 pr-3 text-zinc-600 text-xs">
                      {e.mobile1}
                      {e.mobile2 && <span className="block text-zinc-400">{e.mobile2}</span>}
                    </td>
                    <td className="py-2.5 pr-3 text-zinc-600 text-xs">
                      {e.district}
                      {e.pincode && <span className="block text-zinc-400">{e.pincode}</span>}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-zinc-600">{e.trackingId || "—"}</td>
                    <td className="py-2.5 pr-3 text-zinc-600">{e.weight ? `${e.weight}g` : "—"}</td>
                    <td className="py-2.5 pr-3">
                      {parseFloat(e.codAmount || "0") > 0
                        ? <span className="text-orange-600 font-medium">₹{e.codAmount}</span>
                        : <span className="text-zinc-400">Prepaid</span>}
                    </td>
                    <td className="py-2.5 pr-3">
                      <button
                        onClick={() => printLabels([e])}
                        title="Print label"
                        className="text-zinc-400 hover:text-zinc-900 transition-colors"
                      >
                        <Printer size={14} />
                      </button>
                    </td>
                    <td className="py-2.5">
                      <button
                        onClick={() => handleRemove(e.id)}
                        title="Remove"
                        className="text-zinc-300 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
