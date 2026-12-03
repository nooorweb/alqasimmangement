<?php

namespace App\Traits;

use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\LengthAwarePaginator;

trait ApiResponseTrait
{
    /**
     * Build standard success JSON response.
     *
     * @param mixed $data
     * @param string $message
     * @param int $code
     * @return JsonResponse
     */
    public function successResponse(mixed $data = null, string $message = '', int $code = 200): JsonResponse
    {
        $response = [
            'success' => true,
        ];

        if ($message !== '') {
            $response['message'] = $message;
        }

        if ($data !== null) {
            $response['data'] = $data;
        }

        return response()->json($response, $code);
    }

    /**
     * Build standard error JSON response.
     *
     * @param string $message
     * @param int $code
     * @param mixed $errors
     * @return JsonResponse
     */
    public function errorResponse(string $message = 'Error', int $code = 400, mixed $errors = null): JsonResponse
    {
        $response = [
            'success' => false,
            'message' => $message,
        ];

        if ($errors !== null) {
            $response['errors'] = $errors;
        }

        return response()->json($response, $code);
    }

    /**
     * Build paginated JSON response matching frontend expectation.
     *
     * @param LengthAwarePaginator $paginator
     * @param string $itemKey Key for the data list (e.g. 'students', 'courses', 'enrollments', 'fees', 'results')
     * @param string $message
     * @return JsonResponse
     */
    public function paginatedResponse(LengthAwarePaginator $paginator, string $itemKey, string $message = ''): JsonResponse
    {
        $response = [
            $itemKey => $paginator->items(),
            'pagination' => [
                'current_page' => $paginator->currentPage(),
                'total_pages' => $paginator->lastPage(),
                'total_items' => $paginator->total(),
                'items_per_page' => $paginator->perPage(),
            ],
        ];

        if ($message !== '') {
            $response['message'] = $message;
        }

        return response()->json($response, 200);
    }
}
