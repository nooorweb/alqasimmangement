<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Fee;
use App\Models\Result;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CoreModulesTest extends TestCase
{
    use RefreshDatabase;

    protected Admin $admin;
    protected string $token;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = Admin::create([
            'username' => 'admin_test',
            'email' => 'admin_test@academy.com',
            'password' => Hash::make('password123'),
            'role' => 'super_admin',
        ]);

        $this->token = $this->admin->createToken('admin-token')->plainTextToken;
    }

    protected function authHeaders(): array
    {
        return [
            'Authorization' => "Bearer {$this->token}",
            'Accept' => 'application/json',
        ];
    }

    public function test_course_crud_and_publishing(): void
    {
        // 1. Create course (authenticated)
        $createResponse = $this->withHeaders($this->authHeaders())->postJson('/api/courses', [
            'title' => 'Web Development Bootcamp',
            'description' => 'Learn full stack web development from scratch.',
            'short_description' => 'Full stack web development.',
            'fee' => 15000,
            'duration' => '3 Months',
            'level' => 'intermediate',
        ]);

        $createResponse->assertStatus(201)
            ->assertJsonStructure(['message', 'course_id', 'course']);

        $courseId = $createResponse->json('course_id');

        // 2. Public view single course
        $showResponse = $this->getJson("/api/courses/{$courseId}");
        $showResponse->assertStatus(200)
            ->assertJson(['title' => 'Web Development Bootcamp']);

        // 3. Public list courses
        $listResponse = $this->getJson('/api/courses');
        $listResponse->assertStatus(200)
            ->assertJsonStructure(['courses', 'pagination']);

        // 4. Publish course
        $publishResponse = $this->withHeaders($this->authHeaders())->patchJson("/api/courses/{$courseId}/publish", [
            'published' => true,
        ]);
        $publishResponse->assertStatus(200)
            ->assertJson(['message' => 'Course published successfully']);

        // 5. Update course
        $updateResponse = $this->withHeaders($this->authHeaders())->putJson("/api/courses/{$courseId}", [
            'title' => 'Web Development Bootcamp Pro',
        ]);
        $updateResponse->assertStatus(200)
            ->assertJson(['message' => 'Course updated successfully']);

        // 6. Delete course (without enrollments)
        $deleteResponse = $this->withHeaders($this->authHeaders())->deleteJson("/api/courses/{$courseId}");
        $deleteResponse->assertStatus(200)
            ->assertJson(['message' => 'Course deleted successfully']);
    }

    public function test_public_enrollment_submission_and_applicant_flow(): void
    {
        $course = Course::create([
            'title' => 'English Grammar',
            'slug' => 'english-grammar',
            'description' => 'English grammar essentials',
            'fee' => 5000,
            'duration' => '1 Month',
            'level' => 'beginner',
        ]);

        // Public applicant submission
        $response = $this->postJson('/api/enrollments', [
            'firstName' => 'Bilal',
            'lastName' => 'Ahmad',
            'fatherName' => 'Mushtaq Ahmad',
            'email' => 'bilal@example.com',
            'phone' => '03331122334',
            'cnic' => '12101-5555555-1',
            'address' => 'Bannu Cantt',
            'preferredSchedule' => 'morning',
            'courseId' => $course->id,
            'courseTitle' => $course->title,
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => 'pending',
                ],
            ]);

        $enrollmentId = $response->json('data.id');
        $enrollmentNumber = $response->json('data.enrollment_number');

        // Verification endpoint should return 404 for pending status
        $verifyPending = $this->getJson("/api/verify/{$enrollmentNumber}");
        $verifyPending->assertStatus(404);

        // Admin enrolls applicant with initial fee
        $enrollResponse = $this->withHeaders($this->authHeaders())->putJson("/api/enrollments/{$enrollmentId}/enroll", [
            'batch_name' => 'Batch-EG-1',
            'admission_date' => '2026-11-15',
            'status' => 'enrolled',
            'course_id' => $course->id,
            'total_fee' => 5000,
            'discount' => 500,
            'initial_fee' => 2000,
            'payment_method' => 'cash',
        ]);

        $enrollResponse->assertStatus(200)
            ->assertJson([
                'message' => 'Applicant enrolled successfully',
                'payment_status' => 'partial',
                'remaining_fee' => 2500,
                'total_fee' => 5000,
            ]);

        // Verification endpoint should now succeed
        $verifyEnrolled = $this->getJson("/api/verify/{$enrollmentNumber}");
        $verifyEnrolled->assertStatus(200)
            ->assertJson([
                'success' => true,
                'verified' => true,
                'data' => [
                    'name' => 'Bilal Ahmad',
                    'status' => 'Verified',
                ],
            ]);

        // Toggle status cycle: enrolled -> completed -> certificate_issued
        $toggle1 = $this->withHeaders($this->authHeaders())->putJson("/api/enrollments/{$enrollmentId}/toggle-status");
        $toggle1->assertStatus(200)->assertJson(['status' => 'completed']);

        $toggle2 = $this->withHeaders($this->authHeaders())->putJson("/api/enrollments/{$enrollmentId}/toggle-status");
        $toggle2->assertStatus(200)->assertJson(['status' => 'certificate_issued']);
    }

    public function test_student_and_results_management(): void
    {
        $course = Course::create([
            'title' => 'Python for Data Science',
            'slug' => 'python-data-science',
            'description' => 'Data analysis with Python',
            'fee' => 12000,
            'duration' => '2 Months',
            'level' => 'intermediate',
        ]);

        $enrollment = Enrollment::create([
            'enrollment_number' => 'ENR-20261115-7788',
            'course_id' => $course->id,
            'course_title' => $course->title,
            'full_name' => 'Sara Khan',
            'father_name' => 'Hamid Khan',
            'email' => 'sara@example.com',
            'phone' => '03009988776',
            'cnic_no' => '12101-7777777-2',
            'status' => 'completed',
            'admission_date' => '2026-10-01',
        ]);

        // 1. Get student stats
        $statsResponse = $this->withHeaders($this->authHeaders())->getJson('/api/students/stats/overview');
        $statsResponse->assertStatus(200)
            ->assertJsonStructure(['total_students', 'total_enrollments', 'completed_enrollments']);

        // 2. Get student by CNIC
        $cnicResponse = $this->withHeaders($this->authHeaders())->getJson('/api/students/12101-7777777-2');
        $cnicResponse->assertStatus(200)
            ->assertJson(['full_name' => 'Sara Khan']);

        // 3. Create exam result
        $resultResponse = $this->withHeaders($this->authHeaders())->postJson('/api/results', [
            'student_id' => $enrollment->id,
            'course_id' => $course->id,
            'marks_obtained' => 92,
            'total_marks' => 100,
            'remarks' => 'Top performer',
            'exam_date' => '2026-11-10',
        ]);

        $resultResponse->assertStatus(201)
            ->assertJsonStructure(['message', 'result_id']);

        $resultId = $resultResponse->json('result_id');

        // 4. View single result
        $showResult = $this->withHeaders($this->authHeaders())->getJson("/api/results/{$resultId}");
        $showResult->assertStatus(200)
            ->assertJson([
                'marks_obtained' => '92.00',
                'full_name' => 'Sara Khan',
            ]);

        // 5. Delete student (cascading test)
        $deleteStudent = $this->withHeaders($this->authHeaders())->deleteJson('/api/students/sara@example.com');
        $deleteStudent->assertStatus(200);
        $this->assertDatabaseMissing('enrollments', ['id' => $enrollment->id]);
    }

    public function test_dashboard_stats(): void
    {
        $response = $this->withHeaders($this->authHeaders())->getJson('/api/dashboard/stats');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'enrollmentStatus',
                'enrollmentsPerCourse',
                'monthlyTrend',
                'feeStats',
                'feePerCourse',
                'paymentMethods',
                'scheduleDistribution',
                'certificateStats',
                'recentAdmissions',
            ]);
    }
}
