import { jsPDF } from 'jspdf';
import { LibraryProfile, PaymentRecord } from '../types';

export function downloadReceiptPdf(receipt: PaymentRecord, profile: LibraryProfile) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 48;
  let y = 56;

  // Outer card border
  doc.setDrawColor(193, 200, 192);
  doc.setLineWidth(1);
  doc.roundedRect(margin - 12, 36, pageW - (margin - 12) * 2, 460, 8, 8);

  // Header - Library Name & Meta
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(13, 55, 33);
  doc.text(profile.name, margin, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(13, 55, 33);
  doc.text('PAYMENT RECEIPT', pageW - margin, y - 4, { align: 'right' });

  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(65, 73, 66);
  doc.text(`${profile.address} · ${profile.phone}`, margin, y);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(25, 28, 27);
  doc.text(receipt.receiptNo, pageW - margin, y, { align: 'right' });

  y += 15;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(65, 73, 66);
  doc.text(profile.email + (profile.gstin ? ` · GSTIN: ${profile.gstin}` : ''), margin, y);
  doc.text(receipt.date, pageW - margin, y, { align: 'right' });

  y += 18;
  doc.setDrawColor(193, 200, 192);
  doc.line(margin, y, pageW - margin, y);

  // Student & Allocation grid
  y += 24;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(110, 117, 111);
  doc.text('STUDENT', margin, y);
  doc.text('ALLOCATION', pageW / 2 + 12, y);

  y += 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(25, 28, 27);
  doc.text(receipt.student, margin, y);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(`Seat ${receipt.seatId} · ${receipt.plan}`, pageW / 2 + 12, y);

  y += 16;
  doc.setFont('courier', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(65, 73, 66);
  doc.text(receipt.phone, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(receipt.slotLabel, pageW / 2 + 12, y);

  y += 15;
  doc.text(receipt.email, margin, y);
  doc.text(`${receipt.startDate}  to  ${receipt.expiryDate}`, pageW / 2 + 12, y);

  // Payment breakdown box
  y += 26;
  doc.setFillColor(242, 244, 241);
  doc.roundedRect(margin, y, pageW - margin * 2, 108, 6, 6, 'F');

  let boxY = y + 24;
  const row = (label: string, val: string, bold = false, green = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(10);
    doc.setTextColor(65, 73, 66);
    doc.text(label, margin + 16, boxY);
    doc.setFont('courier', bold ? 'bold' : 'normal');
    if (green) {
      doc.setTextColor(20, 83, 45);
    } else {
      doc.setTextColor(25, 28, 27);
    }
    doc.text(val, pageW - margin - 16, boxY, { align: 'right' });
    boxY += 20;
  };

  row('Plan fee', `Rs. ${receipt.planFee.toLocaleString('en-IN')}`);
  row('Amount paid', `Rs. ${receipt.amountPaid.toLocaleString('en-IN')}`, true, true);
  row('Balance due', `Rs. ${receipt.balanceDue.toLocaleString('en-IN')}`);

  doc.setDrawColor(193, 200, 192);
  doc.line(margin + 16, boxY - 8, pageW - margin - 16, boxY - 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(65, 73, 66);
  doc.text(`Mode: ${receipt.mode}`, margin + 16, boxY + 6);
  doc.setFont('courier', 'normal');
  doc.text(receipt.utr || '—', pageW - margin - 16, boxY + 6, { align: 'right' });

  // Amount in words
  y += 132;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(110, 117, 111);
  doc.text('AMOUNT IN WORDS', margin, y);
  y += 15;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(25, 28, 27);
  doc.text(receipt.amountWords, margin, y);

  // Stamp & Signatory footer
  y += 28;
  doc.setDrawColor(193, 200, 192);
  doc.line(margin, y, pageW - margin, y);

  y += 24;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(65, 73, 66);
  doc.text(profile.footerNote || 'Fees once paid are not refundable.', margin, y);
  doc.text('This is a computer-generated receipt.', margin, y + 16);

  // Circular PAID stamp drawn cleanly in vector PDF
  const stampX = pageW - margin - 150;
  const stampY = y + 12;
  doc.setDrawColor(13, 55, 33);
  doc.setLineWidth(1.5);
  doc.circle(stampX, stampY, 24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(13, 55, 33);
  doc.text(receipt.balanceDue === 0 ? 'PAID' : 'PARTIAL', stampX, stampY - 2, { align: 'center' });
  doc.setFontSize(7);
  doc.text(profile.name.split(' ')[0] || 'Library', stampX, stampY + 10, { align: 'center' });

  // Authorised Signatory
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(12);
  doc.setTextColor(25, 28, 27);
  doc.text(profile.ownerName, pageW - margin - 48, y + 10, { align: 'center' });
  doc.setDrawColor(193, 200, 192);
  doc.line(pageW - margin - 104, y + 18, pageW - margin, y + 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(65, 73, 66);
  doc.text('Authorised Signatory', pageW - margin - 52, y + 30, { align: 'center' });

  doc.save(`${receipt.receiptNo}.pdf`);
}
