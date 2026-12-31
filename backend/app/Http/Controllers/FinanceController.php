<?php
namespace App\Http\Controllers;
use App\Models\Fee;
use App\Models\Payment;
use App\Services\BillingService;
use Illuminate\Http\Request;

class FinanceController
{
    public function index() { return Fee::with(['payments','enrollment.student','enrollment.course'])->latest()->get(); }
    public function store(Request $request, BillingService $billing)
    {
        $data = $request->validate([
            'enrollment_id' => 'required|integer|exists:enrollments,id', 'billing_period' => 'required|string|max:40',
            'tuition_amount' => 'nullable|numeric|min:0|max:9999999999.99|decimal:0,2',
            'discount' => 'required|numeric|min:0|max:9999999999.99|decimal:0,2',
        ]);
        return response()->json($billing->create($data),201);
    }
    public function update(Request $request, Fee $fee, BillingService $billing)
    {
        $rules = array_fill_keys(['tuition_amount','admission_amount','discount'], 'required|numeric|min:0|max:9999999999.99|decimal:0,2');
        return $billing->update($fee,$request->validate($rules));
    }
    public function pay(Request $request, Fee $fee, BillingService $billing)
    {
        $data = $request->validate([
            'amount' => 'required|numeric|gt:0|max:9999999999.99|decimal:0,2',
            'payment_date' => 'required|date_format:Y-m-d',
            'method' => 'required|in:cash,bank_transfer,easypaisa,jazzcash',
            'request_key' => 'required|uuid',
        ]);
        return response()->json($billing->pay($fee,$data,$request->user()),201);
    }
    public function voidPayment(Request $request, Payment $payment, BillingService $billing)
    {
        $data = $request->validate(['void_reason' => 'required|string|min:3|max:500']);
        return $billing->void($payment, $data['void_reason']);
    }
}
