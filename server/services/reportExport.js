import PDFDocument from 'pdfkit';

/**
 * Escape CSV field values (RFC 4180).
 */
function csvCell(value) {
  const s = value == null ? '' : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function csvRow(cells) {
  return cells.map(csvCell).join(',') + '\n';
}

/**
 * Build CSV report from aggregated report data.
 */
export function buildCsvReport(data) {
  let out = '';
  out += csvRow(['TWZ Ltd — Fire Extinguisher Real-Time Report']);
  out += csvRow(['Generated', data.generatedAt]);
  out += csvRow(['Period', data.periodLabel]);
  out += csvRow(['Range', `${data.rangeStart} to ${data.rangeEnd}`]);
  out += csvRow(['Requested By', `${data.requestedBy.name} (${data.requestedBy.role})`]);
  out += '\n';

  out += csvRow(['=== EXTINGUISHER STOCK ===']);
  out += csvRow(['Metric', 'Count']);
  out += csvRow(['Total in stock', data.stock.totalInStock]);
  out += csvRow(['Added in period', data.stock.addedInPeriod]);
  out += csvRow(['Active', data.stock.active]);
  out += csvRow(['Expiring soon', data.stock.expiringSoon]);
  out += csvRow(['Expired', data.stock.expired]);
  out += '\n';

  out += csvRow(['=== INSPECTION STATUS ===']);
  out += csvRow(['Status', 'Count']);
  out += csvRow(['Scheduled', data.inspections.scheduled]);
  out += csvRow(['Completed', data.inspections.completed]);
  out += csvRow(['Cancelled', data.inspections.cancelled]);
  out += csvRow(['Missed', data.inspections.missed]);
  out += '\n';

  out += csvRow(['=== EXPIRED EXTINGUISHERS ===']);
  out += csvRow(['Serial', 'Location', 'Type', 'Expiry Date', 'Company']);
  for (const e of data.expiredExtinguishers) {
    out += csvRow([e.serial, e.location, e.type, e.expiryDate, e.company]);
  }
  out += '\n';

  out += csvRow(['=== INSPECTIONS IN PERIOD ===']);
  out += csvRow(['Date', 'Time', 'Status', 'Serial', 'Location', 'Company']);
  for (const i of data.inspections.inPeriod) {
    out += csvRow([i.date, i.time, i.status, i.serial, i.location, i.company]);
  }
  out += '\n';

  out += csvRow(['=== MAINTENANCE HISTORY IN PERIOD ===']);
  out += csvRow(['Date', 'Type', 'Action', 'Result', 'Conditions', 'Serial', 'Company', 'Inspector']);
  for (const m of data.maintenanceHistory) {
    out += csvRow([m.date, m.type, m.action, m.status, m.conditions, m.serial, m.company, m.inspector]);
  }

  return out;
}

/**
 * Build PDF buffer from aggregated report data with proper formatting.
 */
export function buildPdfReport(data) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ 
        margin: 50, 
        size: 'A4',
        bufferPages: true,
        autoFirstPage: true,
        layout: 'portrait'
      });
      
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(chunks);
        resolve(pdfBuffer);
      });
      doc.on('error', (err) => reject(err));

      // Header with logo area
      doc.fillColor('#e63946').fontSize(20).text('TWZ Ltd', 50, 50);
      doc.fillColor('#000').fontSize(16).text('Fire Safety Management Report', 50, 75);
      
      // Add a line separator
      doc.moveTo(50, 100).lineTo(545, 100).stroke();
      doc.moveDown(2);

      // Report metadata
      doc.fontSize(11).fillColor('#333');
      doc.text(`Generated: ${new Date(data.generatedAt).toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })}`, 50, 120);
      doc.text(`Report Period: ${data.periodLabel}`, 50, 135);
      doc.text(`Date Range: ${data.rangeStart} to ${data.rangeEnd}`, 50, 150);
      doc.text(`Requested by: ${data.requestedBy.name} (${data.requestedBy.role.toUpperCase()})`, 50, 165);
      
      doc.moveDown(2);

      // Executive Summary Box
      doc.rect(50, 200, 495, 80).stroke();
      doc.fontSize(14).fillColor('#e63946').text('Executive Summary', 60, 210);
      doc.fontSize(10).fillColor('#000');
      doc.text(`Total Extinguishers: ${data.stock.totalInStock}`, 60, 230);
      doc.text(`Active: ${data.stock.active} | Expiring Soon: ${data.stock.expiringSoon} | Expired: ${data.stock.expired}`, 60, 245);
      doc.text(`Inspections Completed: ${data.inspections.completed} | Scheduled: ${data.inspections.scheduled}`, 60, 260);
      
      doc.moveDown(3);

      // Stock Analysis
      doc.fontSize(14).fillColor('#e63946').text('Extinguisher Inventory Analysis', 50, 300);
      doc.fontSize(11).fillColor('#000');
      const stockY = 320;
      doc.text(`• Total extinguishers in inventory: ${data.stock.totalInStock}`, 60, stockY);
      doc.text(`• New additions in ${data.periodLabel.toLowerCase()}: ${data.stock.addedInPeriod}`, 60, stockY + 15);
      doc.text(`• Currently active and compliant: ${data.stock.active}`, 60, stockY + 30);
      doc.text(`• Requiring attention (expiring within 30 days): ${data.stock.expiringSoon}`, 60, stockY + 45);
      doc.text(`• Expired and non-compliant: ${data.stock.expired}`, 60, stockY + 60);
      
      doc.moveDown(2);

      // Inspection Status
      doc.fontSize(14).fillColor('#e63946').text('Inspection Activity', 50, 420);
      doc.fontSize(11).fillColor('#000');
      const inspY = 440;
      doc.text(`• Scheduled inspections: ${data.inspections.scheduled}`, 60, inspY);
      doc.text(`• Completed inspections: ${data.inspections.completed}`, 60, inspY + 15);
      doc.text(`• Cancelled inspections: ${data.inspections.cancelled}`, 60, inspY + 30);
      doc.text(`• Missed/overdue inspections: ${data.inspections.missed}`, 60, inspY + 45);
      
      // New page for detailed listings
      doc.addPage();
      
      // Expired Extinguishers Detail
      doc.fontSize(14).fillColor('#e63946').text('Critical: Expired Extinguishers', 50, 50);
      doc.fontSize(10).fillColor('#000');
      
      if (data.expiredExtinguishers.length === 0) {
        doc.text('✓ No expired extinguishers found. All units are compliant.', 60, 75);
      } else {
        doc.text(`⚠️ ${data.expiredExtinguishers.length} expired extinguisher(s) require immediate attention:`, 60, 75);
        
        let yPos = 95;
        data.expiredExtinguishers.slice(0, 35).forEach((e, idx) => {
          if (yPos > 700) {
            doc.addPage();
            yPos = 50;
          }
          
          doc.fontSize(9);
          doc.text(`${idx + 1}. Serial: ${e.serial}`, 60, yPos);
          doc.text(`   Location: ${e.location}`, 60, yPos + 12);
          doc.text(`   Type: ${e.type} | Company: ${e.company}`, 60, yPos + 24);
          doc.text(`   Expired: ${new Date(e.expiryDate).toLocaleDateString()}`, 60, yPos + 36);
          yPos += 55;
        });
        
        if (data.expiredExtinguishers.length > 35) {
          doc.text(`... and ${data.expiredExtinguishers.length - 35} more. See CSV export for complete list.`, 60, yPos + 10);
        }
      }
      
      // Maintenance Summary
      doc.moveDown(2);
      const currentY = doc.y;
      if (currentY > 650) {
        doc.addPage();
      }
      
      doc.fontSize(14).fillColor('#e63946').text(`Maintenance Activities (${data.maintenanceHistory.length} records)`, 50, doc.y);
      doc.fontSize(10).fillColor('#000');
      
      if (data.maintenanceHistory.length === 0) {
        doc.text('No maintenance activities recorded in this period.', 60, doc.y + 20);
      } else {
        doc.text('Recent maintenance activities:', 60, doc.y + 20);
        
        let mainY = doc.y + 40;
        data.maintenanceHistory.slice(0, 20).forEach((m, idx) => {
          if (mainY > 700) {
            doc.addPage();
            mainY = 50;
          }
          
          doc.fontSize(9);
          const dateStr = new Date(m.date).toLocaleDateString();
          doc.text(`${idx + 1}. ${dateStr} - ${m.serial} (${m.company})`, 60, mainY);
          doc.text(`   Action: ${m.action}`, 60, mainY + 12);
          doc.text(`   Result: ${m.status} | Inspector: ${m.inspector}`, 60, mainY + 24);
          mainY += 45;
        });
        
        if (data.maintenanceHistory.length > 20) {
          doc.text(`... and ${data.maintenanceHistory.length - 20} more records.`, 60, mainY + 10);
        }
      }
      
      // Footer
      doc.fontSize(8).fillColor('#666');
      doc.text('This report was generated automatically by TWZ Ltd Fire Safety Management System', 50, 750);
      doc.text(`Report ID: TWZ-${Date.now()}`, 50, 762);
      
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
