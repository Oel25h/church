#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime, timedelta
import uuid

class ChurchManagementAPITester:
    def __init__(self, base_url="https://churchmanager-5.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.member_ids = []
        self.department_ids = []
        self.group_ids = []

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
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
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

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                "name": name,
                "error": str(e)
            })
            return False, {}

    def test_auth_flow(self):
        """Test authentication endpoints"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION")
        print("="*50)
        
        # Test registration
        test_email = f"admin_test_{datetime.now().strftime('%H%M%S')}@test.com"
        register_data = {
            "email": test_email,
            "password": "TestPass123!",
            "name": "Test Admin",
            "role": "admin"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=register_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            print(f"✅ Registered and logged in as: {response['user']['name']}")
        else:
            print("❌ Registration failed, trying login with existing admin")
            # Try login with a common admin account
            login_data = {
                "email": "admin@test.com",
                "password": "admin123"
            }
            success, response = self.run_test(
                "Admin Login Fallback",
                "POST", 
                "auth/login",
                200,
                data=login_data
            )
            if success and 'access_token' in response:
                self.token = response['access_token']
                self.user_id = response['user']['id']
        
        # Test get current user
        self.run_test("Get Current User", "GET", "auth/me", 200)
        
        return self.token is not None

    def test_seed_demo_data(self):
        """Test seeding demo data"""
        print("\n" + "="*50)
        print("TESTING DEMO DATA SEEDING")
        print("="*50)
        
        success, response = self.run_test(
            "Seed Demo Data",
            "POST",
            "seed-demo-data",
            200
        )
        return success

    def test_members_crud(self):
        """Test member CRUD operations"""
        print("\n" + "="*50)
        print("TESTING MEMBERS CRUD")
        print("="*50)
        
        # Get members
        success, response = self.run_test("Get Members", "GET", "members", 200)
        if success:
            print(f"   Found {len(response)} members")
            if response:
                self.member_ids = [m['id'] for m in response[:3]]  # Store first 3 for testing
        
        # Create a new member
        member_data = {
            "first_name": "John",
            "last_name": "TestMember",
            "email": "john.test@example.com",
            "phone": "555-0123",
            "membership_status": "new_member",
            "date_first_visit": "2024-01-15",
            "gender": "male",
            "marital_status": "single"
        }
        
        success, response = self.run_test(
            "Create Member",
            "POST",
            "members",
            200,
            data=member_data
        )
        
        if success and 'id' in response:
            new_member_id = response['id']
            self.member_ids.append(new_member_id)
            
            # Get specific member
            self.run_test(
                "Get Member by ID",
                "GET",
                f"members/{new_member_id}",
                200
            )
            
            # Update member
            update_data = {
                "phone": "555-9999",
                "membership_status": "active_member"
            }
            self.run_test(
                "Update Member",
                "PUT",
                f"members/{new_member_id}",
                200,
                data=update_data
            )

    def test_departments_crud(self):
        """Test department CRUD operations"""
        print("\n" + "="*50)
        print("TESTING DEPARTMENTS CRUD")
        print("="*50)
        
        # Get departments
        success, response = self.run_test("Get Departments", "GET", "departments", 200)
        if success:
            print(f"   Found {len(response)} departments")
            if response:
                self.department_ids = [d['id'] for d in response[:2]]
        
        # Create department
        dept_data = {
            "name": "Test Ministry",
            "description": "Test department for API testing",
            "head_member_id": self.member_ids[0] if self.member_ids else None
        }
        
        success, response = self.run_test(
            "Create Department",
            "POST",
            "departments",
            200,
            data=dept_data
        )
        
        if success and 'id' in response:
            dept_id = response['id']
            self.department_ids.append(dept_id)
            
            # Get department by ID
            self.run_test(
                "Get Department by ID",
                "GET",
                f"departments/{dept_id}",
                200
            )
            
            # Add member to department
            if self.member_ids:
                member_data = {
                    "member_id": self.member_ids[0],
                    "role": "member"
                }
                self.run_test(
                    "Add Member to Department",
                    "POST",
                    f"departments/{dept_id}/members",
                    200,
                    data=member_data
                )
                
                # Get department members
                self.run_test(
                    "Get Department Members",
                    "GET",
                    f"departments/{dept_id}/members",
                    200
                )

    def test_groups_crud(self):
        """Test group CRUD operations"""
        print("\n" + "="*50)
        print("TESTING GROUPS CRUD")
        print("="*50)
        
        # Get groups
        success, response = self.run_test("Get Groups", "GET", "groups", 200)
        if success:
            print(f"   Found {len(response)} groups")
            if response:
                self.group_ids = [g['id'] for g in response[:2]]
        
        # Create group
        group_data = {
            "name": "Test Bible Study",
            "description": "Test group for API testing",
            "category": "Bible Study",
            "meeting_day": "Wednesday",
            "meeting_time": "7:00 PM",
            "location": "Room 101",
            "leader_member_id": self.member_ids[0] if self.member_ids else None
        }
        
        success, response = self.run_test(
            "Create Group",
            "POST",
            "groups",
            200,
            data=group_data
        )
        
        if success and 'id' in response:
            group_id = response['id']
            self.group_ids.append(group_id)
            
            # Get group by ID
            self.run_test(
                "Get Group by ID",
                "GET",
                f"groups/{group_id}",
                200
            )
            
            # Add member to group
            if self.member_ids:
                member_data = {
                    "member_id": self.member_ids[0]
                }
                self.run_test(
                    "Add Member to Group",
                    "POST",
                    f"groups/{group_id}/members",
                    200,
                    data=member_data
                )

    def test_attendance(self):
        """Test attendance functionality"""
        print("\n" + "="*50)
        print("TESTING ATTENDANCE")
        print("="*50)
        
        # Test service attendance
        attendance_data = {
            "service_date": datetime.now().strftime("%Y-%m-%d"),
            "service_type": "first_service",
            "adult_count": 85,
            "child_count": 20,
            "visitor_count": 5,
            "notes": "Test service attendance"
        }
        
        self.run_test(
            "Create Service Attendance",
            "POST",
            "service-attendance",
            200,
            data=attendance_data
        )
        
        # Get service attendance
        self.run_test("Get Service Attendance", "GET", "service-attendance", 200)

    def test_finance(self):
        """Test finance functionality"""
        print("\n" + "="*50)
        print("TESTING FINANCE")
        print("="*50)
        
        # Test contribution
        contribution_data = {
            "member_id": self.member_ids[0] if self.member_ids else None,
            "amount": 100.50,
            "category": "tithe",
            "payment_method": "cash",
            "contribution_date": datetime.now().strftime("%Y-%m-%d"),
            "notes": "Test contribution"
        }
        
        self.run_test(
            "Create Contribution",
            "POST",
            "contributions",
            200,
            data=contribution_data
        )
        
        # Get contributions
        self.run_test("Get Contributions", "GET", "contributions", 200)
        
        # Test expense
        expense_data = {
            "amount": 50.25,
            "category": "utilities",
            "vendor": "Test Vendor",
            "description": "Test expense for API testing",
            "expense_date": datetime.now().strftime("%Y-%m-%d")
        }
        
        self.run_test(
            "Create Expense",
            "POST",
            "expenses",
            200,
            data=expense_data
        )
        
        # Get expenses
        self.run_test("Get Expenses", "GET", "expenses", 200)

    def test_dashboard_and_reports(self):
        """Test dashboard and reporting endpoints"""
        print("\n" + "="*50)
        print("TESTING DASHBOARD & REPORTS")
        print("="*50)
        
        # Dashboard stats
        self.run_test("Get Dashboard Stats", "GET", "dashboard/stats", 200)
        self.run_test("Get Upcoming Birthdays", "GET", "dashboard/birthdays", 200)
        self.run_test("Get Attendance Trend", "GET", "dashboard/attendance-trend", 200)
        self.run_test("Get Giving Trend", "GET", "dashboard/giving-trend", 200)
        self.run_test("Get Recent Activity", "GET", "dashboard/recent-activity", 200)
        
        # Financial summary
        start_date = (datetime.now() - timedelta(days=30)).strftime("%Y-%m-%d")
        end_date = datetime.now().strftime("%Y-%m-%d")
        self.run_test(
            "Get Financial Summary",
            "GET",
            f"reports/financial-summary?start_date={start_date}&end_date={end_date}",
            200
        )

    def test_settings(self):
        """Test settings endpoints"""
        print("\n" + "="*50)
        print("TESTING SETTINGS")
        print("="*50)
        
        # Get church settings
        self.run_test("Get Church Settings", "GET", "settings/church", 200)
        
        # Get categories
        self.run_test("Get Categories", "GET", "settings/categories", 200)
        
        # Get users (admin only)
        self.run_test("Get Users", "GET", "users", 200)

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Church Management System API Tests")
        print(f"📍 Testing against: {self.base_url}")
        
        # Test authentication first
        if not self.test_auth_flow():
            print("❌ Authentication failed - cannot continue with other tests")
            return False
        
        # Seed demo data
        self.test_seed_demo_data()
        
        # Test all CRUD operations
        self.test_members_crud()
        self.test_departments_crud()
        self.test_groups_crud()
        self.test_attendance()
        self.test_finance()
        self.test_dashboard_and_reports()
        self.test_settings()
        
        # Print final results
        print("\n" + "="*60)
        print("FINAL TEST RESULTS")
        print("="*60)
        print(f"📊 Tests Run: {self.tests_run}")
        print(f"✅ Tests Passed: {self.tests_passed}")
        print(f"❌ Tests Failed: {len(self.failed_tests)}")
        print(f"📈 Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for test in self.failed_tests:
                print(f"   - {test['name']}: {test.get('error', f'Expected {test.get(\"expected\")}, got {test.get(\"actual\")}')}")
        
        return len(self.failed_tests) == 0

def main():
    tester = ChurchManagementAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())