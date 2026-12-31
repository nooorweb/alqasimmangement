<?php
namespace Tests\Feature;
use App\Models\Course;
use App\Services\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DatabaseTest extends TestCase
{
    use RefreshDatabase;
    public function test_seeds_match_published_prices_without_inventing_unknowns(): void
    {
        $this->seed();
        $this->seed();
        $this->assertSame(8, Course::count());
        $dit = Course::where('slug', 'diploma-in-information-technology-dit')->firstOrFail();
        $this->assertSame('18000.00', $dit->fee);
        $this->assertSame('12 Months', $dit->duration);
        $this->assertSame('physical', $dit->mode);
        $this->assertSame('0.00', $dit->admission_fee);
        $this->assertSame('package', $dit->billing_basis);
        $safety = Course::where('slug', 'practical-safety-training-course')->firstOrFail();
        $this->assertSame('12000.00', $safety->fee);
        $this->assertSame('45 Days', $safety->duration);
        $this->assertNull($safety->seats);
        $this->assertNull($safety->start_date);
        $this->assertSame('8000.00', Course::where('slug', 'professional-computer-skills-course')->firstOrFail()->fee);
        $this->assertSame('30000.00', Course::where('slug', 'web-designing-and-development')->firstOrFail()->fee);
        $this->assertSame('28000.00', Course::where('slug', 'cit-2-0-international')->firstOrFail()->fee);
        $this->assertFalse(Course::where('slug', 'hostel-english')->exists());
    }
    public function test_money_preserves_cents_without_float_rounding(): void
    {
        $this->assertSame('10000.01', Money::decimal(Money::cents('9999.99') + Money::cents('0.02')));
        $this->assertSame(12345, Money::cents(123.45));
        $this->expectException(\InvalidArgumentException::class);
        Money::cents('1.001');
    }

    public function test_catalog_seeding_fills_an_empty_installation(): void
    {
        Course::query()->delete();
        $this->seed();
        $this->seed();
        $this->assertSame(8, Course::count());
        $this->assertSame('PRACTICAL SAFETY TRAINING COURSE', Course::where('slug', 'practical-safety-training-course')->firstOrFail()->name);
        $this->assertNull(Course::where('slug', 'graphic-designing')->firstOrFail()->start_date);
    }

    public function test_catalog_reconciliation_preserves_admin_edits_and_matches_name_or_slug(): void
    {
        $this->seed();
        $safety = Course::where('slug', 'practical-safety-training-course')->firstOrFail();
        $safety->update(['slug' => 'admin-created-safety', 'name' => '  '.strtoupper($safety->name).'  ', 'fee' => '12345.67', 'description' => 'Preserved outline']);
        $dit = Course::where('slug', 'diploma-in-information-technology-dit')->firstOrFail();
        $dit->update(['name' => 'Administrator DIT title', 'is_active' => false]);
        Course::where('slug', 'graphic-designing')->delete();
        $this->seed();
        $this->seed();
        $this->assertSame(8, Course::count());
        $this->assertSame('12345.67', $safety->fresh()->fee);
        $this->assertSame('Preserved outline', $safety->fresh()->description);
        $this->assertSame('admin-created-safety', $safety->fresh()->slug);
        $this->assertSame('Administrator DIT title', $dit->fresh()->name);
        $this->assertFalse($dit->fresh()->is_active);
        $this->assertSame(1, Course::where('slug', 'graphic-designing')->count());
    }
}
