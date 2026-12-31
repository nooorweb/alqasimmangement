<?php
namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Student;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class LifecycleTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_registration_through_certificate_verification(): void
    {
        Storage::fake('public');
        $this->seed();

        $this->getJson('/api/health')->assertOk()->assertExactJson(['status' => 'ok', 'academy' => 'Al-Qasim']);
        $courses = $this->getJson('/api/courses')->assertOk()->json();
        $this->assertCount(8, $courses);

        $course = Course::where('slug', 'diploma-in-information-technology-dit')->firstOrFail();
        $created = $this->postJson('/api/enrollments', [
            'course_id' => $course->id,
            'full_name' => 'Lifecycle Student',
            'father_name' => 'Lifecycle Parent',
            'phone' => '03001234567',
            'email' => 'lifecycle@example.test',
            'city' => 'Bannu',
            'address' => 'Hinjal Gate',
            'preferred_schedule' => 'morning',
        ])->assertCreated()->json();
        $this->assertStringStartsWith('AQ-', $created['reference']);

        $admin = Admin::create([
            'name' => 'Lifecycle Admin',
            'username' => 'lifecycle-admin',
            'email' => 'lifecycle-admin@example.test',
            'password' => 'a-long-test-password',
        ]);
        $login = $this->postJson('/api/auth/login', [
            'username' => 'lifecycle-admin',
            'password' => 'a-long-test-password',
        ])->assertOk()->json();
        $this->withToken($login['token']);

        $enrollment = Enrollment::where('reference', $created['reference'])->firstOrFail();
        $student = Student::findOrFail($enrollment->student_id);
        $this->putJson('/api/admin/students/'.$student->id, [
            'full_name' => $student->full_name,
            'father_name' => $student->father_name,
            'gender' => 'male',
            'phone' => $student->phone,
            'email' => $student->email,
            'city' => $student->city,
            'address' => $student->address,
        ])->assertOk();
        $this->post('/api/admin/students/'.$student->id.'/photo', [
            'photo' => UploadedFile::fake()->image('student.jpg', 400, 500),
        ], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('photo_url', fn ($url) => is_string($url) && $url !== '');

        $image = $this->post('/api/admin/courses/'.$course->id.'/image', [
            'image' => UploadedFile::fake()->image('course.jpg', 600, 400),
        ], ['Accept' => 'application/json'])->assertOk()->json();
        $this->get('/media/'.basename($course->fresh()->image))->assertOk();
        $this->assertNotEmpty($image['image_url']);

        $this->putJson('/api/admin/enrollments/'.$enrollment->id, [
            'student_id' => $student->id,
            'course_id' => $course->id,
            'full_name' => $student->full_name,
            'phone' => $student->phone,
            'status' => 'enrolled',
            'course_discount' => '1000',
        ])->assertOk();

        $bill = $this->postJson('/api/admin/fees', [
            'enrollment_id' => $enrollment->id,
            'billing_period' => 'package',
            'discount' => '0',
        ])->assertCreated()->assertJsonPath('discount', '1000.00')->json();

        $receipt = $this->postJson('/api/admin/fees/'.$bill['id'].'/payments', [
            'amount' => $bill['total_amount'],
            'payment_date' => '2026-12-30',
            'method' => 'cash',
            'request_key' => (string) Str::uuid(),
        ])->assertCreated()->json();
        $this->assertStringStartsWith('AQ-', $receipt['receipt_number']);
        $this->assertSame('Al Qasim Institute, Bannu City', $receipt['receipt_snapshot']['academy']);

        $this->putJson('/api/admin/enrollments/'.$enrollment->id, [
            'student_id' => $student->id,
            'course_id' => $course->id,
            'full_name' => $student->full_name,
            'phone' => $student->phone,
            'status' => 'completed',
            'course_discount' => '1000',
        ])->assertOk();

        $certificate = $this->postJson('/api/admin/certificates', [
            'enrollment_id' => $enrollment->id,
        ])->assertCreated()->json();
        $this->assertMatchesRegularExpression('/^AQ-CERT-/', $certificate['certificate_number']);
        $this->getJson('/api/certificates/verify/'.$certificate['certificate_number'])
            ->assertOk()
            ->assertJsonPath('valid', true)
            ->assertJsonPath('certificate.student_name', 'Lifecycle Student')
            ->assertJsonPath('certificate.course_title', $course->name);
    }
}
