<?php

namespace App\Services;

use App\Models\Enrollment;
use App\Models\Fee;
use App\Models\FeeReceipt;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class FeeReceiptPdfService
{
    protected const PAGE_WIDTH = 595.28;
    protected const PAGE_HEIGHT = 841.89;

    /**
     * Create a new fee receipt record.
     *
     * @param array $data
     * @return FeeReceipt
     */
    public function createReceipt(array $data): FeeReceipt
    {
        return DB::transaction(function () use ($data) {
            $enrollment = Enrollment::with('course')->findOrFail($data['enrollment_id']);
            $course = $enrollment->course;

            $totalCourseFee = isset($data['total_course_fee'])
                ? (float) $data['total_course_fee']
                : (float) ($course?->fee ?? $enrollment->course_fee ?? 0);

            $discount = isset($data['discount'])
                ? (float) $data['discount']
                : 0.0;

            $netFee = max(0, $totalCourseFee - $discount);
            $amountPaid = isset($data['amount_paid']) ? (float) $data['amount_paid'] : 0.0;

            $remainingBalance = isset($data['remaining_balance'])
                ? (float) $data['remaining_balance']
                : max(0, $netFee - $amountPaid);

            $status = $data['status'] ?? ($remainingBalance <= 0 ? 'paid' : ($amountPaid > 0 ? 'partial' : 'pending'));
            $receiptNumber = $this->generateReceiptNumber();

            return FeeReceipt::create([
                'receipt_number' => $receiptNumber,
                'enrollment_id' => $enrollment->id,
                'fee_id' => $data['fee_id'] ?? null,
                'student_name' => $enrollment->full_name,
                'enrollment_number' => $enrollment->enrollment_number,
                'course_id' => $enrollment->course_id,
                'course_name' => $enrollment->course_title ?: ($course?->title ?? 'General Course'),
                'batch_name' => $enrollment->batch_name ?: 'Regular Batch',
                'receipt_type' => $data['receipt_type'] ?? 'installment',
                'total_course_fee' => $totalCourseFee,
                'discount' => $discount,
                'net_fee' => $netFee,
                'amount_paid' => $amountPaid,
                'remaining_balance' => $remainingBalance,
                'payment_method' => $data['payment_method'] ?? 'cash',
                'payment_date' => $data['payment_date'] ?? now()->toDateString(),
                'received_by' => $data['received_by'] ?? 'Admin Accounts',
                'notes' => $data['notes'] ?? 'Fee payment received',
                'status' => $status,
            ]);
        });
    }

    /**
     * Generate unique receipt serial number.
     * Format: RCP-YYYYMMDD-XXXX
     *
     * @return string
     */
    public function generateReceiptNumber(): string
    {
        $datePart = date('Ymd');
        do {
            $rand = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $number = "RCP-{$datePart}-{$rand}";
        } while (FeeReceipt::where('receipt_number', $number)->exists());

        return $number;
    }

    /**
     * Build native PDF binary stream containing dual-copy voucher (Student Copy & Office Copy).
     *
     * @param FeeReceipt $receipt
     * @return string
     */
    public function buildPdfBytes(FeeReceipt $receipt): string
    {
        $PW = self::PAGE_WIDTH;
        $PH = self::PAGE_HEIGHT;

        $slipHeight = ($PH - 40) / 2; // ~400pt per slip

        // Vector commands for the page
        $stream = "";

        // Render Student Copy (Top Slip: Y = PH - slipHeight - 15 to PH - 15)
        $stream .= $this->renderSlipGraphics($receipt, 20, $PH - $slipHeight - 15, $PW - 40, $slipHeight, "STUDENT COPY");

        // Render Cut Line in the middle
        $midY = $PH / 2;
        $stream .= "q\n0.5 0.5 0.5 RG [3 3] 0 d 1 w\n";
        $stream .= sprintf("20 %.2f m %.2f %.2f l S\n", $midY, $PW - 20, $midY);
        $stream .= "Q\n";
        $stream .= "BT\n/F1 8 Tf 0.4 0.4 0.4 rg\n";
        $stream .= sprintf("1 0 0 1 %.2f %.2f Tm (--- [Cut Along Dotted Line] ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------) Tj\n", 25.0, $midY + 3);
        $stream .= "ET\n";

        // Render Office Copy (Bottom Slip: Y = 15 to 15 + slipHeight)
        $stream .= $this->renderSlipGraphics($receipt, 20, 15, $PW - 40, $slipHeight, "OFFICE COPY");

        // Assemble standard PDF objects
        $objects = [];
        $offsets = [];

        $objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
        $objects[2] = "<< /Type /Pages /Kids [3 0 R] /Count 1 >>";
        $objects[3] = sprintf(
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2f %.2f] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>",
            $PW,
            $PH
        );

        $objects[4] = sprintf("<< /Length %d >>\nstream\n%s\nendstream", strlen($stream), $stream);
        $objects[5] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
        $objects[6] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>";

        $pdf = "%PDF-1.4\n";
        for ($i = 1; $i <= 6; $i++) {
            $offsets[$i] = strlen($pdf);
            $pdf .= "{$i} 0 obj\n" . $objects[$i] . "\nendobj\n";
        }

        $xrefPos = strlen($pdf);
        $pdf .= "xref\n0 7\n";
        $pdf .= "0000000000 65535 f \n";
        for ($i = 1; $i <= 6; $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }

        $pdf .= "trailer\n<< /Size 7 /Root 1 0 R >>\n";
        $pdf .= "startxref\n{$xrefPos}\n%%EOF";

        return $pdf;
    }

    /**
     * Render vector graphics and text for one receipt slip.
     */
    protected function renderSlipGraphics(FeeReceipt $receipt, float $x, float $y, float $w, float $h, string $copyType): string
    {
        $out = "";
        $esc = fn(string $s) => str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $s);

        // Outer slip border
        $out .= "q\n";
        $out .= "0.15 0.23 0.45 RG 1.5 w\n"; // Dark slate blue border
        $out .= sprintf("%.2f %.2f %.2f %.2f re S\n", $x, $y, $w, $h);

        // Header Background Banner
        $headerH = 50.0;
        $headerY = $y + $h - $headerH;
        $out .= "0.12 0.24 0.55 rg\n"; // Royal blue banner
        $out .= sprintf("%.2f %.2f %.2f %.2f re f\n", $x, $headerY, $w, $headerH);
        $out .= "Q\n";

        // Header Text
        $out .= "BT\n";
        $out .= "1 1 1 rg\n"; // White text
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 13 Tf (THE GLOBAL ENGLISH & COMPUTER ACADEMY) Tj\n", $x + 14, $headerY + 30);
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 8.5 Tf (Railway Road Bannu, Near Masjid Bajan - Tel: 0331 5850150 | info@globalacademy.com.pk) Tj\n", $x + 14, $headerY + 16);
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 9.5 Tf ([ %s ]) Tj\n", $x + $w - 110, $headerY + 30, $esc($copyType));
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 8 Tf (%s) Tj\n", $x + $w - 110, $headerY + 16, $esc($receipt->receipt_number));
        $out .= "ET\n";

        // Subheader Title Bar
        $subH = 18.0;
        $subY = $headerY - $subH;
        $out .= "q\n0.92 0.95 0.99 rg\n";
        $out .= sprintf("%.2f %.2f %.2f %.2f re f\n", $x, $subY, $w, $subH);
        $out .= "0.7 0.8 0.9 RG 0.5 w\n";
        $out .= sprintf("%.2f %.2f %.2f %.2f re S\n", $x, $subY, $w, $subH);
        $out .= "Q\n";

        $out .= "BT\n";
        $out .= "0.1 0.2 0.4 rg\n";
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (FEE PAYMENT RECEIPT / CHALLAN SLIP) Tj\n", $x + 14, $subY + 5);
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 8 Tf (Payment Date: %s) Tj\n", $x + $w - 150, $subY + 5, $receipt->payment_date ? date('d-M-Y', strtotime($receipt->payment_date)) : date('d-M-Y'));
        $out .= "ET\n";

        // Student Info Grid (2 Columns)
        $infoY = $subY - 65;
        $out .= "BT\n";
        $out .= "0.15 0.15 0.15 rg\n";

        // Left Col
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (Student Name:) Tj /F1 8.5 Tf (  %s) Tj\n", $x + 14, $infoY + 45, $esc($receipt->student_name));
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (Enrollment #:) Tj /F1 8.5 Tf (  %s) Tj\n", $x + 14, $infoY + 30, $esc($receipt->enrollment_number));
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (Course Enrolled:) Tj /F1 8.5 Tf (  %s) Tj\n", $x + 14, $infoY + 15, $esc($receipt->course_name));
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (Batch Name:) Tj /F1 8.5 Tf (  %s) Tj\n", $x + 14, $infoY, $esc($receipt->batch_name ?: 'N/A'));

        // Right Col
        $rColX = $x + ($w / 2) + 20;
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (Receipt Serial #:) Tj /F2 8.5 Tf (  %s) Tj\n", $rColX, $infoY + 45, $esc($receipt->receipt_number));
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (Receipt Type:) Tj /F1 8.5 Tf (  %s) Tj\n", $rColX, $infoY + 30, strtoupper($esc($receipt->receipt_type)));
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (Payment Method:) Tj /F1 8.5 Tf (  %s) Tj\n", $rColX, $infoY + 15, strtoupper($esc($receipt->payment_method ?: 'Cash')));
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (Payment Status:) Tj /F2 8.5 Tf (  %s) Tj\n", $rColX, $infoY, strtoupper($esc($receipt->status)));
        $out .= "ET\n";

        // Financial Breakdown Table
        $tblY = $infoY - 95;
        $tblH = 80.0;
        $tblW = $w - 28;
        $tblX = $x + 14;

        // Table Header
        $out .= "q\n0.2 0.3 0.5 rg\n";
        $out .= sprintf("%.2f %.2f %.2f %.2f re f\n", $tblX, $tblY + $tblH - 18, $tblW, 18);
        $out .= "Q\n";

        $out .= "BT\n1 1 1 rg\n";
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8 Tf (Fee Description / Particulars) Tj\n", $tblX + 8, $tblY + $tblH - 13);
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8 Tf (Course Fee) Tj\n", $tblX + ($tblW * 0.42), $tblY + $tblH - 13);
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8 Tf (Discount) Tj\n", $tblX + ($tblW * 0.60), $tblY + $tblH - 13);
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8 Tf (Paid This Slip) Tj\n", $tblX + ($tblW * 0.76), $tblY + $tblH - 13);
        $out .= "ET\n";

        // Table Row 1
        $out .= "BT\n0.15 0.15 0.15 rg\n";
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 8 Tf (%s Tuition Fee) Tj\n", $tblX + 8, $tblY + $tblH - 35, $esc($receipt->course_name));
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 8 Tf (PKR %.2f) Tj\n", $tblX + ($tblW * 0.42), $tblY + $tblH - 35, (float)$receipt->total_course_fee);
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 8 Tf (PKR %.2f) Tj\n", $tblX + ($tblW * 0.60), $tblY + $tblH - 35, (float)$receipt->discount);
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (PKR %.2f) Tj\n", $tblX + ($tblW * 0.76), $tblY + $tblH - 35, (float)$receipt->amount_paid);
        $out .= "ET\n";

        // Net Summary Row
        $out .= "q\n0.95 0.97 1.0 rg\n";
        $out .= sprintf("%.2f %.2f %.2f %.2f re f\n", $tblX, $tblY + 2, $tblW, 20);
        $out .= "0.7 0.8 0.9 RG 0.5 w\n";
        $out .= sprintf("%.2f %.2f %.2f %.2f re S\n", $tblX, $tblY + 2, $tblW, 20);
        $out .= "Q\n";

        $out .= "BT\n0.1 0.2 0.4 rg\n";
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (Net Payable: PKR %.2f) Tj\n", $tblX + 8, $tblY + 7, (float)$receipt->net_fee);
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 8.5 Tf (Remaining Balance: PKR %.2f) Tj\n", $tblX + ($tblW * 0.60), $tblY + 7, (float)$receipt->remaining_balance);
        $out .= "ET\n";

        // Footer Signatures & Stamp Box
        $footerY = $y + 12;
        $out .= "BT\n0.3 0.3 0.3 rg\n";
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 7.5 Tf (Cashier / Received By: %s) Tj\n", $x + 14, $footerY + 12, $esc($receipt->received_by ?: 'Accounts Dept'));
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 7.5 Tf (Authorized Signature: ________________________) Tj\n", $x + $w - 220, $footerY + 12);
        $out .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 6.5 Tf (* This receipt is computer generated and valid upon cashier confirmation.) Tj\n", $x + 14, $footerY);
        $out .= "ET\n";

        return $out;
    }

    /**
     * Download binary PDF response.
     *
     * @param FeeReceipt $receipt
     * @param string|null $filename
     * @return Response
     */
    public function downloadPdfResponse(FeeReceipt $receipt, ?string $filename = null): Response
    {
        $bytes = $this->buildPdfBytes($receipt);
        $name = $filename ?: ($receipt->receipt_number . '.pdf');

        return response($bytes, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "attachment; filename=\"{$name}\"",
            'Content-Length' => strlen($bytes),
            'Cache-Control' => 'no-cache, private',
        ]);
    }
}
