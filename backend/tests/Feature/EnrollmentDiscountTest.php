<?php
namespace Tests\Feature;
use App\Models\{Admin,Course,Enrollment,Fee};
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;
class EnrollmentDiscountTest extends TestCase
{
    use RefreshDatabase;
    protected function setUp(): void {
        parent::setUp(); $this->seed();
        $admin=Admin::create(['name'=>'Simulation Admin','username'=>'simulation-admin','email'=>'simulation@example.test','password'=>'long-test-password']);
        $this->withToken($admin->createToken('test',['admin'])->plainTextToken);
    }
    public function test_students_enroll_pay_complete_and_receive_verified_certificates_across_courses(): void {
        foreach (['practical-safety-training-course','diploma-in-information-technology-dit','graphic-designing'] as $i=>$slug) {
            $course=Course::where('slug',$slug)->firstOrFail();
            $student=$this->postJson('/api/admin/students',['full_name'=>'Simulation Student '.$i,'phone'=>'03001234567','gender'=>$i%2?'male':'female'])->assertCreated()->json();
            $data=['student_id'=>$student['id'],'course_id'=>$course->id,'status'=>'enrolled','course_discount'=>'1000'];
            $enrollment=$this->postJson('/api/admin/enrollments',$data)->assertCreated()->assertJsonPath('course_discount','1000.00')->assertJsonMissingPath('agreed_tuition')->json();
            $this->assertStringStartsWith('AQ-', $enrollment['reference']);
            $bill=$this->postJson('/api/admin/fees',['enrollment_id'=>$enrollment['id'],'billing_period'=>'package','discount'=>'0'])->assertCreated()->assertJsonPath('discount','1000.00')->json();
            $expected=(float)$course->fee+(float)$course->admission_fee-1000;
            $this->assertSame(number_format($expected,2,'.',''),$bill['total_amount']);
            $payment=['amount'=>$bill['total_amount'],'payment_date'=>'2027-01-01','method'=>'cash','request_key'=>(string)Str::uuid()];
            $receipt=$this->postJson('/api/admin/fees/'.$bill['id'].'/payments',$payment)->assertCreated()->assertJsonPath('receipt_snapshot.remaining','0.00')->assertJsonPath('receipt_snapshot.discount','1000.00')->assertJsonPath('receipt_snapshot.academy','Al Qasim Institute, Bannu City')->json();
            $this->assertStringStartsWith('AQ-', $receipt['receipt_number']);
            $this->assertSame('0.00',Fee::find($bill['id'])->remaining);
            $this->putJson('/api/admin/enrollments/'.$enrollment['id'],array_replace($data,['status'=>'completed']))->assertOk();
            $cert=$this->postJson('/api/admin/certificates',['enrollment_id'=>$enrollment['id']])->assertCreated()->json();
            $this->assertMatchesRegularExpression('/^AQ-CERT-/', $cert['certificate_number']);
            $this->getJson('/api/certificates/verify/'.$cert['certificate_number'])->assertOk()->assertJsonPath('valid',true)->assertJsonPath('certificate.student_name',$student['full_name']);
        }
    }
    public function test_invalid_discounts_are_rejected_and_first_bill_is_atomic(): void {
        $course=Course::where('slug','professional-computer-skills-course')->firstOrFail();
        $data=['full_name'=>'Discount Student','phone'=>'03001234567','course_id'=>$course->id,'status'=>'enrolled'];
        foreach ([['course_discount'=>'8001'],['course_discount'=>'-1'],['course_discount'=>'0.001']] as $invalid) $this->postJson('/api/admin/enrollments',$data+$invalid)->assertUnprocessable();
        $this->assertDatabaseCount('students',0);
        $data+=['course_discount'=>'1000','initial_bill'=>['discount'=>'0','amount'=>'7001','method'=>'cash','request_key'=>(string)Str::uuid()]];
        $this->postJson('/api/admin/enrollments',$data)->assertUnprocessable();
        $this->assertDatabaseCount('students',0); $this->assertDatabaseCount('fees',0);
        $data['initial_bill']['amount']='4000';
        $enrollment=$this->postJson('/api/admin/enrollments',$data)->assertCreated()->json();
        $this->assertStringStartsWith('AQ-', $enrollment['reference']);
        $bill=Fee::firstOrFail(); $this->assertSame('7000.00',$bill->total_amount); $this->assertSame('3000.00',$bill->remaining);
        $fields=$bill->only(['tuition_amount','admission_amount','discount']);
        $this->putJson('/api/admin/fees/'.$bill->id,array_replace($fields,['discount'=>'999999']))->assertUnprocessable();
        $this->putJson('/api/admin/enrollments/'.$enrollment['id'].'/agreed-fees',[])->assertNotFound();
        $this->postJson('/api/enrollments',array_diff_key($data,array_flip(['status','initial_bill'])))->assertUnprocessable()->assertJsonValidationErrors(['course_discount']);
    }
}
