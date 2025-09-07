import requests
import sys

class DemoAuthTester:
    def __init__(self, base_url="https://issue-tracker-44.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0

    def test_demo_login(self, email, password, expected_role):
        """Test login with demo accounts"""
        self.tests_run += 1
        print(f"\n🔍 Testing login for {email}...")
        
        try:
            response = requests.post(
                f"{self.api_url}/auth/login",
                json={"email": email, "password": password},
                headers={'Content-Type': 'application/json'},
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                user = data.get('user', {})
                actual_role = user.get('role')
                
                if actual_role == expected_role:
                    self.tests_passed += 1
                    print(f"✅ Login successful - Role: {actual_role}")
                    print(f"   User: {user.get('name')} ({user.get('email')})")
                    return True, data.get('access_token')
                else:
                    print(f"❌ Role mismatch - Expected: {expected_role}, Got: {actual_role}")
                    return False, None
            else:
                print(f"❌ Login failed - Status: {response.status_code}")
                try:
                    error = response.json()
                    print(f"   Error: {error}")
                except:
                    print(f"   Response: {response.text}")
                return False, None
                
        except Exception as e:
            print(f"❌ Login failed - Error: {str(e)}")
            return False, None

    def test_authenticated_access(self, token, test_name):
        """Test accessing protected endpoints with token"""
        self.tests_run += 1
        print(f"\n🔍 Testing {test_name}...")
        
        try:
            headers = {
                'Authorization': f'Bearer {token}',
                'Content-Type': 'application/json'
            }
            
            response = requests.get(f"{self.api_url}/users/me", headers=headers, timeout=30)
            
            if response.status_code == 200:
                self.tests_passed += 1
                user_data = response.json()
                print(f"✅ Authenticated access successful")
                print(f"   User: {user_data.get('name')} - Role: {user_data.get('role')}")
                return True
            else:
                print(f"❌ Authenticated access failed - Status: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Authenticated access failed - Error: {str(e)}")
            return False

    def run_demo_tests(self):
        """Test all demo accounts"""
        print("🚀 Testing CivicResolve Demo Account Authentication...")
        print(f"Testing against: {self.base_url}")
        
        demo_accounts = [
            ("citizen@demo.com", "password123", "citizen"),
            ("officer@demo.com", "password123", "municipal_officer"),
            ("contractor@demo.com", "password123", "contractor"),
            ("admin@demo.com", "password123", "admin")
        ]
        
        successful_logins = []
        
        for email, password, expected_role in demo_accounts:
            success, token = self.test_demo_login(email, password, expected_role)
            if success and token:
                successful_logins.append((email, token, expected_role))
                # Test authenticated access
                self.test_authenticated_access(token, f"Protected access for {email}")
        
        # Print results
        print(f"\n📊 DEMO AUTHENTICATION RESULTS:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        print(f"\n✅ Successfully authenticated accounts:")
        for email, token, role in successful_logins:
            print(f"   - {email} ({role})")
        
        return len(successful_logins) == len(demo_accounts)

def main():
    tester = DemoAuthTester()
    success = tester.run_demo_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())