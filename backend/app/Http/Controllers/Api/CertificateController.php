<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Certificate;
use App\Models\Enrollment;
use App\Services\CertificatePdfService;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class CertificateController extends Controller
{
    use ApiResponseTrait;

    protected CertificatePdfService $pdfService;

    public function __construct(CertificatePdfService $pdfService)
    {
        $this->pdfService = $pdfService;
    }

    /**
     * List completed enrollments eligible for certificate generation.
     * GET /api/certificates
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function index(Request $request): JsonResponse
    {
        $limit = max(1, (int) $request->input('limit', 10));
        $page = max(1, (int) $request->input('page', 1));

        $query = DB::table('enrollments as e')
            ->leftJoin('courses as c', 'e.course_id', '=', 'c.id')
            ->where('e.status', 'completed')
            ->select([
                'e.id as enrollment_id',
                'e.enrollment_number',
                'e.full_name as student_name',
                'e.father_name',
                'e.email',
                'e.phone',
                'e.cnic_no',
                'e.admission_date',
                'e.status',
                'e.created_at as enrollment_date',
                'e.course_id',
                DB::raw("COALESCE(c.title, 'Unknown Course') as course_title"),
                DB::raw("COALESCE(c.duration, 'N/A') as course_duration"),
                DB::raw("COALESCE(c.fee, 0) as course_fee"),
            ]);

        if ($request->filled('student_id')) {
            $query->where('e.id', $request->input('student_id'));
        }

        if ($request->filled('course_id')) {
            $query->where('e.course_id', $request->input('course_id'));
        }

        if ($request->filled('search')) {
            $term = '%' . $request->input('search') . '%';
            $query->where(function ($q) use ($term) {
                $q->where('e.full_name', 'like', $term)
                  ->orWhere('e.enrollment_number', 'like', $term);
            });
        }

        if ($request->filled('cnic')) {
            $query->where('e.cnic_no', 'like', '%' . $request->input('cnic') . '%');
        }

        $total = $query->count();
        $certificates = $query->orderBy('e.created_at', 'desc')
            ->offset(($page - 1) * $limit)
            ->limit($limit)
            ->get();

        return response()->json([
            'certificates' => $certificates,
            'pagination' => [
                'current_page' => $page,
                'total_pages' => (int) ceil($total / $limit),
                'total_items' => $total,
                'items_per_page' => $limit,
            ],
        ]);
    }

    /**
     * List all issued/generated certificates.
     * GET /api/certificates/generated
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function generated(Request $request): JsonResponse
    {
        $limit = max(1, (int) $request->input('limit', 10));
        $page = max(1, (int) $request->input('page', 1));

        $query = DB::table('certificates as cert')
            ->join('enrollments as e', 'cert.enrollment_id', '=', 'e.id')
            ->join('courses as co', 'e.course_id', '=', 'co.id')
            ->select([
                'cert.id as certificate_id',
                'cert.certificate_number',
                'cert.issued_date',
                'cert.status',
                'cert.remarks',
                'e.full_name as student_name',
                'e.father_name',
                'e.enrollment_number',
                'e.cnic_no',
                'co.id as course_id',
                'co.title as course_title',
            ]);

        if ($request->filled('student_name')) {
            $query->where('e.full_name', 'like', '%' . $request->input('student_name') . '%');
        }

        if ($request->filled('course_title')) {
            $query->where('co.title', 'like', '%' . $request->input('course_title') . '%');
        }

        if ($request->filled('course_id')) {
            $query->where('e.course_id', $request->input('course_id'));
        }

        if ($request->filled('search')) {
            $term = '%' . $request->input('search') . '%';
            $query->where(function ($q) use ($term) {
                $q->where('e.full_name', 'like', $term)
                  ->orWhere('e.enrollment_number', 'like', $term)
                  ->orWhere('cert.certificate_number', 'like', $term);
            });
        }

        if ($request->filled('cnic')) {
            $query->where('e.cnic_no', 'like', '%' . $request->input('cnic') . '%');
        }

        $total = $query->count();
        $certificates = $query->orderBy('cert.issued_date', 'desc')
            ->offset(($page - 1) * $limit)
            ->limit($limit)
            ->get();

        return response()->json([
            'certificates' => $certificates,
            'pagination' => [
                'current_page' => $page,
                'total_pages' => (int) ceil($total / $limit),
                'total_items' => $total,
                'items_per_page' => $limit,
            ],
        ]);
    }

    /**
     * Generate a new certificate record for a completed enrollment.
     * POST /api/certificates/generate
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function generate(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'enrollment_id' => 'required|integer',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Enrollment ID is required',
            ], 400);
        }

        $enrollmentId = (int) $request->input('enrollment_id');

        try {
            $certificate = $this->pdfService->generateCertificate($enrollmentId);
            $enrollment = Enrollment::with('course')->find($enrollmentId);

            $downloadUrl = url("/api/certificates/download/{$certificate->certificate_number}.pdf");

            return response()->json([
                'message' => 'Certificate generated successfully',
                'certificate_id' => $certificate->id,
                'certificate_number' => $certificate->certificate_number,
                'student_name' => $enrollment->full_name ?? '',
                'father_name' => $enrollment->father_name ?? '',
                'course_title' => $enrollment->course->title ?? ($enrollment->course_title ?? ''),
                'enrollment_number' => $enrollment->enrollment_number ?? '',
                'issued_date' => date('Y-m-d', strtotime($certificate->issued_date)),
                'download_url' => $downloadUrl,
                'email' => [
                    'sent' => false,
                    'message' => 'TEMP DISABLED FOR DEVELOPMENT',
                    'recipient' => null,
                ],
            ], 201);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 400);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error creating certificate: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Stream or download generated PDF certificate.
     * GET /api/certificates/download/{fileName}
     *
     * @param string $fileName
     * @return Response
     */
    public function download(string $fileName): Response
    {
        return $this->pdfService->downloadPdf($fileName);
    }

    /**
     * Public QR Code scan target verification.
     * GET /api/certificates/register/{enrollment_number}
     *
     * @param string $enrollmentNumber
     * @return JsonResponse
     */
    public function verifyCertificate(string $enrollmentNumber): JsonResponse
    {
        $enrollment = Enrollment::with('course')->where('enrollment_number', $enrollmentNumber)->first();

        if (!$enrollment) {
            return response()->json([
                'message' => 'Certificate not found',
                'valid' => false,
            ], 404);
        }

        $certificate = Certificate::where('enrollment_id', $enrollment->id)->first();
        if (!$certificate) {
            return response()->json([
                'message' => 'No certificate generated for this enrollment',
                'valid' => false,
            ], 404);
        }

        return response()->json([
            'message' => 'Certificate verified successfully',
            'valid' => true,
            'certificate' => [
                'certificate_number' => $certificate->certificate_number,
                'issued_date' => $certificate->issued_date,
                'status' => $certificate->status,
                'student' => [
                    'enrollment_number' => $enrollment->enrollment_number,
                    'full_name' => $enrollment->full_name,
                    'father_name' => $enrollment->father_name,
                    'email' => $enrollment->email,
                    'phone' => $enrollment->phone,
                    'cnic_no' => $enrollment->cnic_no,
                ],
                'course' => [
                    'title' => $enrollment->course->title ?? $enrollment->course_title,
                    'duration' => $enrollment->course->duration ?? 'N/A',
                ],
            ],
        ]);
    }

    /**
     * Verify certificate by certificate number.
     * GET /api/certificates/verify/{certificateNumber}
     *
     * @param string $certificateNumber
     * @return JsonResponse
     */
    public function verifyByNumber(string $certificateNumber): JsonResponse
    {
        $certificate = Certificate::with(['enrollment.course'])
            ->where('certificate_number', $certificateNumber)
            ->first();

        if (!$certificate) {
            return response()->json([
                'message' => 'Certificate not found',
                'valid' => false,
            ], 404);
        }

        $enrollment = $certificate->enrollment;

        return response()->json([
            'message' => 'Certificate verified successfully',
            'valid' => true,
            'certificate' => [
                'certificate_number' => $certificate->certificate_number,
                'issued_date' => $certificate->issued_date,
                'status' => $certificate->status,
                'student' => $enrollment ? [
                    'enrollment_number' => $enrollment->enrollment_number,
                    'full_name' => $enrollment->full_name,
                    'father_name' => $enrollment->father_name,
                    'email' => $enrollment->email,
                    'phone' => $enrollment->phone,
                    'cnic_no' => $enrollment->cnic_no,
                ] : null,
                'course' => $enrollment && $enrollment->course ? [
                    'title' => $enrollment->course->title,
                    'duration' => $enrollment->course->duration,
                ] : null,
            ],
        ]);
    }

    /**
     * Get single certificate.
     * GET /api/certificates/{id}
     *
     * @param int $id
     * @return JsonResponse
     */
    public function show(int $id): JsonResponse
    {
        $certificate = Certificate::with(['enrollment.course'])->find($id);

        if (!$certificate) {
            return response()->json(['message' => 'Certificate not found'], 404);
        }

        return response()->json(['certificate' => $certificate]);
    }

    /**
     * Delete certificate.
     * DELETE /api/certificates/{id}
     *
     * @param int $id
     * @return JsonResponse
     */
    public function destroy(int $id): JsonResponse
    {
        $certificate = Certificate::find($id);

        if (!$certificate) {
            return response()->json(['message' => 'Certificate not found'], 404);
        }

        $certificate->delete();

        return response()->json(['message' => 'Certificate deleted successfully']);
    }
}
