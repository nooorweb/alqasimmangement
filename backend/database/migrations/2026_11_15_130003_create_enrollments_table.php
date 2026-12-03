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
        Schema::create('enrollments', function (Blueprint $table) {
            $table->id();
            $table->string('enrollment_number', 20)->unique();
            $table->foreignId('course_id')->constrained('courses')->onDelete('cascade');
            $table->string('course_title', 255);
            $table->string('full_name', 200)->nullable();
            $table->string('father_name', 200)->nullable();
            $table->string('email', 255)->index('idx_enrollments_email');
            $table->string('phone', 20)->index('idx_enrollments_phone');
            $table->text('address')->nullable();
            $table->string('cnic_no', 20)->nullable()->index('idx_enrollments_cnic_no');
            $table->enum('preferred_schedule', ['morning', 'second', 'evening', 'weekend'])->nullable();
            $table->date('preferred_start_date')->nullable();
            $table->text('additional_requirements')->nullable();
            $table->string('batch_name', 100)->nullable()->index('idx_enrollments_batch_name');
            $table->date('starting_date')->nullable();
            $table->string('emergency_contact', 20)->nullable();
            $table->date('admission_date')->nullable();
            $table->enum('status', ['pending', 'enrolled', 'completed', 'cancelled', 'certificate_issued'])->default('pending')->index('idx_enrollments_status');
            $table->timestamp('created_at')->useCurrent()->index('idx_enrollments_created_at');
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();

            $table->index('enrollment_number', 'idx_enrollments_enrollment_number');
            $table->index('course_id', 'idx_enrollments_course_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enrollments');
    }
};
