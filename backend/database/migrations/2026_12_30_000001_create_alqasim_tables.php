<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admins', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('username', 64)->unique();
            $table->string('email')->unique();
            $table->string('password');
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('personal_access_tokens', function (Blueprint $table) {
            $table->id();
            $table->morphs('tokenable');
            $table->text('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('courses', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description');
            $table->string('duration')->nullable();
            $table->string('schedule')->nullable();
            $table->decimal('fee', 20, 2)->nullable();
            $table->string('billing_basis', 20)->default('package');
            $table->string('fee_note')->nullable();
            $table->decimal('admission_fee', 20, 2)->default(0);
            $table->unsignedInteger('seats')->nullable();
            $table->string('mode', 20)->default('physical');
            $table->date('start_date')->nullable();
            $table->string('image')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('students', function (Blueprint $table) {
            $table->id();
            $table->string('full_name');
            $table->string('father_name')->nullable();
            $table->string('gender', 10)->nullable();
            $table->mediumText('photo')->nullable();
            $table->string('phone', 30)->index();
            $table->string('email')->nullable();
            $table->string('city')->nullable();
            $table->text('address')->nullable();
            $table->string('status', 20)->default('active')->index();
            $table->timestamps();
        });

        Schema::create('enrollments', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 32)->unique();
            $table->foreignId('student_id')->constrained('students')->restrictOnDelete();
            $table->foreignId('course_id')->constrained('courses')->restrictOnDelete();
            $table->string('preferred_schedule')->nullable();
            $table->date('start_date')->nullable();
            $table->decimal('tuition_rate', 20, 2)->nullable();
            $table->decimal('admission_rate', 20, 2)->default(0);
            $table->decimal('course_discount', 20, 2)->default(0);
            $table->string('status', 20)->default('pending')->index();
            $table->string('source', 10)->default('web');
            $table->timestamps();
            $table->index(['course_id', 'status']);
        });

        Schema::create('fees', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->constrained('enrollments')->restrictOnDelete();
            $table->string('billing_period', 40);
            $table->string('course_name');
            $table->decimal('tuition_amount', 20, 2);
            $table->decimal('admission_amount', 20, 2)->default(0);
            $table->decimal('discount', 20, 2)->default(0);
            $table->timestamps();
            $table->unique(['enrollment_id', 'billing_period']);
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fee_id')->constrained('fees')->restrictOnDelete();
            $table->foreignId('admin_id')->nullable()->constrained('admins')->restrictOnDelete();
            $table->string('receipt_number', 40)->unique();
            $table->string('request_key', 64)->unique();
            $table->decimal('amount', 20, 2);
            $table->date('payment_date')->index();
            $table->string('method', 30)->default('cash');
            $table->json('receipt_snapshot');
            $table->timestamp('voided_at')->nullable()->index();
            $table->string('void_reason', 255)->nullable();
            $table->timestamps();
        });

        Schema::create('certificates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->unique()->constrained('enrollments')->restrictOnDelete();
            $table->string('certificate_number', 40)->unique();
            $table->date('issued_at');
            $table->json('snapshot');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('certificates');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('fees');
        Schema::dropIfExists('enrollments');
        Schema::dropIfExists('students');
        Schema::dropIfExists('courses');
        Schema::dropIfExists('personal_access_tokens');
        Schema::dropIfExists('admins');
    }
};
