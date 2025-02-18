import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';
import { SharePair, PDFOptions } from '../types/index';

export class PDFService {
  /**
   * Generates a PDF document for a share pair
   */
  public async generateShareDocument(
    share: SharePair,
    options: PDFOptions
  ): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 50,
          font: 'Helvetica',
        });

        const chunks: Uint8Array[] = [];
        doc.on('data', (chunk: Uint8Array) => chunks.push(chunk));
        doc.on('end', () => {
          const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
          const result = new Uint8Array(totalLength);
          let offset = 0;
          for (const chunk of chunks) {
            result.set(chunk, offset);
            offset += chunk.length;
          }
          resolve(result);
        });

        // Add title and share number
        doc
          .font('Helvetica-Bold')
          .fontSize(24)
          .text(`Share #${share.index + 1}`, { align: 'center' })
          .moveDown();

        // Add QR code if requested
        if (options.includeQR) {
          try {
            doc.image(share.qrCode, {
              fit: [300, 300],
              align: 'center',
            });
            doc.moveDown();
          } catch (error) {
            console.error('QR code processing error:', error);
            throw new Error('Failed to process QR code data');
          }
        }

        // Add share text if requested
        if (options.includeText) {
          // Secret Share
          doc
            .font('Helvetica-Bold')
            .fontSize(14)
            .text('Secret Share:', { align: 'left' })
            .moveDown(0.5);

          doc
            .font('Courier')
            .fontSize(12);

          // Split the share string into chunks for better readability
          const secretChunks = share.secretShare.match(/.{1,64}/g) || [];
          secretChunks.forEach((chunk: string) => {
            doc.text(chunk, { align: 'left' });
          });
          doc.moveDown();

          // Key Share
          doc
            .font('Helvetica-Bold')
            .fontSize(14)
            .text('Key Share:', { align: 'left' })
            .moveDown(0.5);

          doc
            .font('Courier')
            .fontSize(12);

          const keyChunks = share.keyShare.match(/.{1,64}/g) || [];
          keyChunks.forEach((chunk: string) => {
            doc.text(chunk, { align: 'left' });
          });
          doc.moveDown();
        }

        // Add instructions if requested
        if (options.includeInstructions) {
          this.addInstructions(doc);
        }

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
        const doc = new PDFDocument({
          size: "A4",
          margin: 50,
          font: "Helvetica",
        });

        const chunks: Uint8Array[] = [];
        doc.on("data", (chunk: Uint8Array) => chunks.push(chunk));
        doc.on("end", () => {
          const totalLength = chunks.reduce(
            (acc, chunk) => acc + chunk.length,
            0
          );
          const result = new Uint8Array(totalLength);
          let offset = 0;
          for (const chunk of chunks) {
            result.set(chunk, offset);
            offset += chunk.length;
          }
          resolve(result);
        });

        // Add title page
        doc
          .font("Helvetica-Bold")
          .fontSize(24)
          .text("Secret Shares Document", { align: "center" })
          .moveDown();

        doc
          .font("Helvetica")
          .fontSize(14)
          .text("This document contains all shares for your secret.", {
            align: "center",
          })
          .moveDown()
          .text(
            "Keep each share secure and distribute them to trusted individuals.",
            { align: "center" }
          )
          .moveDown(2);

        // Add each share on a new page
        shares.forEach((share) => {
          doc.addPage();

          // Add share number
          doc
            .font("Helvetica-Bold")
            .fontSize(24)
            .text(`Share #${share.index + 1}`, { align: "center" })
            .moveDown();

          // Add QR code
          doc.image(share.qrCode, {
            fit: [300, 300],
            align: "center",
          });
          doc.moveDown();

          // Add share text
          // Secret Share
          doc
            .font("Helvetica-Bold")
            .fontSize(14)
            .text("Secret Share:", { align: "left" })
            .moveDown(0.5);

          doc.font("Courier").fontSize(12);

          const secretChunks = share.secretShare.match(/.{1,64}/g) || [];
          secretChunks.forEach((chunk: string) => {
            doc.text(chunk, { align: "left" });
          });
          doc.moveDown();

          // Key Share
          doc
            .font("Helvetica-Bold")
            .fontSize(14)
            .text("Key Share:", { align: "left" })
            .moveDown(0.5);

          doc.font("Courier").fontSize(12);

          const keyChunks = share.keyShare.match(/.{1,64}/g) || [];
          keyChunks.forEach((chunk: string) => {
            doc.text(chunk, { align: "left" });
          });
          doc.moveDown();

          // Add instructions
          this.addInstructions(doc);
        });

        doc.end();
      } catch (error: unknown) {
        console.error('PDF generation failed:', error);
        reject(new Error('Failed to generate PDF document'));
      }
    });
  }

  /**
   * Adds recovery instructions to the PDF document
   */
  private addInstructions(doc: PDFKit.PDFDocument): void {
    doc
      .font('Helvetica-Bold')
      .fontSize(16)
      .text('Important Instructions', { align: 'left' })
      .moveDown();

    const instructions = [
      'Keep this document in a safe place.',
      'This share contains both a secret share and a key share. You need both types to recover the secret.',
      'To recover the secret:',
      '1. Gather the required number of shares',
      '2. Visit the recovery page on our website',
      '3. Scan the QR code or enter the share text manually',
      '4. Repeat for each share until the secret is recovered',
      '',
      'Security Tips:',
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

