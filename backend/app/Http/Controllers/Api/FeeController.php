<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Fee;
use App\Services\FeeCalculationService;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class FeeController extends Controller
{
    use ApiResponseTrait;

    protected FeeCalculationService $feeService;

    public function __construct(FeeCalculationService $feeService)
    {
        $this->feeService = $feeService;
    }

    /**
     * List all fee records with pagination and filters.
     * GET /api/fees
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function index(Request $request): JsonResponse
    {
        $limit = max(1, (int) $request->input('limit', 10));
        $page = max(1, (int) $request->input('page', 1));

        $query = DB::table('fees as f')
            ->join('enrollments as e', 'f.enrollment_id', '=', 'e.id')
            ->join('courses as c', 'f.course_id', '=', 'c.id')
            ->select([
                'f.*',
                'e.enrollment_number',
                'e.full_name as student_name',
                'e.email as student_email',
                'e.phone',
                'e.cnic_no',
                'c.title as course_title',
                'c.fee as course_fee',
            ]);

        if ($request->filled('enrollment_id')) {
            $query->where('f.enrollment_id', $request->input('enrollment_id'));
        }

        if ($request->filled('course_id')) {
            $query->where('f.course_id', $request->input('course_id'));
        }

        if ($request->filled('payment_status')) {
            $query->where('f.payment_status', $request->input('payment_status'));
        }

        if ($request->filled('cnic_no')) {
            $query->where('e.cnic_no', $request->input('cnic_no'));
        }

        $total = $query->count();
        $fees = $query->orderBy('f.created_at', 'desc')
            ->offset(($page - 1) * $limit)
            ->limit($limit)
            ->get();

        return response()->json([
            'fees' => $fees,
            'pagination' => [
                'current_page' => $page,
                'total_pages' => (int) ceil($total / $limit),
                'total_items' => $total,
                'items_per_page' => $limit,
            ],
        ]);
    }

    /**
     * Get payment history for a specific enrollment.
     * GET /api/fees/enrollment/{enrollment_id}
     *
     * @param int $enrollmentId
     * @return JsonResponse
     */
    public function byEnrollment(int $enrollmentId): JsonResponse
    {
        $fees = DB::table('fees as f')
            ->join('enrollments as e', 'f.enrollment_id', '=', 'e.id')
            ->join('courses as c', 'f.course_id', '=', 'c.id')
            ->where('f.enrollment_id', $enrollmentId)
            ->select([
                'f.*',
                'e.enrollment_number',
                'e.full_name as student_name',
                'e.email as student_email',
                'c.title as course_title',
                'c.fee as course_fee',
            ])
            ->orderBy('f.created_at', 'desc')
            ->get();

        return response()->json([
            'fees' => $fees,
        ]);
    }

    /**
     * Get student balance and installments summary.
     * GET /api/fees/student/{enrollmentId}
     *
     * @param int $enrollmentId
     * @return JsonResponse
     */
    public function studentFees(int $enrollmentId): JsonResponse
    {
        $summary = $this->feeService->calculateBalance($enrollmentId);
        $fees = Fee::where('enrollment_id', $enrollmentId)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'summary' => $summary,
            'fees' => $fees,
        ]);
    }

    /**
     * Get single fee payment record.
     * GET /api/fees/{id}
     *
     * @param int $id
     * @return JsonResponse
     */
    public function show(int $id): JsonResponse
    {
        $fee = DB::table('fees as f')
            ->join('enrollments as e', 'f.enrollment_id', '=', 'e.id')
            ->join('courses as c', 'f.course_id', '=', 'c.id')
            ->where('f.id', $id)
            ->select([
                'f.*',
                'e.enrollment_number',
                'e.full_name as student_name',
                'e.email as student_email',
                'c.title as course_title',
            ])
            ->first();

        if (!$fee) {
            return response()->json(['message' => 'Fee payment not found'], 404);
        }

        return response()->json(['fee' => $fee]);
    }

    /**
     * Record a new fee installment payment.
     * POST /api/fees
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'enrollment_id' => 'required|integer|exists:enrollments,id',
            'amount_paid' => 'required|numeric|min:0',
            'payment_method' => 'nullable|string|in:cash,card,bank_transfer,easypaisa,jazzcash',
            'payment_date' => 'nullable|date',
            'notes' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Required fields are missing or invalid',
                'errors' => $validator->errors(),
            ], 400);
        }

        try {
            $fee = $this->feeService->recordPayment($request->all());

            // Auto-generate receipt for this payment
            $receiptId = null;
            try {
                $receipt = app(\App\Services\FeeReceiptPdfService::class)->createReceipt([
                    'enrollment_id' => $fee->enrollment_id,
                    'fee_id' => $fee->id,
                    'amount_paid' => $fee->amount_paid,
                    'total_course_fee' => $fee->total_fee,
                    'discount' => $fee->discount,
                    'remaining_balance' => $fee->remaining_fee,
                    'payment_method' => $fee->payment_method,
                    'payment_date' => $fee->payment_date,
                    'status' => $fee->payment_status,
                    'receipt_type' => 'installment',
                    'notes' => $fee->notes,
                ]);
                $receiptId = $receipt->id;
            } catch (\Throwable $t) {
                // Non-blocking fallback
            }

            return response()->json([
                'message' => 'Fee payment recorded successfully',
                'fee_id' => $fee->id,
                'receipt_id' => $receiptId,
                'payment_status' => $fee->payment_status,
                'remaining_fee' => (float) $fee->remaining_fee,
                'discount' => (float) $fee->discount,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error creating fee payment: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Update an existing fee payment.
     * PUT /api/fees/{id}
     *
     * @param Request $request
     * @param int $id
     * @return JsonResponse
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $fee = Fee::find($id);
        if (!$fee) {
            return response()->json(['message' => 'Fee payment not found'], 404);
        }

        try {
            $updated = $this->feeService->updatePayment($fee, $request->all());

            return response()->json([
                'message' => 'Fee payment updated successfully',
                'payment_status' => $updated->payment_status,
                'remaining_fee' => (float) $updated->remaining_fee,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error updating fee payment: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Delete a fee payment record.
     * DELETE /api/fees/{id}
     *
     * @param int $id
     * @return JsonResponse
     */
    public function destroy(int $id): JsonResponse
    {
        $fee = Fee::find($id);
        if (!$fee) {
            return response()->json(['message' => 'Fee payment not found'], 404);
        }

        $fee->delete();

        return response()->json([
            'message' => 'Fee payment deleted successfully',
        ]);
    }
}
