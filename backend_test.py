import requests
import sys
from datetime import datetime

class DenialManagementAPITester:
    def __init__(self):
        self.base_url = "https://denial-analytics.preview.emergentagent.com/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        default_headers = {'Content-Type': 'application/json'}
        if headers:
            default_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.text else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    "name": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False, {}

        except requests.exceptions.RequestException as e:
            print(f"❌ Failed - Network Error: {str(e)}")
            self.failed_tests.append({
                "name": name,
                "error": str(e)
            })
            return False, {}

    def test_basic_connectivity(self):
        """Test basic API connectivity"""
        success, _ = self.run_test(
            "Basic API Connectivity",
            "GET",
            "",
            200
        )
        return success

    def test_denial_cases_all(self):
        """Test getting all denial cases"""
        success, response = self.run_test(
            "Get All Denial Cases",
            "GET",
            "denial-cases/all",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   ✓ Returned {len(response)} denial cases")
            if len(response) > 0:
                denial = response[0]
                required_fields = ['id', 'patient_name', 'billed_amount', 'status', 'denial_date']
                missing_fields = [field for field in required_fields if field not in denial]
                if missing_fields:
                    print(f"   ⚠️  Missing fields in denial object: {missing_fields}")
                else:
                    print(f"   ✓ Denial object structure is valid")
                    return True, response
        
        return success, response if success else []

    def test_financial_metrics(self):
        """Test financial metrics endpoint"""
        success, response = self.run_test(
            "Financial Metrics",
            "GET",
            "financial-metrics/latest",
            200
        )
        
        if success:
            required_sections = ['claims', 'denials', 'performance']
            missing_sections = [section for section in required_sections if section not in response]
            if missing_sections:
                print(f"   ⚠️  Missing sections: {missing_sections}")
            else:
                print(f"   ✓ Financial metrics structure is valid")
                print(f"   ✓ Claims submitted: {response.get('claims', {}).get('submitted', 0)}")
                print(f"   ✓ Active denials: {response.get('denials', {}).get('active', {}).get('count', 0)}")
        
        return success, response if success else {}

    def test_fast_denials_stats(self):
        """Test fast denials stats endpoint"""
        success, response = self.run_test(
            "Fast Denials Stats", 
            "GET",
            "fast-denials/stats",
            200
        )
        
        if success:
            expected_fields = ['total_denials', 'total_at_risk', 'urgent_count', 'rebillable_count']
            missing_fields = [field for field in expected_fields if field not in response]
            if missing_fields:
                print(f"   ⚠️  Missing fields: {missing_fields}")
            else:
                print(f"   ✓ Stats structure is valid")
                print(f"   ✓ Total denials: {response.get('total_denials', 0)}")
                print(f"   ✓ Urgent count: {response.get('urgent_count', 0)}")
        
        return success, response if success else {}

    def test_remittances(self):
        """Test remittances endpoint"""
        success, response = self.run_test(
            "Remittance Metrics",
            "GET", 
            "financial-metrics/remittances",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   ✓ Returned {len(response)} remittances")
        
        return success

    def test_patient_names(self):
        """Test patient names endpoint"""
        success, response = self.run_test(
            "Patient Names",
            "GET",
            "fast-denials/all",
            200
        )
        
        if success and 'patient_names' in response:
            names = response['patient_names']
            print(f"   ✓ Returned {len(names)} unique patient names")
            if 'UNKNOWN' in names:
                print(f"   ✓ Includes UNKNOWN patients for identification")
        
        return success

    def test_status_update(self, denial_id):
        """Test status update functionality"""
        success, _ = self.run_test(
            "Update Denial Status",
            "PUT",
            f"denial-cases/{denial_id}/status",
            200,
            {"status": "APPEALING"}
        )
        return success

    def test_follow_up_update(self, denial_id):
        """Test follow-up update functionality"""
        success, _ = self.run_test(
            "Update Follow-up",
            "PUT", 
            f"fast-denials/{denial_id}/follow-up",
            200,
            {"followUpInitiated": True, "followUpNotes": "Test note"}
        )
        return success

    def test_add_note(self, denial_id):
        """Test adding notes"""
        success, _ = self.run_test(
            "Add Denial Note",
            "POST",
            f"denial-cases/{denial_id}/notes", 
            200,
            {"note": "Test note from API test"}
        )
        return success

    def test_async_status_update(self):
        """Test async status update workflow"""
        # Trigger async update
        trigger_success, _ = self.run_test(
            "Trigger Async Update",
            "POST",
            "async-status-update/trigger",
            200
        )
        
        if trigger_success:
            # Check status
            status_success, response = self.run_test(
                "Check Async Status",
                "GET", 
                "async-status-update/status",
                200
            )
            
            if status_success and 'status' in response:
                print(f"   ✓ Async status: {response['status']}")
                print(f"   ✓ Progress: {response.get('progress', 0)}%")
                return True
        
        return False

def main():
    print("🧪 Starting Denial Management API Tests")
    print("=" * 50)
    
    tester = DenialManagementAPITester()
    
    # Test basic connectivity
    if not tester.test_basic_connectivity():
        print("\n❌ Basic connectivity failed. Cannot proceed with other tests.")
        return 1
    
    # Test main API endpoints
    denials_success, denials_data = tester.test_denial_cases_all()
    tester.test_financial_metrics()
    tester.test_fast_denials_stats()
    tester.test_remittances()
    tester.test_patient_names()
    tester.test_async_status_update()
    
    # Test CRUD operations if we have denial data
    if denials_success and denials_data:
        test_denial_id = denials_data[0]['id']
        print(f"\n🔧 Testing CRUD operations with denial ID: {test_denial_id}")
        tester.test_status_update(test_denial_id)
        tester.test_follow_up_update(test_denial_id)
        tester.test_add_note(test_denial_id)
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.failed_tests:
        print(f"\n❌ Failed Tests ({len(tester.failed_tests)}):")
        for failed in tester.failed_tests:
            print(f"   • {failed['name']}")
            if 'error' in failed:
                print(f"     Error: {failed['error']}")
            else:
                print(f"     Expected: {failed['expected']}, Got: {failed['actual']}")
    
    success_rate = (tester.tests_passed / tester.tests_run) * 100 if tester.tests_run > 0 else 0
    print(f"\n✅ Success Rate: {success_rate:.1f}%")
    
    return 0 if success_rate >= 80 else 1

if __name__ == "__main__":
    sys.exit(main())