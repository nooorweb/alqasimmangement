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
        Schema::create('courses', function (Blueprint $table) {
            $table->id();
            $table->string('title', 255);
            $table->string('slug', 255)->unique();
            $table->text('description');
            $table->string('short_description', 500)->nullable();
            $table->decimal('fee', 10, 2);
            $table->decimal('original_fee', 10, 2)->nullable();
            $table->string('duration', 100);
            $table->enum('level', ['beginner', 'intermediate', 'advanced', 'expert'])->index('idx_course_level');
            $table->string('category', 100)->nullable()->index('idx_course_category');
            $table->enum('schedule_type', ['morning', 'evening', 'weekend', 'flexible'])->nullable();
            $table->enum('status', ['active', 'inactive', 'draft'])->default('draft')->index('idx_course_status');
            $table->boolean('featured')->default(false)->index('idx_course_featured');
            $table->string('instructor_name', 255)->nullable();
            $table->unsignedBigInteger('instructor_id')->nullable()->index('idx_course_instructor');
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->timestamp('published_at')->nullable();

            $table->index('slug', 'idx_course_slug');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('courses');
    }
};
