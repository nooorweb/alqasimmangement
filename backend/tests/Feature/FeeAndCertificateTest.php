<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Fee;
use App\Models\Certificate;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FeeAndCertificateTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_can_list_fees_paginated(): void
    {
        $response = $this->getJson('/api/fees');
        $response->assertStatus(200)
            ->assertJsonStructure([
                'fees',
                'pagination' => [
                    'current_page',
                    'total_pages',
                    'total_items',
                    'items_per_page',
                ],
            ]);
    }

    public function test_can_record_and_calculate_fee_payment(): void
    {
        $course = Course::first();

        $enrollment = Enrollment::create([
            'enrollment_number' => 'ENR-20261115-0001',
            'course_id' => $course->id,
            'course_title' => $course->title,
            'full_name' => 'Test Student',
            'email' => 'student@test.com',
            'phone' => '03331112233',
            'status' => 'enrolled',
        ]);

        // First payment (partial)
        $response = $this->postJson('/api/fees', [
            'enrollment_id' => $enrollment->id,
            'amount_paid' => 4000,
            'payment_method' => 'cash',
            'notes' => 'First installment',
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'message' => 'Fee payment recorded successfully',
                'payment_status' => 'partial',
            ]);

        $this->assertDatabaseHas('fees', [
            'enrollment_id' => $enrollment->id,
            'amount_paid' => 4000,
            'payment_status' => 'partial',
        ]);

        // Query by enrollment
        $histResponse = $this->getJson("/api/fees/enrollment/{$enrollment->id}");
        $histResponse->assertStatus(200)
            ->assertJsonStructure(['fees']);

        $this->assertCount(1, $histResponse->json('fees'));
    }

    public function test_can_generate_and_download_certificate(): void
    {
        $course = Course::first();

        $enrollment = Enrollment::create([
            'enrollment_number' => 'ENR-20261115-0002',
            'course_id' => $course->id,
            'course_title' => $course->title,
            'full_name' => 'Graduate Student',
            'father_name' => 'Graduate Father',
            'email' => 'grad@test.com',
            'phone' => '03339998877',
            'status' => 'completed',
        ]);

        // List eligible completed enrollments
        $listResponse = $this->getJson('/api/certificates');
        $listResponse->assertStatus(200)
            ->assertJsonStructure(['certificates', 'pagination']);

        // Generate certificate
        $genResponse = $this->postJson('/api/certificates/generate', [
            'enrollment_id' => $enrollment->id,
        ]);

        $genResponse->assertStatus(201)
            ->assertJson([
                'message' => 'Certificate generated successfully',
                'student_name' => 'Graduate Student',
            ]);

        $certNumber = $genResponse->json('certificate_number');
        $this->assertNotEmpty($certNumber);

        // Verify certificate public endpoint
        $verifyResponse = $this->getJson("/api/certificates/verify/{$certNumber}");
        $verifyResponse->assertStatus(200)
            ->assertJson([
                'valid' => true,
            ]);

        // Download certificate PDF
        $downloadResponse = $this->get("/api/certificates/download/{$certNumber}.pdf");
        $downloadResponse->assertStatus(200)
            ->assertHeader('Content-Type', 'application/pdf');

        $this->assertStringStartsWith('%PDF-1.4', $downloadResponse->getContent());
    }
}
