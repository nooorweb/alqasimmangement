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
        Schema::create('fees', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->constrained('enrollments')->onDelete('cascade');
            $table->foreignId('course_id')->constrained('courses')->onDelete('cascade');
            $table->decimal('amount_paid', 10, 2);
            $table->date('payment_date')->nullable()->index('idx_fees_payment_date');
            $table->enum('payment_method', ['cash', 'card', 'bank_transfer', 'easypaisa', 'jazzcash'])->default('cash');
            $table->text('notes')->nullable();
            $table->decimal('total_fee', 10, 2)->nullable();
            $table->decimal('remaining_fee', 10, 2)->nullable();
            $table->decimal('discount', 10, 2)->default(0);
            $table->enum('payment_status', ['pending', 'partial', 'paid'])->default('pending')->index('idx_fees_payment_status');
            $table->timestamp('created_at')->useCurrent();

            $table->index('enrollment_id', 'idx_fees_enrollment_id');
            $table->index('course_id', 'idx_fees_course_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('fees');
    }
};
