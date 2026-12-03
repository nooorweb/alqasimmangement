<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Fee;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EnrollmentController extends Controller
{
    use ApiResponseTrait;

    /**
     * Get all enrollments with pagination and filters.
     * GET /api/enrollments
     */
    public function index(Request $request): JsonResponse
    {
        $courseId = $request->query('course_id');
        $status = $request->query('status');
        $batchName = $request->query('batch_name');
        $search = $request->query('search');
        $limit = max(1, (int) $request->query('limit', 10));

        $query = Enrollment::query()
            ->select('enrollments.*',
                'courses.title as course_title',
                'courses.fee as course_fee',
                'courses.duration as course_duration',
                'courses.level as course_level'
            )
            ->leftJoin('courses', 'enrollments.course_id', '=', 'courses.id');

        if (!empty($courseId)) {
            $query->where('enrollments.course_id', $courseId);
        }

        if (!empty($status)) {
            $query->where('enrollments.status', $status);
        }

        if (!empty($batchName)) {
            $query->where('enrollments.batch_name', 'LIKE', "%{$batchName}%");
        }

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('enrollments.full_name', 'LIKE', "%{$search}%")
                  ->orWhere('enrollments.email', 'LIKE', "%{$search}%")
                  ->orWhere('enrollments.phone', 'LIKE', "%{$search}%")
                  ->orWhere('enrollments.enrollment_number', 'LIKE', "%{$search}%");
            });
        }

        $query->orderBy('enrollments.created_at', 'desc');

        $paginator = $query->paginate($limit);

        return $this->paginatedResponse($paginator, 'enrollments');
    }

    /**
     * Get completed enrollments.
     * GET /api/enrollments/completed
     */
    public function completed(Request $request): JsonResponse
    {
        $request->merge(['status' => 'completed']);
        return $this->index($request);
    }

    /**
     * Get enrollment statistics.
     * GET /api/enrollments/stats/overview
     */
    public function stats(): JsonResponse
    {
        $stats = Enrollment::selectRaw("
            COUNT(*) as total_enrollments,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_enrollments,
            COUNT(CASE WHEN status = 'enrolled' THEN 1 END) as active_enrollments,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_enrollments,
            COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_enrollments
        ")->first();

        return response()->json([
            'total_enrollments' => (int) ($stats->total_enrollments ?? 0),
            'pending_enrollments' => (int) ($stats->pending_enrollments ?? 0),
            'active_enrollments' => (int) ($stats->active_enrollments ?? 0),
            'completed_enrollments' => (int) ($stats->completed_enrollments ?? 0),
            'cancelled_enrollments' => (int) ($stats->cancelled_enrollments ?? 0),
        ], 200);
    }

    /**
     * Get a single enrollment by ID.
     * GET /api/enrollments/{id}
     */
    public function show(int $id): JsonResponse
    {
        $enrollment = Enrollment::with('course')->find($id);

        if (!$enrollment) {
            return response()->json(['message' => 'Enrollment not found'], 404);
        }

        $data = $enrollment->toArray();
        $data['course_title'] = $enrollment->course?->title ?? $enrollment->course_title ?? 'Unknown Course';
        $data['course_fee'] = $enrollment->course?->fee ?? 0;
        $data['course_duration'] = $enrollment->course?->duration ?? 'N/A';
        $data['course_level'] = $enrollment->course?->level ?? 'N/A';

        return response()->json($data, 200);
    }

    /**
     * Public enrollment application submission.
     * POST /api/enrollments
     */
    public function store(Request $request): JsonResponse
    {
        // Support both camelCase from React landing form and snake_case
        $firstName = $request->input('firstName', $request->input('first_name', ''));
        $lastName = $request->input('lastName', $request->input('last_name', ''));
        $fatherName = $request->input('fatherName', $request->input('father_name', ''));
        $email = $request->input('email', '');
        $phone = $request->input('phone', '');
        $cnic = $request->input('cnic', $request->input('cnic_no', ''));
        $address = $request->input('address', '');
        $preferredSchedule = $request->input('preferredSchedule', $request->input('preferred_schedule', ''));
        $preferredStartDate = $request->input('preferredStartDate', $request->input('preferred_start_date', null));
        $additionalRequirements = $request->input('additionalRequirements', $request->input('additional_requirements', null));
        $courseId = $request->input('courseId', $request->input('course_id', null));
        $courseTitle = $request->input('courseTitle', $request->input('course_title', null));

        if (empty($firstName) || empty($lastName) || empty($email) || empty($phone) || empty($courseId)) {
            return response()->json([
                'success' => false,
                'message' => 'Missing required fields',
            ], 400);
        }

        $course = Course::find($courseId);
        if (!$courseTitle && $course) {
            $courseTitle = $course->title;
        }

        $fullName = trim("{$firstName} {$lastName}");
        $enrollmentNumber = 'ENR-' . date('Ymd') . '-' . substr((string) (int) (microtime(true) * 1000), -4);

        $enrollment = Enrollment::create([
            'enrollment_number' => $enrollmentNumber,
            'course_id' => $courseId,
            'course_title' => $courseTitle ?: 'Unknown Course',
            'full_name' => $fullName,
            'father_name' => $fatherName,
            'email' => strtolower($email),
            'phone' => $phone,
            'cnic_no' => $cnic,
            'address' => $address,
            'preferred_schedule' => in_array($preferredSchedule, ['morning', 'second', 'evening', 'weekend']) ? $preferredSchedule : null,
            'preferred_start_date' => $preferredStartDate,
            'additional_requirements' => $additionalRequirements,
            'status' => 'pending',
            'admission_date' => now()->toDateString(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Enrollment submitted successfully',
            'data' => [
                'id' => $enrollment->id,
                'enrollment_number' => $enrollmentNumber,
                'status' => 'pending',
            ],
        ], 201);
    }

    /**
     * Admin update for enrollment details.
     * PUT /api/enrollments/{id}
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $enrollment = Enrollment::find($id);

        if (!$enrollment) {
            return response()->json(['message' => 'Enrollment not found'], 404);
        }

        $validated = $request->validate([
            'batch_name' => 'nullable|string|max:100',
            'starting_date' => 'nullable|date',
            'emergency_contact' => 'nullable|string|max:20',
            'admission_date' => 'nullable|date',
            'status' => 'nullable|string|max:50',
            'first_name' => 'nullable|string|max:100',
            'last_name' => 'nullable|string|max:100',
            'full_name' => 'nullable|string|max:200',
            'father_name' => 'nullable|string|max:200',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string',
        ]);

        if (isset($validated['first_name']) && isset($validated['last_name'])) {
            $validated['full_name'] = trim("{$validated['first_name']} {$validated['last_name']}");
        }

        $enrollment->update(array_filter($validated, fn($v) => !is_null($v)));

        return response()->json(['message' => 'Enrollment updated successfully'], 200);
    }

    /**
     * Enroll an applicant: update enrollment metadata and record initial fee atomically.
     * PUT /api/enrollments/{id}/enroll
     */
    public function enroll(Request $request, int $id): JsonResponse
    {
        $enrollment = Enrollment::find($id);

        if (!$enrollment) {
            return response()->json(['message' => 'Enrollment not found'], 404);
        }

        $validated = $request->validate([
            'batch_name' => 'nullable|string|max:100',
            'emergency_contact' => 'nullable|string|max:20',
            'admission_date' => 'nullable|date',
            'status' => 'nullable|string|max:50',
            'initial_fee' => 'nullable|numeric|min:0',
            'total_fee' => 'nullable|numeric|min:0',
            'discount' => 'nullable|numeric|min:0',
            'course_id' => 'nullable|exists:courses,id',
            'notes' => 'nullable|string',
            'payment_method' => 'nullable|in:cash,card,bank_transfer,easypaisa,jazzcash',
        ]);

        return DB::transaction(function () use ($validated, $enrollment, $id) {
            $courseId = $validated['course_id'] ?? $enrollment->course_id;
            $course = Course::find($courseId);

            $totalFee = isset($validated['total_fee'])
                ? (float) $validated['total_fee']
                : (float) ($course?->fee ?? 0);

            $discount = (float) ($validated['discount'] ?? 0);
            $initialFee = (float) ($validated['initial_fee'] ?? 0);

            if ($discount < 0) {
                return response()->json(['message' => 'Discount cannot be negative'], 400);
            }

            if ($discount > $totalFee) {
                return response()->json(['message' => 'Discount cannot exceed total fee'], 400);
            }

            $remainingFee = max(0, $totalFee - $discount - $initialFee);

            $paymentStatus = 'pending';
            if ($remainingFee <= 0) {
                $paymentStatus = 'paid';
            } elseif ($initialFee > 0) {
                $paymentStatus = 'partial';
            }

            // Update enrollment details
            $enrollment->update([
                'course_id' => $courseId,
                'course_title' => $course?->title ?? $enrollment->course_title,
                'batch_name' => $validated['batch_name'] ?? $enrollment->batch_name,
                'emergency_contact' => $validated['emergency_contact'] ?? $enrollment->emergency_contact,
                'admission_date' => $validated['admission_date'] ?? ($enrollment->admission_date ?: now()->toDateString()),
                'status' => $validated['status'] ?? 'enrolled',
            ]);

            // Record initial fee
            Fee::create([
                'enrollment_id' => $id,
                'course_id' => $courseId,
                'amount_paid' => $initialFee,
                'payment_method' => $validated['payment_method'] ?? 'cash',
                'payment_date' => $validated['admission_date'] ?? now()->toDateString(),
                'notes' => $validated['notes'] ?? 'Initial enrollment fee',
                'total_fee' => $totalFee,
                'discount' => $discount,
                'remaining_fee' => $remainingFee,
                'payment_status' => $paymentStatus,
                'created_at' => now(),
            ]);

            return response()->json([
                'message' => 'Applicant enrolled successfully',
                'payment_status' => $paymentStatus,
                'discount' => $discount,
                'remaining_fee' => $remainingFee,
                'total_fee' => $totalFee,
            ], 200);
        });
    }

    /**
     * Cycle status transitions: enrolled -> completed -> certificate_issued -> enrolled.
     * PUT /api/enrollments/{id}/toggle-status
     */
    public function toggleStatus(int $id): JsonResponse
    {
        $enrollment = Enrollment::find($id);

        if (!$enrollment) {
            return response()->json(['success' => false, 'message' => 'Enrollment not found'], 404);
        }

        $currentStatus = $enrollment->status;

        $newStatus = match ($currentStatus) {
            'enrolled' => 'completed',
            'completed' => 'certificate_issued',
            'certificate_issued' => 'enrolled',
            default => 'enrolled',
        };

        $enrollment->update(['status' => $newStatus]);

        return response()->json([
            'success' => true,
            'message' => "Enrollment status changed from {$currentStatus} to {$newStatus}",
            'status' => $newStatus,
            'affectedRows' => 1,
        ], 200);
    }

    /**
     * Delete enrollment and its associated fees.
     * DELETE /api/enrollments/{id}
     */
    public function destroy(int $id): JsonResponse
    {
        $enrollment = Enrollment::find($id);

        if (!$enrollment) {
            return response()->json(['message' => 'Enrollment not found'], 404);
        }

        $feeCount = Fee::where('enrollment_id', $id)->delete();
        $enrollment->delete();

        return response()->json([
            'message' => "Enrollment deleted successfully. Removed {$feeCount} fee record(s).",
        ], 200);
    }
}
