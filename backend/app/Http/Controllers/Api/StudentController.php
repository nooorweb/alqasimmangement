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

class StudentController extends Controller
{
    use ApiResponseTrait;

    /**
     * Get all students (from enrollments) with pagination & filters.
     * GET /api/students
     */
    public function index(Request $request): JsonResponse
    {
        $search = $request->query('search');
        $status = $request->query('status');
        $courseId = $request->query('course_id');
        $limit = max(1, (int) $request->query('limit', 10));

        $query = Enrollment::query()
            ->select('enrollments.*',
                'courses.title as course_title',
                'courses.fee as course_fee',
                'courses.duration as course_duration',
                'courses.level as course_level'
            )
            ->leftJoin('courses', 'enrollments.course_id', '=', 'courses.id');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('enrollments.full_name', 'LIKE', "%{$search}%")
                  ->orWhere('enrollments.email', 'LIKE', "%{$search}%")
                  ->orWhere('enrollments.phone', 'LIKE', "%{$search}%");
            });
        }

        if (!empty($status)) {
            $query->where('enrollments.status', $status);
        }

        if (!empty($courseId)) {
            $query->where('enrollments.course_id', $courseId);
        }

        $query->orderBy('enrollments.created_at', 'desc');

        $paginator = $query->paginate($limit);

        return $this->paginatedResponse($paginator, 'students');
    }

    /**
     * Get student statistics.
     * GET /api/students/stats/overview
     */
    public function stats(): JsonResponse
    {
        $stats = Enrollment::selectRaw("
            COUNT(DISTINCT email) as total_students,
            COUNT(*) as total_enrollments,
            COUNT(CASE WHEN status = 'enrolled' THEN 1 END) as active_enrollments,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_enrollments,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_enrollments
        ")->first();

        return response()->json([
            'total_students' => (int) ($stats->total_students ?? 0),
            'total_enrollments' => (int) ($stats->total_enrollments ?? 0),
            'active_enrollments' => (int) ($stats->active_enrollments ?? 0),
            'completed_enrollments' => (int) ($stats->completed_enrollments ?? 0),
            'pending_enrollments' => (int) ($stats->pending_enrollments ?? 0),
        ], 200);
    }

    /**
     * Get single student by CNIC or enrollment ID.
     * GET /api/students/{identifier}
     */
    public function show(string $identifier): JsonResponse
    {
        // Check if identifier is a CNIC (e.g. 12101-1234567-1 or matches CNIC format)
        if (str_contains($identifier, '-') || !is_numeric($identifier)) {
            return $this->showByCnic($identifier);
        }

        // Numeric lookup by enrollment ID
        $enrollment = Enrollment::with('course')->find((int) $identifier);

        if (!$enrollment) {
            return response()->json(['message' => 'Student not found'], 404);
        }

        $data = $enrollment->toArray();
        $data['course_title'] = $enrollment->course?->title ?? $enrollment->course_title ?? '';
        $data['course_fee'] = $enrollment->course?->fee ?? 0;
        $data['course_duration'] = $enrollment->course?->duration ?? 'N/A';
        $data['course_level'] = $enrollment->course?->level ?? 'N/A';

        return response()->json($data, 200);
    }

    /**
     * Get single student with all enrollments by CNIC.
     * GET /api/students/{cnic}
     */
    public function showByCnic(string $cnic): JsonResponse
    {
        $studentInfo = Enrollment::where('cnic_no', $cnic)
            ->select('full_name', 'father_name', 'cnic_no', 'email', 'phone', 'address', 'created_at')
            ->first();

        if (!$studentInfo) {
            return response()->json(['message' => 'Student not found'], 404);
        }

        $enrollments = Enrollment::where('cnic_no', $cnic)
            ->select('enrollments.*',
                'courses.title as course_title',
                'courses.fee as course_fee',
                'courses.duration as course_duration'
            )
            ->join('courses', 'enrollments.course_id', '=', 'courses.id')
            ->orderBy('enrollments.created_at', 'desc')
            ->get();

        $response = $studentInfo->toArray();
        $response['enrollments'] = $enrollments;

        return response()->json($response, 200);
    }

    /**
     * Get student enrollments by email.
     * GET /api/students/{email}/enrollments
     */
    public function enrollmentsByEmail(string $email): JsonResponse
    {
        $enrollments = Enrollment::where('email', $email)
            ->select('enrollments.*',
                'courses.title as course_title',
                'courses.fee as course_fee',
                'courses.duration as course_duration',
                'courses.level as course_level'
            )
            ->join('courses', 'enrollments.course_id', '=', 'courses.id')
            ->orderBy('enrollments.created_at', 'desc')
            ->get();

        return response()->json(['enrollments' => $enrollments], 200);
    }

    /**
     * Create enrollment record for applicant.
     * POST /api/students
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'course_id' => 'required|exists:courses,id',
            'full_name' => 'required|string|max:200',
            'father_name' => 'nullable|string|max:200',
            'email' => 'required|email|max:255',
            'phone' => 'required|string|max:20',
            'address' => 'nullable|string',
            'cnic_no' => 'nullable|string|max:20',
            'preferred_schedule' => 'nullable|in:morning,second,evening,weekend',
            'preferred_start_date' => 'nullable|date',
            'additional_requirements' => 'nullable|string',
            'status' => 'nullable|in:pending,enrolled,completed,cancelled',
        ]);

        $course = Course::find($validated['course_id']);
        $courseTitle = $course?->title ?? '';

        $enrollmentNumber = 'ENR-' . date('Ymd') . '-' . substr((string) (int) (microtime(true) * 1000), -4);

        $enrollment = Enrollment::create([
            'enrollment_number' => $enrollmentNumber,
            'course_id' => $validated['course_id'],
            'course_title' => $courseTitle,
            'full_name' => $validated['full_name'],
            'father_name' => $validated['father_name'] ?? null,
            'email' => strtolower($validated['email']),
            'phone' => $validated['phone'],
            'address' => $validated['address'] ?? null,
            'cnic_no' => $validated['cnic_no'] ?? null,
            'preferred_schedule' => $validated['preferred_schedule'] ?? null,
            'preferred_start_date' => $validated['preferred_start_date'] ?? null,
            'additional_requirements' => $validated['additional_requirements'] ?? null,
            'status' => $validated['status'] ?? 'pending',
            'admission_date' => now()->toDateString(),
        ]);

        return response()->json([
            'message' => 'Enrollment created successfully',
            'enrollment_id' => $enrollment->id,
            'enrollment_number' => $enrollmentNumber,
        ], 200);
    }

    /**
     * Update student details (by email or ID).
     * PUT /api/students/{identifier}
     */
    public function update(Request $request, string $identifier): JsonResponse
    {
        // If numeric ID, update single enrollment
        if (is_numeric($identifier)) {
            return $this->updateById($request, (int) $identifier);
        }

        // Email update
        return $this->updateByEmail($request, $identifier);
    }

    /**
     * Update student info across all enrollments with same email.
     * PUT /api/students/{email}
     */
    public function updateByEmail(Request $request, string $email): JsonResponse
    {
        $validated = $request->validate([
            'full_name' => 'nullable|string|max:200',
            'father_name' => 'nullable|string|max:200',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string',
        ]);

        $affected = Enrollment::where('email', $email)->update(array_filter($validated, fn($v) => !is_null($v)));

        if ($affected === 0) {
            return response()->json(['message' => 'Student not found'], 404);
        }

        return response()->json(['message' => 'Student updated successfully'], 200);
    }

    /**
     * Update single enrollment by ID.
     * PUT /api/students/{id}
     */
    public function updateById(Request $request, int $id): JsonResponse
    {
        $enrollment = Enrollment::find($id);

        if (!$enrollment) {
            return response()->json(['message' => 'Enrollment not found'], 404);
        }

        $validated = $request->validate([
            'course_id' => 'nullable|exists:courses,id',
            'full_name' => 'nullable|string|max:200',
            'father_name' => 'nullable|string|max:200',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string',
            'cnic_no' => 'nullable|string|max:20',
            'preferred_schedule' => 'nullable|in:morning,second,evening,weekend',
            'preferred_start_date' => 'nullable|date',
            'additional_requirements' => 'nullable|string',
            'batch_name' => 'nullable|string|max:100',
            'starting_date' => 'nullable|date',
            'emergency_contact' => 'nullable|string|max:20',
            'admission_date' => 'nullable|date',
            'status' => 'nullable|string|max:50',
        ]);

        if (isset($validated['course_id'])) {
            $course = Course::find($validated['course_id']);
            $validated['course_title'] = $course?->title ?? $enrollment->course_title;
        }

        $enrollment->update($validated);

        return response()->json(['message' => 'Enrollment updated successfully'], 200);
    }

    /**
     * Delete student (by email or ID). Cascades fee deletions.
     * DELETE /api/students/{identifier}
     */
    public function destroy(string $identifier): JsonResponse
    {
        if (is_numeric($identifier)) {
            $enrollment = Enrollment::find((int) $identifier);
            if (!$enrollment) {
                return response()->json(['message' => 'Student not found'], 404);
            }
            $email = $enrollment->email;
        } else {
            $email = $identifier;
        }

        return $this->destroyByEmail($email);
    }

    /**
     * Delete all enrollments & associated fees for email.
     * DELETE /api/students/{email}
     */
    public function destroyByEmail(string $email): JsonResponse
    {
        $enrollmentIds = Enrollment::where('email', $email)->pluck('id');

        if ($enrollmentIds->isEmpty()) {
            return response()->json(['message' => 'Student not found'], 404);
        }

        $feeCount = Fee::whereIn('enrollment_id', $enrollmentIds)->delete();
        $enrollmentCount = Enrollment::whereIn('id', $enrollmentIds)->delete();

        return response()->json([
            'message' => "Student deleted successfully. Removed {$feeCount} fee record(s) and {$enrollmentCount} enrollment record(s).",
        ], 200);
    }
}
