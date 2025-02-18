import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PDFService } from '../PDFService';
import type { SharePair } from '../../types/index';
import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';

// Mock PDFDocument
vi.mock('pdfkit/js/pdfkit.standalone.js', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      on: vi.fn((event, callback) => {
        if (event === 'data') {
          callback(new Uint8Array([1, 2, 3]));
          callback(new Uint8Array([4, 5, 6]));
        }
        if (event === 'end') {
          callback();
        }
      }),
      font: vi.fn().mockReturnThis(),
      fontSize: vi.fn().mockReturnThis(),
      text: vi.fn().mockReturnThis(),
      moveDown: vi.fn().mockReturnThis(),
      image: vi.fn().mockReturnThis(),
      page: {
        height: 800
      },
      end: vi.fn(),
    })),
  };
});

type PDFTextCall = [string, ...(string | number | object)[]];

describe('PDFService', () => {
  let service: PDFService;
  let mockShare: SharePair;
  let mockPDFInstance: any;

  beforeEach(() => {
    service = new PDFService();
    mockShare = {
      index: 1,
      secretShare: 'test-share-data'.repeat(10), // Long enough to test chunking
      keyShare: 'test-share-data'.repeat(10),
      combinedShare: 'test-share-data'.repeat(10),
      qrCode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    };

    vi.clearAllMocks();
    mockPDFInstance = vi.mocked(PDFDocument).mock.results[0]?.value;
  });

  it('generates PDF with all options enabled', async () => {
    const pdfBytes = await service.generateShareDocument(mockShare, {
      includeQR: true,
      includeText: true,
      includeInstructions: true,
    });

    // Verify basic PDF structure
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(PDFDocument).toHaveBeenCalledWith({
      size: 'A4',
      margin: 50,
      font: 'Helvetica',
    });

    // Verify title and share number
    expect(mockPDFInstance.font).toHaveBeenCalledWith('Helvetica-Bold');
    expect(mockPDFInstance.fontSize).toHaveBeenCalledWith(24);
    expect(mockPDFInstance.text).toHaveBeenCalledWith('Secret Share Document', { align: 'center' });
    expect(mockPDFInstance.text).toHaveBeenCalledWith('Share #1', { align: 'center' });

    // Verify QR code
    expect(mockPDFInstance.image).toHaveBeenCalled();

    // Verify share text
    expect(mockPDFInstance.font).toHaveBeenCalledWith('Courier');
    expect(mockPDFInstance.fontSize).toHaveBeenCalledWith(12);
    expect(mockPDFInstance.text).toHaveBeenCalledWith('Share Text (for manual entry):', { align: 'left' });

    // Verify footer
    expect(mockPDFInstance.fontSize).toHaveBeenCalledWith(10);
    expect(mockPDFInstance.text).toHaveBeenCalledWith(
      expect.stringMatching(/Generated on .+/),
      50,
      750,
      { align: 'center' }
    );
  });

  it('generates PDF without QR code', async () => {
    await service.generateShareDocument(mockShare, {
      includeQR: false,
      includeText: true,
      includeInstructions: true,
    });

    const imageCalls = vi.mocked(mockPDFInstance.image).mock.calls;
    expect(imageCalls.length).toBe(0);
  });

  it('generates PDF without text', async () => {
    await service.generateShareDocument(mockShare, {
      includeQR: true,
      includeText: false,
      includeInstructions: true,
    });

    const textCalls = vi.mocked(mockPDFInstance.text).mock.calls as PDFTextCall[];
    expect(textCalls.find(call => call[0] === 'Share Text (for manual entry):')).toBeUndefined();
  });

  it('generates PDF without instructions', async () => {
    await service.generateShareDocument(mockShare, {
      includeQR: true,
      includeText: true,
      includeInstructions: false,
    });

    const textCalls = vi.mocked(mockPDFInstance.text).mock.calls as PDFTextCall[];
    expect(textCalls.find(call => call[0] === 'Important Instructions')).toBeUndefined();
  });

  it('handles invalid QR code data', async () => {
    const invalidShare = { ...mockShare, qrCode: 'invalid-base64-data' };
    
    await expect(service.generateShareDocument(invalidShare, {
      includeQR: true,
      includeText: true,
      includeInstructions: true,
    })).rejects.toThrow('Failed to generate PDF document');
  });

  it('handles PDF generation errors', async () => {
    // Mock PDF generation error
    vi.mocked(PDFDocument).mockImplementationOnce(() => {
      throw new Error('PDF generation failed');
    });

    await expect(service.generateShareDocument(mockShare, {
      includeQR: true,
      includeText: true,
      includeInstructions: true,
    })).rejects.toThrow('Failed to generate PDF document');
  });

  it('chunks long share text correctly', async () => {
    const longShare = { ...mockShare, share: 'a'.repeat(200) };
    
    await service.generateShareDocument(longShare, {
      includeQR: false,
      includeText: true,
      includeInstructions: false,
    });

    // Verify that text is chunked into 64-character segments
    const textCalls = vi.mocked(mockPDFInstance.text).mock.calls as PDFTextCall[];
    const shareTextCalls = textCalls.filter(call => 
      typeof call[0] === 'string' && call[0].startsWith('a')
    );
    
    shareTextCalls.forEach(call => {
      expect(call[0].length).toBeLessThanOrEqual(64);
    });
  });

  it('includes all required instructions', async () => {
    await service.generateShareDocument(mockShare, {
      includeQR: true,
      includeText: true,
      includeInstructions: true,
    });

    const textCalls = vi.mocked(mockPDFInstance.text).mock.calls as PDFTextCall[];
    
    // Verify instruction headers and key points
    expect(textCalls.some(call => call[0] === 'Important Instructions')).toBe(true);
    expect(textCalls.some(call => call[0].includes('Keep this document in a safe place'))).toBe(true);
    expect(textCalls.some(call => call[0].includes('To recover the secret:'))).toBe(true);
    expect(textCalls.some(call => call[0].includes('Security Tips:'))).toBe(true);
  });
}); 