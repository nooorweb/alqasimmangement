<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VerificationController extends Controller
{
    use ApiResponseTrait;

    /**
     * Public verification of student enrollment.
     * GET /api/verify/{enrollmentNumber}
     */
    public function verifyStudent(string $enrollmentNumber): JsonResponse
    {
        $enrollment = Enrollment::with('course')
            ->where('enrollment_number', $enrollmentNumber)
            ->where('status', '!=', 'pending')
            ->first();

        if (!$enrollment) {
            return response()->json([
                'success' => false,
                'message' => 'Student not found or enrollment is pending',
            ], 404);
        }

        $isVerified = in_array($enrollment->status, ['enrolled', 'completed', 'certificate_issued'], true);

        return response()->json([
            'success' => true,
            'verified' => $isVerified,
            'data' => [
                'name' => $enrollment->full_name,
                'father' => $enrollment->father_name,
                'enrollmentNumber' => $enrollment->enrollment_number,
                'course' => $enrollment->course?->title ?? $enrollment->course_title ?? 'Unknown Course',
                'status' => $isVerified ? 'Verified' : 'Not Verified',
                'admissionDate' => $enrollment->admission_date?->toDateString() ?? $enrollment->admission_date,
                'batchName' => $enrollment->batch_name,
                'courseDuration' => $enrollment->course?->duration ?? 'N/A',
                'courseLevel' => $enrollment->course?->level ?? 'N/A',
            ],
        ], 200);
    }
}
