<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'courses';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'title',
        'slug',
        'description',
        'short_description',
        'fee',
        'original_fee',
        'duration',
        'level',
        'category',
        'schedule_type',
        'status',
        'featured',
        'instructor_name',
        'instructor_id',
        'published_at',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'fee' => 'decimal:2',
            'original_fee' => 'decimal:2',
            'featured' => 'boolean',
            'published_at' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    /**
     * Get the enrollments for the course.
     */
    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class, 'course_id');
    }

    /**
     * Get the fee records for the course.
     */
    public function fees(): HasMany
    {
        return $this->hasMany(Fee::class, 'course_id');
    }

    /**
     * Get the student results for the course.
     */
    public function results(): HasMany
    {
        return $this->hasMany(Result::class, 'course_id');
    }
}
