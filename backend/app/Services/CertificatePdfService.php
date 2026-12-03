<?php

namespace App\Services;

use App\Models\Certificate;
use App\Models\Enrollment;
use Exception;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use RuntimeException;

class CertificatePdfService
{
    /**
     * Coordinate dimensions matching the Express backend PDFKit template.
     */
    protected const TEMPLATE_WIDTH = 2480.0;
    protected const TEMPLATE_HEIGHT = 3508.0;
    protected const PAGE_WIDTH = 595.28;
    protected const PAGE_HEIGHT = 841.89;

    /**
     * Generate a new certificate record for a completed enrollment.
     *
     * @param int $enrollmentId
     * @return Certificate
     * @throws Exception
     */
    public function generateCertificate(int $enrollmentId): Certificate
    {
        return DB::transaction(function () use ($enrollmentId) {
            $enrollment = Enrollment::with('course')->find($enrollmentId);

            if (!$enrollment) {
                throw new InvalidArgumentException("Enrollment not found");
            }

            if ($enrollment->status !== 'completed') {
                throw new InvalidArgumentException("Enrollment not found or not completed");
            }

            $existing = Certificate::where('enrollment_id', $enrollmentId)->first();
            if ($existing) {
                throw new InvalidArgumentException("Certificate already exists for this enrollment");
            }

            $certificateNumber = $this->createCertificateNumber();

            return Certificate::create([
                'enrollment_id' => $enrollmentId,
                'certificate_number' => $certificateNumber,
                'issued_date' => now(),
                'status' => 'generated',
                'remarks' => 'Certificate created successfully',
                'created_at' => now(),
            ]);
        });
    }

    /**
     * Generate a unique certificate serial number.
     * Format: CERT-YYYYMMDD-XXXX
     *
     * @return string
     */
    public function createCertificateNumber(): string
    {
        $datePart = date('Ymd');
        do {
            $rand = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $number = "CERT-{$datePart}-{$rand}";
        } while (Certificate::where('certificate_number', $number)->exists());

        return $number;
    }

    /**
     * Resolve the absolute path to the certificate template image.
     *
     * @return string
     */
    public function getTemplatePath(): string
    {
        $paths = [
            storage_path('app/certificate_template/certificate.jpeg'),
            public_path('certificate template/certificate.jpeg'),
            base_path('../../backend/certificate template/certificate.jpeg'),
            'D:/global mangment/backend/certificate template/certificate.jpeg',
        ];

        foreach ($paths as $path) {
            if (file_exists($path)) {
                return $path;
            }
        }

        throw new RuntimeException("Certificate template image not found in any standard path.");
    }

    /**
     * Build native PDF binary bytes for the given certificate.
     *
     * @param Certificate $certificate
     * @return string
     */
    public function buildPdfBytes(Certificate $certificate): string
    {
        $enrollment = $certificate->enrollment ?? Enrollment::with('course')->find($certificate->enrollment_id);
        $courseTitle = $enrollment && $enrollment->course ? $enrollment->course->title : ($enrollment->course_title ?? 'Course');
        $studentName = $enrollment ? ($enrollment->full_name ?? 'Student Name') : 'Student Name';
        $fatherName = $enrollment ? ($enrollment->father_name ?? 'Father Name') : 'Father Name';
        $enrollmentNumber = $enrollment ? $enrollment->enrollment_number : 'ENR-UNKNOWN';
        $certNumber = $certificate->certificate_number;
        $issueDate = $certificate->issued_date ? date('d/m/Y', strtotime($certificate->issued_date)) : date('d/m/Y');
        $qrUrl = "https://globalacademy.com.pk/verify/{$enrollmentNumber}";

        $templatePath = $this->getTemplatePath();
        $jpegData = file_get_contents($templatePath);
        if ($jpegData === false) {
            throw new RuntimeException("Failed to read template image.");
        }

        $W = self::TEMPLATE_WIDTH;
        $H = self::TEMPLATE_HEIGHT;
        $pageWidth = self::PAGE_WIDTH;
        $pageHeight = self::PAGE_HEIGHT;

        $toPdfX = fn(float $xPx) => ($xPx / $W) * $pageWidth;
        $toPdfY = fn(float $yPx, float $fontSize = 0) => $pageHeight - (($yPx / $H) * $pageHeight) - ($fontSize * 0.2);
        $escapePdf = fn(string $str) => str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $str);

        // Generate QR code matrix using pure PHP encoder
        $qrMatrix = $this->encodeQrMatrix($qrUrl);
        $qrSize = count($qrMatrix);

        $qrXPdf = $toPdfX(1455);
        $qrWidthPdf = $toPdfX(1455 + 250) - $qrXPdf;
        $qrYPdf = $pageHeight - ((2925 / $H) * $pageHeight) - $qrWidthPdf;
        $moduleSize = $qrWidthPdf / $qrSize;

        // Build PDF graphics and text stream
        $content = "q\n";
        $content .= sprintf("%.2f 0 0 %.2f 0 0 cm\n/Img1 Do\nQ\n", $pageWidth, $pageHeight);

        // Vector QR code modules
        $content .= "q\n0 0 0 rg\n";
        for ($r = 0; $r < $qrSize; $r++) {
            for ($c = 0; $c < $qrSize; $c++) {
                if ($qrMatrix[$r][$c]) {
                    $modX = $qrXPdf + ($c * $moduleSize);
                    $modY = $qrYPdf + (($qrSize - 1 - $r) * $moduleSize);
                    $content .= sprintf("%.2f %.2f %.2f %.2f re f\n", $modX, $modY, $moduleSize + 0.08, $moduleSize + 0.08);
                }
            }
        }
        $content .= "Q\n";

        // Text streams
        $content .= "BT\n";
        $content .= "0 0 0 rg\n";

        // 1. Certificate Number
        $certX = $toPdfX(1113 + 5);
        $certY = $toPdfY(1082, 9);
        $content .= sprintf("/F1 9 Tf %.2f %.2f Td (%s) Tj\n", $certX, $certY, $escapePdf($certNumber));

        // 2. Enrollment Number
        $enrX = $toPdfX(1113 + 5);
        $enrY = $toPdfY(1252, 9);
        $content .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 9 Tf (%s) Tj\n", $enrX, $enrY, $escapePdf($enrollmentNumber));

        // 3. Student Name (Bold)
        $nameX = $toPdfX(631 + 5);
        $nameY = $toPdfY(1677, 14);
        $content .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 14 Tf (%s) Tj\n", $nameX, $nameY, $escapePdf($studentName));

        // 4. Father Name (Bold, Centered)
        $fatherWidthEst = strlen($fatherName) * 7.5;
        $fatherX = $toPdfX(1628) + (($toPdfX(2411) - $toPdfX(1628) - $fatherWidthEst) / 2);
        $fatherY = $toPdfY(1677, 14);
        $content .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 14 Tf (%s) Tj\n", $fatherX, $fatherY, $escapePdf($fatherName));

        // 5. Course Title (Bold, Centered)
        $courseText = $courseTitle . " course";
        $courseWidthEst = strlen($courseText) * 8.8;
        $courseX = $toPdfX(725) + (($toPdfX(2411) - $toPdfX(725) - $courseWidthEst) / 2);
        $courseY = $toPdfY(1979, 16);
        $content .= sprintf("1 0 0 1 %.2f %.2f Tm /F2 16 Tf (%s) Tj\n", $courseX, $courseY, $escapePdf($courseText));

        // 6. Issue Date
        $dateX = $toPdfX(1029 + 5);
        $dateY = $toPdfY(2911, 10);
        $content .= sprintf("1 0 0 1 %.2f %.2f Tm /F1 10 Tf (%s) Tj\n", $dateX, $dateY, $escapePdf($issueDate));

        $content .= "ET\n";

        // Assemble standard PDF objects
        $objects = [];
        $offsets = [];

        $objects[1] = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
        $objects[2] = "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n";
        $objects[3] = "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89]\n/Resources <<\n/Font <<\n/F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\n/F2 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\n>>\n/XObject << /Img1 4 0 R >>\n>>\n/Contents 5 0 R >>\nendobj\n";

        $imgLen = strlen($jpegData);
        $objects[4] = "4 0 obj\n<< /Type /XObject /Subtype /Image /Width 2480 /Height 3508 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length {$imgLen} >>\nstream\n" . $jpegData . "\nendstream\nendobj\n";

        $contentLen = strlen($content);
        $objects[5] = "5 0 obj\n<< /Length {$contentLen} >>\nstream\n" . $content . "endstream\nendobj\n";

        $pdf = "%PDF-1.4\n";
        for ($i = 1; $i <= 5; $i++) {
            $offsets[$i] = strlen($pdf);
            $pdf .= $objects[$i];
        }

        $xrefOffset = strlen($pdf);
        $pdf .= "xref\n0 6\n0000000000 65535 f \n";
        for ($i = 1; $i <= 5; $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }
        $pdf .= "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n{$xrefOffset}\n%%EOF\n";

        return $pdf;
    }

    /**
     * Stream the certificate PDF response.
     *
     * @param string $fileName
     * @return Response
     */
    public function downloadPdf(string $fileName): Response
    {
        $cleanNumber = preg_replace('/\.pdf$/i', '', $fileName);

        // 1. Look for certificate by certificate_number
        $certificate = Certificate::where('certificate_number', $cleanNumber)->first();

        // 2. Fallback: look for enrollment by enrollment_number where status is completed
        if (!$certificate) {
            $enrollment = Enrollment::where('enrollment_number', $cleanNumber)
                ->where('status', 'completed')
                ->first();

            if ($enrollment) {
                $certificate = Certificate::where('enrollment_id', $enrollment->id)->first();
                if (!$certificate) {
                    $certificate = Certificate::create([
                        'enrollment_id' => $enrollment->id,
                        'certificate_number' => $this->createCertificateNumber(),
                        'issued_date' => now(),
                        'status' => 'generated',
                        'remarks' => 'Certificate generated on download',
                        'created_at' => now(),
                    ]);
                }
            }
        }

        if (!$certificate) {
            abort(404, 'Certificate data not found. Please generate the certificate first.');
        }

        // Update status to downloaded
        $certificate->update(['status' => 'downloaded']);

        $pdfBytes = $this->buildPdfBytes($certificate);
        $downloadName = "{$certificate->certificate_number}.pdf";

        return response($pdfBytes, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "attachment; filename=\"{$downloadName}\"",
            'Content-Length' => strlen($pdfBytes),
        ]);
    }

    /**
     * Pure PHP QR Code matrix generator (Reed-Solomon Level M).
     *
     * @param string $text
     * @return array<int, array<int, bool>>
     */
    protected function encodeQrMatrix(string $text): array
    {
        $exp = [];
        $log = [];
        $x = 1;
        for ($i = 0; $i < 255; $i++) {
            $exp[$i] = $x;
            $log[$x] = $i;
            $x <<= 1;
            if ($x & 0x100) $x ^= 0x11d;
        }
        for ($i = 255; $i < 512; $i++) {
            $exp[$i] = $exp[$i - 255];
        }

        $gfMul = fn(int $a, int $b) => ($a === 0 || $b === 0) ? 0 : $exp[$log[$a] + $log[$b]];

        $rsPoly = function (int $ecCount) use ($exp, $gfMul) {
            $poly = [1];
            for ($i = 0; $i < $ecCount; $i++) {
                $factor = [1, $exp[$i]];
                $newPoly = array_fill(0, count($poly) + 1, 0);
                for ($j = 0; $j < count($poly); $j++) {
                    $newPoly[$j] ^= $poly[$j];
                    $newPoly[$j + 1] ^= $gfMul($poly[$j], $factor[1]);
                }
                $poly = $newPoly;
            }
            return $poly;
        };

        $rsEncode = function (array $data, int $ecCount) use ($rsPoly, $gfMul) {
            $poly = $rsPoly($ecCount);
            $res = array_merge($data, array_fill(0, $ecCount, 0));
            for ($i = 0; $i < count($data); $i++) {
                $coef = $res[$i];
                if ($coef !== 0) {
                    for ($j = 0; $j < count($poly); $j++) {
                        $res[$i + $j] ^= $gfMul($poly[$j], $coef);
                    }
                }
            }
            return array_slice($res, count($data));
        };

        $versions = [
            1 => [21, 16, 10, [[1, 16, 10]], []],
            2 => [25, 28, 16, [[1, 28, 16]], [6, 18]],
            3 => [29, 44, 26, [[1, 44, 26]], [6, 22]],
            4 => [33, 64, 18, [[2, 32, 18]], [6, 26]],
            5 => [37, 86, 24, [[2, 43, 24]], [6, 30]],
            6 => [41, 108, 16, [[4, 27, 16]], [6, 34]],
        ];

        $textLen = strlen($text);
        $version = 4;
        foreach ($versions as $v => $info) {
            if ($textLen <= $info[1] - 2) {
                $version = $v;
                break;
            }
        }
        $vInfo = $versions[$version];
        $size = $vInfo[0];
        $dataCapacity = $vInfo[1];

        $bits = "0100" . str_pad(decbin($textLen), 8, "0", STR_PAD_LEFT);
        for ($i = 0; $i < $textLen; $i++) {
            $bits .= str_pad(decbin(ord($text[$i])), 8, "0", STR_PAD_LEFT);
        }
        $bits .= substr("0000", 0, min(4, ($dataCapacity * 8) - strlen($bits)));
        while (strlen($bits) % 8 !== 0) $bits .= "0";
        $padBytes = ["11101100", "00010001"];
        $p = 0;
        while (strlen($bits) < $dataCapacity * 8) {
            $bits .= $padBytes[$p % 2];
            $p++;
        }

        $codewords = [];
        for ($i = 0; $i < strlen($bits); $i += 8) {
            $codewords[] = bindec(substr($bits, $i, 8));
        }

        $dataBlocks = [];
        $ecBlocks = [];
        $offset = 0;
        foreach ($vInfo[3] as $bDef) {
            for ($b = 0; $b < $bDef[0]; $b++) {
                $blockData = array_slice($codewords, $offset, $bDef[1]);
                $offset += $bDef[1];
                $dataBlocks[] = $blockData;
                $ecBlocks[] = $rsEncode($blockData, $bDef[2]);
            }
        }

        $finalCodewords = [];
        $maxDataLen = max(array_map('count', $dataBlocks));
        for ($i = 0; $i < $maxDataLen; $i++) {
            foreach ($dataBlocks as $db) {
                if (isset($db[$i])) $finalCodewords[] = $db[$i];
            }
        }
        $maxEcLen = max(array_map('count', $ecBlocks));
        for ($i = 0; $i < $maxEcLen; $i++) {
            foreach ($ecBlocks as $eb) {
                if (isset($eb[$i])) $finalCodewords[] = $eb[$i];
            }
        }

        $matrix = array_fill(0, $size, array_fill(0, $size, null));
        $reserved = array_fill(0, $size, array_fill(0, $size, false));

        $placeFinder = function (int $r, int $c) use (&$matrix, &$reserved, $size) {
            for ($i = -1; $i <= 7; $i++) {
                for ($j = -1; $j <= 7; $j++) {
                    $row = $r + $i;
                    $col = $c + $j;
                    if ($row >= 0 && $row < $size && $col >= 0 && $col < $size) {
                        $reserved[$row][$col] = true;
                        if ($i >= 0 && $i <= 6 && $j >= 0 && $j <= 6) {
                            $matrix[$row][$col] = ($i === 0 || $i === 6 || $j === 0 || $j === 6 || ($i >= 2 && $i <= 4 && $j >= 2 && $j <= 4));
                        } else {
                            $matrix[$row][$col] = false;
                        }
                    }
                }
            }
        };

        $placeFinder(0, 0);
        $placeFinder(0, $size - 7);
        $placeFinder($size - 7, 0);

        for ($i = 8; $i < $size - 8; $i++) {
            if (!$reserved[6][$i]) {
                $matrix[6][$i] = ($i % 2 === 0);
                $reserved[6][$i] = true;
            }
            if (!$reserved[$i][6]) {
                $matrix[$i][6] = ($i % 2 === 0);
                $reserved[$i][6] = true;
            }
        }

        if (!empty($vInfo[4])) {
            foreach ($vInfo[4] as $ar) {
                foreach ($vInfo[4] as $ac) {
                    if ($reserved[$ar][$ac]) continue;
                    for ($i = -2; $i <= 2; $i++) {
                        for ($j = -2; $j <= 2; $j++) {
                            $reserved[$ar + $i][$ac + $j] = true;
                            $matrix[$ar + $i][$ac + $j] = (abs($i) === 2 || abs($j) === 2 || ($i === 0 && $j === 0));
                        }
                    }
                }
            }
        }

        for ($i = 0; $i < 9; $i++) {
            $reserved[8][$i] = true;
            $reserved[$i][8] = true;
        }
        for ($i = 0; $i < 8; $i++) {
            $reserved[8][$size - 1 - $i] = true;
            $reserved[$size - 1 - $i][8] = true;
        }
        $reserved[$size - 8][8] = true;
        $matrix[$size - 8][8] = true;

        $dataBitStr = "";
        foreach ($finalCodewords as $cw) {
            $dataBitStr .= str_pad(decbin($cw), 8, "0", STR_PAD_LEFT);
        }
        $bitIdx = 0;
        $bitLen = strlen($dataBitStr);

        $up = true;
        for ($right = $size - 1; $right > 0; $right -= 2) {
            if ($right === 6) $right--;
            $rows = $up ? range($size - 1, 0) : range(0, $size - 1);
            foreach ($rows as $r) {
                foreach ([$right, $right - 1] as $c) {
                    if (!$reserved[$r][$c]) {
                        $bit = ($bitIdx < $bitLen) ? ($dataBitStr[$bitIdx] === "1") : false;
                        $bitIdx++;
                        $mask = (($r + $c) % 2 === 0);
                        $matrix[$r][$c] = $bit ^ $mask;
                    }
                }
            }
            $up = !$up;
        }

        $formatBits = "101010000010010";
        $coordsTopLeft = [
            [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
            [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
        ];
        for ($i = 0; $i < 15; $i++) {
            $matrix[$coordsTopLeft[$i][0]][$coordsTopLeft[$i][1]] = ($formatBits[$i] === "1");
        }
        $coordsSplit = [
            [$size - 1, 8], [$size - 2, 8], [$size - 3, 8], [$size - 4, 8], [$size - 5, 8], [$size - 6, 8], [$size - 7, 8],
            [8, $size - 8], [8, $size - 7], [8, $size - 6], [8, $size - 5], [8, $size - 4], [8, $size - 3], [8, $size - 2], [8, $size - 1]
        ];
        for ($i = 0; $i < 15; $i++) {
            $matrix[$coordsSplit[$i][0]][$coordsSplit[$i][1]] = ($formatBits[$i] === "1");
        }

        return $matrix;
    }
}
