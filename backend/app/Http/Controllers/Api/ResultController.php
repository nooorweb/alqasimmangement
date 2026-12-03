<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Result;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ResultController extends Controller
{
    use ApiResponseTrait;

    /**
     * Get all results with pagination and filters.
     * GET /api/results
     */
    public function index(Request $request): JsonResponse
    {
        $studentId = $request->query('student_id');
        $courseId = $request->query('course_id');
        $limit = max(1, (int) $request->query('limit', 10));

        $query = Result::query()
            ->select('results.*',
                'enrollments.full_name',
                'enrollments.father_name',
                'enrollments.email',
                'courses.title as course_title',
                'courses.duration as course_duration'
            )
            ->join('enrollments', 'results.student_id', '=', 'enrollments.id')
            ->join('courses', 'results.course_id', '=', 'courses.id');

        if (!empty($studentId)) {
            $query->where('results.student_id', $studentId);
        }

        if (!empty($courseId)) {
            $query->where('results.course_id', $courseId);
        }

        $query->orderBy('results.created_at', 'desc');

        $paginator = $query->paginate($limit);

        return $this->paginatedResponse($paginator, 'results');
    }

    /**
     * Get a single result by ID.
     * GET /api/results/{id}
     */
    public function show(int $id): JsonResponse
    {
        $result = Result::with('enrollment', 'course')->find($id);

        if (!$result) {
            return response()->json(['message' => 'Result not found'], 404);
        }

        $data = $result->toArray();
        $data['full_name'] = $result->enrollment?->full_name ?? '';
        $data['father_name'] = $result->enrollment?->father_name ?? '';
        $data['email'] = $result->enrollment?->email ?? '';
        $data['course_title'] = $result->course?->title ?? '';
        $data['course_duration'] = $result->course?->duration ?? '';

        return response()->json($data, 200);
    }

    /**
     * Create a new result.
     * POST /api/results
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_id' => 'required|exists:enrollments,id',
            'course_id' => 'required|exists:courses,id',
            'marks_obtained' => 'required|numeric|min:0',
            'total_marks' => 'required|numeric|min:1',
            'grade' => 'nullable|string|max:5',
            'remarks' => 'nullable|string',
            'exam_date' => 'nullable|date',
        ]);

        if (empty($validated['grade'])) {
            $pct = ($validated['marks_obtained'] / $validated['total_marks']) * 100;
            $validated['grade'] = match (true) {
                $pct >= 85 => 'A+',
                $pct >= 75 => 'A',
                $pct >= 65 => 'B',
                $pct >= 50 => 'C',
                default => 'F',
            };
        }

        $result = Result::create($validated);

        return response()->json([
            'message' => 'Result created successfully',
            'result_id' => $result->id,
            'result' => $result,
        ], 201);
    }

    /**
     * Update an existing result.
     * PUT /api/results/{id}
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $result = Result::find($id);

        if (!$result) {
            return response()->json(['message' => 'Result not found'], 404);
        }

        $validated = $request->validate([
            'marks_obtained' => 'sometimes|required|numeric|min:0',
            'total_marks' => 'sometimes|required|numeric|min:1',
            'grade' => 'nullable|string|max:5',
            'remarks' => 'nullable|string',
            'exam_date' => 'nullable|date',
        ]);

        $result->update($validated);

        return response()->json(['message' => 'Result updated successfully'], 200);
    }

    /**
     * Delete a result by ID.
     * DELETE /api/results/{id}
     */
    public function destroy(int $id): JsonResponse
    {
        $result = Result::find($id);

        if (!$result) {
            return response()->json(['message' => 'Result not found'], 404);
        }

        $result->delete();

        return response()->json(['message' => 'Result deleted successfully'], 200);
    }
}
