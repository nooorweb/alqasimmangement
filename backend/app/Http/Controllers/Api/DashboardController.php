<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Certificate;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Fee;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    use ApiResponseTrait;

    /**
     * Comprehensive dashboard statistics.
     * GET /api/dashboard/stats
     */
    public function stats(): JsonResponse
    {
        $driver = DB::connection()->getDriverName();

        // 1. Enrollment status overview
        $enrollmentStatus = Enrollment::selectRaw("
            COUNT(*) as total,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
            COUNT(CASE WHEN status = 'enrolled' THEN 1 END) as enrolled,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
            COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled
        ")->first();

        // 2. Enrollments per course (top 10)
        $enrollmentsPerCourse = Course::leftJoin('enrollments', 'courses.id', '=', 'enrollments.course_id')
            ->selectRaw("
                courses.title as course,
                COUNT(enrollments.id) as total,
                COUNT(CASE WHEN enrollments.status = 'pending' THEN 1 END) as pending,
                COUNT(CASE WHEN enrollments.status = 'enrolled' THEN 1 END) as enrolled,
                COUNT(CASE WHEN enrollments.status = 'completed' THEN 1 END) as completed
            ")
            ->groupBy('courses.id', 'courses.title')
            ->orderByDesc('total')
            ->limit(10)
            ->get();

        // 3. Monthly trend (last 6 months)
        $sixMonthsAgo = now()->subMonths(6)->startOfMonth();
        if ($driver === 'sqlite') {
            $monthlyTrend = Enrollment::where('created_at', '>=', $sixMonthsAgo)
                ->selectRaw("
                    strftime('%Y-%m', created_at) as month_key,
                    strftime('%m/%Y', created_at) as month,
                    COUNT(*) as applications,
                    COUNT(CASE WHEN status = 'enrolled' THEN 1 END) as enrollments,
                    COUNT(CASE WHEN status = 'completed' THEN 1 END) as completions
                ")
                ->groupBy('month_key', 'month')
                ->orderBy('month_key', 'asc')
                ->get();
        } else {
            $monthlyTrend = Enrollment::where('created_at', '>=', $sixMonthsAgo)
                ->selectRaw("
                    DATE_FORMAT(created_at, '%b %Y') as month,
                    DATE_FORMAT(created_at, '%Y-%m') as month_key,
                    COUNT(*) as applications,
                    COUNT(CASE WHEN status = 'enrolled' THEN 1 END) as enrollments,
                    COUNT(CASE WHEN status = 'completed' THEN 1 END) as completions
                ")
                ->groupBy('month_key', 'month')
                ->orderBy('month_key', 'asc')
                ->get();
        }

        // 4. Fee collection stats
        $feeStats = Fee::selectRaw("
            COALESCE(SUM(amount_paid), 0) as total_collected,
            COUNT(CASE WHEN payment_status = 'paid' THEN 1 END) as fully_paid,
            COUNT(CASE WHEN payment_status = 'partial' THEN 1 END) as partial,
            COUNT(CASE WHEN payment_status = 'pending' THEN 1 END) as unpaid
        ")->first();

        // 5. Fee collection per course (top 8)
        $feePerCourse = Course::leftJoin('fees', 'courses.id', '=', 'fees.course_id')
            ->selectRaw("
                courses.title as course,
                COALESCE(SUM(fees.amount_paid), 0) as collected,
                COALESCE(SUM(fees.total_fee), 0) as expected
            ")
            ->groupBy('courses.id', 'courses.title')
            ->orderByDesc('collected')
            ->limit(8)
            ->get();

        // 6. Payment method distribution
        $paymentMethods = Fee::selectRaw("
            payment_method,
            COUNT(*) as count,
            COALESCE(SUM(amount_paid), 0) as total
        ")
            ->whereNotNull('payment_method')
            ->groupBy('payment_method')
            ->orderByDesc('count')
            ->get();

        // 7. Preferred schedule distribution
        $scheduleDistribution = Enrollment::selectRaw("
            COALESCE(preferred_schedule, 'not_set') as schedule,
            COUNT(*) as count
        ")
            ->groupBy('preferred_schedule')
            ->orderByDesc('count')
            ->get();

        // 8. Certificate statistics
        $certificateStats = Certificate::selectRaw("
            COUNT(*) as total_generated,
            COUNT(CASE WHEN status = 'downloaded' THEN 1 END) as downloaded
        ")->first();

        // 9. Recent admissions (last 30 days per course)
        $thirtyDaysAgo = now()->subDays(30);
        $recentAdmissions = Course::join('enrollments', 'courses.id', '=', 'enrollments.course_id')
            ->where('enrollments.created_at', '>=', $thirtyDaysAgo)
            ->selectRaw("
                courses.title as course,
                COUNT(enrollments.id) as count
            ")
            ->groupBy('courses.id', 'courses.title')
            ->orderByDesc('count')
            ->limit(6)
            ->get();

        return response()->json([
            'enrollmentStatus' => $enrollmentStatus ?: (object) [
                'total' => 0, 'pending' => 0, 'enrolled' => 0, 'completed' => 0, 'cancelled' => 0,
            ],
            'enrollmentsPerCourse' => $enrollmentsPerCourse,
            'monthlyTrend' => $monthlyTrend,
            'feeStats' => $feeStats ?: (object) [
                'total_collected' => 0, 'fully_paid' => 0, 'partial' => 0, 'unpaid' => 0,
            ],
            'feePerCourse' => $feePerCourse,
            'paymentMethods' => $paymentMethods,
            'scheduleDistribution' => $scheduleDistribution,
            'certificateStats' => $certificateStats ?: (object) [
                'total_generated' => 0, 'downloaded' => 0,
            ],
            'recentAdmissions' => $recentAdmissions,
        ], 200);
    }

    /**
     * Recent activity overview.
     * GET /api/dashboard/recent
     */
    public function recent(): JsonResponse
    {
        $recentEnrollments = Enrollment::with('course')
            ->orderByDesc('created_at')
            ->limit(5)
            ->get();

        $recentFees = Fee::with('enrollment', 'course')
            ->orderByDesc('created_at')
            ->limit(5)
            ->get();

        return response()->json([
            'recent_enrollments' => $recentEnrollments,
            'recent_fees' => $recentFees,
        ], 200);
    }
}
