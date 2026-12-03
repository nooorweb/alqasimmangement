<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Certificate;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Fee;
use App\Models\Result;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class EndToEndLifecycleTest extends TestCase
{
    use RefreshDatabase;

    protected Admin $admin;
    protected string $token;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = Admin::create([
            'username' => 'superadmin',
            'email' => 'superadmin@academy.com',
            'password' => Hash::make('AdminPass123!'),
            'role' => 'super_admin',
        ]);

        $this->token = $this->admin->createToken('e2e-token')->plainTextToken;
    }

    protected function authHeaders(): array
    {
        return [
            'Authorization' => "Bearer {$this->token}",
            'Accept' => 'application/json',
        ];
    }

    /**
     * Test complete student lifecycle:
     * Public application -> Admin admission -> Partial fee -> Second fee -> Completion -> Certificate -> PDF download
     */
    public function test_complete_student_to_certificate_lifecycle(): void
    {
        // 1. Create a course
        $courseResponse = $this->withHeaders($this->authHeaders())->postJson('/api/courses', [
            'title' => 'Advanced Laravel & React Architecture',
            'description' => 'Comprehensive masterclass on full-stack architecture.',
            'short_description' => 'Full-stack mastery.',
            'fee' => 20000,
            'duration' => '4 Months',
            'level' => 'advanced',
            'instructor_name' => 'Dr. Farhan',
        ]);

        $courseResponse->assertStatus(201);
        $courseId = $courseResponse->json('course_id');

        // 2. Public applicant submits application
        $applyResponse = $this->postJson('/api/enrollments', [
            'firstName' => 'Muhammad',
            'lastName' => 'Usman',
            'fatherName' => 'Tariq Mehmood',
            'email' => 'usman@example.com',
            'phone' => '03335554433',
            'cnic' => '12101-4443332-1',
            'address' => 'Bannu City Center',
            'preferredSchedule' => 'morning',
            'courseId' => $courseId,
        ]);

        $applyResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => 'pending',
                ],
            ]);

        $enrollmentId = $applyResponse->json('data.id');
        $enrollmentNumber = $applyResponse->json('data.enrollment_number');

        // 3. Unenrolled/Pending student should not be verified on public portal
        $verifyUnenrolled = $this->getJson("/api/verify/{$enrollmentNumber}");
        $verifyUnenrolled->assertStatus(404);

        // 4. Admin admits student with initial installment
        $enrollResponse = $this->withHeaders($this->authHeaders())->putJson("/api/enrollments/{$enrollmentId}/enroll", [
            'batch_name' => 'Batch-Fullstack-2026',
            'emergency_contact' => '03339991122',
            'admission_date' => '2026-11-15',
            'status' => 'enrolled',
            'course_id' => $courseId,
            'total_fee' => 20000,
            'discount' => 2000,
            'initial_fee' => 10000,
            'payment_method' => 'bank_transfer',
            'notes' => 'Admission deposit via HBL',
        ]);

        $enrollResponse->assertStatus(200)
            ->assertJson([
                'message' => 'Applicant enrolled successfully',
                'payment_status' => 'partial',
                'remaining_fee' => 8000,
                'total_fee' => 20000,
                'discount' => 2000,
            ]);

        // 5. Verification portal now confirms enrolled student
        $verifyEnrolled = $this->getJson("/api/verify/{$enrollmentNumber}");
        $verifyEnrolled->assertStatus(200)
            ->assertJson([
                'success' => true,
                'verified' => true,
                'data' => [
                    'name' => 'Muhammad Usman',
                    'status' => 'Verified',
                    'batchName' => 'Batch-Fullstack-2026',
                ],
            ]);

        // 6. Pay remaining installment
        $feeResponse = $this->withHeaders($this->authHeaders())->postJson('/api/fees', [
            'enrollment_id' => $enrollmentId,
            'amount_paid' => 8000,
            'payment_method' => 'easypaisa',
            'notes' => 'Final installment clear',
        ]);

        $feeResponse->assertStatus(201)
            ->assertJson([
                'message' => 'Fee payment recorded successfully',
                'payment_status' => 'paid',
                'remaining_fee' => 0,
            ]);

        // 7. Record exam results
        $resultResponse = $this->withHeaders($this->authHeaders())->postJson('/api/results', [
            'student_id' => $enrollmentId,
            'course_id' => $courseId,
            'marks_obtained' => 95,
            'total_marks' => 100,
            'remarks' => 'Distinction award',
            'exam_date' => '2026-11-15',
        ]);

        $resultResponse->assertStatus(201)
            ->assertJson([
                'result' => [
                    'grade' => 'A+',
                ],
            ]);

        // 8. Progress student to completed status
        $toggleResponse = $this->withHeaders($this->authHeaders())->putJson("/api/enrollments/{$enrollmentId}/toggle-status");
        $toggleResponse->assertStatus(200)
            ->assertJson(['status' => 'completed']);

        // 9. Generate certificate
        $certResponse = $this->withHeaders($this->authHeaders())->postJson('/api/certificates/generate', [
            'enrollment_id' => $enrollmentId,
        ]);

        $certResponse->assertStatus(201)
            ->assertJson([
                'message' => 'Certificate generated successfully',
                'student_name' => 'Muhammad Usman',
            ]);

        $certNumber = $certResponse->json('certificate_number');
        $this->assertNotEmpty($certNumber);

        // 10. Verify certificate public endpoint
        $certVerify = $this->getJson("/api/certificates/verify/{$certNumber}");
        $certVerify->assertStatus(200)
            ->assertJson([
                'valid' => true,
                'certificate' => [
                    'certificate_number' => $certNumber,
                ],
            ]);

        // 11. Download certificate PDF binary
        $pdfResponse = $this->get("/api/certificates/download/{$certNumber}.pdf");
        $pdfResponse->assertStatus(200)
            ->assertHeader('Content-Type', 'application/pdf');

        $this->assertStringStartsWith('%PDF', $pdfResponse->getContent());
    }

    /**
     * Test edge cases and negative input validations
     */
    public function test_edge_cases_and_error_handling(): void
    {
        // 1. Unauthorized request to protected endpoint
        $unauthResponse = $this->getJson('/api/dashboard/stats');
        $unauthResponse->assertStatus(401);

        // 2. Missing required fields in course creation
        $badCourse = $this->withHeaders($this->authHeaders())->postJson('/api/courses', [
            'title' => 'Incomplete Course',
        ]);
        $badCourse->assertStatus(422);

        // 3. Course deletion blocked when course has enrollments
        $course = Course::create([
            'title' => 'Locked Course',
            'slug' => 'locked-course',
            'description' => 'Test',
            'fee' => 5000,
            'duration' => '1 Month',
            'level' => 'beginner',
        ]);

        $enrollment = Enrollment::create([
            'enrollment_number' => 'ENR-LOCK-001',
            'course_id' => $course->id,
            'course_title' => $course->title,
            'full_name' => 'Locked Student',
            'email' => 'locked@test.com',
            'phone' => '03001234567',
            'status' => 'enrolled',
        ]);

        $blockedDelete = $this->withHeaders($this->authHeaders())->deleteJson("/api/courses/{$course->id}");
        $blockedDelete->assertStatus(400)
            ->assertJson(['message' => 'Cannot delete course with existing enrollments']);

        // 4. Duplicate certificate generation blocked
        $enrollment->update(['status' => 'completed']);
        $cert1 = $this->withHeaders($this->authHeaders())->postJson('/api/certificates/generate', [
            'enrollment_id' => $enrollment->id,
        ]);
        $cert1->assertStatus(201);

        $cert2 = $this->withHeaders($this->authHeaders())->postJson('/api/certificates/generate', [
            'enrollment_id' => $enrollment->id,
        ]);
        $cert2->assertStatus(400)
            ->assertJson(['message' => 'Certificate already exists for this enrollment']);

        // 5. Non-existent certificate download returns 404
        $notFoundPdf = $this->get('/api/certificates/download/NON_EXISTENT_999.pdf');
        $notFoundPdf->assertStatus(404);
    }
}
