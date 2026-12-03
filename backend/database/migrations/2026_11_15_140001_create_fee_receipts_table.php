<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('fee_receipts', function (Blueprint $table) {
            $table->id();
            $table->string('receipt_number', 50)->unique();
            $table->foreignId('enrollment_id')->constrained('enrollments')->onDelete('cascade');
            $table->foreignId('fee_id')->nullable()->constrained('fees')->onDelete('set null');
            $table->string('student_name', 200);
            $table->string('enrollment_number', 50)->index('idx_receipts_enrollment_num');
            $table->foreignId('course_id')->nullable()->constrained('courses')->onDelete('set null');
            $table->string('course_name', 255);
            $table->string('batch_name', 100)->nullable();
            $table->enum('receipt_type', ['admission', 'installment', 'challan', 'full_payment'])->default('installment')->index('idx_receipt_type');
            $table->decimal('total_course_fee', 10, 2)->default(0);
            $table->decimal('discount', 10, 2)->default(0);
            $table->decimal('net_fee', 10, 2)->default(0);
            $table->decimal('amount_paid', 10, 2)->default(0);
            $table->decimal('remaining_balance', 10, 2)->default(0);
            $table->string('payment_method', 50)->default('cash');
            $table->date('payment_date');
            $table->string('received_by', 100)->default('Admin');
            $table->text('notes')->nullable();
            $table->enum('status', ['paid', 'partial', 'pending'])->default('paid')->index('idx_receipt_status');
            $table->timestamps();

            $table->index('enrollment_id', 'idx_receipts_enrollment_id');
            $table->index('fee_id', 'idx_receipts_fee_id');
            $table->index('payment_date', 'idx_receipts_payment_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('fee_receipts');
    }
};
