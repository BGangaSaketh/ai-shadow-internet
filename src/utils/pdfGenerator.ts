import { jsPDF } from "jspdf";

export interface IntelligenceReportData {
  id: string;
  title: string;
  date: string;
  classification: string;
  summary: string;
  activeThreats?: any[];
  threatLevel?: string;
  primaryCampaign?: string;
  topTargetedSector?: string;
  predictedNextTarget?: string;
  recommendedActions?: string[];
  isDemo?: boolean;
}

export class IntelligenceReportBuilder {
  private doc: jsPDF;
  private pageW = 210;
  private pageH = 297;
  private margin = 20;
  private contentW = 210 - 40; // pageW - margin * 2
  private cursorY = 20;
  private pageNum = 1;
  private reportType = "THREAT INTELLIGENCE BRIEFING";

  // Colors
  private colors = {
    darkNavy: [8, 16, 24],
    cyan: [0, 229, 255],
    emerald: [0, 255, 200],
    critical: [255, 77, 109],
    high: [255, 138, 76],
    medium: [245, 196, 81],
    bodyText: [30, 41, 59],
    mutedText: [100, 116, 139],
    bg: [250, 250, 250], // Very light gray
    white: [255, 255, 255],
  };

  constructor(reportType?: string) {
    if (reportType) this.reportType = reportType;
    this.doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });
    // Set default background
    this.doc.setFillColor(this.colors.bg[0], this.colors.bg[1], this.colors.bg[2]);
    this.doc.rect(0, 0, this.pageW, this.pageH, "F");
  }

  private drawHeader() {
    this.doc.setFillColor(this.colors.darkNavy[0], this.colors.darkNavy[1], this.colors.darkNavy[2]);
    this.doc.rect(0, 0, this.pageW, 35, "F");

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(16);
    this.doc.setTextColor(this.colors.white[0], this.colors.white[1], this.colors.white[2]);
    this.doc.text("AI SHADOW INTERNET", this.margin, 15);

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8);
    this.doc.setTextColor(this.colors.cyan[0], this.colors.cyan[1], this.colors.cyan[2]);
    this.doc.text("CYBER THREAT INTELLIGENCE PLATFORM", this.margin, 21);

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(10);
    this.doc.setTextColor(this.colors.white[0], this.colors.white[1], this.colors.white[2]);
    this.doc.text(this.reportType, this.margin, 28);
    
    // Thin Cyan Divider
    this.doc.setDrawColor(this.colors.cyan[0], this.colors.cyan[1], this.colors.cyan[2]);
    this.doc.setLineWidth(0.5);
    this.doc.line(0, 35, this.pageW, 35);
  }

  private drawFooter() {
    this.doc.setFillColor(this.colors.white[0], this.colors.white[1], this.colors.white[2]);
    this.doc.rect(0, this.pageH - 15, this.pageW, 15, "F");

    this.doc.setDrawColor(200, 205, 210);
    this.doc.setLineWidth(0.2);
    this.doc.line(this.margin, this.pageH - 15, this.pageW - this.margin, this.pageH - 15);

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(8);
    this.doc.setTextColor(this.colors.darkNavy[0], this.colors.darkNavy[1], this.colors.darkNavy[2]);
    this.doc.text("AI SHADOW INTERNET", this.margin, this.pageH - 7);

    this.doc.setFont("helvetica", "normal");
    this.doc.setTextColor(this.colors.mutedText[0], this.colors.mutedText[1], this.colors.mutedText[2]);
    this.doc.text("THREAT INTELLIGENCE OPERATIONS CENTER", this.margin + 40, this.pageH - 7);
    
    this.doc.text(`PAGE ${this.pageNum}`, this.pageW - this.margin - 10, this.pageH - 7);
  }

  private checkPageBreak(requiredSpace: number) {
    if (this.cursorY + requiredSpace > this.pageH - 20) {
      this.drawFooter();
      this.doc.addPage();
      this.pageNum++;
      
      this.doc.setFillColor(this.colors.bg[0], this.colors.bg[1], this.colors.bg[2]);
      this.doc.rect(0, 0, this.pageW, this.pageH, "F");
      
      this.drawHeader();
      this.cursorY = 50;
    }
  }

  private drawSectionHeader(title: string) {
    this.checkPageBreak(15);
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(11);
    this.doc.setTextColor(this.colors.darkNavy[0], this.colors.darkNavy[1], this.colors.darkNavy[2]);
    this.doc.text(title.toUpperCase(), this.margin, this.cursorY);
    
    this.cursorY += 2;
    this.doc.setDrawColor(this.colors.cyan[0], this.colors.cyan[1], this.colors.cyan[2]);
    this.doc.setLineWidth(0.5);
    this.doc.line(this.margin, this.cursorY, this.margin + 20, this.cursorY);
    this.doc.setDrawColor(220, 225, 230);
    this.doc.setLineWidth(0.2);
    this.doc.line(this.margin + 20, this.cursorY, this.pageW - this.margin, this.cursorY);
    
    this.cursorY += 8;
  }

  public buildCoverPage(data: IntelligenceReportData) {
    this.drawHeader();

    // Metadata Right Aligned in Header
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(7);
    this.doc.setTextColor(this.colors.mutedText[0], this.colors.mutedText[1], this.colors.mutedText[2]);
    this.doc.text(`GENERATED: ${data.date} UTC`, this.pageW - this.margin - 50, 15);
    this.doc.text(`REPORT ID: ${data.id.toUpperCase()}`, this.pageW - this.margin - 50, 20);

    // Classification Badge
    let badgeColor = this.colors.emerald;
    let classificationText = data.classification || "INTERNAL // AI-GENERATED";
    
    if (data.isDemo) {
      badgeColor = this.colors.high; // Orange for demo
      classificationText = "DEMONSTRATION DATASET - NOT LIVE";
    } else if (classificationText.includes("RED")) {
      badgeColor = this.colors.critical;
    } else if (classificationText.includes("AMBER")) {
      badgeColor = this.colors.high;
    }

    this.doc.setFillColor(badgeColor[0], badgeColor[1], badgeColor[2]);
    this.doc.rect(this.pageW - this.margin - 52, 24, 52, 6, "F");
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(6.5);
    this.doc.setTextColor(this.colors.darkNavy[0], this.colors.darkNavy[1], this.colors.darkNavy[2]);
    this.doc.text(classificationText, this.pageW - this.margin - 50, 28);

    this.cursorY = 55;

    // Report Title
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(18);
    this.doc.setTextColor(this.colors.darkNavy[0], this.colors.darkNavy[1], this.colors.darkNavy[2]);
    const titleLines = this.doc.splitTextToSize(data.title, this.contentW);
    this.doc.text(titleLines, this.margin, this.cursorY);
    this.cursorY += titleLines.length * 8 + 10;
    
    return this;
  }

  public buildExecutiveSummary(summary: string) {
    this.drawSectionHeader("Executive Summary");
    
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(this.colors.bodyText[0], this.colors.bodyText[1], this.colors.bodyText[2]);
    const textLines = this.doc.splitTextToSize(summary, this.contentW);
    
    this.checkPageBreak(textLines.length * 5 + 10);
    this.doc.text(textLines, this.margin, this.cursorY);
    this.cursorY += textLines.length * 5 + 10;
    return this;
  }

  public buildTechnicalIntel(data: IntelligenceReportData) {
    this.drawSectionHeader("Threat Overview");

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(9);
    this.doc.setTextColor(this.colors.darkNavy[0], this.colors.darkNavy[1], this.colors.darkNavy[2]);

    const drawRow = (label: string, value: string) => {
      this.checkPageBreak(8);
      this.doc.setFont("helvetica", "bold");
      this.doc.setTextColor(this.colors.mutedText[0], this.colors.mutedText[1], this.colors.mutedText[2]);
      this.doc.text(label, this.margin, this.cursorY);
      
      this.doc.setFont("helvetica", "normal");
      this.doc.setTextColor(this.colors.bodyText[0], this.colors.bodyText[1], this.colors.bodyText[2]);
      this.doc.text(value, this.margin + 50, this.cursorY);
      this.cursorY += 6;
    };

    if (data.threatLevel) drawRow("Threat Level", data.threatLevel.toUpperCase());
    if (data.primaryCampaign) drawRow("Primary Campaign", data.primaryCampaign);
    if (data.topTargetedSector) drawRow("Targeted Sector", data.topTargetedSector);
    if (data.predictedNextTarget) drawRow("Predicted Next Target", data.predictedNextTarget);
    
    this.cursorY += 5;
    
    if (data.activeThreats && data.activeThreats.length > 0) {
      this.drawSectionHeader(`Active Campaigns & Artifacts (${data.activeThreats.length})`);
      
      data.activeThreats.slice(0, 15).forEach((t, i) => {
        this.checkPageBreak(12);
        
        // Simple bounding box for artifact
        this.doc.setFillColor(255, 255, 255);
        this.doc.setDrawColor(230, 235, 240);
        this.doc.setLineWidth(0.2);
        this.doc.rect(this.margin, this.cursorY - 4, this.contentW, 10, "FD");

        this.doc.setFont("helvetica", "bold");
        this.doc.setFontSize(8.5);
        this.doc.setTextColor(this.colors.darkNavy[0], this.colors.darkNavy[1], this.colors.darkNavy[2]);
        this.doc.text(`[${t.time}] ${t.category.toUpperCase()} - ${t.attackerActor || "Unknown"}`, this.margin + 3, this.cursorY);
        
        this.doc.setFont("helvetica", "normal");
        this.doc.setTextColor(this.colors.mutedText[0], this.colors.mutedText[1], this.colors.mutedText[2]);
        this.doc.text(`Vector: ${t.sourceCountry} -> ${t.targetCountry} (${t.severity.toUpperCase()})`, this.margin + 3, this.cursorY + 4);
        
        this.cursorY += 8;
      });
      
      if (data.activeThreats.length > 15) {
        this.cursorY += 4;
        this.doc.setFont("helvetica", "italic");
        this.doc.setFontSize(8);
        this.doc.setTextColor(this.colors.mutedText[0], this.colors.mutedText[1], this.colors.mutedText[2]);
        this.doc.text(`... and ${data.activeThreats.length - 15} additional artifacts omitted.`, this.margin, this.cursorY);
        this.cursorY += 8;
      }
    }
    
    return this;
  }

  public buildRecommendations(actions: string[]) {
    if (!actions || actions.length === 0) return this;
    
    this.drawSectionHeader("Recommended Actions");

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9);
    this.doc.setTextColor(this.colors.bodyText[0], this.colors.bodyText[1], this.colors.bodyText[2]);

    actions.forEach((action, idx) => {
      const lines = this.doc.splitTextToSize(`${idx + 1}. ${action}`, this.contentW - 5);
      this.checkPageBreak(lines.length * 5 + 4);
      
      this.doc.setFont("helvetica", "bold");
      this.doc.setTextColor(this.colors.cyan[0], this.colors.cyan[1], this.colors.cyan[2]);
      this.doc.text(`${idx + 1}.`, this.margin, this.cursorY);
      
      this.doc.setFont("helvetica", "normal");
      this.doc.setTextColor(this.colors.bodyText[0], this.colors.bodyText[1], this.colors.bodyText[2]);
      this.doc.text(lines.map(l => l.replace(/^\d+\.\s*/, '')), this.margin + 5, this.cursorY);
      
      this.cursorY += lines.length * 5 + 4;
    });

    this.cursorY += 5;
    return this;
  }

  public buildAppendix(isDemo: boolean) {
    this.drawSectionHeader("Disclaimer");

    this.doc.setFont("helvetica", "italic");
    this.doc.setFontSize(8);
    this.doc.setTextColor(this.colors.mutedText[0], this.colors.mutedText[1], this.colors.mutedText[2]);
    
    let disclaimer = "AI-generated intelligence must be validated by qualified security analysts before operational action. Telemetry metrics aggregated in this brief represent active alerts processed by AI Shadow Internet sensor gates. Persisted database records are combined with active threat intelligence feeds.";
    
    if (isDemo) {
      disclaimer += " For operational compliance, this report explicitly contains simulated demonstration drill signals which do not reflect live active operational threats.";
    }
    
    const lines = this.doc.splitTextToSize(disclaimer, this.contentW);
    this.checkPageBreak(lines.length * 4 + 10);
    this.doc.text(lines, this.margin, this.cursorY);
    this.cursorY += lines.length * 4 + 10;
    
    this.drawFooter();
    return this;
  }

  public save(filename: string) {
    savePdfBlob(this.doc, filename);
  }
}

/**
 * Reliable cross-environment PDF download.
 * jsPDF.save() can break in SSR frameworks (TanStack Start / Nitro).
 * This uses explicit Blob + anchor click to guarantee .pdf download.
 */
export function savePdfBlob(doc: jsPDF, filename: string) {
  const blob = doc.output("blob");
  const pdfBlob = new Blob([blob], { type: "application/pdf" });
  const url = URL.createObjectURL(pdfBlob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function generateIntelligenceReport(data: IntelligenceReportData) {
  const builder = new IntelligenceReportBuilder();
  
  builder.buildCoverPage(data);
  builder.buildExecutiveSummary(data.summary);
  builder.buildTechnicalIntel(data);
  
  if (data.recommendedActions && data.recommendedActions.length > 0) {
    builder.buildRecommendations(data.recommendedActions);
  }
  
  builder.buildAppendix(data.isDemo || false);
  
  builder.save(`report_${data.id}.pdf`);
}

