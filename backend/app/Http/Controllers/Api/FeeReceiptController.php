<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Models\Fee;
use App\Models\FeeReceipt;
use App\Services\FeeReceiptPdfService;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class FeeReceiptController extends Controller
{
    use ApiResponseTrait;

    public function __construct(
        protected FeeReceiptPdfService $pdfService
    ) {}

    /**
     * Get paginated fee receipts with filters.
     * GET /api/receipts
     */
    public function index(Request $request): JsonResponse
    {
        $search = $request->query('search');
        $enrollmentId = $request->query('enrollment_id');
        $status = $request->query('status');
        $receiptType = $request->query('receipt_type');
        $limit = max(1, (int) $request->query('limit', 10));

        $query = FeeReceipt::query()->with('enrollment', 'fee', 'course');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('student_name', 'LIKE', "%{$search}%")
                  ->orWhere('enrollment_number', 'LIKE', "%{$search}%")
                  ->orWhere('receipt_number', 'LIKE', "%{$search}%")
                  ->orWhere('course_name', 'LIKE', "%{$search}%");
            });
        }

        if (!empty($enrollmentId)) {
            $query->where('enrollment_id', $enrollmentId);
        }

        if (!empty($status)) {
            $query->where('status', $status);
        }

        if (!empty($receiptType)) {
            $query->where('receipt_type', $receiptType);
        }

        $query->orderBy('created_at', 'desc');

        $paginator = $query->paginate($limit);

        return $this->paginatedResponse($paginator, 'receipts');
    }

    /**
     * Get single fee receipt details.
     * GET /api/receipts/{id}
     */
    public function show(int $id): JsonResponse
    {
        $receipt = FeeReceipt::with('enrollment', 'fee', 'course')->find($id);

        if (!$receipt) {
            return response()->json(['message' => 'Receipt not found'], 404);
        }

        return response()->json($receipt, 200);
    }

    /**
     * List receipts for an enrolled student.
     * GET /api/receipts/enrollment/{enrollmentId}
     */
    public function byEnrollment(int $enrollmentId): JsonResponse
    {
        $receipts = FeeReceipt::where('enrollment_id', $enrollmentId)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'receipts' => $receipts,
        ], 200);
    }

    /**
     * Generate receipt for enrolled student or payment.
     * POST /api/receipts/generate
     */
    public function generate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'enrollment_id' => 'required|exists:enrollments,id',
            'fee_id' => 'nullable|exists:fees,id',
            'amount_paid' => 'nullable|numeric|min:0',
            'receipt_type' => 'nullable|in:admission,installment,challan,full_payment',
            'payment_method' => 'nullable|string|max:50',
            'payment_date' => 'nullable|date',
            'received_by' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ]);

        $enrollment = Enrollment::with('course')->findOrFail($validated['enrollment_id']);

        // If fee_id was provided, draw details from fee
        if (!empty($validated['fee_id'])) {
            $fee = Fee::find($validated['fee_id']);
            if ($fee) {
                $validated['amount_paid'] = $validated['amount_paid'] ?? $fee->amount_paid;
                $validated['total_course_fee'] = $fee->total_fee;
                $validated['discount'] = $fee->discount;
                $validated['remaining_balance'] = $fee->remaining_fee;
                $validated['payment_method'] = $validated['payment_method'] ?? $fee->payment_method;
                $validated['payment_date'] = $validated['payment_date'] ?? $fee->payment_date;
                $validated['status'] = $fee->payment_status;
            }
        }

        $receipt = $this->pdfService->createReceipt($validated);

        return response()->json([
            'message' => 'Fee receipt generated successfully',
            'receipt' => $receipt,
            'download_url' => url("/api/receipts/{$receipt->id}/pdf"),
        ], 201);
    }

    /**
     * Download / stream binary PDF receipt.
     * GET /api/receipts/{id}/pdf
     */
    public function downloadPdf(int $id): Response
    {
        $receipt = FeeReceipt::find($id);

        if (!$receipt) {
            abort(404, 'Receipt not found');
        }

        return $this->pdfService->downloadPdfResponse($receipt);
    }
}
