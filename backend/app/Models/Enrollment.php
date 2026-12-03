<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Enrollment extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'enrollments';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'enrollment_number',
        'course_id',
        'course_title',
        'full_name',
        'father_name',
        'email',
        'phone',
        'address',
        'cnic_no',
        'preferred_schedule',
        'preferred_start_date',
        'additional_requirements',
        'batch_name',
        'starting_date',
        'emergency_contact',
        'admission_date',
        'status',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'preferred_start_date' => 'date',
            'starting_date' => 'date',
            'admission_date' => 'date',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    /**
     * Virtual accessor for first name.
     */
    public function getFirstNameAttribute(): ?string
    {
        if (!$this->full_name) {
            return null;
        }
        $parts = explode(' ', trim($this->full_name), 2);
        return $parts[0] ?? null;
    }

    /**
     * Virtual accessor for last name.
     */
    public function getLastNameAttribute(): ?string
    {
        if (!$this->full_name) {
            return null;
        }
        $parts = explode(' ', trim($this->full_name), 2);
        return $parts[1] ?? '';
    }

    /**
     * Course relationship.
     */
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }

    /**
     * Fee payments relationship.
     */
    public function fees(): HasMany
    {
        return $this->hasMany(Fee::class, 'enrollment_id');
    }

    /**
     * Examination results relationship (foreign key is student_id in results table).
     */
    public function results(): HasMany
    {
        return $this->hasMany(Result::class, 'student_id');
    }

    /**
     * Latest or singular issued certificate relationship.
     */
    public function certificate(): HasOne
    {
        return $this->hasOne(Certificate::class, 'enrollment_id');
    }

    /**
     * All issued certificates relationship.
     */
    public function certificates(): HasMany
    {
        return $this->hasMany(Certificate::class, 'enrollment_id');
    }

    /**
     * Fee receipts relationship.
     */
    public function receipts(): HasMany
    {
        return $this->hasMany(FeeReceipt::class, 'enrollment_id');
    }
}
