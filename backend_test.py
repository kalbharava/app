import requests
import sys
import json
from datetime import datetime
import time

class CivicResolveAPITester:
    def __init__(self, base_url="https://issue-tracker-44.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_issue_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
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
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test if the API is accessible"""
        print("\n=== HEALTH CHECK ===")
        try:
            response = requests.get(f"{self.base_url}/docs", timeout=10)
            if response.status_code == 200:
                print("✅ API Documentation accessible")
                return True
            else:
                print(f"❌ API Documentation not accessible: {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ API not accessible: {str(e)}")
            return False

    def test_authentication(self):
        """Test user registration and login"""
        print("\n=== AUTHENTICATION TESTS ===")
        
        # Test user registration
        timestamp = int(time.time())
        test_user_data = {
            "name": f"Test User {timestamp}",
            "email": f"testuser{timestamp}@example.com",
            "password": "TestPass123!",
            "role": "citizen"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            print(f"   Token obtained: {self.token[:20]}...")
            
            # Test login with same credentials
            login_data = {
                "email": test_user_data["email"],
                "password": test_user_data["password"]
            }
            
            success, login_response = self.run_test(
                "User Login",
                "POST",
                "auth/login",
                200,
                data=login_data
            )
            
            if success:
                # Test get current user
                success, user_response = self.run_test(
                    "Get Current User",
                    "GET",
                    "users/me",
                    200
                )
                return success
        
        return False

    def test_issues_crud(self):
        """Test issue CRUD operations"""
        print("\n=== ISSUE MANAGEMENT TESTS ===")
        
        # Test get all issues
        success, issues_response = self.run_test(
            "Get All Issues",
            "GET",
            "issues",
            200
        )
        
        if success:
            issues = issues_response
            print(f"   Found {len(issues)} issues")
            
            # Test get specific issue if any exist
            if issues:
                first_issue_id = issues[0]['id']
                success, issue_response = self.run_test(
                    "Get Specific Issue",
                    "GET",
                    f"issues/{first_issue_id}",
                    200
                )
        
        # Test create new issue
        new_issue_data = {
            "title": f"Test Issue {int(time.time())}",
            "description": "This is a test issue created by automated testing",
            "category": "Testing",
            "location": {
                "lat": 28.7041,
                "lng": 77.1025,
                "address": "Test Location"
            },
            "priority": "Medium",
            "images": [],
            "tags": ["test", "automation"],
            "anonymous": False
        }
        
        success, create_response = self.run_test(
            "Create New Issue",
            "POST",
            "issues",
            200,
            data=new_issue_data
        )
        
        if success and 'id' in create_response:
            self.created_issue_id = create_response['id']
            print(f"   Created issue ID: {self.created_issue_id}")
            return True
        
        return False

    def test_issue_interactions(self):
        """Test voting and commenting on issues"""
        print("\n=== ISSUE INTERACTION TESTS ===")
        
        if not self.created_issue_id:
            print("❌ No issue ID available for interaction tests")
            return False
        
        # Test voting
        success, vote_response = self.run_test(
            "Vote on Issue",
            "POST",
            f"issues/{self.created_issue_id}/vote",
            200
        )
        
        # Test commenting
        comment_data = {
            "text": "This is a test comment from automated testing"
        }
        
        success, comment_response = self.run_test(
            "Add Comment to Issue",
            "POST",
            f"issues/{self.created_issue_id}/comment",
            200,
            data=comment_data
        )
        
        # Test get comments
        success, comments_response = self.run_test(
            "Get Issue Comments",
            "GET",
            f"issues/{self.created_issue_id}/comments",
            200
        )
        
        return success

    def test_analytics(self):
        """Test analytics endpoint"""
        print("\n=== ANALYTICS TESTS ===")
        
        success, analytics_response = self.run_test(
            "Get Analytics Overview",
            "GET",
            "analytics/overview",
            200
        )
        
        if success:
            analytics = analytics_response
            print(f"   Total Issues: {analytics.get('total_issues', 'N/A')}")
            print(f"   Resolved Issues: {analytics.get('resolved_issues', 'N/A')}")
            print(f"   Resolution Rate: {analytics.get('resolution_rate', 'N/A')}%")
        
        return success

    def test_chatbot(self):
        """Test AI chatbot functionality"""
        print("\n=== CHATBOT TESTS ===")
        
        chat_data = {
            "message": "Hello, I need help reporting a civic issue"
        }
        
        success, chat_response = self.run_test(
            "Chat with AI Bot",
            "POST",
            "chat",
            200,
            data=chat_data
        )
        
        if success and 'response' in chat_response:
            print(f"   Bot Response: {chat_response['response'][:100]}...")
        
        return success

    def test_filtering(self):
        """Test issue filtering"""
        print("\n=== FILTERING TESTS ===")
        
        # Test filter by status
        success, filtered_response = self.run_test(
            "Filter Issues by Status",
            "GET",
            "issues?status=Reported",
            200
        )
        
        if success:
            print(f"   Found {len(filtered_response)} reported issues")
        
        # Test filter by priority
        success, priority_response = self.run_test(
            "Filter Issues by Priority",
            "GET",
            "issues?priority=Critical",
            200
        )
        
        if success:
            print(f"   Found {len(priority_response)} critical issues")
        
        return success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting CivicResolve API Testing...")
        print(f"Testing against: {self.base_url}")
        
        # Health check first
        if not self.test_health_check():
            print("❌ Health check failed, stopping tests")
            return False
        
        # Run all test suites
        test_results = []
        test_results.append(self.test_authentication())
        test_results.append(self.test_issues_crud())
        test_results.append(self.test_issue_interactions())
        test_results.append(self.test_analytics())
        test_results.append(self.test_chatbot())
        test_results.append(self.test_filtering())
        
        # Print final results
        print(f"\n📊 FINAL RESULTS:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return False

def main():
    tester = CivicResolveAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())