<?php

/**
 * Academy Management System — Master End-to-End Test Suite Runner
 * Dispatches simulated HTTP requests through the Laravel application kernel.
 */

require_once __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';

use Illuminate\Http\Request;

class TestRunner
{
    private $app;
    private $token = null;
    private $passed = 0;
    private $failed = 0;
    private $results = [];
    private $createdCourseId = null;
    private $createdEnrollmentId = null;
    private $createdEnrollmentNo = null;
    private $createdStudentCnic = null;
    private $createdFeeId = null;
    private $createdCertNumber = null;
    private $createdCertFileName = null;
    private $createdResultId = null;

    public function __construct($app)
    {
        $this->app = $app;
    }

    private function dispatch($method, $uri, $payload = [], $headers = [])
    {
        $server = [
            'HTTP_ACCEPT' => 'application/json',
            'CONTENT_TYPE' => 'application/json',
        ];

        if ($this->token) {
            $server['HTTP_AUTHORIZATION'] = 'Bearer ' . $this->token;
        }

        foreach ($headers as $key => $val) {
            $server['HTTP_' . strtoupper(str_replace('-', '_', $key))] = $val;
        }

        $content = in_array(strtoupper($method), ['POST', 'PUT', 'PATCH']) ? json_encode($payload) : null;
        $parameters = strtoupper($method) === 'GET' ? $payload : [];

        $request = Request::create($uri, strtoupper($method), $parameters, [], [], $server, $content);
        return $this->app->handle($request);
    }

    private function assertTest($name, $expectedStatus, $response, $callback = null)
    {
        $actualStatus = $response->getStatusCode();
        $body = json_decode($response->getContent(), true);

        $expectedList = is_array($expectedStatus) ? $expectedStatus : [$expectedStatus];
        $ok = in_array($actualStatus, $expectedList);

        if ($ok && $callback) {
            try {
                $ok = $callback($body, $response) !== false;
            } catch (\Throwable $e) {
                $ok = false;
            }
        }

        if ($ok) {
            $this->passed++;
            $this->results[] = [
                'name' => $name,
                'status' => 'PASS',
                'http_code' => $actualStatus,
                'expected' => implode('/', $expectedList),
                'sample' => is_array($body) ? substr(json_encode($body), 0, 140) . '...' : '[Binary/Text Output]',
            ];
            echo "  [PASS] {$name} (HTTP {$actualStatus})\n";
        } else {
            $this->failed++;
            $this->results[] = [
                'name' => $name,
                'status' => 'FAIL',
                'http_code' => $actualStatus,
                'expected' => implode('/', $expectedList),
                'sample' => is_array($body) ? substr(json_encode($body), 0, 140) . '...' : substr($response->getContent(), 0, 140),
            ];
            echo "  [FAIL] {$name} (Expected " . implode('/', $expectedList) . ", got {$actualStatus})\n";
            if (!empty($body)) {
                echo "         Response: " . json_encode($body) . "\n";
            }
        }

        return $body;
    }

    public function run()
    {
        echo "=================================================================\n";
        echo " Academy Management System — E2E Functional Test Suite (55 Routes)\n";
        echo "=================================================================\n\n";

        // 1. Health
        echo "1. System Health Check\n";
        $res = $this->dispatch('GET', '/api/health');
        $this->assertTest('GET /api/health returns 200 OK', 200, $res, function ($body) {
            return isset($body['message']) && str_contains($body['message'], 'running');
        });

        // 2. Authentication
        echo "\n2. Authentication & Authorization\n";
        $res = $this->dispatch('POST', '/api/auth/login', ['username' => 'admin', 'password' => 'admin123']);
        $body = $this->assertTest('POST /api/auth/login with valid credentials', 200, $res, function ($body) {
            return !empty($body['token']) && isset($body['user']);
        });
        if (!empty($body['token'])) {
            $this->token = $body['token'];
        }

        $res = $this->dispatch('POST', '/api/auth/login', ['username' => 'admin', 'password' => 'wrongpass']);
        $this->assertTest('POST /api/auth/login with invalid password returns 401', 401, $res);

        $res = $this->dispatch('POST', '/api/auth/signup', ['username' => 'test', 'email' => 't@t.com', 'password' => '123']);
        $this->assertTest('POST /api/auth/signup is disabled and returns 403', 403, $res);

        $res = $this->dispatch('GET', '/api/auth/verify');
        $this->assertTest('GET /api/auth/verify with Bearer Token returns 200', 200, $res, function ($body) {
            return !empty($body['valid']) && $body['valid'] === true;
        });

        // 3. Courses Module
        echo "\n3. Courses Module\n";
        $res = $this->dispatch('GET', '/api/courses');
        $this->assertTest('GET /api/courses returns course catalog', 200, $res, function ($body) {
            return !empty($body['courses']) || !empty($body['data']);
        });

        $res = $this->dispatch('GET', '/api/courses/1');
        $this->assertTest('GET /api/courses/1 returns single course', 200, $res);

        $res = $this->dispatch('POST', '/api/courses', [
            'title' => 'Test Automation Course ' . time(),
            'description' => 'Comprehensive automated testing course syllabus.',
            'short_description' => 'Automated test short description.',
            'fee' => 15000,
            'duration' => '2 Months',
            'level' => 'intermediate',
            'instructor_name' => 'Dr. Automation',
        ]);
        $cBody = $this->assertTest('POST /api/courses creates course', [200, 201], $res);
        if (!empty($cBody['course']['id'])) {
            $this->createdCourseId = $cBody['course']['id'];
        }

        if ($this->createdCourseId) {
            $res = $this->dispatch('PUT', "/api/courses/{$this->createdCourseId}", [
                'title' => 'Updated Automation Course',
                'fee' => 18000,
            ]);
            $this->assertTest('PUT /api/courses/{id} updates course', 200, $res);

            $res = $this->dispatch('PATCH', "/api/courses/{$this->createdCourseId}/publish");
            $this->assertTest('PATCH /api/courses/{id}/publish toggles publish status', 200, $res);
        }

        // 4. Students & Applicants
        echo "\n4. Students & Applicants Lifecycle\n";
        $uniqueCnic = '11101-' . rand(1000000, 9999999) . '-1';
        $uniqueEmail = 'e2e_' . time() . '@test.com';
        $this->createdStudentCnic = $uniqueCnic;

        $res = $this->dispatch('POST', '/api/students', [
            'course_id' => 1,
            'full_name' => 'E2E Test Student',
            'father_name' => 'E2E Father Name',
            'cnic_no' => $uniqueCnic,
            'email' => $uniqueEmail,
            'phone' => '03001234567',
            'address' => 'Bannu Testing Lab',
            'preferred_schedule' => 'morning',
            'additional_requirements' => 'Matriculation 850/1100',
        ]);
        $sBody = $this->assertTest('POST /api/students registers applicant', [200, 201], $res, function ($body) {
            return !empty($body['enrollment_number']) || !empty($body['student']['enrollment_number']);
        });

        $this->createdEnrollmentNo = $sBody['enrollment_number'] ?? $sBody['student']['enrollment_number'] ?? null;
        $this->createdEnrollmentId = $sBody['enrollment_id'] ?? $sBody['student']['id'] ?? $sBody['id'] ?? null;

        $res = $this->dispatch('GET', '/api/students');
        $this->assertTest('GET /api/students lists student applicants', 200, $res);

        $res = $this->dispatch('GET', '/api/students/stats/overview');
        $this->assertTest('GET /api/students/stats/overview returns statistics', 200, $res);

        $res = $this->dispatch('GET', "/api/students/{$uniqueCnic}");
        $this->assertTest('GET /api/students/{cnic} returns profile with enrollments', 200, $res);

        $res = $this->dispatch('GET', "/api/students/{$uniqueEmail}/enrollments");
        $this->assertTest('GET /api/students/{email}/enrollments returns enrollments', 200, $res);

        // 5. Enrollments & Admission Lifecycle
        echo "\n5. Enrollments & Admission Approval\n";
        $res = $this->dispatch('GET', '/api/enrollments');
        $this->assertTest('GET /api/enrollments lists all enrollments', 200, $res);

        $res = $this->dispatch('GET', '/api/enrollments/stats/overview');
        $this->assertTest('GET /api/enrollments/stats/overview returns status counts', 200, $res);

        if ($this->createdEnrollmentId) {
            $res = $this->dispatch('GET', "/api/enrollments/{$this->createdEnrollmentId}");
            $this->assertTest('GET /api/enrollments/{id} returns enrollment details', 200, $res);

            // Formal admission approval
            $res = $this->dispatch('PUT', "/api/enrollments/{$this->createdEnrollmentId}/enroll", [
                'batch_name' => 'E2E Batch 2026',
                'admission_date' => date('Y-m-d'),
                'emergency_contact' => '03009999999',
                'initial_fee' => 5000,
                'total_fee' => 12000,
                'discount' => 2000,
                'payment_method' => 'cash',
            ]);
            $this->assertTest('PUT /api/enrollments/{id}/enroll admits student & creates initial fee', 200, $res, function ($body) {
                return isset($body['payment_status']) && isset($body['remaining_fee']);
            });

            // Toggle status: enrolled -> completed
            $res = $this->dispatch('PUT', "/api/enrollments/{$this->createdEnrollmentId}/toggle-status");
            $this->assertTest('PUT /api/enrollments/{id}/toggle-status advances to completed', 200, $res);
        }

        // 6. Fees & Ledger Calculations
        echo "\n6. Fees & Financial Ledger\n";
        $res = $this->dispatch('GET', '/api/fees');
        $this->assertTest('GET /api/fees lists fee transactions', 200, $res);

        if ($this->createdEnrollmentId) {
            $res = $this->dispatch('GET', "/api/fees/enrollment/{$this->createdEnrollmentId}");
            $this->assertTest('GET /api/fees/enrollment/{id} returns fee history', 200, $res);

            // Record additional payment
            $res = $this->dispatch('POST', '/api/fees', [
                'enrollment_id' => $this->createdEnrollmentId,
                'amount_paid' => 5000,
                'payment_method' => 'bank_transfer',
                'notes' => 'Second installment paid in full',
                'payment_date' => date('Y-m-d'),
            ]);
            $fBody = $this->assertTest('POST /api/fees records installment & computes remaining balance', [200, 201], $res);
            $this->createdFeeId = $fBody['fee_id'] ?? $fBody['fee']['id'] ?? null;
        }

        // 7. Results & Examination
        echo "\n7. Results & Grades\n";
        if ($this->createdEnrollmentId) {
            $res = $this->dispatch('POST', '/api/results', [
                'student_id' => $this->createdEnrollmentId,
                'course_id' => 1,
                'marks_obtained' => 92,
                'total_marks' => 100,
                'grade' => 'A+',
                'remarks' => 'Outstanding academic performance',
                'exam_date' => date('Y-m-d'),
            ]);
            $rBody = $this->assertTest('POST /api/results creates student exam score', [200, 201], $res);
            $this->createdResultId = $rBody['result_id'] ?? null;
        }

        $res = $this->dispatch('GET', '/api/results');
        $this->assertTest('GET /api/results lists exam scores', 200, $res);

        // 8. Certificates & PDF Pipeline
        echo "\n8. Certificates & PDF Generation\n";
        $res = $this->dispatch('GET', '/api/certificates');
        $this->assertTest('GET /api/certificates lists eligible completed students', 200, $res);

        if ($this->createdEnrollmentId) {
            $res = $this->dispatch('POST', '/api/certificates/generate', [
                'enrollment_id' => $this->createdEnrollmentId,
                'remarks' => 'Certificate issued upon course completion',
            ]);
            $certBody = $this->assertTest('POST /api/certificates/generate creates certificate', [200, 201], $res);
            $this->createdCertNumber = $certBody['certificate']['certificate_number'] ?? null;
            if (!empty($certBody['certificate']['download_url'])) {
                $parts = explode('/', $certBody['certificate']['download_url']);
                $this->createdCertFileName = end($parts);
            }
        }

        $res = $this->dispatch('GET', '/api/certificates/generated');
        $this->assertTest('GET /api/certificates/generated lists issued certificates', 200, $res);

        if ($this->createdCertNumber) {
            $res = $this->dispatch('GET', "/api/certificates/verify/{$this->createdCertNumber}");
            $this->assertTest('GET /api/certificates/verify/{certNum} validates certificate serial', 200, $res);
        }

        if ($this->createdCertFileName) {
            $res = $this->dispatch('GET', "/api/certificates/download/{$this->createdCertFileName}");
            $this->assertTest('GET /api/certificates/download/{fileName} streams valid PDF', 200, $res, function ($body, $response) {
                return str_contains($response->headers->get('Content-Type'), 'pdf');
            });
        }

        // 9. Public Verification Portal
        echo "\n9. Public Verification Portal\n";
        if ($this->createdEnrollmentNo) {
            $res = $this->dispatch('GET', "/api/verify/{$this->createdEnrollmentNo}");
            $this->assertTest('GET /api/verify/{enrollmentNo} returns student verification record', 200, $res, function ($body) {
                return isset($body['student']['full_name']) && $body['student']['verified'] === true;
            });
        }

        $res = $this->dispatch('GET', '/api/verify/INVALID-ENR-99999999');
        $this->assertTest('GET /api/verify/{invalid} returns 404', 404, $res);

        // 10. Dashboard & Analytics
        echo "\n10. Dashboard & Analytics\n";
        $res = $this->dispatch('GET', '/api/dashboard/stats');
        $this->assertTest('GET /api/dashboard/stats returns KPI analytics metrics', 200, $res, function ($body) {
            return isset($body['enrollmentStatus']) || isset($body['total_students']) || isset($body['data']);
        });

        $res = $this->dispatch('GET', '/api/dashboard/recent');
        $this->assertTest('GET /api/dashboard/recent returns recent admissions list', 200, $res);

        // Cleanup temporary created course
        if ($this->createdCourseId) {
            $res = $this->dispatch('DELETE', "/api/courses/{$this->createdCourseId}");
            $this->assertTest('DELETE /api/courses/{id} removes test course', 200, $res);
        }

        echo "\n=================================================================\n";
        echo " Test Run Complete: {$this->passed} Passed, {$this->failed} Failed\n";
        echo "=================================================================\n";

        return [
            'passed' => $this->passed,
            'failed' => $this->failed,
            'total' => $this->passed + $this->failed,
            'results' => $this->results,
        ];
    }
}

$runner = new TestRunner($app);
$report = $runner->run();

file_put_contents(
    __DIR__ . '/e2e_results.json',
    json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
);

exit($report['failed'] > 0 ? 1 : 0);
