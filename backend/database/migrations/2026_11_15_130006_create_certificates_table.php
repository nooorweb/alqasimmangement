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
        Schema::create('certificates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->constrained('enrollments')->onDelete('cascade');
            $table->string('certificate_number', 100)->unique();
            $table->dateTime('issued_date')->useCurrent();
            $table->enum('status', ['pending', 'generated', 'downloaded', 'delivered', 'revoked'])->default('pending')->index('idx_cert_status');
            $table->text('remarks')->nullable();
            $table->dateTime('created_at')->useCurrent();

            $table->index('enrollment_id', 'idx_cert_enrollment_id');
            $table->index('certificate_number', 'idx_cert_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('certificates');
    }
};
