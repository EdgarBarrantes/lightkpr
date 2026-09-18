import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';
import { SharePair, PDFOptions } from '../types/index';

export class PDFService {
  /**
   * Generates a PDF document for a share pair
   */
  public async generateShareDocument(share: SharePair, options: PDFOptions): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ size: 'A4', margin: 50, font: 'Helvetica' });
        const chunks: Uint8Array[] = [];
        doc.on('data', (chunk: Uint8Array) => chunks.push(chunk));
        doc.on('end', () => resolve(this.join(chunks)));

        this.addShare(doc, share, options);
        doc.end();
      } catch (error: unknown) {
        console.error('PDF generation failed:', error);
        reject(new Error('Failed to generate PDF document'));
      }
    });
  }

  /**
   * Generates a PDF document containing all shares
   */
  public async generateAllSharesDocument(shares: SharePair[]): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ size: 'A4', margin: 50, font: 'Helvetica' });
        const chunks: Uint8Array[] = [];
        doc.on('data', (chunk: Uint8Array) => chunks.push(chunk));
        doc.on('end', () => resolve(this.join(chunks)));

        doc.font('Helvetica-Bold').fontSize(24).text('Beacon Shares', { align: 'center' }).moveDown();
        doc
          .font('Helvetica')
          .fontSize(14)
          .text('This document contains every share of your beacon.', { align: 'center' })
          .moveDown()
          .text('Keep each share secure and distribute them to trusted individuals. Anyone holding enough shares can restore the beacon.', {
            align: 'center',
          })
          .moveDown(2);

        shares.forEach((share) => {
          doc.addPage();
          this.addShare(doc, share, { includeQR: true, includeText: true, includeInstructions: true });
        });

        doc.end();
      } catch (error: unknown) {
        console.error('PDF generation failed:', error);
        reject(new Error('Failed to generate PDF document'));
      }
    });
  }

  private addShare(doc: PDFKit.PDFDocument, share: SharePair, options: PDFOptions): void {
    doc.font('Helvetica-Bold').fontSize(24).text(`Share #${share.index + 1}`, { align: 'center' }).moveDown();

    if (options.includeQR) {
      if (share.qrCode) {
        try {
          doc.image(share.qrCode, { fit: [300, 300], align: 'center' });
          doc.moveDown();
        } catch (error) {
          console.error('QR code processing error:', error);
          throw new Error('Failed to process QR code data');
        }
      } else {
        doc
          .font('Helvetica')
          .fontSize(11)
          .text('This share is too large for a QR code. Copy the share data below into the restore page.', { align: 'center' })
          .moveDown();
      }
    }

    if (options.includeText) {
      doc.font('Helvetica-Bold').fontSize(14).text('Share data (paste this exactly into the restore page):', { align: 'left' }).moveDown(0.5);
      doc.font('Courier').fontSize(9);
      const lines = share.combinedShare.match(/.{1,90}/g) || [];
      lines.forEach((line: string) => doc.text(line, { align: 'left' }));
      doc.moveDown();
      if (share.algorithm && share.algorithm !== 'AES-GCM') {
        doc.font('Helvetica').fontSize(10).text(`Encryption: ${share.algorithm} hybrid (ML-KEM + AES-256-GCM)`).moveDown();
      }
    }

    if (options.includeInstructions) {
      this.addInstructions(doc);
    }
  }

  private join(chunks: Uint8Array[]): Uint8Array {
    const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    return result;
  }

  /**
   * Adds recovery instructions to the PDF document
   */
  private addInstructions(doc: PDFKit.PDFDocument): void {
    doc.font('Helvetica-Bold').fontSize(16).text('Important Instructions', { align: 'left' }).moveDown();

    const instructions = [
      'Keep this document in a safe place.',
      'This share contains part of the encrypted beacon and part of its key. Nothing can be read from a single share.',
      'To restore the beacon:',
      '1. Gather the required number of shares',
      '2. Visit the restore page on the LightKPR website (no account needed)',
      '3. Scan the QR code, or paste the share data exactly as printed',
      '4. Repeat for each share until the beacon is restored',
      '',
      'Security tips:',
      '• Store shares in different physical locations',
      '• Never store all shares in the same place',
      '• Consider giving shares to trusted individuals',
      '• Make backup copies of each share',
    ];

    doc.font('Helvetica').fontSize(12);
    instructions.forEach((instruction) => {
      doc.text(instruction, { align: 'left' });
      if (instruction === '') doc.moveDown(0.5);
    });
  }
}
