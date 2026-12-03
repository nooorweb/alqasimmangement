<?php

namespace App\Services;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Fee;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class FeeCalculationService
{
    /**
     * Record a new fee installment payment with atomic balance calculation.
     *
     * @param array $data
     * @return Fee
     * @throws InvalidArgumentException
     */
    public function recordPayment(array $data): Fee
    {
        return DB::transaction(function () use ($data) {
            $enrollmentId = (int) ($data['enrollment_id'] ?? 0);
            $amountPaid = (float) ($data['amount_paid'] ?? 0);

            if ($enrollmentId <= 0) {
                throw new InvalidArgumentException('Valid enrollment_id is required.');
            }

            // Lock enrollment to ensure transaction safety during payment
            $enrollment = Enrollment::lockForUpdate()->find($enrollmentId);
            if (!$enrollment) {
                throw new InvalidArgumentException("Enrollment #{$enrollmentId} not found.");
            }

            // Find baseline record to retrieve original course_id, total_fee, and discount
            $firstFee = Fee::where('enrollment_id', $enrollmentId)
                ->orderBy('id', 'asc')
                ->lockForUpdate()
                ->first();

            if ($firstFee) {
                $courseId = $firstFee->course_id;
                $totalFee = (float) $firstFee->total_fee;
                $discount = (float) $firstFee->discount;
            } else {
                $courseId = (int) ($data['course_id'] ?? $enrollment->course_id);
                $course = Course::find($courseId);
                $totalFee = $course ? (float) $course->fee : (float) ($data['total_fee'] ?? 0);
                $discount = isset($data['discount']) ? (float) $data['discount'] : 0.0;
            }

            // Calculate total paid across all historical installments
            $totalPaidSoFar = (float) Fee::where('enrollment_id', $enrollmentId)->sum('amount_paid');
            $newTotalPaid = $totalPaidSoFar + $amountPaid;
            $netPayable = max(0.0, $totalFee - $discount);
            $calculatedRemainingFee = max(0.0, $netPayable - $newTotalPaid);

            // Determine payment status
            if ($calculatedRemainingFee <= 0.0) {
                $paymentStatus = 'paid';
            } elseif ($newTotalPaid > 0.0) {
                $paymentStatus = 'partial';
            } else {
                $paymentStatus = 'pending';
            }

            $paymentDate = !empty($data['payment_date'])
                ? $data['payment_date']
                : date('Y-m-d');

            $fee = Fee::create([
                'enrollment_id' => $enrollmentId,
                'course_id' => $courseId,
                'amount_paid' => $amountPaid,
                'payment_date' => $paymentDate,
                'payment_method' => $data['payment_method'] ?? 'cash',
                'notes' => $data['notes'] ?? null,
                'total_fee' => $totalFee,
                'discount' => $discount,
                'remaining_fee' => $calculatedRemainingFee,
                'payment_status' => $paymentStatus,
                'created_at' => now(),
            ]);

            return $fee;
        });
    }

    /**
     * Calculate financial summary for an enrollment.
     *
     * @param int $enrollmentId
     * @return array
     */
    public function calculateBalance(int $enrollmentId): array
    {
        $firstFee = Fee::where('enrollment_id', $enrollmentId)
            ->orderBy('id', 'asc')
            ->first();

        $totalFee = $firstFee ? (float) $firstFee->total_fee : 0.0;
        $discount = $firstFee ? (float) $firstFee->discount : 0.0;
        $netPayable = max(0.0, $totalFee - $discount);

        $totalPaid = (float) Fee::where('enrollment_id', $enrollmentId)->sum('amount_paid');
        $remaining = max(0.0, $netPayable - $totalPaid);

        if ($remaining <= 0.0 && $totalPaid > 0.0) {
            $status = 'paid';
        } elseif ($totalPaid > 0.0) {
            $status = 'partial';
        } else {
            $status = 'pending';
        }

        return [
            'total_fee' => $totalFee,
            'discount' => $discount,
            'net_fee' => $netPayable,
            'total_paid' => $totalPaid,
            'remaining_fee' => $remaining,
            'payment_status' => $status,
            'installments_count' => Fee::where('enrollment_id', $enrollmentId)->count(),
        ];
    }

    /**
     * Update an existing fee record and recalculate status.
     *
     * @param Fee $fee
     * @param array $data
     * @return Fee
     */
    public function updatePayment(Fee $fee, array $data): Fee
    {
        return DB::transaction(function () use ($fee, $data) {
            $amountPaid = isset($data['amount_paid']) ? (float) $data['amount_paid'] : (float) $fee->amount_paid;
            $paymentMethod = $data['payment_method'] ?? $fee->payment_method;
            $notes = array_key_exists('notes', $data) ? $data['notes'] : $fee->notes;
            $totalFee = isset($data['total_fee']) ? (float) $data['total_fee'] : (float) $fee->total_fee;
            $remainingFee = isset($data['remaining_fee']) ? (float) $data['remaining_fee'] : (float) $fee->remaining_fee;

            if ($remainingFee <= 0.0) {
                $paymentStatus = 'paid';
            } elseif ($amountPaid > 0.0) {
                $paymentStatus = 'partial';
            } else {
                $paymentStatus = 'pending';
            }

            $fee->update([
                'amount_paid' => $amountPaid,
                'payment_method' => $paymentMethod,
                'notes' => $notes,
                'total_fee' => $totalFee,
                'remaining_fee' => $remainingFee,
                'payment_status' => $paymentStatus,
            ]);

            return $fee->fresh();
        });
    }
}
