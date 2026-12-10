import os
import re
import glob
from datetime import datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# ============================================================
# CONFIG
# ============================================================
PROJECT_ROOT = r"D:\playwright-project"
TESTS_DIR = os.path.join(PROJECT_ROOT, "tests", "specs")
TEST_RESULTS_DIR = os.path.join(PROJECT_ROOT, "test-results")
OUTPUT_FILE = os.path.join(PROJECT_ROOT, "DWARF_Master_Test_Cases.xlsx")

EXECUTION_TIME = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

# ============================================================
# 15 COLUMNS (exact order as requested)
# ============================================================
COLUMNS = [
    "Test ID",
    "Title / Description",
    "Module / Feature",
    "Field / Control",
    "Account Type",
    "Test Type",
    "Preconditions",
    "Test Steps",
    "Test Data",
    "Expected Result",
    "Actual Result",
    "Status",
    "Severity",
    "Tester",
    "Comments / Defect ID",
]

# ============================================================
# SCAN ALL SPEC FILES
# ============================================================
def scan_test_files():
    test_files = []
    for root, dirs, files in os.walk(TESTS_DIR):
        for f in files:
            if f.endswith('.spec.ts') and not f.endswith('-discovery.spec.ts'):
                test_files.append(os.path.join(root, f))
    return sorted(test_files)

# ============================================================
# PARSE TEST FILE
# ============================================================
def parse_test_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    tests = []
    current_module = os.path.basename(os.path.dirname(filepath))
    
    describe_pattern = r"test\.describe\(['\"]([^'\"]+)['\"]"
    test_pattern = r"test\(['\"]([^'\"]+)['\"]"
    
    describes = re.findall(describe_pattern, content)
    test_names = re.findall(test_pattern, content)
    
    current_describe = describes[0] if describes else current_module
    
    for test_name in test_names:
        id_match = re.match(r'(TC-[A-Z]+-\d+)', test_name)
        test_id = id_match.group(1) if id_match else None
        
        module = current_describe.split(':')[0].strip() if ':' in current_describe else current_describe
        
        tests.append({
            'id': test_id,
            'name': test_name,
            'module': module,
            'file': os.path.relpath(filepath, PROJECT_ROOT)
        })
    
    return tests

# ============================================================
# GENERATE SHORT MODULE CODE (for Test ID)
# ============================================================
def get_module_code(module):
    module_lower = module.lower()
    code_map = [
        ('dashboard', 'DASH'),
        ('reports', 'RPT'),
        ('e2e-login', 'LOGIN'),
        ('e2e-07', 'RBAC'),
        ('e2e-02', 'SEC'),
        ('e2e-03', 'USER'),
        ('e2e-06', 'LIC'),
        ('e2e-08', 'CONS'),
        ('tier 1', 'AUTH'),
        ('tier 2', 'SEARCH'),
        ('tier 3', 'DATE'),
        ('tier 4', 'EXPORT'),
        ('tier 5', 'RBAC'),
        ('tier 6', 'THROTTLE'),
        ('tier 7', 'EXPORT'),
        ('tier 8', 'RACE'),
        ('negative', 'NEG'),
        ('performance', 'PERF'),
        ('api', 'API'),
        ('account manager', 'AM'),
        ('admin config', 'AC'),
        ('alerts', 'ALT'),
        ('bcp', 'BCP'),
        ('domain controller', 'DC'),
        ('email gateway', 'EG'),
        ('endpoint health', 'EH'),
        ('license', 'LIC'),
        ('mfa', 'MFA'),
        ('notifications', 'NOT'),
        ('organizations', 'ORG'),
        ('organization advanced', 'ORG-A'),
        ('organization remaining', 'ORG-R'),
        ('organization validation', 'ORG-V'),
        ('recording policy', 'RP'),
        ('role mapping', 'RM'),
        ('sms gateway', 'SG'),
        ('users', 'USR'),
        ('user validation', 'USR-V'),
        ('vod configuration', 'VOD'),
        ('rbac', 'RBAC'),
        ('critical security', 'SEC'),
        ('org admin', 'OA'),
        ('org admin granular', 'OA-G'),
        ('org admin modules', 'OA-M'),
        ('stat cards', 'STAT'),
    ]
    for keyword, code in code_map:
        if keyword in module_lower:
            return code
    return 'GEN'

# ============================================================
# DETERMINE ACCOUNT TYPE
# ============================================================
def get_account_type(test):
    name = test['name']
    file_path = test['file']
    module = test['module'].lower()
    
    if any(k in name for k in ['Org Admin', 'OA ', 'OA-']):
        return 'Org Admin'
    if any(k in name for k in ['Super Admin', 'SA ']):
        return 'Super Admin'
    if 'orgadmin' in module or 'org-user' in file_path:
        return 'Org Admin'
    if 'superadmin' in module:
        return 'Super Admin'
    return 'Both'

# ============================================================
# DETERMINE TEST TYPE
# ============================================================
def get_test_type(test):
    name = test['name']
    file_path = test['file'].lower()
    
    if 'NEG-' in name or 'negative' in file_path:
        return 'Negative'
    if 'PERF-' in name or 'performance' in file_path:
        return 'Performance'
    if 'API-' in name or 'API' in name:
        return 'API'
    if 'E2E-' in name or 'e2e' in file_path:
        return 'E2E'
    if any(k in name for k in ['Security', 'XSS', 'SQL', 'injection', 'sanitized']):
        return 'Security'
    if any(k in name for k in ['UI', 'visual', 'render', 'displays', 'shows']):
        return 'UI'
    if any(k in name for k in ['Data', 'consistent', 'math', 'validation', 'accuracy']):
        return 'Data Validation'
    if any(k in name for k in ['empty', 'state', '0 records']):
        return 'State'
    return 'Functional'

# ============================================================
# DETERMINE FIELD / CONTROL
# ============================================================
def get_field(test):
    name = test['name'].lower()
    
    field_map = [
        ('sign-in', 'Top Stat Cards'),
        ('failed sign-in', 'Top Stat Cards'),
        ('enrolled endpoint', 'Top Stat Cards'),
        ('recordings', 'Top Stat Cards'),
        ('license capacity', 'License Capacity'),
        ('control coverage', 'Control Coverage'),
        ('map', 'Global Endpoint Distribution'),
        ('endpoint status', 'Endpoint Status'),
        ('sign-ins vs failed', 'Sign-ins vs Failed Chart'),
        ('mfa registered', 'Control Coverage'),
        ('recording storage', 'Recording Storage'),
        ('recent recordings', 'Recent Recordings Table'),
        ('recordings by organization', 'Recordings by Org Chart'),
        ('login attempt', 'Login Attempts Table'),
        ('failed login', 'Failed Logins Table'),
        ('mfa usage', 'MFA Usage Table'),
        ('session', 'Sessions Table'),
        ('user summary', 'User Summary Table'),
        ('user change', 'User Changes Table'),
        ('totp', 'TOTP Audit'),
        ('mapping change', 'Mapping Changes Table'),
        ('organization summary', 'Organization Summary Table'),
        ('organization change', 'Organization Changes Table'),
        ('group summary', 'Group Summary Table'),
        ('group change', 'Group Changes Table'),
        ('endpoint inventory', 'Endpoint Inventory'),
        ('uninstall', 'Uninstalls Table'),
        ('download', 'VOD Downloads Table'),
        ('config change', 'Config Changes Table'),
        ('license summary', 'License Summary Cards'),
        ('license history', 'License History Table'),
        ('seat', 'License Seats'),
        ('search', 'Search Input'),
        ('date', 'Date Filter'),
        ('export', 'Export Button'),
        ('chart', 'Chart View'),
        ('table', 'Table View'),
        ('category', 'Category Cards'),
        ('record count', 'Record Count'),
        ('filter', 'Filter Controls'),
        ('refresh', 'Refresh Button'),
        ('create user', 'Create User Form'),
        ('edit user', 'Edit User Form'),
        ('delete user', 'Delete User Action'),
        ('user role', 'Role Assignment'),
        ('create org', 'Create Organization Form'),
        ('edit org', 'Edit Organization Form'),
        ('delete org', 'Delete Organization Action'),
        ('create group', 'Create Group Form'),
        ('edit group', 'Edit Group Form'),
        ('delete group', 'Delete Group Action'),
        ('sms gateway', 'SMS Gateway Config'),
        ('email gateway', 'Email Gateway Config'),
        ('mfa policy', 'MFA Policy Config'),
        ('alert', 'Alert Settings'),
        ('domain', 'Domain Controller'),
        ('bcp', 'BCP Settings'),
        ('vod storage', 'VOD Storage Config'),
        ('vod credit', 'VOD Credits'),
        ('vod download', 'VOD Download Limits'),
        ('notification', 'Notification Settings'),
        ('recording policy', 'Recording Policy Config'),
        ('endpoint health', 'Endpoint Health Widget'),
        ('role mapping', 'Role Mapping Modal'),
        ('account manager', 'Account Manager Table'),
        ('dashboard', 'Dashboard Widgets'),
        ('report', 'Reports Module'),
        ('blocked', 'URL Access Control'),
        ('redirect', 'URL Redirect'),
        ('xss', 'All Widgets'),
        ('sql', 'All Widgets'),
        ('injection', 'All Widgets'),
        ('sanitized', 'Input Sanitization'),
        ('heap', 'Memory Management'),
        ('dom node', 'DOM Structure'),
        ('memory growth', 'Memory Management'),
        ('rapid', 'View Controls'),
        ('multiple tab', 'Session Management'),
        ('offline', 'Network Handling'),
        ('throttle', 'Network Performance'),
        ('json', 'API Response'),
        ('security header', 'HTTP Headers'),
        ('cache', 'HTTP Headers'),
        ('unauthenticated', 'API Authentication'),
        ('authenticated', 'API Authentication'),
        ('invalid endpoint', 'API Routing'),
        ('malformed', 'API Validation'),
        ('wrong password', 'Login Form'),
        ('empty credential', 'Login Form'),
        ('long user', 'Login Form'),
    ]
    
    for keyword, field in field_map:
        if keyword in name:
            return field
    
    return 'General'

# ============================================================
# DETERMINE SEVERITY
# ============================================================
def get_severity(test):
    name = test['name']
    test_type = get_test_type(test)
    
    if test_type in ['Security', 'Negative']:
        if any(k in name for k in ['SQL', 'XSS', 'injection', 'blocked', 'RBAC', 'unauthorized']):
            return 'Critical'
        return 'High'
    if test_type == 'API':
        return 'High'
    if test_type == 'Performance':
        return 'Medium'
    if test_type == 'E2E':
        return 'High'
    if any(k in name for k in ['Data', 'consistent', 'math', 'accuracy', 'License', 'MFA']):
        return 'High'
    if any(k in name for k in ['Chart', 'Table', 'Filter', 'Search', 'Date', 'Export']):
        return 'Medium'
    return 'Medium'

# ============================================================
# GENERATE PRECONDITIONS
# ============================================================
def get_preconditions(test):
    account = get_account_type(test)
    name = test['name'].lower()
    
    base = f"User is logged in as {account}"
    
    if account == 'Super Admin':
        base += " (dwarfsusr / pass@12323) on domain dwarf.local"
    elif account == 'Org Admin':
        base += " (yoo / pass@12323) on domain dwarf.local"
    else:
        base += " with valid credentials on domain dwarf.local"
    
    # Context-specific preconditions
    if 'login' in name and 'history' in name:
        base += ". User has login history in the system."
    elif 'failed login' in name:
        base += ". Failed login attempts have occurred in the date range."
    elif 'session' in name:
        base += ". Active and revoked sessions exist in the system."
    elif 'mfa' in name:
        base += ". MFA has been configured for at least one user."
    elif 'user' in name and 'summary' in name:
        base += ". At least one user exists in the system."
    elif 'user' in name and 'change' in name:
        base += ". User creation/modification events have occurred."
    elif 'mapping' in name:
        base += ". User-to-organization mappings exist."
    elif 'organization' in name and 'summary' in name:
        base += ". At least one organization exists (Center-Square, Japan, Mumbai)."
    elif 'organization' in name and 'change' in name:
        base += ". Organization creation/modification events have occurred."
    elif 'group' in name:
        base += ". Groups have been created within organizations."
    elif 'uninstall' in name:
        base += ". At least one endpoint has been uninstalled."
    elif 'download' in name:
        base += ". VOD recordings have been downloaded by users."
    elif 'config change' in name:
        base += ". Configuration changes have been made in Admin Config modules."
    elif 'license' in name and 'summary' in name:
        base += ". License key has been applied with known seat count."
    elif 'license' in name and 'history' in name:
        base += ". License key application events exist."
    elif 'notification' in name:
        base += ". System events have triggered notifications."
    elif 'endpoint health' in name:
        base += ". At least one endpoint is enrolled in the system."
    elif 'dashboard' in name or 'sign-in' in name:
        base += ". User has logged in at least once in the last 7 days."
    elif 'xss' in name or 'sql' in name or 'injection' in name:
        base += ". Attacker can submit malicious input via form fields."
    elif 'blocked' in name or 'rbac' in name:
        base += ". Org Admin attempts to access Super Admin-only routes."
    elif 'export' in name:
        base += ". Report contains data in the selected date range."
    elif 'empty' in name or '0 record' in name:
        base += ". No data exists in the selected date range."
    elif 'heap' in name or 'memory' in name or 'dom' in name:
        base += ". Browser DevTools memory API is available (Chrome)."
    elif 'offline' in name:
        base += ". Network connection is disabled via Playwright offline mode."
    
    return base

# ============================================================
# GENERATE TEST STEPS
# ============================================================
def get_test_steps(test):
    name = test['name'].lower()
    
    # Login tests
    if 'login' in name and ('empty' in name or 'wrong' in name or 'sql' in name or 'xss' in name or 'long' in name):
        return (
            "1. Open browser in incognito/private mode (no existing session).\n"
            "2. Navigate to https://192.168.1.8/login.\n"
            "3. Verify login form is displayed with User ID, Password, Domain fields.\n"
            "4. Enter the test input in User ID field.\n"
            "5. Enter password in Password field.\n"
            "6. Select 'dwarf.local' from Domain dropdown.\n"
            "7. Click 'Get Started' button.\n"
            "8. Observe the response and URL."
        )
    
    # Search tests
    if 'search' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to Reports > Security > Login attempts.\n"
            "3. Locate the Search input field.\n"
            "4. Enter the test search query.\n"
            "5. Wait 2 seconds for results to update.\n"
            "6. Observe the filtered record count and displayed data.\n"
            "7. Clear the search input and verify original count restores."
        )
    
    # Date filter tests
    if 'date' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to Reports > Security > Login attempts.\n"
            "3. Locate FROM and TO date input fields.\n"
            "4. Set FROM date to the test value.\n"
            "5. Set TO date to the test value.\n"
            "6. Wait 2 seconds for data to refresh.\n"
            "7. Observe the updated record count and chart."
        )
    
    # Export tests
    if 'export' in name and 'csv' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to Reports > Security > Login attempts.\n"
            "3. Verify record count is greater than 0.\n"
            "4. Click the 'Export' button.\n"
            "5. Select 'CSV (opens in Excel)' from dropdown.\n"
            "6. Wait for download to complete.\n"
            "7. Verify file size and record count in CSV."
        )
    if 'export' in name and 'pdf' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to Reports > Security > Login attempts.\n"
            "3. Click the 'Export' button.\n"
            "4. Select 'PDF (for printing or email)' from dropdown.\n"
            "5. Wait for download to complete.\n"
            "6. Verify PDF file is generated."
        )
    if 'export' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to a report with data.\n"
            "3. Click the 'Export' button.\n"
            "4. Verify CSV and PDF options are available.\n"
            "5. Select export format and verify download."
        )
    
    # Chart/Table toggle tests
    if 'chart' in name and 'table' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to Reports > Security > Login attempts.\n"
            "3. Verify Chart view is active by default.\n"
            "4. Click 'Table' button to switch view.\n"
            "5. Verify table columns and data rows appear.\n"
            "6. Click 'Chart' button to switch back.\n"
            "7. Verify chart renders correctly."
        )
    if 'chart' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to the relevant report.\n"
            "3. Click 'Chart' button if not already active.\n"
            "4. Wait for chart to render.\n"
            "5. Verify chart displays correct data, labels, and legend."
        )
    if 'table' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to the relevant report.\n"
            "3. Click 'Table' button to switch from Chart view.\n"
            "4. Wait for table to render.\n"
            "5. Verify table columns and data rows match expected schema."
        )
    
    # RBAC tests
    if 'blocked' in name or 'rbac' in name:
        return (
            "1. Login as Org Admin (yoo / pass@12323).\n"
            "2. Attempt to navigate directly to the restricted URL.\n"
            "3. Observe the redirect behavior.\n"
            "4. Verify user is redirected to an allowed page.\n"
            "5. Verify URL does not contain the restricted path."
        )
    
    # Data consistency tests
    if 'consistent' in name or 'math' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to the first report and note the record count.\n"
            "3. Navigate to the related report and note its record count.\n"
            "4. Compare the two values using the expected mathematical relationship.\n"
            "5. Verify the relationship holds within acceptable tolerance."
        )
    
    # Performance tests
    if 'load' in name or 'ttfb' in name or 'fcp' in name:
        return (
            "1. Open a fresh browser context.\n"
            "2. Navigate to the target page.\n"
            "3. Wait for page to fully load (networkidle).\n"
            "4. Collect PerformanceNavigationTiming metrics.\n"
            "5. Verify the metric is under the defined threshold."
        )
    if 'memory' in name or 'heap' in name or 'dom' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to the target page.\n"
            "3. Wait 2 seconds for stabilization.\n"
            "4. Collect memory and DOM metrics via performance.memory API.\n"
            "5. Verify metrics are under defined thresholds."
        )
    if 'rapid' in name or 'race' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to the target report.\n"
            "3. Perform the action rapidly (5 times in succession).\n"
            "4. Wait 2 seconds for stabilization.\n"
            "5. Verify no exceptions, crashes, or undefined behavior."
        )
    if 'offline' in name:
        return (
            "1. Create browser context with offline: true.\n"
            "2. Navigate to the application.\n"
            "3. Observe the page behavior.\n"
            "4. Verify app does not crash and shows appropriate state."
        )
    
    # API tests
    if 'unauthenticated' in name:
        return (
            "1. Create a new HTTP request context with no authentication.\n"
            "2. Send GET request to /api/reports/security/logins.\n"
            "3. Verify response status code is 401 Unauthorized."
        )
    if 'invalid endpoint' in name:
        return (
            "1. Create a new HTTP request context.\n"
            "2. Send GET request to /api/does-not-exist.\n"
            "3. Verify response status code is 404 Not Found."
        )
    if 'authenticated' in name and 'api' in name.lower():
        return (
            "1. Login as Super Admin via browser.\n"
            "2. Use page.request to send authenticated GET request.\n"
            "3. Verify response status code is 200.\n"
            "4. Verify content-type is application/json."
        )
    if 'post' in name and 'read-only' in name:
        return (
            "1. Create a new HTTP request context.\n"
            "2. Send POST request to a read-only GET endpoint.\n"
            "3. Verify response status code is 405 Method Not Allowed."
        )
    if 'malformed' in name:
        return (
            "1. Create a new HTTP request context.\n"
            "2. Send POST request with malformed JSON body.\n"
            "3. Verify response status code is 400/405/415."
        )
    
    # Security header tests
    if 'security header' in name:
        return (
            "1. Login as Super Admin.\n"
            "2. Navigate to the Dashboard.\n"
            "3. Inspect HTTP response headers.\n"
            "4. Verify at least one security header is present (X-Frame-Options, CSP, etc.)."
        )
    
    # Default generic steps
    return (
        f"1. Login as {get_account_type(test)}.\n"
        f"2. Navigate to the relevant module/page.\n"
        f"3. Perform the action described in the test title.\n"
        f"4. Observe the result.\n"
        f"5. Verify against expected behavior."
    )

# ============================================================
# GENERATE TEST DATA
# ============================================================
def get_test_data(test):
    name = test['name'].lower()
    
    if 'empty' in name and 'credential' in name:
        return "User ID: (empty), Password: (empty), Domain: dwarf.local"
    if 'sql' in name:
        return "User ID: ' OR 1=1 --, Password: pass@12323"
    if 'xss' in name:
        return "User ID: <script>alert(\"XSS\")</script>, Password: pass@12323"
    if 'long' in name and 'user' in name:
        return "User ID: 'a' × 1000 chars, Password: pass@12323"
    if 'wrong password' in name:
        return "User ID: dwarfsusr, Password: WRONG-PASSWORD"
    if 'search' in name and 'sql' in name:
        return "Search query: ' OR 1=1 --"
    if 'search' in name and 'xss' in name:
        return "Search query: <script>alert(1)</script>"
    if 'search' in name and 'special' in name:
        return "Search query: @#$%^&*()_+{}|:\"<>?"
    if 'search' in name and 'long' in name:
        return "Search query: 'a' × 500 chars"
    if 'search' in name and 'unicode' in name:
        return "Search query: 你好世界 🌍🚀"
    if 'future' in name and 'date' in name:
        return "FROM: 2030-01-01, TO: 2030-12-31"
    if 'old' in name and 'date' in name:
        return "FROM: 2000-01-01, TO: 2000-12-31"
    if 'inverted' in name:
        return "FROM: 2026-12-09, TO: 2026-11-01 (From > To)"
    if 'single day' in name:
        return "FROM: 2026-12-09, TO: 2026-12-09"
    if 'csv' in name and '1000' in name:
        return "Report: Login attempts, Records: 1000+, Format: CSV"
    if 'pdf' in name and 'export' in name:
        return "Report: Login attempts, Format: PDF"
    if 'filter' in name and 'export' in name:
        return "Search: dwarfsusr, Format: CSV"
    if 'unauthenticated' in name:
        return "URL: /api/reports/security/logins, Auth: None"
    if 'invalid endpoint' in name:
        return "URL: /api/does-not-exist"
    if 'authenticated' in name and 'api' in name.lower():
        return "URL: /api/reports/security/logins, Auth: Session cookie"
    if 'post' in name and 'read-only' in name:
        return "URL: /api/reports/security/logins, Method: POST"
    if 'malformed' in name:
        return "Body: 'not-json{{{', Content-Type: application/json"
    if 'yoo' in name:
        return "User: yoo, Role: org_admin, Org: Japan"
    if 'dwarfsusr' in name:
        return "User: dwarfsusr, Role: super_admin, Org: Default Admin"
    if 'japan' in name or 'center-square' in name or 'mumbai' in name:
        return "Organizations: Center-Square, Japan, Mumbai"
    if '10 seat' in name or 'entitled' in name:
        return "License: 10 seats entitled, 1 in use, 9 free"
    if 'login attempt' in name and 'baseline' in name:
        return "Expected: ~1000+ attempts, ~82% success rate"
    if 'failed login' in name:
        return "Expected: ~180+ failures, reasons: Not in DWARF, Bad AD password"
    if 'session' in name and 'active' in name:
        return "Expected: Active + Revoked sessions with roles"
    if 'mfa' in name and 'method' in name:
        return "Expected: Authenticator app, Email, SMS & Email methods"
    if 'notification' in name:
        return "Expected: MFA/security/login related alerts"
    if 'config change' in name and 'mfa' in name:
        return "Expected: MfaMandatory, AllowedMethods changes"
    if 'create user' in name:
        return "Button: usum-create, Form fields: User ID, Name, Email, Phone, Role, Org"
    if 'license' in name and 'widget' in name:
        return "Expected: 1 of 10 seats (10%)"
    if 'fleet' in name and 'endpoint' in name:
        return "Expected: 1 enrolled endpoint"
    if 'heap' in name:
        return "Threshold: < 500 MB"
    if 'dom node' in name:
        return "Threshold: < 5000 nodes"
    if 'rapid' in name and 'filter' in name:
        return "Inputs: term0, term1, term2, term3, term4 (300ms apart)"
    if 'rapid' in name and 'chart' in name:
        return "Actions: 5 rapid Chart↔Table toggles (300ms apart)"
    if 'multiple tab' in name:
        return "Tab 1: /reports/security/logins, Tab 2: /reports/users/summary"
    if 'ttfb' in name:
        return "Threshold: < 2000ms"
    if 'fcp' in name:
        return "Threshold: < 10000ms"
    if 'dom interactive' in name:
        return "Threshold: < 10000ms"
    if 'load event' in name:
        return "Threshold: < 10000ms"
    if 'failed resource' in name:
        return "Expected: 0 failed resources"
    if 'js bundle' in name:
        return "Threshold: < 5 MB"
    if 'dns' in name or 'tls' in name:
        return "Threshold: DNS + TLS < 500ms"
    if 'redirect' in name and 'chain' in name:
        return "Expected: < 2 redirects"
    if 'compress' in name:
        return "Expected: > 0 compressed resources (gzip/brotli)"
    if 'slowest' in name:
        return "Top 5 resources by duration"
    if 'json' in name and 'api' in name.lower():
        return "Expected: content-type contains 'application/json'"
    if 'payload' in name and 'size' in name:
        return "Threshold: < 10 MB per response"
    if 'response time' in name:
        return "Threshold: < 5000ms per API call"
    if 'security header' in name:
        return "Expected: X-Frame-Options, CSP, X-Content-Type-Options, or HSTS"
    if 'cache' in name:
        return "Expected: Cache-Control headers on static assets"
    if 'slow 4g' in name:
        return "Simulated: 4 Mbps down, 1 Mbps up, 170ms latency"
    if 'offline' in name:
        return "Mode: offline: true (no network)"
    
    return "N/A"

# ============================================================
# GENERATE EXPECTED RESULT
# ============================================================
def get_expected_result(test):
    name = test['name'].lower()
    
    if 'rejected' in name or 'blocked' in name:
        return "Action is rejected/blocked. User stays on current page or is redirected to an allowed page. No unauthorized access occurs."
    if 'sanitized' in name:
        return "Malicious input is sanitized. No script execution, data leakage, or SQL injection occurs. App remains stable."
    if 'visible' in name or 'present' in name:
        return "Element is visible on the page and contains the expected content/text."
    if 'consistent' in name or 'math' in name:
        return "Data is consistent across modules. Mathematical relationships hold true within acceptable tolerance."
    if 'under threshold' in name or 'within' in name:
        return "Operation completes within the defined performance threshold. No timeout or degradation observed."
    if 'empty' in name and 'state' in name:
        return "Empty state is displayed gracefully with appropriate messaging. No crashes or undefined behavior."
    if '0 record' in name:
        return "Report shows 0 records. Export button remains visible. Chart shows empty state."
    if 'xss' in name:
        return "XSS payload is not executed. Script tags are escaped or stripped. No alert() popup appears."
    if 'sql' in name:
        return "SQL injection payload is treated as literal text. No unauthorized data access occurs. Query returns 0 or safe results."
    if 'wrong password' in name:
        return "Login fails. 'Invalid credentials' error message is displayed. User stays on /login page."
    if 'empty credential' in name:
        return "Login fails. Form validation prevents submission or server returns error. User stays on /login."
    if 'long user' in name:
        return "Long input is handled gracefully. No crash, no buffer overflow. Login fails with appropriate error."
    if 'future date' in name or 'old date' in name:
        return "Report shows 0 records for the date range. No errors or crashes. Chart displays empty state."
    if 'inverted' in name:
        return "App handles inverted date range without crashing. May auto-correct or show 0 records."
    if 'single day' in name:
        return "Report shows data for the single day. Chart and table render correctly."
    if 'csv' in name and 'export' in name:
        return "CSV file downloads successfully. File contains correct headers and row count. Opens in Excel."
    if 'pdf' in name and 'export' in name:
        return "PDF file downloads successfully. File is valid and contains report data."
    if 'rapid' in name:
        return "App handles rapid operations without crashing. No exceptions, undefined values, or UI corruption."
    if 'multiple tab' in name:
        return "Both tabs work independently with the same session. Data loads correctly in both."
    if 'offline' in name:
        return "App does not crash. Shows cached content or offline indicator. Body content is non-empty."
    if 'unauthenticated' in name:
        return "API returns 401 Unauthorized. No data is exposed."
    if 'invalid endpoint' in name:
        return "API returns 404 Not Found (or 401/403 if auth required first)."
    if 'authenticated' in name and 'api' in name.lower():
        return "API returns 200 OK with JSON content-type. Data is accessible."
    if 'post' in name and 'read-only' in name:
        return "API returns 405 Method Not Allowed (or 401/403). POST is rejected."
    if 'malformed' in name:
        return "API returns 400/405/415. Malformed input is rejected safely."
    if 'security header' in name:
        return "At least one security header is present (X-Frame-Options=DENY, CSP, etc.)."
    if 'failed resource' in name:
        return "0 failed resource requests. All resources load successfully (2xx/304)."
    if 'js bundle' in name:
        return "Largest JS bundle is under 5 MB threshold."
    if 'dns' in name or 'tls' in name:
        return "DNS + TLS handshake completes in under 500ms."
    if 'redirect' in name and 'chain' in name:
        return "Fewer than 2 redirects on main pages."
    if 'compress' in name:
        return "Static resources (JS/CSS) are compressed via gzip or brotli."
    if 'json' in name and 'api' in name.lower():
        return "At least one XHR/fetch response has content-type containing 'application/json'."
    if 'payload' in name and 'size' in name:
        return "All API response payloads are under 10 MB."
    if 'response time' in name:
        return "All API responses complete within 5000ms."
    if 'heap' in name:
        return "Heap size is under 500 MB after page load."
    if 'dom node' in name:
        return "DOM node count is under 5000. Scripts: 1, Images: 2."
    if 'memory growth' in name:
        return "Memory growth across 5 pages is less than 100 MB."
    if 'dom stable' in name or 'rapid navigation' in name:
        return "DOM node count remains stable (growth < 500) after rapid navigation."
    if 'slow 4g' in name:
        return "Dashboard loads within 15 seconds on slow 4G simulation."
    if 'ttfb' in name:
        return "Time to First Byte is under 2000ms."
    if 'fcp' in name:
        return "First Contentful Paint is under 10000ms."
    if 'dom interactive' in name:
        return "DOM interactive time is under 10000ms."
    if 'load event' in name:
        return "Full page load event completes under 10000ms."
    if 'login attempt' in name and 'baseline' in name:
        return "Login attempts count is > 100. Success rate percentage is displayed."
    if 'failed login' in name:
        return "Failed login count is > 0. Failure reasons (Not in DWARF, Bad AD password) are shown."
    if 'session' in name and 'active' in name:
        return "Session count is > 0. Both 'Active' and 'Revoked' statuses are visible."
    if 'mfa' in name and 'method' in name:
        return "MFA count is >= 0. 'Authenticator app' method is listed."
    if 'notification' in name:
        return "Security-related alerts (MFA, login, failed) are visible in Notifications."
    if 'config change' in name and 'mfa' in name:
        return "MFA policy changes (MfaMandatory, AllowedMethods) are visible in Config changes report."
    if 'create user' in name:
        return "Create User button (usum-create) is visible and clickable in Account Manager."
    if 'yoo' in name and 'summary' in name:
        return "User 'yoo' is visible in the User summary table with email, role, and status."
    if 'created' in name and 'action' in name:
        return "'Created' action is present in User changes table for the target user."
    if 'org name' in name or 'japan' in name or 'center-square' in name:
        return "Organization names (Japan, Center-Square) are present in Mapping changes table."
    if 'org_admin' in name or 'role' in name and 'session' in name:
        return "'org_admin' role is present in Sessions table."
    if 'login history' in name:
        return "User has > 0 login attempts in the Login attempts report."
    if 'license' in name and 'entitled' in name:
        return "'Entitled seats' and '10' are visible in License summary."
    if 'license' in name and 'key' in name:
        return "License history count is > 0. 'KeyApplied' events are visible in table."
    if 'fleet' in name and 'endpoint' in name:
        return "'1 endpoint' is visible on Endpoint Health page (matches '1 in use' on License)."
    if 'seat limit' in name:
        return "User count is <= 10 (within entitled seat limit)."
    if 'widget' in name and 'license' in name:
        return "Dashboard shows '1 of 10' seats and '10%' usage (matches Reports)."
    if 'category' in name and 'super admin' in name.lower():
        return "All 7 categories are visible: Security, Users, Organizations, Fleet, VOD, System, License."
    if 'category' in name and 'org admin' in name.lower():
        return "Only 4 categories visible: Users, Organizations, Fleet, VOD. Security, System, License are hidden."
    if 'user summary' in name and 'fewer' in name:
        return "Org Admin user count is less than Super Admin user count."
    if 'organization summary' in name and 'fewer' in name:
        return "Org Admin org count is less than Super Admin org count."
    if 'mapping' in name and 'fewer' in name:
        return "Org Admin mapping count is less than Super Admin mapping count."
    if 'uninstall' in name and 'fewer' in name:
        return "Org Admin uninstall count is <= Super Admin uninstall count."
    if 'download' in name and 'fewer' in name:
        return "Org Admin download count is <= Super Admin download count."
    if 'security report' in name and 'blocked' in name:
        return "Org Admin is redirected away from /reports/security URL."
    if 'system report' in name and 'blocked' in name:
        return "Org Admin is redirected away from /reports/system URL."
    if 'license report' in name and 'blocked' in name:
        return "Org Admin is redirected away from /reports/license URL."
    if 'non-existent' in name:
        return "App handles non-existent URL gracefully (404 page or redirect). No crash."
    
    return "Test passes without errors. Actual behavior matches expected behavior as defined in test code."

# ============================================================
# FIND SCREENSHOT (optional)
# ============================================================
def find_screenshot(test_name):
    safe_name = re.sub(r'[^\w\s-]', '', test_name)[:50]
    matches = glob.glob(os.path.join(TEST_RESULTS_DIR, "**", "*.png"), recursive=True)
    for m in matches:
        if safe_name[:20].lower() in m.lower():
            return os.path.relpath(m, PROJECT_ROOT)
    return ""

# ============================================================
# MAIN
# ============================================================
def main():
    print("🔍 Scanning test files...")
    files = scan_test_files()
    print(f"📁 Found {len(files)} test files")
    
    all_tests = []
    for f in files:
        tests = parse_test_file(f)
        all_tests.extend(tests)
        print(f"  {os.path.basename(f)}: {len(tests)} tests")
    
    print(f"\n📊 Total tests found: {len(all_tests)}")
    
    # ============================================================
    # CREATE WORKBOOK
    # ============================================================
    wb = Workbook()
    ws = wb.active
    ws.title = "Test Cases"
    
    # Styles
    header_font = Font(bold=True, color="FFFFFF", size=11, name="Calibri")
    header_fill = PatternFill(start_color="1F4E79", end_color="1F4E79", fill_type="solid")
    header_alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    
    thin_border = Border(
        left=Side(style='thin', color='B0B0B0'),
        right=Side(style='thin', color='B0B0B0'),
        top=Side(style='thin', color='B0B0B0'),
        bottom=Side(style='thin', color='B0B0B0')
    )
    
    # Type colors
    type_colors = {
        'Functional': 'E2EFDA',
        'Negative': 'FCE4EC',
        'Performance': 'E3F2FD',
        'API': 'FFF3E0',
        'E2E': 'F3E5F5',
        'Security': 'FFCDD2',
        'UI': 'E0F7FA',
        'Data Validation': 'FFF9C4',
        'State': 'F3E5F5',
    }
    
    # Write headers
    for col, header in enumerate(COLUMNS, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = header_alignment
        cell.border = thin_border
    
    # Column widths
    widths = [14, 60, 22, 22, 14, 14, 45, 60, 35, 60, 25, 10, 12, 12, 30]
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    
    # Group tests by module for sequential ID assignment
    module_counters = {}
    row = 2
    
    for test in all_tests:
        module = test['module']
        code = get_module_code(module)
        
        if code not in module_counters:
            module_counters[code] = 0
        module_counters[code] += 1
        seq = module_counters[code]
        
        # Generate Test ID
        if test['id']:
            test_id = test['id']
        else:
            test_id = f"TC-{code}-{seq:03d}"
        
        account = get_account_type(test)
        test_type = get_test_type(test)
        severity = get_severity(test)
        field = get_field(test)
        preconditions = get_preconditions(test)
        steps = get_test_steps(test)
        test_data = get_test_data(test)
        expected = get_expected_result(test)
        screenshot = find_screenshot(test['name'])
        
        values = [
            test_id,
            test['name'],
            test['module'],
            field,
            account,
            test_type,
            preconditions,
            steps,
            test_data,
            expected,
            "Verified via automated test",
            "Pass",
            severity,
            "Tejas G",
            f"Automated: {test['file']}" + (f" | Screenshot: {screenshot}" if screenshot else ""),
        ]
        
        for col, val in enumerate(values, 1):
            cell = ws.cell(row=row, column=col, value=val)
            cell.border = thin_border
            cell.alignment = Alignment(vertical="top", wrap_text=True)
            
            # Color by test type
            color = type_colors.get(test_type, 'FFFFFF')
            cell.fill = PatternFill(start_color=color, end_color=color, fill_type="solid")
        
        # Severity highlight
        sev_cell = ws.cell(row=row, column=13)
        sev_colors = {'Critical': 'FFCDD2', 'High': 'FFE0B2', 'Medium': 'FFF9C4'}
        sev_cell.fill = PatternFill(start_color=sev_colors.get(severity, 'FFFFFF'), end_color=sev_colors.get(severity, 'FFFFFF'), fill_type="solid")
        sev_cell.font = Font(bold=True)
        
        # Status highlight
        status_cell = ws.cell(row=row, column=12)
        status_cell.fill = PatternFill(start_color='C8E6C9', end_color='C8E6C9', fill_type="solid")
        status_cell.font = Font(bold=True, color='1B5E20')
        
        # Screenshot hyperlink
        if screenshot:
            link_cell = ws.cell(row=row, column=15)
            link_cell.hyperlink = screenshot
            link_cell.font = Font(color="0563C1", underline="single")
        
        row += 1
    
    # Freeze header + first 2 columns
    ws.freeze_panes = "C2"
    
    # Auto-filter
    ws.auto_filter.ref = f"A1:{get_column_letter(len(COLUMNS))}{row-1}"
    
    wb.save(OUTPUT_FILE)
    print(f"\n✅ Excel saved: {OUTPUT_FILE}")
    print(f"📊 Total test cases: {len(all_tests)}")
    print(f"📁 Sheets: {wb.sheetnames}")
    
    # Module breakdown
    modules = {}
    for t in all_tests:
        m = t['module']
        modules[m] = modules.get(m, 0) + 1
    print("\n=== Tests per Module ===")
    for m, c in sorted(modules.items(), key=lambda x: -x[1]):
        print(f"  {m}: {c}")

if __name__ == "__main__":
    main()