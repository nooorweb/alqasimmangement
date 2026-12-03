<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Fee;
use App\Models\FeeReceipt;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FeeReceiptTest extends TestCase
{
    use RefreshDatabase;

    public function test_can_list_receipts_paginated(): void
    {
        $response = $this->getJson('/api/receipts');
        $response->assertStatus(200)
            ->assertJsonStructure([
                'receipts',
                'pagination' => [
                    'current_page',
                    'total_pages',
                    'total_items',
                    'items_per_page',
                ],
            ]);
    }

    public function test_can_generate_and_download_receipt_pdf(): void
    {
        $course = Course::create([
            'title' => 'Web Design Bootcamp',
            'slug' => 'web-design-bootcamp',
            'description' => 'UI/UX & Web Design',
            'fee' => 10000,
            'duration' => '2 Months',
            'level' => 'beginner',
        ]);

        $enrollment = Enrollment::create([
            'enrollment_number' => 'ENR-20261115-RCP1',
            'course_id' => $course->id,
            'course_title' => $course->title,
            'full_name' => 'Kashif Mehmood',
            'email' => 'kashif@test.com',
            'phone' => '03337778899',
            'status' => 'enrolled',
        ]);

        // 1. Generate receipt via API
        $genResponse = $this->postJson('/api/receipts/generate', [
            'enrollment_id' => $enrollment->id,
            'amount_paid' => 6000,
            'payment_method' => 'cash',
            'receipt_type' => 'installment',
            'notes' => 'Admission deposit',
        ]);

        $genResponse->assertStatus(201)
            ->assertJsonStructure([
                'message',
                'receipt' => [
                    'id',
                    'receipt_number',
                    'student_name',
                    'amount_paid',
                    'remaining_balance',
                ],
                'download_url',
            ])
            ->assertJson([
                'receipt' => [
                    'student_name' => 'Kashif Mehmood',
                    'amount_paid' => '6000.00',
                    'remaining_balance' => '4000.00',
                ],
            ]);

        $receiptId = $genResponse->json('receipt.id');

        // 2. Fetch single receipt details
        $showResponse = $this->getJson("/api/receipts/{$receiptId}");
        $showResponse->assertStatus(200)
            ->assertJson([
                'id' => $receiptId,
                'student_name' => 'Kashif Mehmood',
            ]);

        // 3. Fetch receipts by enrollment ID
        $byEnrResponse = $this->getJson("/api/receipts/enrollment/{$enrollment->id}");
        $byEnrResponse->assertStatus(200)
            ->assertJsonStructure(['receipts']);
        $this->assertCount(1, $byEnrResponse->json('receipts'));

        // 4. Download PDF dual-copy receipt binary
        $pdfResponse = $this->get("/api/receipts/{$receiptId}/pdf");
        $pdfResponse->assertStatus(200)
            ->assertHeader('Content-Type', 'application/pdf');

        $content = $pdfResponse->getContent();
        $this->assertStringStartsWith('%PDF-1.4', $content);
        $this->assertStringContainsString('STUDENT COPY', $content);
        $this->assertStringContainsString('OFFICE COPY', $content);
    }

    public function test_fee_store_auto_generates_receipt(): void
    {
        $course = Course::create([
            'title' => 'Python Fundamentals',
            'slug' => 'python-fundamentals',
            'description' => 'Core programming',
            'fee' => 8000,
            'duration' => '1 Month',
            'level' => 'beginner',
        ]);

        $enrollment = Enrollment::create([
            'enrollment_number' => 'ENR-20261115-RCP2',
            'course_id' => $course->id,
            'course_title' => $course->title,
            'full_name' => 'Zahra Batool',
            'email' => 'zahra@test.com',
            'phone' => '03338889900',
            'status' => 'enrolled',
        ]);

        $feeResponse = $this->postJson('/api/fees', [
            'enrollment_id' => $enrollment->id,
            'amount_paid' => 8000,
            'payment_method' => 'easypaisa',
            'notes' => 'Full fee cleared',
        ]);

        $feeResponse->assertStatus(201)
            ->assertJson([
                'message' => 'Fee payment recorded successfully',
                'payment_status' => 'paid',
                'remaining_fee' => 0,
            ]);

        // Assert receipt record was auto-created in database
        $this->assertDatabaseHas('fee_receipts', [
            'enrollment_id' => $enrollment->id,
            'student_name' => 'Zahra Batool',
            'amount_paid' => '8000.00',
            'remaining_balance' => '0.00',
            'status' => 'paid',
        ]);
    }
}
