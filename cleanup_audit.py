import os
import shutil

PROJECT_ROOT = r"D:\playwright-project"

# ============================================================
# CATEGORIES
# ============================================================

# 🗑️ SAFE TO DELETE — generated artifacts, not source code
SAFE_TO_DELETE = [
    # Test run artifacts (regenerated on every run)
    "test-results",
    "playwright-report",
    "playwright-report.html",
    
    # Auth tokens (SECURITY RISK — never commit these!)
    ".auth",
    
    # Node modules (regenerated via npm install)
    "node_modules",
    
    # Discovery JSON files (one-time use)
    os.path.join("tests", "test-results"),
    
    # Random files
    "image.png",
]

# 📦 KEEP — core project files
KEEP_ESSENTIAL = [
    "package.json",
    "package-lock.json",
    "playwright.config.ts",
    "tsconfig.json",
    ".gitignore",
    "tests",
]

# 📊 OPTIONAL — deliverables (keep if you want to share)
OPTIONAL_DELIVERABLES = [
    "DWARF_Module_Test_Cases.xlsx",
    "Test_Cases_Master.xlsx",
    "Test_Cases_Master_v2.xlsx",
    "Test_Report_Summary.html",
    "generate_test_excel.py",
    "generate_clean_excel.py",
    "generate_module_excel.py",
    "refine_and_report.py",
    "cleanup_audit.py",
]

# ============================================================
# SCAN PROJECT
# ============================================================
def get_folder_size(path):
    total = 0
    for root, dirs, files in os.walk(path):
        for f in files:
            fp = os.path.join(root, f)
            try:
                total += os.path.getsize(fp)
            except:
                pass
    return total / (1024 * 1024)  # MB

def scan():
    print("🔍 Scanning project structure...\n")
    
    categories = {
        'safe_to_delete': [],
        'keep': [],
        'optional': [],
        'unknown': []
    }
    
    for item in os.listdir(PROJECT_ROOT):
        full = os.path.join(PROJECT_ROOT, item)
        
        if item in SAFE_TO_DELETE or item.startswith('.auth') or item.startswith('test-results') or item.startswith('playwright-report'):
            size = get_folder_size(full) if os.path.isdir(full) else os.path.getsize(full) / (1024*1024)
            categories['safe_to_delete'].append((item, size))
        elif item in KEEP_ESSENTIAL:
            size = get_folder_size(full) if os.path.isdir(full) else os.path.getsize(full) / (1024*1024)
            categories['keep'].append((item, size))
        elif item in OPTIONAL_DELIVERABLES:
            size = os.path.getsize(full) / (1024*1024)
            categories['optional'].append((item, size))
        else:
            size = get_folder_size(full) if os.path.isdir(full) else os.path.getsize(full) / (1024*1024)
            categories['unknown'].append((item, size))
    
    return categories

# ============================================================
# REPORT
# ============================================================
def report(categories):
    print("=" * 70)
    print("📊 PROJECT CLEANUP AUDIT")
    print("=" * 70)
    
    total_delete = 0
    print("\n🗑️ SAFE TO DELETE (will free up space):")
    print("-" * 70)
    for item, size in sorted(categories['safe_to_delete'], key=lambda x: -x[1]):
        print(f"  {item:40s} {size:8.2f} MB")
        total_delete += size
    print(f"\n  💾 Total space to free: {total_delete:.2f} MB")
    
    print("\n✅ KEEP (essential project files):")
    print("-" * 70)
    for item, size in sorted(categories['keep'], key=lambda x: -x[1]):
        print(f"  {item:40s} {size:8.2f} MB")
    
    print("\n📦 OPTIONAL DELIVERABLES (keep if sharing with stakeholders):")
    print("-" * 70)
    for item, size in sorted(categories['optional'], key=lambda x: -x[1]):
        print(f"  {item:40s} {size:8.2f} MB")
    
    if categories['unknown']:
        print("\n❓ UNKNOWN (review manually):")
        print("-" * 70)
        for item, size in sorted(categories['unknown'], key=lambda x: -x[1]):
            print(f"  {item:40s} {size:8.2f} MB")
    
    print("\n" + "=" * 70)
    print("🎯 RECOMMENDATION:")
    print("=" * 70)
    print("1. DELETE: test-results/, playwright-report/, .auth/, node_modules/")
    print("2. KEEP: All source code (tests/, *.config.ts, package.json)")
    print("3. DECIDE: Keep Excel/HTML deliverables if sharing with stakeholders")
    print("4. ADD to .gitignore: test-results/, playwright-report/, .auth/, node_modules/")

# ============================================================
# CLEANUP (interactive)
# ============================================================
def cleanup(categories, auto=False):
    if auto:
        print("\n🧹 AUTO-CLEANUP MODE (deleting safe-to-delete items)...")
        for item, _ in categories['safe_to_delete']:
            full = os.path.join(PROJECT_ROOT, item)
            if os.path.exists(full):
                if os.path.isdir(full):
                    shutil.rmtree(full)
                    print(f"  🗑️ Deleted folder: {item}/")
                else:
                    os.remove(full)
                    print(f"  🗑️ Deleted file: {item}")
        print("\n✅ Cleanup complete!")
    else:
        print("\n⚠️ Run with --auto flag to actually delete files")
        print("   python cleanup_audit.py --auto")

# ============================================================
# MAIN
# ============================================================
if __name__ == "__main__":
    import sys
    auto = "--auto" in sys.argv
    
    categories = scan()
    report(categories)
    cleanup(categories, auto)