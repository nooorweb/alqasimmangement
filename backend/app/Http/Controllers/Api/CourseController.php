<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CourseController extends Controller
{
    use ApiResponseTrait;

    /**
     * Get all courses with search, filter, and pagination.
     * GET /api/courses
     */
    public function index(Request $request): JsonResponse
    {
        $search = $request->query('search');
        $level = $request->query('level');
        $limit = max(1, (int) $request->query('limit', 20));

        $query = Course::query();

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'LIKE', "%{$search}%")
                  ->orWhere('description', 'LIKE', "%{$search}%")
                  ->orWhere('short_description', 'LIKE', "%{$search}%");
            });
        }

        if (!empty($level)) {
            $query->where('level', $level);
        }

        $query->orderBy('created_at', 'desc');

        $paginator = $query->paginate($limit);

        return $this->paginatedResponse($paginator, 'courses');
    }

    /**
     * Get a single course by ID.
     * GET /api/courses/{id}
     */
    public function show(int $id): JsonResponse
    {
        $course = Course::find($id);

        if (!$course) {
            return response()->json(['message' => 'Course not found'], 404);
        }

        return response()->json($course, 200);
    }

    /**
     * Create a new course.
     * POST /api/courses
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255',
            'description' => 'required|string',
            'short_description' => 'nullable|string|max:500',
            'fee' => 'required|numeric|min:0',
            'original_fee' => 'nullable|numeric|min:0',
            'duration' => 'required|string|max:100',
            'level' => 'required|in:beginner,intermediate,advanced,expert',
            'category' => 'nullable|string|max:100',
            'schedule_type' => 'nullable|in:morning,evening,weekend,flexible',
            'status' => 'nullable|in:active,inactive,draft',
            'featured' => 'nullable|boolean',
            'instructor_name' => 'nullable|string|max:255',
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['title']).'-'.uniqid();
        }

        $course = Course::create($validated);

        return response()->json([
            'message' => 'Course created successfully',
            'course_id' => $course->id,
            'course' => $course,
        ], 201);
    }

    /**
     * Update an existing course.
     * PUT /api/courses/{id}
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $course = Course::find($id);

        if (!$course) {
            return response()->json(['message' => 'Course not found'], 404);
        }

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'slug' => 'nullable|string|max:255',
            'description' => 'sometimes|required|string',
            'short_description' => 'nullable|string|max:500',
            'fee' => 'sometimes|required|numeric|min:0',
            'original_fee' => 'nullable|numeric|min:0',
            'duration' => 'sometimes|required|string|max:100',
            'level' => 'sometimes|required|in:beginner,intermediate,advanced,expert',
            'category' => 'nullable|string|max:100',
            'schedule_type' => 'nullable|in:morning,evening,weekend,flexible',
            'status' => 'nullable|in:active,inactive,draft',
            'featured' => 'nullable|boolean',
            'instructor_name' => 'nullable|string|max:255',
        ]);

        $course->update($validated);

        return response()->json([
            'message' => 'Course updated successfully',
            'course' => $course,
        ], 200);
    }

    /**
     * Publish or unpublish a course.
     * PATCH /api/courses/{id}/publish
     */
    public function togglePublish(Request $request, int $id): JsonResponse
    {
        $course = Course::find($id);

        if (!$course) {
            return response()->json(['message' => 'Course not found'], 404);
        }

        $published = $request->boolean('published');
        $publishedAt = $published ? now() : null;

        $course->update(['published_at' => $publishedAt]);

        return response()->json([
            'message' => $published ? 'Course published successfully' : 'Course unpublished successfully',
            'published_at' => $publishedAt?->toISOString(),
        ], 200);
    }

    /**
     * Delete a course.
     * DELETE /api/courses/{id}
     */
    public function destroy(int $id): JsonResponse
    {
        $course = Course::find($id);

        if (!$course) {
            return response()->json(['message' => 'Course not found'], 404);
        }

        if ($course->enrollments()->count() > 0) {
            return response()->json([
                'message' => 'Cannot delete course with existing enrollments',
            ], 400);
        }

        $course->delete();

        return response()->json([
            'message' => 'Course deleted successfully',
        ], 200);
    }
}
