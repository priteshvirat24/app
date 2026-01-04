import requests
import sys
import json
from datetime import datetime, timedelta

class KPITrackerAPITester:
    def __init__(self, base_url="https://coach-data-collect.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_user_email = f"test_user_{datetime.now().strftime('%H%M%S')}@test.com"
        self.test_password = "TestPass123!"
        self.created_athlete_id = None
        self.created_kpi_id = None
        self.created_entry_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={"email": self.test_user_email, "password": self.test_password}
        )
        if success and 'token' in response:
            self.token = response['token']
            print(f"   Registered user: {self.test_user_email}")
            return True
        return False

    def test_user_login(self):
        """Test user login"""
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data={"email": self.test_user_email, "password": self.test_password}
        )
        if success and 'token' in response:
            self.token = response['token']
            print(f"   Logged in user: {self.test_user_email}")
            return True
        return False

    def test_create_athlete(self):
        """Test creating an athlete"""
        athlete_data = {
            "name": "Test Athlete",
            "group": "Test Group"
        }
        success, response = self.run_test(
            "Create Athlete",
            "POST",
            "athletes",
            200,
            data=athlete_data
        )
        if success and 'id' in response:
            self.created_athlete_id = response['id']
            print(f"   Created athlete ID: {self.created_athlete_id}")
            return True
        return False

    def test_get_athletes(self):
        """Test getting athletes list"""
        success, response = self.run_test(
            "Get Athletes",
            "GET",
            "athletes",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} athletes")
            return True
        return False

    def test_update_athlete(self):
        """Test updating an athlete"""
        if not self.created_athlete_id:
            print("❌ No athlete ID to update")
            return False
        
        updated_data = {
            "name": "Updated Test Athlete",
            "group": "Updated Group"
        }
        success, response = self.run_test(
            "Update Athlete",
            "PUT",
            f"athletes/{self.created_athlete_id}",
            200,
            data=updated_data
        )
        return success

    def test_create_kpi(self):
        """Test creating a KPI"""
        kpi_data = {
            "name": "Sprint Speed",
            "unit": "seconds",
            "frequency": "weekly"
        }
        success, response = self.run_test(
            "Create KPI",
            "POST",
            "kpis",
            200,
            data=kpi_data
        )
        if success and 'id' in response:
            self.created_kpi_id = response['id']
            print(f"   Created KPI ID: {self.created_kpi_id}")
            return True
        return False

    def test_get_kpis(self):
        """Test getting KPIs list"""
        success, response = self.run_test(
            "Get KPIs",
            "GET",
            "kpis",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} KPIs")
            return True
        return False

    def test_update_kpi(self):
        """Test updating a KPI"""
        if not self.created_kpi_id:
            print("❌ No KPI ID to update")
            return False
        
        updated_data = {
            "name": "Updated Sprint Speed",
            "unit": "milliseconds",
            "frequency": "weekly"
        }
        success, response = self.run_test(
            "Update KPI",
            "PUT",
            f"kpis/{self.created_kpi_id}",
            200,
            data=updated_data
        )
        return success

    def test_create_entry(self):
        """Test creating a data entry"""
        if not self.created_athlete_id or not self.created_kpi_id:
            print("❌ Missing athlete or KPI ID for entry creation")
            return False
        
        entry_data = {
            "athlete_id": self.created_athlete_id,
            "kpi_id": self.created_kpi_id,
            "value": "12.5",
            "date": datetime.now().date().isoformat()
        }
        success, response = self.run_test(
            "Create Entry",
            "POST",
            "entries",
            200,
            data=entry_data
        )
        if success and 'id' in response:
            self.created_entry_id = response['id']
            print(f"   Created entry ID: {self.created_entry_id}")
            return True
        return False

    def test_get_entries(self):
        """Test getting entries list"""
        success, response = self.run_test(
            "Get Entries",
            "GET",
            "entries",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} entries")
            return True
        return False

    def test_weekly_summary(self):
        """Test getting weekly summary"""
        today = datetime.now().date()
        week_start = (today - timedelta(days=today.weekday())).isoformat()
        
        success, response = self.run_test(
            "Get Weekly Summary",
            "GET",
            f"entries/weekly-summary?week_start={week_start}",
            200
        )
        if success and 'summary' in response:
            print(f"   Summary for week starting {response.get('week_start')}")
            print(f"   Athletes in summary: {len(response['summary'])}")
            return True
        return False

    def test_csv_export(self):
        """Test CSV export functionality"""
        today = datetime.now().date()
        week_start = (today - timedelta(days=today.weekday())).isoformat()
        
        url = f"{self.base_url}/api/entries/export?week_start={week_start}"
        headers = {'Authorization': f'Bearer {self.token}'}
        
        self.tests_run += 1
        print(f"\n🔍 Testing CSV Export...")
        print(f"   URL: {url}")
        
        try:
            response = requests.get(url, headers=headers)
            success = response.status_code == 200
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                print(f"   Content-Type: {response.headers.get('content-type')}")
                print(f"   Content-Length: {len(response.content)} bytes")
                return True
            else:
                print(f"❌ Failed - Expected 200, got {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        success, response = self.run_test(
            "Get Dashboard Stats",
            "GET",
            "dashboard/stats",
            200
        )
        if success and 'total_athletes' in response:
            print(f"   Stats: {response}")
            return True
        return False

    def test_delete_operations(self):
        """Test delete operations"""
        success_count = 0
        
        # Delete entry
        if self.created_entry_id:
            # Note: There's no delete entry endpoint in the API, so we skip this
            pass
        
        # Delete athlete (this should also delete related entries)
        if self.created_athlete_id:
            success, _ = self.run_test(
                "Delete Athlete",
                "DELETE",
                f"athletes/{self.created_athlete_id}",
                200
            )
            if success:
                success_count += 1
        
        # Delete KPI (this should also delete related entries)
        if self.created_kpi_id:
            success, _ = self.run_test(
                "Delete KPI",
                "DELETE",
                f"kpis/{self.created_kpi_id}",
                200
            )
            if success:
                success_count += 1
        
        return success_count > 0

    def test_invalid_auth(self):
        """Test invalid authentication"""
        # Save current token
        original_token = self.token
        self.token = "invalid_token"
        
        success, _ = self.run_test(
            "Invalid Auth Test",
            "GET",
            "athletes",
            401
        )
        
        # Restore token
        self.token = original_token
        return success

def main():
    print("🚀 Starting KPI Tracker API Tests")
    print("=" * 50)
    
    tester = KPITrackerAPITester()
    
    # Test sequence
    test_sequence = [
        ("User Registration", tester.test_user_registration),
        ("User Login", tester.test_user_login),
        ("Create Athlete", tester.test_create_athlete),
        ("Get Athletes", tester.test_get_athletes),
        ("Update Athlete", tester.test_update_athlete),
        ("Create KPI", tester.test_create_kpi),
        ("Get KPIs", tester.test_get_kpis),
        ("Update KPI", tester.test_update_kpi),
        ("Create Entry", tester.test_create_entry),
        ("Get Entries", tester.test_get_entries),
        ("Weekly Summary", tester.test_weekly_summary),
        ("CSV Export", tester.test_csv_export),
        ("Dashboard Stats", tester.test_dashboard_stats),
        ("Invalid Auth", tester.test_invalid_auth),
        ("Delete Operations", tester.test_delete_operations),
    ]
    
    failed_tests = []
    
    for test_name, test_func in test_sequence:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print results
    print("\n" + "=" * 50)
    print("📊 TEST RESULTS")
    print("=" * 50)
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed tests: {', '.join(failed_tests)}")
        return 1
    else:
        print("\n✅ All tests passed!")
        return 0

if __name__ == "__main__":
    sys.exit(main())