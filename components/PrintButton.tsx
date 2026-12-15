"use client";

export default function PrintButton() {
  return (
    <button className="btn ghost" onClick={() => window.print()}>
      Download as PDF
    </button>
  );
}
